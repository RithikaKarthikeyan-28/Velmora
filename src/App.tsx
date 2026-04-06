import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  FiArrowLeft,
  FiBriefcase,
  FiCheckCircle,
  FiHeart,
  FiLogIn,
  FiMapPin,
  FiMinus,
  FiPackage,
  FiPlus,
  FiSearch,
  FiShield,
  FiShoppingCart,
  FiStar,
  FiTag,
  FiTrash2,
  FiTruck,
  FiUser,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { products as fallbackProducts } from "./data";

type Role = "CUSTOMER" | "VENDOR" | "ADMIN";
type VendorStatus = "PENDING" | "APPROVED" | "REJECTED";
type OrderStatus = "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";
type LoginMode = "CUSTOMER" | "VENDOR" | "ADMIN";

type ApiProduct = {
  id: string;
  title: string;
  category: string;
  price: number;
  isFeatured: boolean;
  imageUrl: string | null;
  vendor: {
    id: string;
    storeName: string;
    slug: string;
  };
};

type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

type AuthResponse = {
  token?: string;
  user?: User;
  message?: string;
};

type CartApiItem = {
  id: string;
  quantity: number;
  product: {
    id: string;
    title: string;
    price: number;
    imageUrl: string | null;
    vendor: {
      id: string;
      storeName: string;
    };
  };
};

type UiProduct = {
  id: string;
  title: string;
  category: string;
  vendor: string;
  price: number;
  featured?: boolean;
  rating: number;
  image: string;
};

type CartLine = {
  cartId: string;
  quantity: number;
  product: UiProduct;
};

type OrderHistoryItem = {
  id: string;
  status: string;
  totalAmount: number;
  subtotalAmount: number;
  shippingAmount: number;
  shippingAddress: string;
  createdAt: string;
  items: Array<{
    id: string;
    quantity: number;
    totalPrice: number;
  }>;
};

type AdminStats = {
  users: number;
  vendors: number;
  products: number;
  orders: number;
  pendingVendors: number;
};

type PendingVendor = {
  id: string;
  storeName: string;
  slug: string;
  description: string | null;
  status: VendorStatus;
  createdAt: string;
  owner: {
    id: string;
    name: string;
    email: string;
  };
};

type AdminOrder = {
  id: string;
  status: OrderStatus;
  totalAmount: number;
  shippingAddress: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  items: Array<{
    id: string;
    quantity: number;
    totalPrice: number;
    product: {
      id: string;
      title: string;
    };
    vendor: {
      id: string;
      storeName: string;
    };
  }>;
};

type VendorProduct = {
  id: string;
  title: string;
  category: string;
  price: number;
  stock: number;
  isActive: boolean;
  createdAt: string;
};

type VendorProfile = {
  id: string;
  storeName: string;
  slug: string;
  description: string | null;
  status: VendorStatus;
  products: VendorProduct[];
};

type Page =
  | "marketplace"
  | "wishlist"
  | "cart"
  | "checkout"
  | "payment"
  | "orderSuccess"
  | "history"
  | "admin"
  | "vendor";
type PaymentMethod = "UPI" | "Wallet" | "NetBanking";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api";
const TOKEN_KEY = "velmora_token";

function buildImage(imageUrl: string | null) {
  return imageUrl || "https://images.unsplash.com/photo-1517336714739-489689fd1ca8?w=900&q=80&auto=format&fit=crop";
}

function normalizeHandle(raw: string) {
  return raw.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "") || "customer";
}

