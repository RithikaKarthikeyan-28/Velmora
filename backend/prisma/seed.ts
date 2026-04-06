import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.product.deleteMany();
  await prisma.vendor.deleteMany();
  await prisma.user.deleteMany();

  const adminPassword = await bcrypt.hash("Admin@123", 10);
  const vendorPassword = await bcrypt.hash("Vendor@123", 10);
  const customerPassword = await bcrypt.hash("Customer@123", 10);

  const admin = await prisma.user.create({
    data: {
      name: "Marketplace Admin",
      email: "admin@velmora.com",
      passwordHash: adminPassword,
      role: "ADMIN",
    },
  });

  const vendorUser1 = await prisma.user.create({
    data: {
      name: "ElectroHub Owner",
      email: "vendor@velmora.com",
      passwordHash: vendorPassword,
      role: "VENDOR",
    },
  });

  const vendorUser2 = await prisma.user.create({
    data: {
      name: "UrbanNest Owner",
      email: "vendor2@velmora.com",
      passwordHash: vendorPassword,
      role: "VENDOR",
    },
  });

  const vendorUser3 = await prisma.user.create({
    data: {
      name: "CasaBloom Owner",
      email: "vendor3@velmora.com",
      passwordHash: vendorPassword,
      role: "VENDOR",
    },
  });

  const customer = await prisma.user.create({
    data: {
      name: "Customer One",
      email: "customer@velmora.com",
      passwordHash: customerPassword,
      role: "CUSTOMER",
    },
  });

  const pendingVendorUser = await prisma.user.create({
    data: {
      name: "Pending Vendor Owner",
      email: "pendingvendor@velmora.com",
      passwordHash: vendorPassword,
      role: "VENDOR",
    },
  });

  await prisma.vendor.create({
    data: {
      ownerId: pendingVendorUser.id,
      storeName: "Pending Vendor Store",
      slug: "pending-vendor-store",
      description: "Vendor waiting for admin approval before adding products.",
      status: "PENDING",
    },
  });

  const vendor1 = await prisma.vendor.create({
    data: {
      ownerId: vendorUser1.id,
      storeName: "ElectroHub Retail",
      slug: "electrohub-retail",
      description: "Smart devices and premium electronics.",
      status: "APPROVED",
    },
  });

  const vendor2 = await prisma.vendor.create({
    data: {
      ownerId: vendorUser2.id,
      storeName: "UrbanNest",
      slug: "urbannest",
      description: "Lifestyle, fashion, and sports essentials.",
      status: "APPROVED",
    },
  });

  const vendor3 = await prisma.vendor.create({
    data: {
      ownerId: vendorUser3.id,
      storeName: "CasaBloom",
      slug: "casabloom",
      description: "Home, kitchen, and personal care favorites.",
      status: "APPROVED",
    },
  });

  await prisma.product.createMany({
    data: [
      {
        vendorId: vendor1.id,
        title: "Portable Speaker",
        slug: "portable-speaker",
        description: "Compact Bluetooth speaker with strong bass and all-day battery.",
        category: "Electronics",
        price: 119,
        stock: 24,
        isFeatured: true,
        imageUrl: "https://images.unsplash.com/photo-1545454675-3531b543be5d?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor1.id,
        title: "Nimbus Watch X1",
        slug: "nimbus-watch-x1",
        description: "Premium smartwatch with sleep tracking and heart-rate alerts.",
        category: "Electronics",
        price: 199,
        stock: 16,
        isFeatured: true,
        imageUrl: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor1.id,
        title: "Auralite Pro ANC",
        slug: "auralite-pro-anc",
        description: "Noise-canceling over-ear headphones with studio-grade sound.",
        category: "Electronics",
        price: 249,
        stock: 10,
        isFeatured: true,
        imageUrl: "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor1.id,
        title: "4K Action Camera",
        slug: "4k-action-camera",
        description: "Waterproof action cam with image stabilization and dual screens.",
        category: "Electronics",
        price: 179,
        stock: 28,
        isFeatured: true,
        imageUrl: "https://images.unsplash.com/photo-1510127034890-ba27508e9f1c?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor1.id,
        title: "Wireless Mouse Pro",
        slug: "wireless-mouse-pro",
        description: "Ergonomic mouse with silent clicks and long battery life.",
        category: "Electronics",
        price: 49,
        stock: 60,
        imageUrl: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor1.id,
        title: "Mechanical Keyboard TKL",
        slug: "mechanical-keyboard-tkl",
        description: "Hot-swappable keyboard with RGB backlighting and tactile switches.",
        category: "Electronics",
        price: 129,
        stock: 35,
        imageUrl: "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor1.id,
        title: "USB-C Hub 9-in-1",
        slug: "usb-c-hub-9-in-1",
        description: "All-in-one hub with HDMI, Ethernet, SD card, and USB ports.",
        category: "Electronics",
        price: 69,
        stock: 50,
        imageUrl: "https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor1.id,
        title: "Smart LED Bulb Pack",
        slug: "smart-led-bulb-pack",
        description: "Voice-controlled smart bulbs with scenes and scheduling.",
        category: "Electronics",
        price: 39,
        stock: 72,
        imageUrl: "https://images.unsplash.com/photo-1558403194-611308249627?w=900&q=80&auto=format&fit=crop",
      },

      {
        vendorId: vendor2.id,
        title: "Running Sneakers",
        slug: "running-sneakers",
        description: "Breathable running shoes designed for daily training.",
        category: "Fashion",
        price: 129,
        stock: 42,
        isFeatured: true,
        imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor2.id,
        title: "Traveler Backpack",
        slug: "traveler-backpack",
        description: "Water-resistant backpack with laptop sleeve and organizer pockets.",
        category: "Fashion",
        price: 89,
        stock: 38,
        imageUrl: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor2.id,
        title: "Classic Denim Jacket",
        slug: "classic-denim-jacket",
        description: "All-season denim jacket with modern slim fit.",
        category: "Fashion",
        price: 79,
        stock: 26,
        imageUrl: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor2.id,
        title: "Leather Wallet",
        slug: "leather-wallet",
        description: "Minimal genuine leather wallet with RFID protection.",
        category: "Fashion",
        price: 34,
        stock: 66,
        imageUrl: "https://images.unsplash.com/photo-1627123424574-724758594e93?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor2.id,
        title: "Floral Summer Dress",
        slug: "floral-summer-dress",
        description: "Lightweight floral dress with soft fabric and elegant fit.",
        category: "Dresses",
        price: 69,
        stock: 48,
        imageUrl: "https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor2.id,
        title: "Classic Black Midi Dress",
        slug: "classic-black-midi-dress",
        description: "Versatile midi dress suitable for casual and formal outings.",
        category: "Dresses",
        price: 79,
        stock: 41,
        imageUrl: "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor2.id,
        title: "Silk Evening Dress",
        slug: "silk-evening-dress",
        description: "Premium silk evening dress with graceful drape and comfort.",
        category: "Dresses",
        price: 129,
        stock: 22,
        imageUrl: "https://images.unsplash.com/photo-1566479179817-c0b5b4b4b2f0?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor2.id,
        title: "Pastel Party Dress",
        slug: "pastel-party-dress",
        description: "Modern pastel party dress designed for festive events.",
        category: "Dresses",
        price: 95,
        stock: 30,
        imageUrl: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor2.id,
        title: "Yoga Mat Pro",
        slug: "yoga-mat-pro",
        description: "Non-slip yoga mat with alignment marks and carry strap.",
        category: "Sports",
        price: 45,
        stock: 54,
        imageUrl: "https://images.unsplash.com/photo-1591291621164-2c6367723315?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor2.id,
        title: "Dumbbell Set 20kg",
        slug: "dumbbell-set-20kg",
        description: "Adjustable steel dumbbells ideal for home workouts.",
        category: "Sports",
        price: 99,
        stock: 18,
        imageUrl: "https://images.unsplash.com/photo-1598971639058-a6dc0f6d4d83?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor2.id,
        title: "Football Match Ball",
        slug: "football-match-ball",
        description: "Durable stitched football for turf and grass play.",
        category: "Sports",
        price: 29,
        stock: 70,
        imageUrl: "https://images.unsplash.com/photo-1552667466-07770ae110d0?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor2.id,
        title: "Cycling Helmet",
        slug: "cycling-helmet",
        description: "Lightweight helmet with airflow vents and rear adjuster.",
        category: "Sports",
        price: 59,
        stock: 44,
        imageUrl: "https://images.unsplash.com/photo-1542296332-2e4473faf563?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor2.id,
        title: "Stainless Steel Water Bottle",
        slug: "stainless-steel-water-bottle",
        description: "Insulated bottle keeps drinks cold for 24 hours.",
        category: "Sports",
        price: 25,
        stock: 88,
        imageUrl: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor2.id,
        title: "Smart Casual Maxi Dress",
        slug: "smart-casual-maxi-dress",
        description: "Flowy maxi dress for everyday comfort and elegant style.",
        category: "Dresses",
        price: 88,
        stock: 29,
        imageUrl: "https://images.unsplash.com/photo-1503342452485-86ff0a4b9397?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor2.id,
        title: "Athletic Compression Tights",
        slug: "athletic-compression-tights",
        description: "Stretch-fit training tights with moisture-wicking fabric.",
        category: "Sports",
        price: 39,
        stock: 47,
        imageUrl: "https://images.unsplash.com/photo-1518611012118-696072aa579a?w=900&q=80&auto=format&fit=crop",
      },

      {
        vendorId: vendor3.id,
        title: "Ceramic Mug Set",
        slug: "ceramic-mug-set",
        description: "Set of 4 handcrafted ceramic mugs.",
        category: "Home",
        price: 45,
        stock: 36,
        imageUrl: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor3.id,
        title: "Desk Lamp Minimal",
        slug: "desk-lamp-minimal",
        description: "Warm LED desk lamp with touch brightness control.",
        category: "Home",
        price: 64,
        stock: 30,
        imageUrl: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor3.id,
        title: "Cotton Bedsheet Set",
        slug: "cotton-bedsheet-set",
        description: "Breathable 3-piece bedsheet set with soft finish.",
        category: "Home",
        price: 72,
        stock: 40,
        imageUrl: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor3.id,
        title: "Wall Clock Modern",
        slug: "wall-clock-modern",
        description: "Silent wall clock with clean Scandinavian design.",
        category: "Home",
        price: 38,
        stock: 58,
        imageUrl: "https://images.unsplash.com/photo-1501139083538-0139583c060f?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor3.id,
        title: "Non-stick Cookware Set",
        slug: "non-stick-cookware-set",
        description: "5-piece non-stick cookware set for daily cooking.",
        category: "Home",
        price: 139,
        stock: 22,
        imageUrl: "https://images.unsplash.com/photo-1584990347449-080fb4e8fbea?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor3.id,
        title: "Aloe Vera Face Gel",
        slug: "aloe-vera-face-gel",
        description: "Hydrating face gel with soothing aloe and vitamin E.",
        category: "Beauty",
        price: 18,
        stock: 95,
        imageUrl: "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor3.id,
        title: "Vitamin C Serum",
        slug: "vitamin-c-serum",
        description: "Brightening facial serum with hyaluronic acid.",
        category: "Beauty",
        price: 27,
        stock: 68,
        imageUrl: "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor3.id,
        title: "Hair Dryer Ionic",
        slug: "hair-dryer-ionic",
        description: "Fast-dry ionic hair dryer with 3 heat settings.",
        category: "Beauty",
        price: 59,
        stock: 34,
        imageUrl: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor3.id,
        title: "Matte Lipstick Set",
        slug: "matte-lipstick-set",
        description: "Long-lasting matte lipstick set with 6 everyday shades.",
        category: "Cosmetics",
        price: 32,
        stock: 63,
        imageUrl: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor3.id,
        title: "Nude Eyeshadow Palette",
        slug: "nude-eyeshadow-palette",
        description: "Highly blendable eyeshadow palette with matte and shimmer tones.",
        category: "Cosmetics",
        price: 38,
        stock: 56,
        imageUrl: "https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor3.id,
        title: "Waterproof Mascara",
        slug: "waterproof-mascara",
        description: "Smudge-proof mascara for volume and all-day wear.",
        category: "Cosmetics",
        price: 19,
        stock: 80,
        imageUrl: "https://images.unsplash.com/photo-1583241801142-90bc5fbf0ee5?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor3.id,
        title: "Liquid Foundation SPF 30",
        slug: "liquid-foundation-spf-30",
        description: "Lightweight medium-coverage foundation with sun protection.",
        category: "Cosmetics",
        price: 29,
        stock: 72,
        imageUrl: "https://images.unsplash.com/photo-1631214540242-a170ef3c7f5b?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor3.id,
        title: "Hydrating Primer Gel",
        slug: "hydrating-primer-gel",
        description: "Smooth primer gel to prep skin and improve makeup wear.",
        category: "Cosmetics",
        price: 22,
        stock: 66,
        imageUrl: "https://images.unsplash.com/photo-1571781418606-70265b9cce90?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor3.id,
        title: "Rose Blush Duo",
        slug: "rose-blush-duo",
        description: "Silky blush duo with warm and cool rose tones.",
        category: "Cosmetics",
        price: 26,
        stock: 58,
        imageUrl: "https://images.unsplash.com/photo-1612817288484-6f916006741a?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor3.id,
        title: "Casual Midi Dress Blue",
        slug: "casual-midi-dress-blue",
        description: "Soft cotton midi dress in a relaxed blue silhouette.",
        category: "Dresses",
        price: 74,
        stock: 33,
        imageUrl: "https://images.unsplash.com/photo-1495385794356-15371f348c31?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor3.id,
        title: "The Startup Handbook",
        slug: "the-startup-handbook",
        description: "Practical guide for building and scaling digital products.",
        category: "Books",
        price: 21,
        stock: 47,
        imageUrl: "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=900&q=80&auto=format&fit=crop",
      },
      {
        vendorId: vendor3.id,
        title: "Design Systems 101",
        slug: "design-systems-101",
        description: "Learn scalable UI systems with real-world examples.",
        category: "Books",
        price: 24,
        stock: 39,
        imageUrl: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=900&q=80&auto=format&fit=crop",
      },
    ],
  });

  console.log("Seed complete:", {
    admin: admin.email,
    vendors: [vendorUser1.email, vendorUser2.email, vendorUser3.email],
    customer: customer.email,
    products: 40,
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

