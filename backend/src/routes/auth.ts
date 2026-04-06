import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { signToken } from "../lib/jwt";
import { requireAuth } from "../middleware/auth";
import { ROLES, VENDOR_STATUS } from "../lib/constants";

export const authRouter = Router();

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["CUSTOMER", "VENDOR"]).default("CUSTOMER"),
  storeName: z.string().min(2).optional(),
  storeSlug: z.string().min(2).regex(/^[a-z0-9-]+$/).optional(),
  description: z.string().max(300).optional(),
});

authRouter.post("/register", async (req, res) => {
  const input = registerSchema.parse(req.body);

  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    return res.status(409).json({ message: "Email is already in use." });
  }

  if (input.role === ROLES.VENDOR && (!input.storeName || !input.storeSlug)) {
    return res.status(400).json({ message: "storeName and storeSlug are required for vendor signup." });
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
      vendor:
        input.role === ROLES.VENDOR
          ? {
              create: {
                storeName: input.storeName!,
                slug: input.storeSlug!,
                description: input.description,
                status: VENDOR_STATUS.PENDING,
              },
            }
          : undefined,
    },
    include: {
      vendor: true,
    },
  });

  const token = signToken({ userId: user.id, role: user.role as "CUSTOMER" | "VENDOR" | "ADMIN" });

  return res.status(201).json({
    message: input.role === ROLES.VENDOR ? "Vendor account created. Await admin approval." : "Account created.",
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      vendor: user.vendor,
    },
  });
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  storeName: z.string().min(2).optional(),
  storeSlug: z.string().min(2).regex(/^[a-z0-9-]+$/).optional(),
  description: z.string().max(300).optional(),
});

authRouter.post("/login", async (req, res) => {
  const input = loginSchema.parse(req.body);

  const user = await prisma.user.findUnique({
    where: { email: input.email },
    include: { vendor: true },
  });

  if (!user) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  const isValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!isValid) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  if (user.role === ROLES.VENDOR) {
    if (!user.vendor) {
      return res.status(404).json({ message: "Vendor profile not found." });
    }

     const hasStoreUpdate =
      Boolean(input.storeName && input.storeName.trim() !== user.vendor.storeName) ||
      Boolean(input.storeSlug && input.storeSlug !== user.vendor.slug) ||
      Boolean((input.description || "") !== (user.vendor.description || ""));

    if (hasStoreUpdate) {
      await prisma.vendor.update({
        where: { id: user.vendor.id },
        data: {
          storeName: input.storeName?.trim() || user.vendor.storeName,
          slug: input.storeSlug || user.vendor.slug,
          description: input.description ?? user.vendor.description,
          status: VENDOR_STATUS.PENDING,
        },
      });

      return res.status(403).json({
        message: "Store details changed. Admin approval is required again.",
      });
    }

    if (user.vendor.status === VENDOR_STATUS.REJECTED) {
      await prisma.vendor.update({
        where: { id: user.vendor.id },
        data: { status: VENDOR_STATUS.PENDING },
      });

      return res.status(403).json({
        message: "Approval request sent again. Admin can now approve or reject.",
      });
    }

    if (user.vendor.status !== VENDOR_STATUS.APPROVED) {
      return res.status(403).json({
        message:
          user.vendor.status === VENDOR_STATUS.REJECTED
            ? "Admin rejected the approval."
            : "Vendor account is waiting for admin approval.",
      });
    }
  }

  const token = signToken({ userId: user.id, role: user.role as "CUSTOMER" | "VENDOR" | "ADMIN" });

  return res.json({
    message: "Login successful.",
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      vendor: user.vendor,
    },
  });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    include: { vendor: true },
  });

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  return res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    vendor: user.vendor,
  });
});
