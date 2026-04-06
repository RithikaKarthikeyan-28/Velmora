import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth, requireRole } from "../middleware/auth";
import { decimalToNumber } from "../services/serializers";
import { ROLES, VENDOR_STATUS } from "../lib/constants";

export const productsRouter = Router();

productsRouter.get("/", async (req, res) => {
  const querySchema = z.object({
    q: z.string().optional(),
    category: z.string().optional(),
    vendorId: z.string().optional(),
    minPrice: z.coerce.number().optional(),
    maxPrice: z.coerce.number().optional(),
    featured: z.coerce.boolean().optional(),
    sortBy: z.enum(["featured", "priceLow", "priceHigh", "newest"]).optional(),
  });

  const q = querySchema.parse(req.query);

  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      title: q.q ? { contains: q.q, mode: "insensitive" } : undefined,
      category: q.category,
      vendorId: q.vendorId,
      isFeatured: q.featured,
      price: {
        gte: q.minPrice,
        lte: q.maxPrice,
      },
      vendor: {
        status: VENDOR_STATUS.APPROVED,
      },
    },
    include: {
      vendor: {
        select: {
          id: true,
          storeName: true,
          slug: true,
        },
      },
    },
    orderBy:
      q.sortBy === "priceLow"
        ? { price: "asc" }
        : q.sortBy === "priceHigh"
          ? { price: "desc" }
          : q.sortBy === "newest"
            ? { createdAt: "desc" }
            : [{ isFeatured: "desc" }, { createdAt: "desc" }],
  });

  return res.json(
    products.map((product) => ({
      ...product,
      price: decimalToNumber(product.price),
    }))
  );
});

productsRouter.get("/:id", async (req, res) => {
  const product = await prisma.product.findUnique({
    where: { id: req.params.id },
    include: {
      vendor: {
        select: {
          id: true,
          storeName: true,
          slug: true,
          status: true,
        },
      },
    },
  });

  if (!product || !product.isActive) {
    return res.status(404).json({ message: "Product not found" });
  }

  if (product.vendor.status !== VENDOR_STATUS.APPROVED) {
    return res.status(404).json({ message: "Product not available" });
  }

  return res.json({ ...product, price: decimalToNumber(product.price) });
});

const createProductSchema = z.object({
  title: z.string().min(3),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/),
  description: z.string().min(10),
  category: z.string().min(2),
  price: z.number().positive(),
  stock: z.number().int().min(0),
  isFeatured: z.boolean().optional(),
  imageUrl: z.string().url().optional(),
});

productsRouter.post("/", requireAuth, requireRole(ROLES.VENDOR), async (req, res) => {
  const input = createProductSchema.parse(req.body);

  const vendor = await prisma.vendor.findUnique({ where: { ownerId: req.user!.userId } });
  if (!vendor) {
    return res.status(400).json({ message: "Vendor profile does not exist." });
  }

  if (vendor.status !== VENDOR_STATUS.APPROVED) {
    return res.status(403).json({ message: "Vendor account is not approved yet." });
  }

  const existingSlug = await prisma.product.findUnique({ where: { slug: input.slug } });
  if (existingSlug) {
    return res.status(409).json({ message: "Product slug already exists." });
  }

  const product = await prisma.product.create({
    data: {
      vendorId: vendor.id,
      title: input.title,
      slug: input.slug,
      description: input.description,
      category: input.category,
      price: input.price,
      stock: input.stock,
      isFeatured: input.isFeatured ?? false,
      imageUrl: input.imageUrl,
    },
  });

  return res.status(201).json({ ...product, price: decimalToNumber(product.price) });
});

const updateProductSchema = createProductSchema.partial().extend({
  isActive: z.boolean().optional(),
});

productsRouter.patch("/:id", requireAuth, requireRole(ROLES.VENDOR), async (req, res) => {
  const input = updateProductSchema.parse(req.body);

  const vendor = await prisma.vendor.findUnique({ where: { ownerId: req.user!.userId } });
  if (!vendor) {
    return res.status(400).json({ message: "Vendor profile does not exist." });
  }

  const product = await prisma.product.findUnique({ where: { id: req.params.id } });
  if (!product || product.vendorId !== vendor.id) {
    return res.status(404).json({ message: "Product not found" });
  }

  if (input.slug && input.slug !== product.slug) {
    const duplicate = await prisma.product.findUnique({ where: { slug: input.slug } });
    if (duplicate) {
      return res.status(409).json({ message: "Product slug already exists." });
    }
  }

  const updated = await prisma.product.update({
    where: { id: product.id },
    data: {
      ...input,
      price: input.price ?? undefined,
    },
  });

  return res.json({ ...updated, price: decimalToNumber(updated.price) });
});

productsRouter.delete("/:id", requireAuth, requireRole(ROLES.VENDOR), async (req, res) => {
  const vendor = await prisma.vendor.findUnique({ where: { ownerId: req.user!.userId } });
  if (!vendor) {
    return res.status(400).json({ message: "Vendor profile does not exist." });
  }

  const product = await prisma.product.findUnique({ where: { id: req.params.id } });
  if (!product || product.vendorId !== vendor.id) {
    return res.status(404).json({ message: "Product not found" });
  }

  await prisma.product.update({
    where: { id: product.id },
    data: { isActive: false },
  });

  return res.json({ message: "Product archived successfully." });
});
