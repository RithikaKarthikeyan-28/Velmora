import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth, requireRole } from "../middleware/auth";
import { decimalToNumber } from "../services/serializers";
import { ORDER_STATUS, ROLES } from "../lib/constants";

export const ordersRouter = Router();

const checkoutSchema = z.object({
  shippingAddress: z.string().min(10),
  shippingAmount: z.number().nonnegative().default(0),
});

ordersRouter.post("/checkout", requireAuth, requireRole(ROLES.CUSTOMER), async (req, res) => {
  const input = checkoutSchema.parse(req.body);

  const cartItems = await prisma.cartItem.findMany({
    where: { userId: req.user!.userId },
    include: { product: true },
  });

  if (cartItems.length === 0) {
    return res.status(400).json({ message: "Cart is empty" });
  }

  const outOfStock = cartItems.find((item) => item.quantity > item.product.stock || !item.product.isActive);
  if (outOfStock) {
    return res.status(400).json({ message: `Product unavailable: ${outOfStock.product.title}` });
  }

  const subtotal = cartItems.reduce((sum, item) => sum + decimalToNumber(item.product.price) * item.quantity, 0);
  const total = subtotal + input.shippingAmount;

  const order = await prisma.$transaction(async (tx) => {
    const createdOrder = await tx.order.create({
      data: {
        userId: req.user!.userId,
        shippingAddress: input.shippingAddress,
        shippingAmount: input.shippingAmount,
        subtotalAmount: subtotal,
        totalAmount: total,
        status: ORDER_STATUS.PAID,
      },
    });

    for (const cartItem of cartItems) {
      const lineTotal = decimalToNumber(cartItem.product.price) * cartItem.quantity;

      await tx.orderItem.create({
        data: {
          orderId: createdOrder.id,
          productId: cartItem.productId,
          vendorId: cartItem.product.vendorId,
          quantity: cartItem.quantity,
          unitPrice: cartItem.product.price,
          totalPrice: lineTotal,
        },
      });

      await tx.product.update({
        where: { id: cartItem.productId },
        data: { stock: { decrement: cartItem.quantity } },
      });
    }

    await tx.cartItem.deleteMany({ where: { userId: req.user!.userId } });

    return createdOrder;
  });

  return res.status(201).json({ message: "Order placed successfully", orderId: order.id });
});

ordersRouter.get("/me", requireAuth, requireRole(ROLES.CUSTOMER), async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { userId: req.user!.userId },
    include: {
      items: {
        include: {
          product: true,
          vendor: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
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

ordersRouter.get("/vendor", requireAuth, requireRole(ROLES.VENDOR), async (req, res) => {
  const vendor = await prisma.vendor.findUnique({ where: { ownerId: req.user!.userId } });
  if (!vendor) {
    return res.status(404).json({ message: "Vendor profile not found" });
  }

  const vendorItems = await prisma.orderItem.findMany({
    where: { vendorId: vendor.id },
    include: {
      order: {
        select: {
          id: true,
          status: true,
          shippingAddress: true,
          createdAt: true,
          user: {
            select: { id: true, name: true, email: true },
          },
        },
      },
      product: {
        select: {
          id: true,
          title: true,
        },
      },
    },
    orderBy: {
      order: {
        createdAt: "desc",
      },
    },
  });

  return res.json(
    vendorItems.map((item) => ({
      ...item,
      unitPrice: decimalToNumber(item.unitPrice),
      totalPrice: decimalToNumber(item.totalPrice),
    }))
  );
});

const updateStatusSchema = z.object({
  status: z.enum(["PENDING", "PAID", "SHIPPED", "DELIVERED", "CANCELLED"]),
});

ordersRouter.patch("/:id/status", requireAuth, requireRole(ROLES.ADMIN), async (req, res) => {
  const input = updateStatusSchema.parse(req.body);

  const order = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }

  const updated = await prisma.order.update({
    where: { id: order.id },
    data: { status: input.status },
  });

  return res.json(updated);
});
