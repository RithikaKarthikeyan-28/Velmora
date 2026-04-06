import { Router } from "express";
import { z } from "zod";
import { ROLES, VENDOR_STATUS } from "../lib/constants";
import { prisma } from "../lib/prisma";
import { requireAuth, requireRole } from "../middleware/auth";
import { decimalToNumber } from "../services/serializers";

export const vendorsRouter = Router();

vendorsRouter.get("/", async (_req, res) => {
  const vendors = await prisma.vendor.findMany({
    where: { status: VENDOR_STATUS.APPROVED },
    include: {
      _count: {
        select: {
          products: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return res.json(vendors);
});

vendorsRouter.get("/me", requireAuth, requireRole(ROLES.VENDOR), async (req, res) => {
  const vendor = await prisma.vendor.findUnique({
    where: { ownerId: req.user!.userId },
    include: {
      products: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!vendor) {
    return res.status(404).json({ message: "Vendor profile not found" });
  }

  return res.json({
    ...vendor,
    products: vendor.products.map((product) => ({
      ...product,
      price: decimalToNumber(product.price),
    })),
  });
});

const updateVendorSchema = z.object({
  storeName: z.string().min(2).optional(),
  description: z.string().max(300).optional(),
});

vendorsRouter.patch("/me", requireAuth, requireRole(ROLES.VENDOR), async (req, res) => {
  const input = updateVendorSchema.parse(req.body);

  const vendor = await prisma.vendor.findUnique({ where: { ownerId: req.user!.userId } });
  if (!vendor) {
    return res.status(404).json({ message: "Vendor profile not found" });
  }

  const updated = await prisma.vendor.update({
    where: { id: vendor.id },
    data: input,
  });

  return res.json(updated);
});
