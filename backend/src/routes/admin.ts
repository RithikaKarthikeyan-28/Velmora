import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { ROLES, VENDOR_STATUS } from "../lib/constants";
import { requireAuth, requireRole } from "../middleware/auth";
import { decimalToNumber } from "../services/serializers";

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole(ROLES.ADMIN));

adminRouter.get("/vendors/pending", async (_req, res) => {
  const vendors = await prisma.vendor.findMany({
    where: { status: VENDOR_STATUS.PENDING },
    include: {
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  return res.json(vendors);
});

const statusSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
});

adminRouter.patch("/vendors/:id/status", async (req, res) => {
  const input = statusSchema.parse(req.body);

  const vendor = await prisma.vendor.findUnique({ where: { id: req.params.id } });
  if (!vendor) {
    return res.status(404).json({ message: "Vendor not found" });
  }

  const updated = await prisma.vendor.update({
    where: { id: vendor.id },
    data: { status: input.status },
  });

  return res.json(updated);
});

adminRouter.get("/orders", async (_req, res) => {
  const orders = await prisma.order.findMany({
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      items: {
        include: {
          product: {
            select: {
              id: true,
              title: true,
            },
          },
          vendor: {
            select: {
              id: true,
              storeName: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return res.json(
    orders.map((order) => ({
      ...order,
      subtotalAmount: decimalToNumber(order.subtotalAmount),
      shippingAmount: decimalToNumber(order.shippingAmount),
      totalAmount: decimalToNumber(order.totalAmount),
      items: order.items.map((item) => ({
        ...item,
        unitPrice: decimalToNumber(item.unitPrice),
        totalPrice: decimalToNumber(item.totalPrice),
      })),
    }))
  );
});

adminRouter.get("/stats", async (_req, res) => {
  const [users, vendors, products, orders, pendingVendors] = await Promise.all([
    prisma.user.count(),
    prisma.vendor.count(),
    prisma.product.count({ where: { isActive: true } }),
    prisma.order.count(),
    prisma.vendor.count({ where: { status: VENDOR_STATUS.PENDING } }),
  ]);

  return res.json({ users, vendors, products, orders, pendingVendors });
});
