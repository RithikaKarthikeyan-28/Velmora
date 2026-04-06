import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth, requireRole } from "../middleware/auth";
import { decimalToNumber } from "../services/serializers";
import { ROLES, VENDOR_STATUS } from "../lib/constants";

export const cartRouter = Router();

cartRouter.use(requireAuth, requireRole(ROLES.CUSTOMER));

cartRouter.get("/", async (req, res) => {
  const items = await prisma.cartItem.findMany({
    where: { userId: req.user!.userId },
    include: {
      product: {
        include: {
          vendor: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const filtered = items.filter((item) => item.product.isActive && item.product.vendor.status === VENDOR_STATUS.APPROVED);
  const subtotal = filtered.reduce((sum, item) => sum + decimalToNumber(item.product.price) * item.quantity, 0);

  return res.json({
    items: filtered.map((item) => ({
      id: item.id,
      quantity: item.quantity,
      product: {
        id: item.product.id,
        title: item.product.title,
        price: decimalToNumber(item.product.price),
        stock: item.product.stock,
        imageUrl: item.product.imageUrl,
        vendor: {
          id: item.product.vendor.id,
          storeName: item.product.vendor.storeName,
        },
      },
    })),
    subtotal,
  });
});

const addSchema = z.object({
  productId: z.string(),
  quantity: z.number().int().min(1).max(25).default(1),
});

cartRouter.post("/items", async (req, res) => {
  const input = addSchema.parse(req.body);

  const product = await prisma.product.findUnique({
    where: { id: input.productId },
    include: { vendor: true },
  });

  if (!product || !product.isActive || product.vendor.status !== VENDOR_STATUS.APPROVED) {
    return res.status(404).json({ message: "Product not available" });
  }

  if (product.stock < input.quantity) {
    return res.status(400).json({ message: "Insufficient stock" });
  }

  const existing = await prisma.cartItem.findUnique({
    where: {
      userId_productId: {
        userId: req.user!.userId,
        productId: input.productId,
      },
    },
  });

  const item = existing
    ? await prisma.cartItem.update({
        where: { id: existing.id },
        data: {
          quantity: existing.quantity + input.quantity,
        },
      })
    : await prisma.cartItem.create({
        data: {
          userId: req.user!.userId,
          productId: input.productId,
          quantity: input.quantity,
        },
      });

  return res.status(201).json(item);
});

const updateSchema = z.object({
  quantity: z.number().int().min(1).max(25),
});

cartRouter.patch("/items/:id", async (req, res) => {
  const input = updateSchema.parse(req.body);

  const item = await prisma.cartItem.findUnique({
    where: { id: req.params.id },
    include: { product: true },
  });

  if (!item || item.userId !== req.user!.userId) {
    return res.status(404).json({ message: "Cart item not found" });
  }

  if (item.product.stock < input.quantity) {
    return res.status(400).json({ message: "Insufficient stock" });
  }

  const updated = await prisma.cartItem.update({
    where: { id: item.id },
    data: { quantity: input.quantity },
  });

  return res.json(updated);
});

cartRouter.delete("/items/:id", async (req, res) => {
  const item = await prisma.cartItem.findUnique({ where: { id: req.params.id } });
  if (!item || item.userId !== req.user!.userId) {
    return res.status(404).json({ message: "Cart item not found" });
  }

  await prisma.cartItem.delete({ where: { id: item.id } });
  return res.json({ message: "Cart item removed" });
});

cartRouter.delete("/clear", async (req, res) => {
  await prisma.cartItem.deleteMany({ where: { userId: req.user!.userId } });
  return res.json({ message: "Cart cleared" });
});