function credentialsFromHandle(rawHandle: string, rawPassword: string) {
  const handle = normalizeHandle(rawHandle);
  const email = `${handle}@velmora.com`;

  const base = rawPassword.trim() || handle;
  const normalizedPassword =
    base.length >= 8 ? base : `${base}${"12345678".slice(0, Math.max(0, 8 - base.length))}`;

  return { handle, email, password: normalizedPassword };
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function App() {
  const [token, setToken] = useState<string>(() => localStorage.getItem(TOKEN_KEY) || "");
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [loginMode, setLoginMode] = useState<LoginMode>("CUSTOMER");
  const [loginHandle, setLoginHandle] = useState("customer");
  const [loginPassword, setLoginPassword] = useState("customer123");

  const [page, setPage] = useState<Page>("marketplace");
  const [searchDraft, setSearchDraft] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("featured");

  const [apiProducts, setApiProducts] = useState<UiProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [cartLines, setCartLines] = useState<CartLine[]>([]);
  const [cartSubtotal, setCartSubtotal] = useState(0);

  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod>("UPI");
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [shippingAddress, setShippingAddress] = useState("");

  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [estimatedDeliveryDate, setEstimatedDeliveryDate] = useState<string | null>(null);
  const [orderHistory, setOrderHistory] = useState<OrderHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null);
  const [pendingVendors, setPendingVendors] = useState<PendingVendor[]>([]);
  const [adminOrders, setAdminOrders] = useState<AdminOrder[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminActionLoading, setAdminActionLoading] = useState<string | null>(null);
  const [vendorProfile, setVendorProfile] = useState<VendorProfile | null>(null);
  const [vendorLoading, setVendorLoading] = useState(false);
  const [vendorError, setVendorError] = useState<string | null>(null);
  const [vendorNotice, setVendorNotice] = useState<string | null>(null);
  const [vendorStoreName, setVendorStoreName] = useState("Nova Store");
  const [vendorDescription, setVendorDescription] = useState("Trendy products for everyday shoppers.");
  const [productTitle, setProductTitle] = useState("");
  const [productSlug, setProductSlug] = useState("");
  const [productDescription, setProductDescription] = useState("");
  const [productCategory, setProductCategory] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [productStock, setProductStock] = useState("");
  const [productImageUrl, setProductImageUrl] = useState("");

  const fallback: UiProduct[] = useMemo(
    () =>
      fallbackProducts.map((p) => ({
        id: String(p.id),
        title: p.title,
        category: p.category,
        vendor: p.vendor,
        price: p.price,
        featured: p.featured,
        rating: p.rating,
        image: p.image,
      })),
    []
  );

  const allProducts = apiProducts.length > 0 ? apiProducts : fallback;

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(allProducts.map((p) => p.category)))],
    [allProducts]
  );

  const filteredProducts = useMemo(() => {
    const lowerQuery = query.trim().toLowerCase();
    const min = Number(minPrice || 0);
    const max = Number(maxPrice || Number.MAX_SAFE_INTEGER);

    let output = allProducts.filter((product) => {
      const queryMatch =
        lowerQuery.length === 0 ||
        product.title.toLowerCase().includes(lowerQuery) ||
        product.vendor.toLowerCase().includes(lowerQuery);
      const categoryMatch = category === "All" || product.category === category;
      const priceMatch = product.price >= min && product.price <= max;
      return queryMatch && categoryMatch && priceMatch;
    });

    if (sortBy === "priceLow") output = [...output].sort((a, b) => a.price - b.price);
    else if (sortBy === "priceHigh") output = [...output].sort((a, b) => b.price - a.price);
    else output = [...output].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));

    return output;
  }, [allProducts, query, category, minPrice, maxPrice, sortBy]);

  const wishlistProducts = useMemo(
    () => allProducts.filter((product) => wishlistIds.includes(product.id)),
    [allProducts, wishlistIds]
  );

  const cartCount = useMemo(() => cartLines.reduce((sum, item) => sum + item.quantity, 0), [cartLines]);

  const qrData = useMemo(() => {
    const orderItems = cartLines
      .map(
        ({ product, quantity }) =>
          `${product.title} x${quantity} = $${(product.price * quantity).toFixed(2)}`
      )
      .join(" | ");

    const value = encodeURIComponent(
      `VELMORA|${selectedPayment}|Total:$${cartSubtotal.toFixed(2)}|Buyer:${user?.email || "guest"}|Items:${orderItems}`
    );
    return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${value}`;
  }, [selectedPayment, cartSubtotal, user?.email, cartLines]);

  const fetchProductsForRefresh = async () => {
    setLoading(true);
    setLoadError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/products`);
      if (!response.ok) throw new Error("Failed to load products from backend API");

      const data = (await response.json()) as ApiProduct[];
      const normalized = data.map((item) => ({
        id: item.id,
        title: item.title,
        category: item.category,
        vendor: item.vendor.storeName,
        price: item.price,
        featured: item.isFeatured,
        rating: 4.5,
        image: buildImage(item.imageUrl),
      }));

      setApiProducts(normalized);
    } catch (error) {
      setLoadError("Backend unavailable. Showing local demo products.");
      setApiProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      setLoading(true);
      setLoadError(null);

      try {
        const response = await fetch(`${API_BASE_URL}/products`, {
          signal: controller.signal,
        });

        if (!response.ok) throw new Error("Failed to load products from backend API");

        const data = (await response.json()) as ApiProduct[];
        const normalized = data.map((item) => ({
          id: item.id,
          title: item.title,
          category: item.category,
          vendor: item.vendor.storeName,
          price: item.price,
          featured: item.isFeatured,
          rating: 4.5,
          image: buildImage(item.imageUrl),
        }));

        setApiProducts(normalized);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setLoadError("Backend unavailable. Showing local demo products.");
        setApiProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!token) {
      setUser(null);
      setCartLines([]);
      setCartSubtotal(0);
      setPage("marketplace");
      return;
    }

    const loadUser = async () => {
      try {
        const meResponse = await fetch(`${API_BASE_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!meResponse.ok) throw new Error("Session expired");

        const me = (await meResponse.json()) as User;
        setUser(me);
        setPage(me.role === "ADMIN" ? "admin" : me.role === "VENDOR" ? "vendor" : "marketplace");
      } catch (error) {
        setAuthError(error instanceof Error ? error.message : "Login required");
        handleLogout();
      }
    };

    void loadUser();
  }, [token]);

  useEffect(() => {
    if (!token || !user || user.role !== "CUSTOMER") return;
    void fetchCart();
  }, [token, user]);

  useEffect(() => {
    if (!token || !user || user.role !== "CUSTOMER" || page !== "history") return;
    void fetchOrderHistory();
  }, [token, user, page]);

  useEffect(() => {
    if (!token || !user || user.role !== "ADMIN" || page !== "admin") return;
    void fetchAdminDashboard();
  }, [token, user, page]);

  useEffect(() => {
    if (!token || !user || user.role !== "VENDOR" || page !== "vendor") return;
    void fetchVendorDashboard();
  }, [token, user, page]);

  useEffect(() => {
    if (!token || !user || user.role !== "VENDOR" || page !== "vendor") return;

    const intervalId = window.setInterval(() => {
      void fetchVendorDashboard(true);
    }, 4000);

    return () => window.clearInterval(intervalId);
  }, [token, user, page]);

  const fetchCart = async () => {
    if (!token) return;

    const response = await fetch(`${API_BASE_URL}/cart`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) throw new Error("Unable to load cart");

    const data = (await response.json()) as { items: CartApiItem[]; subtotal: number };
    setCartLines(
      data.items.map((item) => ({
        cartId: item.id,
        quantity: item.quantity,
        product: {
          id: item.product.id,
          title: item.product.title,
          category: "General",
          vendor: item.product.vendor.storeName,
          price: item.product.price,
          featured: false,
          rating: 4.5,
          image: buildImage(item.product.imageUrl),
        },
      }))
    );
    setCartSubtotal(data.subtotal);
  };

  const fetchOrderHistory = async () => {
    if (!token) return;

    setHistoryLoading(true);
    setHistoryError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/orders/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Unable to load order history");

      const data = (await response.json()) as OrderHistoryItem[];
      setOrderHistory(data);
    } catch (error) {
      setHistoryError(error instanceof Error ? error.message : "Unable to load order history");
    } finally {
      setHistoryLoading(false);
    }
  };

  const fetchAdminDashboard = async () => {
    if (!token) return;

    setAdminLoading(true);
    setAdminError(null);

    try {
      const headers = { Authorization: `Bearer ${token}` };

      const [statsResponse, vendorsResponse, ordersResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/admin/stats`, { headers }),
        fetch(`${API_BASE_URL}/admin/vendors/pending`, { headers }),
        fetch(`${API_BASE_URL}/admin/orders`, { headers }),
      ]);

      if (!statsResponse.ok || !vendorsResponse.ok || !ordersResponse.ok) {
        throw new Error("Unable to load admin dashboard");
      }

      setAdminStats((await statsResponse.json()) as AdminStats);
      setPendingVendors((await vendorsResponse.json()) as PendingVendor[]);
      setAdminOrders((await ordersResponse.json()) as AdminOrder[]);
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : "Unable to load admin dashboard");
    } finally {
      setAdminLoading(false);
    }
  };

  const fetchVendorDashboard = async (silent = false) => {
    if (!token) return;

    if (!silent) setVendorLoading(true);
    setVendorError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/vendors/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Unable to load vendor dashboard");

      const data = (await response.json()) as VendorProfile;
      setVendorProfile(data);
      setVendorStoreName(data.storeName);
      setVendorDescription(data.description || "");

      if (data.status === "APPROVED") {
        setVendorNotice("Admin approved your vendor account. You can now add products.");
      } else if (data.status === "REJECTED") {
        setVendorNotice("Admin rejected the approval.");
      } else if (!vendorNotice || vendorNotice.includes("login request") || vendorNotice.includes("approved")) {
        setVendorNotice("Waiting for admin approval.");
      }
    } catch (error) {
      setVendorError(error instanceof Error ? error.message : "Unable to load vendor dashboard");
    } finally {
      if (!silent) setVendorLoading(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    setAuthNotice(null);

    try {
      const { handle, email, password } = credentialsFromHandle(loginHandle, loginPassword);
      setLoginHandle(handle);

      const loginResponse = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          loginMode === "VENDOR"
            ? {
                email,
                password,
                storeName: vendorStoreName.trim(),
                storeSlug: normalizeHandle(vendorStoreName).replace(/[._]/g, "-") || `${handle}-store`,
                description: vendorDescription.trim(),
              }
            : { email, password }
        ),
      });

      const data = (await loginResponse.json()) as AuthResponse;

      if (loginMode === "ADMIN") {
        if (!loginResponse.ok) throw new Error(data.message || "Unable to login as admin.");
        if (!data.token || !data.user) throw new Error("Login failed.");
        if (data.user.role !== "ADMIN") throw new Error("Please use the admin account.");

        localStorage.setItem(TOKEN_KEY, data.token);
        setToken(data.token);
        setUser(data.user);
        setPage("admin");
        return;
      }

      if (loginMode === "VENDOR") {
        if (loginResponse.ok) {
          if (!data.token || !data.user) throw new Error("Login failed.");
          if (data.user.role !== "VENDOR") throw new Error("Please use a vendor account.");

          localStorage.setItem(TOKEN_KEY, data.token);
          setToken(data.token);
          setUser(data.user);
          setVendorNotice(null);
          setPage("vendor");
          return;
        }

        if (loginResponse.status === 403) {
          throw new Error(
            data.message ||
              "Vendor account is waiting for admin approval."
          );
        }

        const storeSlug = normalizeHandle(vendorStoreName).replace(/[._]/g, "-");
        const registerResponse = await fetch(`${API_BASE_URL}/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: handle,
            email,
            password,
            role: "VENDOR",
            storeName: vendorStoreName.trim() || `${handle} Store`,
            storeSlug: storeSlug || `${handle}-store`,
            description: vendorDescription.trim(),
          }),
        });

        const registerData = (await registerResponse.json()) as AuthResponse;
        if (!registerResponse.ok) {
          throw new Error(data.message || registerData.message || "Unable to create vendor account.");
        }

        setAuthNotice(registerData.message || "Vendor account created. Await admin approval.");
        return;
      }

      if (loginResponse.ok) {
        if (!data.token || !data.user) throw new Error("Login failed.");
        if (data.user.role !== "CUSTOMER") throw new Error("Please use a customer account.");

        localStorage.setItem(TOKEN_KEY, data.token);
        setToken(data.token);
        setUser(data.user);
        setPage("marketplace");
        return;
      }

      const registerResponse = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: handle,
          email,
          password,
          role: "CUSTOMER",
        }),
      });

      const registerData = (await registerResponse.json()) as AuthResponse;
      if (!registerResponse.ok) {
        throw new Error(data.message || registerData.message || "Unable to login/register with this handle.");
      }

      if (!registerData.token || !registerData.user) {
        throw new Error(registerData.message || "Customer account created but login failed.");
      }

      localStorage.setItem(TOKEN_KEY, registerData.token);
      setToken(registerData.token);
      setUser(registerData.user);
      setPage("marketplace");
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Login failed.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken("");
    setUser(null);
    setPage("marketplace");
  };

  const handleSearchChange = (value: string) => {
    setSearchDraft(value);
    setQuery(value);
  };

  const applySearch = () => {
    setQuery(searchDraft);
    setPage("marketplace");
  };

  const clearFilters = () => {
    setSearchDraft("");
    setQuery("");
    setCategory("All");
    setMinPrice("");
    setMaxPrice("");
    setSortBy("featured");
  };

  const toggleWishlist = (productId: string) => {
    setWishlistIds((current) =>
      current.includes(productId) ? current.filter((id) => id !== productId) : [...current, productId]
    );
  };

  const addToCart = async (productId: string) => {
    if (!token || !user) {
      setAuthError("Please login first.");
      return;
    }

    await fetch(`${API_BASE_URL}/cart/items`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ productId, quantity: 1 }),
    });

    await fetchCart();
  };

  const changeCartQuantity = async (cartId: string, quantity: number) => {
    if (!token) return;

    if (quantity <= 0) {
      await removeFromCart(cartId);
      return;
    }

    await fetch(`${API_BASE_URL}/cart/items/${cartId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ quantity }),
    });

    await fetchCart();
  };

  const removeFromCart = async (cartId: string) => {
    if (!token) return;

    await fetch(`${API_BASE_URL}/cart/items/${cartId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });

    await fetchCart();
  };

  const handleCheckoutContinue = (e: FormEvent) => {
    e.preventDefault();

    if (!addressLine1 || !city || !stateName || !postalCode) {
      setCheckoutError("Please fill all required address fields.");
      return;
    }

    const composed = `${addressLine1}, ${addressLine2 || ""}, ${city}, ${stateName}, ${postalCode}`
      .replace(/,\s*,/g, ",")
      .trim();

    setShippingAddress(composed);
    setCheckoutError(null);
    setPaymentError(null);
    setPage("payment");
  };

  const handleConfirmPayment = async () => {
    if (!token || !shippingAddress) return;

    setPaymentLoading(true);
    setPaymentError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/orders/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ shippingAddress, shippingAmount: 0 }),
      });

      const data = (await response.json()) as { message?: string; orderId?: string };
      if (!response.ok || !data.orderId) throw new Error(data.message || "Payment failed");

      setLastOrderId(data.orderId);

      const delivery = new Date();
      delivery.setDate(delivery.getDate() + 5);
      setEstimatedDeliveryDate(
        delivery.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
      );

      setAddressLine1("");
      setAddressLine2("");
      setCity("");
      setStateName("");
      setPostalCode("");
      setShippingAddress("");

      setPage("orderSuccess");
      await fetchCart();
      await fetchOrderHistory();
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : "Payment failed");
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleVendorApproval = async (vendorId: string, status: VendorStatus) => {
    if (!token) return;

    setAdminActionLoading(vendorId);

    try {
      const response = await fetch(`${API_BASE_URL}/admin/vendors/${vendorId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) throw new Error("Unable to update vendor status");
      await fetchAdminDashboard();
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : "Unable to update vendor status");
    } finally {
      setAdminActionLoading(null);
    }
  };

  const handleVendorProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;

    setVendorNotice(null);
    setVendorError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/vendors/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          storeName: vendorStoreName,
          description: vendorDescription,
        }),
      });

      if (!response.ok) throw new Error("Unable to update vendor profile");
      setVendorNotice("Vendor profile updated.");
      await fetchVendorDashboard();
    } catch (error) {
      setVendorError(error instanceof Error ? error.message : "Unable to update vendor profile");
    }
  };

  const handleProductTitleChange = (value: string) => {
    setProductTitle(value);
    setProductSlug(normalizeHandle(value).replace(/[._]/g, "-"));
  };

  const handleAddProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;

    setVendorNotice(null);
    setVendorError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: productTitle,
          slug: productSlug,
          description: productDescription,
          category: productCategory,
          price: Number(productPrice),
          stock: Number(productStock),
          imageUrl: productImageUrl || undefined,
        }),
      });

      const data = (await response.json()) as { message?: string };
      if (!response.ok) throw new Error(data.message || "Unable to create product");

      setProductTitle("");
      setProductSlug("");
      setProductDescription("");
      setProductCategory("");
      setProductPrice("");
      setProductStock("");
      setProductImageUrl("");
      setVendorNotice("Product added successfully.");
      await fetchVendorDashboard();
      await fetchProductsForRefresh();
    } catch (error) {
      setVendorError(error instanceof Error ? error.message : "Unable to create product");
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    if (!token) return;

    setAdminActionLoading(orderId);

    try {
      const response = await fetch(`${API_BASE_URL}/orders/${orderId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) throw new Error("Unable to update order status");
      await fetchAdminDashboard();
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : "Unable to update order status");
    } finally {
      setAdminActionLoading(null);
    }
  };

  if (!user) {
    return (
      <div className="page-bg">
        <div className="page-wrap">
          <section className="login-card">
            <div className="login-role-toggle">
              <button
                type="button"
                className={loginMode === "CUSTOMER" ? "active" : ""}
                onClick={() => {
                  setLoginMode("CUSTOMER");
                  setLoginHandle("customer");
                  setLoginPassword("customer123");
                  setAuthError(null);
                  setAuthNotice(null);
                }}
              >
                <FiUser /> Customer
              </button>
              <button
                type="button"
                className={loginMode === "VENDOR" ? "active" : ""}
                onClick={() => {
                  setLoginMode("VENDOR");
                  setLoginHandle("vendornew");
                  setLoginPassword("Vendor@123");
                  setVendorStoreName("Nova Store");
                  setVendorDescription("Trendy products for everyday shoppers.");
                  setAuthError(null);
                  setAuthNotice(null);
                }}
              >
                <FiBriefcase /> Vendor
              </button>
              <button
                type="button"
                className={loginMode === "ADMIN" ? "active" : ""}
                onClick={() => {
                  setLoginMode("ADMIN");
                  setLoginHandle("admin");
                  setLoginPassword("Admin@123");
                  setAuthError(null);
                  setAuthNotice(null);
                }}
              >
                <FiShield /> Admin
              </button>
            </div>
            <h2>
              {loginMode === "ADMIN"
                ? "Admin Control Login"
                : loginMode === "VENDOR"
                  ? "Vendor Login / Signup"
                  : "Customer Login / Signup"}
            </h2>
            <p>
              {loginMode === "ADMIN"
                ? "Login as admin to approve vendors and manage orders."
                : loginMode === "VENDOR"
                  ? "Create a vendor account, wait for admin approval, then add products from your vendor page."
                  : "Type any customer handle. If the account does not exist, it will be created automatically."}
            </p>
            <form onSubmit={handleLogin} className="login-form">
              <label>
                Username
                <div className="handle-input-wrap">
                  <input
                    value={loginHandle}
                    onChange={(e) => setLoginHandle(e.target.value)}
                    placeholder={loginMode === "ADMIN" ? "admin" : loginMode === "VENDOR" ? "vendornew" : "rithika"}
                    required
                  />
                  <span>@velmora.com</span>
                </div>
              </label>
              <label>
                Password
                <input
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  type="password"
                  required
                />
              </label>
              {loginMode === "VENDOR" ? (
                <>
                  <label>
                    Store Name
                    <input value={vendorStoreName} onChange={(e) => setVendorStoreName(e.target.value)} required />
                  </label>
                  <label>
                    Store Description
                    <input value={vendorDescription} onChange={(e) => setVendorDescription(e.target.value)} required />
                  </label>
                </>
              ) : null}
              {authError ? <p className="status error">{authError}</p> : null}
              {authNotice ? <p className="status success">{authNotice}</p> : null}
              <button type="submit" className="btn btn-cart login-btn" disabled={authLoading}>
                <FiLogIn />{" "}
                {authLoading
                  ? "Signing in..."
                  : loginMode === "ADMIN"
                    ? "Login as Admin"
                    : loginMode === "VENDOR"
                      ? "Continue as Vendor"
                      : "Continue"}
              </button>
            </form>
            <small>
              {loginMode === "ADMIN" ? (
                <>
                  Demo admin: <strong>admin@velmora.com</strong> / <strong>Admin@123</strong>
                </>
              ) : loginMode === "VENDOR" ? (
                <>
                  Demo approved vendor: <strong>vendor@velmora.com</strong> / <strong>Vendor@123</strong>
                </>
              ) : (
                <>
                  Example customer: <strong>customer@velmora.com</strong> / <strong>customer123</strong>
                </>
              )}
            </small>
          </section>
        </div>
      </div>
    );
  }

  const isAdmin = user.role === "ADMIN";
  const isCustomer = user.role === "CUSTOMER";
  const isVendor = user.role === "VENDOR";

  return (
    <div className="page-bg">
      <div className="page-wrap">
        <header className="topbar">
          <div className="brand">
            <div className="brand-icon">
              {isAdmin ? <FiShield /> : isVendor ? <FiBriefcase /> : <FiShoppingCart />}
            </div>
            <div>
              <h1>Velmora</h1>
              <p>{isAdmin ? "Admin Control Center" : isVendor ? "Vendor Workspace" : "Premium Multi-Vendor Commerce"}</p>
            </div>
          </div>

          {isCustomer ? (
            <form
              className="searchbox"
              onSubmit={(e) => {
                e.preventDefault();
                applySearch();
              }}
            >
              <FiSearch className="search-icon" />
              <input
                value={searchDraft}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search products, brands..."
              />
              <button type="submit">Search</button>
            </form>
          ) : (
            <div className="admin-banner">
              {isVendor ? <FiBriefcase /> : <FiShield />}
              <span>{isVendor ? "Manage your store details and add approved products." : "Approve vendors and manage orders."}</span>
            </div>
          )}

          <nav className="menu">
            {isCustomer ? (
              <>
                <button type="button" className="menu-link" onClick={() => setPage("wishlist")}>
                  <FiHeart /> Wishlist <span className="badge">{wishlistIds.length}</span>
                </button>
                <button type="button" className="menu-link" onClick={() => setPage("cart")}>
                  <FiShoppingCart /> Cart <span className="badge">{cartCount}</span>
                </button>
                <button type="button" className="menu-link" onClick={() => setPage("marketplace")}>
                  <FiPackage /> Products
                </button>
                <button type="button" className="menu-link" onClick={() => setPage("history")}>
                  <FiPackage /> Orders
                </button>
              </>
            ) : (
              <button type="button" className="menu-link" onClick={() => setPage(isVendor ? "vendor" : "admin")}>
                {isVendor ? <FiBriefcase /> : <FiShield />} Dashboard
              </button>
            )}
            <div className="user-block">
              <small>{isCustomer ? "Hi," : "Role"}</small>
              <span><FiUser /> {isAdmin ? "Admin" : isVendor ? "Vendor" : user.name}</span>
            </div>
            <button className="logout" type="button" onClick={handleLogout}>Logout</button>
          </nav>
        </header>

        <main className="content">
          {isAdmin && page === "admin" ? (
            <section className="admin-shell">
              <section className="hero">
                <h2>Admin Dashboard</h2>
                <p>Approve vendor requests and manage order delivery status.</p>
              </section>

              {adminLoading ? <p className="status">Loading admin dashboard...</p> : null}
              {adminError ? <p className="status error">{adminError}</p> : null}

              {adminStats ? (
                <section className="admin-stats-grid">
                  <article className="admin-stat-card">
                    <FiUsers />
                    <strong>{adminStats.users}</strong>
                    <span>Total Users</span>
                  </article>
                  <article className="admin-stat-card">
                    <FiBriefcase />
                    <strong>{adminStats.pendingVendors}</strong>
                    <span>Pending Vendors</span>
                  </article>
                  <article className="admin-stat-card">
                    <FiTruck />
                    <strong>{adminStats.orders}</strong>
                    <span>Total Orders</span>
                  </article>
                </section>
              ) : null}

              <section className="admin-grid">
                <section className="admin-panel">
                  <div className="panel-head">
                    <h3>Vendor Requests</h3>
                    <span>{pendingVendors.length} pending</span>
                  </div>

                  {pendingVendors.length === 0 ? (
                    <p className="status">No vendor approvals pending.</p>
                  ) : (
                    <div className="approval-list">
                      {pendingVendors.map((vendor) => (
                        <article className="approval-card" key={vendor.id}>
                          <div>
                            <h4>{vendor.storeName}</h4>
                            <p>{vendor.owner.name} · {vendor.owner.email}</p>
                            <small>{vendor.description || "No description provided."}</small>
                          </div>
                          <div className="approval-actions">
                            <button
                              type="button"
                              className="btn btn-approve"
                              disabled={adminActionLoading === vendor.id}
                              onClick={() => void handleVendorApproval(vendor.id, "APPROVED")}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger"
                              disabled={adminActionLoading === vendor.id}
                              onClick={() => void handleVendorApproval(vendor.id, "REJECTED")}
                            >
                              Reject
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              </section>

              <section className="admin-panel admin-orders-panel">
                <div className="panel-head">
                  <h3>Recent Orders</h3>
                  <span>{adminOrders.length} shown</span>
                </div>

                {adminOrders.length === 0 ? (
                  <p className="status">No orders have been placed yet.</p>
                ) : (
                  <div className="admin-orders-list">
                    {adminOrders.map((order) => (
                      <article className="admin-order-card" key={order.id}>
                        <div className="admin-order-top">
                          <div>
                            <h4>Order #{order.id}</h4>
                            <p>{order.user.name} · {order.user.email}</p>
                            <small>{formatDate(order.createdAt)} · {order.shippingAddress}</small>
                          </div>
                          <div className="admin-order-side">
                            <strong>${order.totalAmount.toFixed(2)}</strong>
                            <select
                              value={order.status}
                              onChange={(e) => void handleOrderStatusChange(order.id, e.target.value as OrderStatus)}
                              disabled={adminActionLoading === order.id}
                            >
                              <option value="PENDING">PENDING</option>
                              <option value="PAID">PAID</option>
                              <option value="SHIPPED">SHIPPED</option>
                              <option value="DELIVERED">DELIVERED</option>
                              <option value="CANCELLED">CANCELLED</option>
                            </select>
                          </div>
                        </div>
                        <div className="order-line-summary">
                          {order.items.map((item) => (
                            <p key={item.id}>
                              {item.product.title} x{item.quantity} from {item.vendor.storeName}
                            </p>
                          ))}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </section>
          ) : null}

          {isVendor && page === "vendor" ? (
            <section className="admin-shell">
              <section className="hero">
                <h2>Vendor Dashboard</h2>
                <p>Update your store profile and add product details once admin approves your vendor account.</p>
              </section>

              {vendorLoading ? <p className="status">Loading vendor dashboard...</p> : null}
              {vendorError ? <p className="status error">{vendorError}</p> : null}
              {vendorNotice ? <p className="status success">{vendorNotice}</p> : null}

              {vendorProfile ? (
                <>
                  <section className="admin-stats-grid">
                    <article className="admin-stat-card">
                      <FiBriefcase />
                      <strong>{vendorProfile.status}</strong>
                      <span>Approval Status</span>
                    </article>
                    <article className="admin-stat-card">
                      <FiPackage />
                      <strong>{vendorProfile.products.length}</strong>
                      <span>Products Added</span>
                    </article>
                  </section>

                  <section className="admin-grid">
                    <section className="admin-panel">
                      <div className="panel-head">
                        <h3>Shop Store List</h3>
                        <span>1 store</span>
                      </div>

                      <div className="store-summary-list">
                        <article className="store-summary-card">
                          <h4>Store Name: {vendorProfile.storeName}</h4>
                          <p>Status: {vendorProfile.status}</p>
                          <p>Store Slug: {vendorProfile.slug}</p>
                          <small>{vendorProfile.description || "No store description added yet."}</small>
                        </article>
                      </div>

                      <form className="checkout-form" onSubmit={handleVendorProfileSave}>
                        <label>
                          Store Name
                          <input value={vendorStoreName} onChange={(e) => setVendorStoreName(e.target.value)} required />
                        </label>
                        <label>
                          Store Description
                          <input value={vendorDescription} onChange={(e) => setVendorDescription(e.target.value)} required />
                        </label>
                        <button type="submit" className="btn btn-cart">Save Store Details</button>
                        <button type="button" className="btn btn-wish" onClick={() => void fetchVendorDashboard()}>
                          Refresh Approval Status
                        </button>
                      </form>
                    </section>

                    <section className="admin-panel">
                      <div className="panel-head">
                        <h3>Add Product</h3>
                        <span>{vendorProfile.status}</span>
                      </div>

                      {vendorProfile.status !== "APPROVED" ? (
                        <div className="vendor-gate-card">
                          <p className="status">
                            {vendorProfile.status === "REJECTED"
                              ? "Admin rejected the approval."
                              : "Admin approval is required before you can add products."}
                          </p>
                          <p className="status">Ask the admin to approve or reject your request from the admin page.</p>
                        </div>
                      ) : (
                        <form className="checkout-form" onSubmit={handleAddProduct}>
                          <label>
                            Product Title
                            <input value={productTitle} onChange={(e) => handleProductTitleChange(e.target.value)} required />
                          </label>
                          <label>
                            Product Slug
                            <input value={productSlug} onChange={(e) => setProductSlug(e.target.value)} required />
                          </label>
                          <label>
                            Description
                            <input value={productDescription} onChange={(e) => setProductDescription(e.target.value)} required />
                          </label>
                          <label>
                            Category
                            <input value={productCategory} onChange={(e) => setProductCategory(e.target.value)} required />
                          </label>
                          <label>
                            Price
                            <input type="number" value={productPrice} onChange={(e) => setProductPrice(e.target.value)} required />
                          </label>
                          <label>
                            Stock
                            <input type="number" value={productStock} onChange={(e) => setProductStock(e.target.value)} required />
                          </label>
                          <label>
                            Image URL
                            <input value={productImageUrl} onChange={(e) => setProductImageUrl(e.target.value)} />
                          </label>
                          <button type="submit" className="btn btn-cart">Add Product</button>
                        </form>
                      )}
                    </section>
                  </section>

                  <section className="admin-panel admin-orders-panel">
                    <div className="panel-head">
                      <h3>Your Products</h3>
                      <span>{vendorProfile.products.length} total</span>
                    </div>

                    {vendorProfile.status !== "APPROVED" ? (
                      <p className="status">
                        {vendorProfile.status === "REJECTED"
                          ? "Products cannot be managed because admin rejected the approval."
                          : "Products will appear here after admin approves the vendor and products are added."}
                      </p>
                    ) : vendorProfile.products.length === 0 ? (
                      <p className="status">No products added yet.</p>
                    ) : (
                      <div className="admin-orders-list">
                        {vendorProfile.products.map((product) => (
                          <article className="admin-order-card" key={product.id}>
                            <div className="admin-order-top">
                              <div>
                                <h4>{product.title}</h4>
                                <p>{product.category}</p>
                                <small>Created on {formatDate(product.createdAt)}</small>
                              </div>
                              <div className="admin-order-side">
                                <strong>${product.price.toFixed(2)}</strong>
                                <span>{product.stock} in stock</span>
                              </div>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                </>
              ) : null}
            </section>
          ) : null}

          {isCustomer && page === "marketplace" ? (
            <>
              <section className="hero">
                <h2>Marketplace</h2>
              </section>

              {loading ? <p className="status">Loading products...</p> : null}
              {loadError ? <p className="status error">{loadError}</p> : null}

              <section className="main-grid">
                <aside className="filters">
                  <div className="filters-head">
                    <h3>Filters</h3>
                    <button type="button" onClick={clearFilters}>Clear</button>
                  </div>

                  <label>
                    Search
                    <input
                      value={searchDraft}
                      onChange={(e) => handleSearchChange(e.target.value)}
                      placeholder="Search products"
                    />
                  </label>

                  <label>
                    Category
                    <select value={category} onChange={(e) => setCategory(e.target.value)}>
                      {categories.map((item) => (
                        <option value={item} key={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="price-row">
                    <label>
                      Price range
                      <input
                        type="number"
                        value={minPrice}
                        onChange={(e) => setMinPrice(e.target.value)}
                        placeholder="Min"
                      />
                    </label>
                    <label className="price-max">
                      <span className="hide-label">Max</span>
                      <input
                        type="number"
                        value={maxPrice}
                        onChange={(e) => setMaxPrice(e.target.value)}
                        placeholder="Max"
                      />
                    </label>
                  </div>

                  <label>
                    Sort by
                    <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                      <option value="featured">Featured</option>
                      <option value="priceLow">Price: Low to High</option>
                      <option value="priceHigh">Price: High to Low</option>
                    </select>
                  </label>
                </aside>

                <section className="results">
                  <div className="results-top">
                    <span className="chip">
                      <FiTag /> {category === "All" ? "All categories" : category}
                    </span>
                  </div>

                  <div className="cards">
                    {filteredProducts.map((product) => {
                      const inWishlist = wishlistIds.includes(product.id);

                      return (
                        <article className="card" key={product.id}>
                          <div className="image-wrap" style={{ backgroundImage: `url(${product.image})` }}>
                            {product.featured ? (
                              <span className="featured">
                                <FiStar /> Featured
                              </span>
                            ) : null}
                          </div>

                          <h4>{product.title}</h4>
                          <p className="meta">{product.category}</p>
                          <p className="vendor">
                            <FiBriefcase /> {product.vendor}
                          </p>
                          <div className="card-foot">
                            <strong>${product.price}</strong>
                            <span>{product.rating.toFixed(1)} rating</span>
                          </div>
                          <div className="card-actions">
                            <button type="button" className="btn btn-cart" onClick={() => void addToCart(product.id)}>
                              <FiShoppingCart /> Add to Cart
                            </button>
                            <button
                              type="button"
                              className={`btn btn-wish ${inWishlist ? "active" : ""}`}
                              onClick={() => toggleWishlist(product.id)}
                            >
                              <FiHeart /> {inWishlist ? "Wishlisted" : "Wishlist"}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              </section>
            </>
          ) : null}

          {isCustomer && page === "wishlist" ? (
            <section className="list-page">
              <div className="list-head">
                <h2>Wishlist</h2>
                <button type="button" className="back-btn" onClick={() => setPage("marketplace")}>
                  <FiArrowLeft /> Back to Products
                </button>
              </div>

              {wishlistProducts.length === 0 ? (
                <p className="status">No items in wishlist yet.</p>
              ) : (
                <div className="line-items">
                  {wishlistProducts.map((item) => (
                    <article key={item.id} className="line-item">
                      <img src={item.image} alt={item.title} />
                      <div className="line-info">
                        <h4>{item.title}</h4>
                        <p>{item.category} · {item.vendor}</p>
                        <strong>${item.price}</strong>
                      </div>
                      <div className="line-actions">
                        <button type="button" className="btn btn-cart" onClick={() => void addToCart(item.id)}>
                          <FiShoppingCart /> Add to Cart
                        </button>
                        <button type="button" className="btn btn-danger" onClick={() => toggleWishlist(item.id)}>
                          <FiX /> Remove
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          ) : null}

          {isCustomer && page === "cart" ? (
            <section className="list-page">
              <div className="list-head">
                <h2>Cart</h2>
                <button type="button" className="back-btn" onClick={() => setPage("marketplace")}>
                  <FiArrowLeft /> Back to Products
                </button>
              </div>

              {cartLines.length === 0 ? (
                <p className="status">Your cart is empty.</p>
              ) : (
                <>
                  <div className="line-items">
                    {cartLines.map(({ cartId, product, quantity }) => (
                      <article key={cartId} className="line-item">
                        <img src={product.image} alt={product.title} />
                        <div className="line-info">
                          <h4>{product.title}</h4>
                          <p>{product.vendor}</p>
                          <strong>${product.price}</strong>
                        </div>
                        <div className="line-actions">
                          <div className="qty-box">
                            <button type="button" onClick={() => void changeCartQuantity(cartId, quantity - 1)}>
                              <FiMinus />
                            </button>
                            <span>{quantity}</span>
                            <button type="button" onClick={() => void changeCartQuantity(cartId, quantity + 1)}>
                              <FiPlus />
                            </button>
                          </div>
                          <button type="button" className="btn btn-danger" onClick={() => void removeFromCart(cartId)}>
                            <FiTrash2 /> Remove
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>

                  <div className="cart-total">
                    <h3>Total: ${cartSubtotal.toFixed(2)}</h3>
                    <button type="button" className="btn btn-cart" onClick={() => setPage("checkout")}>
                      Proceed to Checkout
                    </button>
                  </div>
                </>
              )}
            </section>
          ) : null}

          {isCustomer && page === "checkout" ? (
            <section className="list-page">
              <div className="list-head">
                <h2>Checkout Address</h2>
                <button type="button" className="back-btn" onClick={() => setPage("cart")}>
                  <FiArrowLeft /> Back to Cart
                </button>
              </div>

              <form className="checkout-form" onSubmit={handleCheckoutContinue}>
                <label>
                  <FiMapPin /> Address Line 1
                  <input value={addressLine1} onChange={(e) => setAddressLine1(e.target.value)} required />
                </label>
                <label>
                  Address Line 2
                  <input value={addressLine2} onChange={(e) => setAddressLine2(e.target.value)} />
                </label>
                <label>
                  City
                  <input value={city} onChange={(e) => setCity(e.target.value)} required />
                </label>
                <label>
                  State
                  <input value={stateName} onChange={(e) => setStateName(e.target.value)} required />
                </label>
                <label>
                  Postal Code
                  <input value={postalCode} onChange={(e) => setPostalCode(e.target.value)} required />
                </label>

                {checkoutError ? <p className="status error">{checkoutError}</p> : null}

                <div className="cart-total">
                  <h3>Payable: ${cartSubtotal.toFixed(2)}</h3>
                  <button type="submit" className="btn btn-cart">Continue to Payment</button>
                </div>
              </form>
            </section>
          ) : null}

          {isCustomer && page === "payment" ? (
            <section className="list-page">
              <div className="list-head">
                <h2>Payment Gateway</h2>
                <button type="button" className="back-btn" onClick={() => setPage("checkout")}>
                  <FiArrowLeft /> Back to Address
                </button>
              </div>

              <div className="payment-grid">
                <div className="payment-methods">
                  <h3>Select Payment Method</h3>
                  <label className="method-option">
                    <input
                      type="radio"
                      checked={selectedPayment === "UPI"}
                      onChange={() => setSelectedPayment("UPI")}
                    />
                    UPI Payment
                  </label>
                  <label className="method-option">
                    <input
                      type="radio"
                      checked={selectedPayment === "Wallet"}
                      onChange={() => setSelectedPayment("Wallet")}
                    />
                    Wallet
                  </label>
                  <label className="method-option">
                    <input
                      type="radio"
                      checked={selectedPayment === "NetBanking"}
                      onChange={() => setSelectedPayment("NetBanking")}
                    />
                    Net Banking
                  </label>

                  <p className="status">Amount to pay: ${cartSubtotal.toFixed(2)}</p>
                  <p className="status">Shipping address: {shippingAddress}</p>
                </div>

                <div className="qr-box">
                  <h3>Scan QR to Pay</h3>
                  <img src={qrData} alt="Payment QR Code" className="qr-image" />
                  <p className="status">Method: {selectedPayment}</p>
                  <div className="qr-order-lines">
                    {cartLines.map(({ cartId, product, quantity }) => (
                      <p key={cartId}>
                        {product.title} x{quantity} - ${(product.price * quantity).toFixed(2)}
                      </p>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn btn-cart"
                    onClick={() => void handleConfirmPayment()}
                    disabled={paymentLoading}
                  >
                    {paymentLoading ? "Verifying payment..." : "I Have Scanned and Paid"}
                  </button>
                  {paymentError ? <p className="status error">{paymentError}</p> : null}
                </div>
              </div>
            </section>
          ) : null}

          {isCustomer && page === "orderSuccess" ? (
            <section className="list-page success-box">
              <FiCheckCircle size={56} />
              <h2>Payment Successful. Order Placed</h2>
              <p>Your order has been confirmed and will be processed shortly.</p>
              {lastOrderId ? <p><strong>Order ID:</strong> {lastOrderId}</p> : null}
              {estimatedDeliveryDate ? <p><strong>Estimated Delivery:</strong> {estimatedDeliveryDate}</p> : null}
              <button type="button" className="btn btn-cart" onClick={() => setPage("marketplace")}>
                Continue Shopping
              </button>
              <button type="button" className="btn btn-wish" onClick={() => setPage("history")}>
                View Order History
              </button>
            </section>
          ) : null}

          {isCustomer && page === "history" ? (
            <section className="list-page">
              <div className="list-head">
                <h2>Order History</h2>
                <button type="button" className="back-btn" onClick={() => setPage("marketplace")}>
                  <FiArrowLeft /> Back to Products
                </button>
              </div>

              {historyLoading ? <p className="status">Loading order history...</p> : null}
              {historyError ? <p className="status error">{historyError}</p> : null}

              {!historyLoading && !historyError && orderHistory.length === 0 ? (
                <p className="status">No orders yet. Place an order to see it here.</p>
              ) : null}

              {!historyLoading && !historyError && orderHistory.length > 0 ? (
                <div className="line-items">
                  {orderHistory.map((order) => (
                    <article key={order.id} className="line-item order-history-item">
                      <div className="line-info">
                        <h4>Order #{order.id}</h4>
                        <p>Status: {order.status}</p>
                        <p>Items: {order.items.length}</p>
                        <p>Address: {order.shippingAddress}</p>
                        <p>
                          Date:{" "}
                          {new Date(order.createdAt).toLocaleDateString(undefined, {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </p>
                        <strong>Total: ${order.totalAmount.toFixed(2)}</strong>
                      </div>
                    </article>
                  ))}
                </div>
              ) : null}
            </section>
          ) : null}
        </main>
      </div>
    </div>
  );
}
