export type Product = {
  id: number;
  title: string;
  category: string;
  vendor: string;
  price: number;
  featured?: boolean;
  rating: number;
  image: string;
};

export const products: Product[] = [
  {
    id: 1,
    title: "QA Test Product",
    category: "Electronics",
    vendor: "ElectroHub Retail",
    price: 149,
    featured: true,
    rating: 4.4,
    image: "https://images.unsplash.com/photo-1517336714739-489689fd1ca8?w=900&q=80&auto=format&fit=crop",
  },
  {
    id: 2,
    title: "Portable Speaker",
    category: "Electronics",
    vendor: "ElectroHub Retail",
    price: 119,
    featured: true,
    rating: 4.6,
    image: "https://images.unsplash.com/photo-1545454675-3531b543be5d?w=900&q=80&auto=format&fit=crop",
  },
  {
    id: 3,
    title: "Nimbus Watch X1",
    category: "Electronics",
    vendor: "ElectroHub Retail",
    price: 199,
    featured: true,
    rating: 4.5,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900&q=80&auto=format&fit=crop",
  },
  {
    id: 4,
    title: "Auralite Pro ANC",
    category: "Electronics",
    vendor: "ElectroHub Retail",
    price: 249,
    featured: true,
    rating: 4.8,
    image: "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=900&q=80&auto=format&fit=crop",
  },
  {
    id: 5,
    title: "Traveler Backpack",
    category: "Fashion",
    vendor: "UrbanNest",
    price: 89,
    rating: 4.2,
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900&q=80&auto=format&fit=crop",
  },
  {
    id: 6,
    title: "Ceramic Mug Set",
    category: "Home",
    vendor: "Casa Bloom",
    price: 45,
    rating: 4.1,
    image: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=900&q=80&auto=format&fit=crop",
  },
  {
    id: 7,
    title: "Desk Lamp Minimal",
    category: "Home",
    vendor: "Casa Bloom",
    price: 64,
    rating: 4.3,
    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900&q=80&auto=format&fit=crop",
  },
  {
    id: 8,
    title: "Running Sneakers",
    category: "Fashion",
    vendor: "StrideLab",
    price: 129,
    rating: 4.6,
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=80&auto=format&fit=crop",
  }
];
