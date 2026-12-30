import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Search,
  ShoppingBag,
  Heart,
  Menu,
  X,
  Plus,
  Minus,
  ArrowRight,
  SlidersHorizontal,
  Check,
  ArrowUpRight,
  Truck,
  ShieldCheck,
  RefreshCw,
  LogOut,
  Package,
  LayoutDashboard,
  ClipboardList,
  LoaderCircle
} from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import "./styles.css";

// ============================================================
// NEXORA — SUPABASE CONFIGURATION
// ============================================================

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const supabase =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey)
    : null;

// Replace these placeholders with your verified bank details before launch.
const BANK_DETAILS = {
  bankName: "ADD YOUR BANK NAME",
  accountTitle: "ADD ACCOUNT HOLDER NAME",
  accountNumber: "ADD ACCOUNT NUMBER",
  iban: "ADD IBAN",
  instructions: "Transfer the exact order amount and use your order number as the payment reference."
};

const cash = value =>
  "Rs. " + Number(value || 0).toLocaleString("en-PK");

const loadLocal = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};


// ============================================================
// APPLICATION
// ============================================================

function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState(() => loadLocal("nx_cart", []));
  const [saved, setSaved] = useState(() => loadLocal("nx_saved", []));

  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("featured");

  const [page, setPage] = useState("home");
  const [product, setProduct] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState("");

  const [search, setSearch] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [mobile, setMobile] = useState(false);

  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  // Checkout
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutForm, setCheckoutForm] = useState({
    customer_name: "",
    customer_email: "",
    customer_phone: "",
    shipping_address: "",
    shipping_city: "",
    postal_code: "",
    payment_method: "COD"
  });

  // Admin
  const [session, setSession] = useState(null);
  const [adminMode, setAdminMode] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminTab, setAdminTab] = useState("overview");
  const [orders, setOrders] = useState([]);
  const [adminVariants, setAdminVariants] = useState([]);
  const [adminError, setAdminError] = useState("");

  // Product form
  const [newProduct, setNewProduct] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
    image_url: "",
    size: "",
    color: "",
    stock_quantity: "0"
  });

  const [stockInputs, setStockInputs] = useState({});

  const [notice, setNotice] = useState("");

  // ==========================================================
  // NOTIFICATIONS
  // ==========================================================

  const say = message => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  };

  const go = destination => {
    setPage(destination);
    setMobile(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const shop = () => {
    go("home");
    window.setTimeout(() => {
      document.getElementById("shop")?.scrollIntoView({
        behavior: "smooth"
      });
    }, 100);
  };

  // ==========================================================
  // LOAD PRODUCTS FROM SUPABASE
  // ==========================================================

  const loadProducts = async () => {
    if (!supabase) {
      setError("Supabase configuration is missing. Check your .env file.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    const { data, error: productError } = await supabase
      .from("products")
      .select(`
        id,
        name,
        description,
        price,
        image_url,
        is_active,
        category_id,
        categories (
          id,
          name
        )
      `)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (productError) {
      setError(productError.message);
      setLoading(false);
      return;
    }

    const { data: variantData, error: variantError } =
      await supabase
        .from("product_variants")
        .select("id, product_id, size, color, stock_quantity");

    if (variantError) {
      setError(variantError.message);
      setLoading(false);
      return;
    }

    const formatted = (data || []).map(item => {
      const variants = (variantData || []).filter(
        variant => variant.product_id === item.id
      );

      return {
        id: item.id,
        name: item.name,
        desc: item.description || "",
        price: Number(item.price),
        image: item.image_url || "",
        category: item.categories?.name || "Other",
        category_id: item.category_id,
        variants,
        color: variants[0]?.color || "",
        type: item.categories?.name || "Collection",
        tag: ""
      };
    });

    setProducts(formatted);
    setLoading(false);
  };

  const loadCategories = async () => {
    if (!supabase) return;

    const { data, error } = await supabase
      .from("categories")
      .select("id, name, slug")
      .order("name");

    if (!error) setCategories(data || []);
  };

  useEffect(() => {
    loadProducts();
    loadCategories();

    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => subscription.unsubscribe();
  }, []);
    

  // ==========================================================
  // LOCAL CART AND WISHLIST
  // ==========================================================

  useEffect(() => {
    localStorage.setItem("nx_cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem("nx_saved", JSON.stringify(saved));
  }, [saved]);

  const count = cart.reduce((sum, item) => sum + item.qty, 0);

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );

  const visible = useMemo(() => {
    let result = products.filter(item => {
      const matchesCategory =
        category === "All" || item.category === category;

      const searchable =
        `${item.name} ${item.color} ${item.type}`.toLowerCase();

      return (
        matchesCategory &&
        searchable.includes(query.toLowerCase())
      );
    });

    if (sort === "low") {
      result = [...result].sort((a, b) => a.price - b.price);
    }

    if (sort === "high") {
      result = [...result].sort((a, b) => b.price - a.price);
    }

    return result;
  }, [products, category, query, sort]);

  const add = (item, variantId = selectedVariant) => {
    const variant = item.variants?.find(
      v => v.id === variantId
    ) || item.variants?.[0];

    if (!variant) {
      say("This product has no available variant.");
      return;
    }

    const availableStock = Math.max(0, Number(variant.stock_quantity || 0));
    if (availableStock <= 0) {
      say("Sorry, this item is sold out.");
      return;
    }
    const alreadyInCart = cart.find(entry => entry.variant_id === variant.id);
    if (alreadyInCart && alreadyInCart.qty >= availableStock) {
      say(`Only ${availableStock} unit(s) are available for this item.`);
      return;
    }

    setCart(current => {
      const existing = current.find(
        entry => entry.variant_id === variant.id
      );

      if (existing) {
        return current.map(entry =>
          entry.variant_id === variant.id
            ? { ...entry, qty: entry.qty + 1 }
            : entry
        );
      }

      return [
        ...current,
        {
          id: item.id,
          variant_id: variant.id,
          name: item.name,
          price: item.price,
          image: item.image,
          color: variant.color || "",
          size: variant.size || "",
          stock_quantity: availableStock,
          qty: 1
        }
      ];
    });

    say("Added to your bag");
  };

  const changeQuantity = (variantId, amount) => {
    const currentItem = cart.find(item => item.variant_id === variantId);
    if (!currentItem) return;
    const nextQuantity = currentItem.qty + amount;
    if (amount > 0 && nextQuantity > Number(currentItem.stock_quantity || 0)) {
      const available = Number(currentItem.stock_quantity || 0);
      say(available <= 0
        ? "Sorry, this item is sold out."
        : `Only ${available} unit(s) are available. Please reduce the quantity.`);
      return;
    }
    setCart(current =>
      current
        .map(item =>
          item.variant_id === variantId
            ? { ...item, qty: item.qty + amount }
            : item
        )
        .filter(item => item.qty > 0)
    );
  };

  const toggleSaved = id => {
    setSaved(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id]
    );
  };

  const openProduct = item => {
    setProduct(item);
    setSelectedVariant(item.variants?.[0]?.id || "");
    go("product");
  };

  // ==========================================================
  // CUSTOMER CHECKOUT
  // ==========================================================

  const updateCheckout = event => {
    const { name, value } = event.target;

    setCheckoutForm(current => ({
      ...current,
      [name]: value
    }));
  };

  const startCheckout = () => {
    if (!cart.length) {
      say("Your bag is empty.");
      return;
    }

    setDrawer(false);
    setCheckoutOpen(true);
  };

  const placeOrder = async event => {
    event.preventDefault();

    if (!supabase) {
      say("Supabase is not configured.");
      return;
    }

    if (!cart.length) {
      say("Your bag is empty.");
      return;
    }

    setCheckoutLoading(true);

    try {
      const variantIds = cart.map(item => item.variant_id);
      const { data: latestVariants, error: stockError } = await supabase
        .from("product_variants")
        .select("id, stock_quantity")
        .in("id", variantIds);
      if (stockError) throw stockError;

      const stockById = new Map(
        (latestVariants || []).map(variant => [
          variant.id, Number(variant.stock_quantity || 0)
        ])
      );
      const unavailableItem = cart.find(item =>
        (stockById.get(item.variant_id) ?? 0) < item.qty
      );
      if (unavailableItem) {
        const latestStock = stockById.get(unavailableItem.variant_id) ?? 0;
        throw new Error(latestStock <= 0
          ? `${unavailableItem.name} is now sold out. Please remove it from your bag.`
          : `Only ${latestStock} unit(s) of ${unavailableItem.name} are currently available. Please update your bag.`);
      }

      const items = cart.map(item => ({
        variant_id: item.variant_id,
        quantity: item.qty
      }));

      const { data, error } = await supabase.functions.invoke(
        "create-order",
        {
          body: {
            ...checkoutForm,
            items
          }
        }
      );

      if (error) throw error;

      if (!data?.success || !data?.order?.order_number) {
        throw new Error(data?.error || "Order could not be placed.");
      }

      const orderNumber = data.order.order_number;

      setCart([]);
      setCheckoutOpen(false);
      setDrawer(false);

      setCheckoutForm({
        customer_name: "",
        customer_email: "",
                customer_phone: "",
        shipping_address: "",
        shipping_city: "",
        postal_code: "",
        payment_method: "COD"
      });

      setNotice(
        `Thank you! Your order ${orderNumber} has been received.`
      );

      go("home");
    } catch (err) {
      say(err.message || "Unable to place your order.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  // ==========================================================
  // ADMIN AUTHENTICATION
  // ==========================================================

  const adminLogin = async event => {
    event.preventDefault();

    if (!supabase) return;

    setAdminLoading(true);
    setAdminError("");

    const { data, error } = await supabase.auth.signInWithPassword({
      email: adminEmail.trim(),
      password: adminPassword
    });

    if (error) {
      setAdminError(error.message);
      setAdminLoading(false);
      return;
    }

    setSession(data.session);
    setAdminPassword("");
    setAdminMode(true);
    setAdminTab("overview");

    await loadAdminData();

    setAdminLoading(false);
  };

  const adminLogout = async () => {
    await supabase.auth.signOut();

    setSession(null);
    setAdminMode(false);
    setOrders([]);
    setAdminVariants([]);

    go("home");
    say("Admin logged out.");
  };

  // ==========================================================
  // ADMIN DATA
  // ==========================================================

  const loadAdminData = async () => {
    if (!supabase) return;

    setAdminError("");

    const [orderResult, variantResult] = await Promise.all([
      supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false }),

      supabase
        .from("product_variants")
        .select(`
          id,
          product_id,
          size,
          color,
          sku,
          stock_quantity,
          products (
            name
          )
        `)
    ]);

    if (orderResult.error) {
      setAdminError(orderResult.error.message);
      return;
    }

    if (variantResult.error) {
      setAdminError(variantResult.error.message);
      return;
    }

    setOrders(orderResult.data || []);
    setAdminVariants(variantResult.data || []);
  };

  const updateOrderStatus = async (orderId, status) => {
    const { error } = await supabase
      .from("orders")
      .update({ order_status: status })
      .eq("id", orderId);

    if (error) {
      say(error.message);
      return;
    }

    say("Order status updated.");
    loadAdminData();
  };

  const updatePaymentStatus = async (orderId, status) => {
    const { error } = await supabase
      .from("orders")
      .update({ payment_status: status })
      .eq("id", orderId);

    if (error) {
      say(error.message);
      return;
    }

    say("Payment status updated.");
    loadAdminData();
  };

  // ==========================================================
  // ADD PRODUCTS
  // ==========================================================

  const addProduct = async event => {
    event.preventDefault();

    if (!newProduct.category) {
      say("Please select a category.");
      return;
    }

    const price = Number(newProduct.price);
    const stock = Number(newProduct.stock_quantity);

    if (
      !newProduct.name.trim() ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      say("Please enter valid product information.");
      return;
    }

    const { data: created, error } = await supabase
      .from("products")
      .insert({
        name: newProduct.name.trim(),
        description: newProduct.description.trim(),
        price,
        image_url: newProduct.image_url.trim() || null,
        category_id: Number(newProduct.category),
        is_active: true
      })
      .select()
      .single();

    if (error) {
      say(error.message);
      return;
    }

    const { error: variantError } = await supabase
      .from("product_variants")
      .insert({
        product_id: created.id,
        size: newProduct.size.trim() || null,
        color: newProduct.color.trim() || null,
        stock_quantity: stock
      });

    if (variantError) {
      say(
        "Product saved, but its inventory variant could not be created: " +
        variantError.message
      );
      return;
    }

    setNewProduct({
      name: "",
      description: "",
      price: "",
      category: "",
      image_url: "",
      size: "",
      color: "",
      stock_quantity: "0"
    });

    say("Product added successfully.");
    await loadProducts();
    await loadAdminData();
  };

  // ==========================================================
  // INVENTORY
  // ==========================================================

  const addStock = async variant => {
    const amount = Number(stockInputs[variant.id]);

    if (!Number.isInteger(amount) || amount <= 0) {
      say("Enter a valid stock quantity.");
      return;
    }

    const { error } = await supabase
      .from("product_variants")
      .update({
        stock_quantity: variant.stock_quantity + amount
      })
      .eq("id", variant.id);

    if (error) {
      say(error.message);
      return;
    }

    setStockInputs(current => ({      ...current,
      [variant.id]: ""
    }));

    say("Inventory updated.");
    loadAdminData();
  };

  // ==========================================================
  // NEWSLETTER
  // ==========================================================

  const subscribe = event => {
    event.preventDefault();

    if (!email.trim()) return;

    setSubscribed(true);
    setEmail("");
  };
 
  // ==========================================================
  // ADMIN LOGIN PAGE
  // ==========================================================

  if (page === "admin" && !session) {
    return (
      <div className="app">
        <header className="header">
          <a className="logo" onClick={() => go("home")}>
            NEXORA<span>®</span>
          </a>
          <button className="icon" onClick={() => go("home")}>
            <X />
          </button>
        </header>

        <section className="section page adminLogin">
          <p className="eyebrow">NEXORA MANAGEMENT</p>
          <h1>Admin login</h1>
          <p>Sign in with your authorised administrator account.</p>

          <form onSubmit={adminLogin} className="adminForm">
            <label>Email address</label>
            <input
              type="email"
              value={adminEmail}
              onChange={e => setAdminEmail(e.target.value)}
              required
            />

            <label>Password</label>
            <input
              type="password"
              value={adminPassword}
              onChange={e => setAdminPassword(e.target.value)}
              required
            />

            {adminError && (
              <p className="formError">{adminError}</p>
            )}

            <button
              className="darkBtn"
              type="submit"
              disabled={adminLoading}
            >
              {adminLoading ? "Signing in..." : "Sign in"}
              <ArrowRight />
            </button>
          </form>
        </section>
      </div>
    );
  }

  // ==========================================================
  // ADMIN DASHBOARD
  // ==========================================================

  if (page === "admin" && session) {
    return (
      <div className="app adminApp">
        <header className="header">
          <a className="logo" onClick={() => go("home")}>
            NEXORA<span>®</span>
          </a>

          <div className="headRight">
            <button className="icon" onClick={() => go("home")}>
              <X />
            </button>

            <button className="icon" onClick={adminLogout}>
              <LogOut />
            </button>
          </div>
        </header>

        <section className="section adminDashboard">
          <div className="adminHeading">
            <div>
              <p className="eyebrow">NEXORA MANAGEMENT</p>
              <h1>Admin dashboard</h1>
              <p>Manage your store, inventory and customer orders.</p>
            </div>

            <button className="outlineBtn" onClick={loadAdminData}>
              <RefreshCw /> Refresh data
            </button>
          </div>

          <div className="adminTabs">
            <button
              className={adminTab === "overview" ? "active" : ""}
              onClick={() => setAdminTab("overview")}
            >
              <LayoutDashboard /> Overview
            </button>

            <button
              className={adminTab === "products" ? "active" : ""}
              onClick={() => setAdminTab("products")}
            >
              <Package /> Products
            </button>

            <button
              className={adminTab === "inventory" ? "active" : ""}
              onClick={() => setAdminTab("inventory")}
            >
              <ClipboardList /> Inventory
            </button>

            <button
              className={adminTab === "orders" ? "active" : ""}
              onClick={() => setAdminTab("orders")}
            >
              <ShoppingBag /> Orders
            </button>
          </div>

          {adminError && (
            <p className="formError">{adminError}</p>
          )}

          {adminTab === "overview" && (
            <>
              <div className="adminStats">
                <div>
                  <span>Total products</span>
                  <strong>{products.length}</strong>
                </div>

                <div>
                  <span>Total orders</span>
                  <strong>{orders.length}</strong>
                </div>

                <div>
                  <span>Inventory units</span>
                  <strong>
                    {adminVariants.reduce(
                      (sum, item) => sum + item.stock_quantity,
                      0
                    )}
                  </strong>
                </div>

                <div>
                  <span>Pending orders</span>
                  <strong>
                    {orders.filter(
                      item => item.order_status === "Received"
                    ).length}
                  </strong>
                </div>
              </div>

              <h2>Recent orders</h2>

              <div className="adminTableWrap">
                <table className="adminTable">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Total</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {orders.slice(0, 5).map(order => (
                      <tr key={order.id}>
                        <td>{order.order_number}</td>
                        <td>{order.customer_name}</td>
                        <td>{cash(order.total_amount)}</td>
                        <td>{order.order_status}</td>
                      </tr>
                    ))}

                    {!orders.length && (
                      <tr>
                        <td colSpan="4">No orders yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {adminTab === "products" && (
            <>
              <h2>Add a new product</h2>

              <form className="adminForm" onSubmit={addProduct}>
                <label>Product name</label>
                <input
                  required
                  value={newProduct.name}
                  onChange={e => setNewProduct({
                    ...newProduct,
                    name: e.target.value
                  })}
                />

                <label>Description</label>
                <textarea
                  value={newProduct.description}
                  onChange={e => setNewProduct({
                    ...newProduct,
                    description: e.target.value
                  })}
                />

                <label>Price (PKR)</label>
                <input                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={newProduct.price}
                  onChange={e => setNewProduct({
                    ...newProduct,
                    price: e.target.value
                  })}
                />

                <label>Category</label>
                <select
                  required
                  value={newProduct.category}
                  onChange={e => setNewProduct({
                    ...newProduct,
                    category: e.target.value
                  })}
                >
                  <option value="">Select category</option>
                  {categories.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>

                <label>Product image URL</label>
                <input
                  type="url"
                  value={newProduct.image_url}
                  onChange={e => setNewProduct({
                    ...newProduct,
                    image_url: e.target.value
                  })}
                />

                <label>Size (optional)</label>
                <input
                  value={newProduct.size}
                  onChange={e => setNewProduct({
                    ...newProduct,
                    size: e.target.value
                  })}
                />

                <label>Colour (optional)</label>
                <input
                  value={newProduct.color}
                  onChange={e => setNewProduct({
                    ...newProduct,
                    color: e.target.value
                  })}
                />

                <label>Initial stock quantity</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={newProduct.stock_quantity}
                  onChange={e => setNewProduct({
                    ...newProduct,
                    stock_quantity: e.target.value
                  })}
                />

                <button className="darkBtn" type="submit">
                  Add product <Plus />
                </button>
              </form>
            </>
          )}

          {adminTab === "inventory" && (
            <>
              <h2>Inventory management</h2>

              <div className="adminTableWrap">
                <table className="adminTable">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Size / Colour</th>
                      <th>Remaining</th>
                      <th>Add stock</th>
                    </tr>
                  </thead>

                  <tbody>
                    {adminVariants.map(variant => (
                      <tr key={variant.id}>
                        <td>{variant.products?.name || "Product"}</td>

                        <td>
                          {[variant.size, variant.color]
                            .filter(Boolean)
                            .join(" / ") || "Standard"}
                        </td>

                        <td>{variant.stock_quantity}</td>

                        <td>
                          <input
                            type="number"
                            min="1"
                            placeholder="Quantity"
                            value={stockInputs[variant.id] || ""}
                            onChange={e => setStockInputs(current => ({
                              ...current,
                              [variant.id]: e.target.value
                            }))}
                          />

                          <button
                            className="smallAdminButton"
                            onClick={() => addStock(variant)}
                          >
                            Add
                          </button>
                        </td>
                      </tr>
                    ))}

                    {!adminVariants.length && (
                      <tr>
                        <td colSpan="4">
                          No inventory records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {adminTab === "orders" && (
            <>
              <h2>Customer orders</h2>

              <div className="adminTableWrap">
                <table className="adminTable">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Contact</th>
                      <th>Total</th>
                      <th>Payment</th>
                      <th>Order status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {orders.map(order => (
                      <tr key={order.id}>
                        <td>{order.order_number}</td>
                        <td>{order.customer_name}</td>
                        <td>
                          {order.customer_phone}
                          <br />
                          {order.customer_email}
                        </td>
                        <td>{cash(order.total_amount)}</td>
                        <td>
                          {order.payment_method}
                          <br />
                          <select
                            value={order.payment_status}
                            onChange={e => updatePaymentStatus(
                              order.id,
                              e.target.value
                            )}
                          >
                            <option>Pending</option>
                            <option>Paid</option>
                            <option>Failed</option>
                          </select>
                        </td>
                        <td>
                          <select
                            value={order.order_status}
                            onChange={e => updateOrderStatus(
                              order.id,
                              e.target.value
                            )}
                          >
                            <option>Received</option>
                            <option>Processing</option>
                            <option>Shipped</option>
                            <option>Delivered</option>
                            <option>Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}

                    {!orders.length && (
                      <tr>
                        <td colSpan="6">No orders received yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>
    );
  }

  // ==========================================================
  // MAIN STOREFRONT
  // ==========================================================

  return (
    <div className="app">
      <div className="announcement">
        COMPLIMENTARY SHIPPING ON ORDERS OVER RS. 8,000
        <i>✦</i>
        THOUGHTFULLY MADE, MADE TO LAST
      </div>

      <header className="header">
        <button
          className="icon mobileMenu"
          aria-label="Open menu"
          onClick={() => setMobile(value => !value)}
        >
          {mobile ? <X /> : <Menu />}
        </button>

        <nav>
          <a onClick={shop}>Shop</a>
          <a onClick={() => go("story")}>Our story</a>
          <a onClick={() => go("shipping")}>Shipping</a>
        </nav>
                

        <a className="logo" onClick={() => go("home")}>
          NEXORA<span>®</span>
        </a>

        <div className="headRight">
          <button
            className="icon"
            aria-label="Search"
            onClick={() => setSearch(value => !value)}
          >
            <Search />
          </button>

          <button
            className="icon"
            aria-label="Wishlist"
            onClick={() => go("wishlist")}
          >
            <Heart />
            <small>{saved.length}</small>
          </button>

          <button className="bag" onClick={() => setDrawer(true)}>
            Bag ({count}) <ShoppingBag />
          </button>
        </div>
      </header>

      {search && (
        <div className="searchbar">
          <Search />
          <input
            autoFocus
            placeholder="Search the collection..."
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setPage("home");
            }}
          />
          <button onClick={() => {
            setQuery("");
            setSearch(false);
          }}>
            <X />
          </button>
        </div>
      )}

      {mobile && (
        <div className="mobileNav">
          <a onClick={shop}>Shop</a>
          <a onClick={() => go("story")}>Our story</a>
          <a onClick={() => go("shipping")}>Shipping information</a>
          <a onClick={() => go("wishlist")}>Wishlist</a>
        </div>
      )}

      <main>
        {page === "home" && (
          <>
            <section className="hero">
              <img
                src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=2000"
                alt="NEXORA fashion collection"
              />
              <div className="shade" />

              <div className="heroText">
                <p className="eyebrow light">
                  THE NEW EVERYDAY — COLLECTION 01
                </p>
                <h1>
                  Wear your
                  <br />
                  <em>identity.</em>
                </h1>
                <p>
                  Considered pieces. Effortless confidence.
                  <br />
                  A wardrobe that feels like you.
                </p>
                <button className="lightBtn" onClick={shop}>
                  Explore the collection <ArrowRight />
                </button>
              </div>

              <div className="heroIndex">
                01 / 03 <span /> NEW SEASON
              </div>
            </section>

            <section className="intro">
              <p className="eyebrow">LESS, BUT BETTER</p>
              <h2>
                Style is personal.
                <br />
                <em>Make it yours.</em>
              </h2>
              <p>
                NEXORA is a study in everyday essentials —
                thoughtful silhouettes, grounded tones and
                pieces made to move with you.
              </p>
            </section>

            <section className="shop section" id="shop">
              <div className="sectionHead">
                <div>
                  <p className="eyebrow">CURATED FOR YOU</p>
                  <h2>Shop the collection</h2>
                </div>
                <small>
                  {visible.length.toString().padStart(2, "0")} PIECES
                </small>
              </div>

              <div className="controls">
                <div className="filters">
                  {[
                    "All",
                    ...new Set(products.map(item => item.category))
                  ].map(item => (
                    <button
                      key={item}
                      className={category === item ? "active" : ""}
                      onClick={() => setCategory(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>

                <label>
                  <SlidersHorizontal />
                  <select
                    value={sort}
                    onChange={e => setSort(e.target.value)}
                  >
                    <option value="featured">Featured</option>
                    <option value="low">Price: low to high</option>
                    <option value="high">Price: high to low</option>
                  </select>
                </label>
              </div>

              {loading ? (
                <p className="empty">
                  <LoaderCircle /> Loading collection...
                </p>
              ) : error ? (
                <p className="empty">{error}</p>
              ) : visible.length === 0 ? (
                <p className="empty">
                  No products found. Add products from the admin dashboard.
                </p>
              ) : (
                <div className="grid">
                  {visible.map(item => (
                    <article className="product" key={item.id}>
                      <div className="photo">
                        <img
                          src={item.image || "https://placehold.co/600x800?text=NEXORA"}
                          alt={item.name}
                          onClick={() => openProduct(item)}
                        />

                        <button
                          className={`wish ${
                            saved.includes(item.id) ? "chosen" : ""
                          }`}
                          onClick={() => toggleSaved(item.id)}
                          aria-label="Add to wishlist"
                        >
                          <Heart
                            fill={saved.includes(item.id)
                              ? "currentColor"
                              : "none"}
                          />
                        </button>

                        <button
                           className="quick"
                           disabled={!item.variants?.some(
                             variant => Number(variant.stock_quantity || 0) > 0
                           )}
                           onClick={() => {
                             setProduct(item);
                             const availableVariant = item.variants?.find(
                               variant => Number(variant.stock_quantity || 0) > 0
                             );
                             setSelectedVariant(availableVariant?.id || "");
                             if (availableVariant) add(item, availableVariant.id);
                           }}
                         >
                           {item.variants?.some(
                             variant => Number(variant.stock_quantity || 0) > 0
                           ) ? "ADD TO BAG" : "SOLD OUT"} <Plus />
                         </button>
                      </div>

                      <div className="productInfo">
                        <div onClick={() => openProduct(item)}>
                          <h3>{item.name}</h3>
                          <p>{item.color} · {item.type}</p>
                        </div>
                        <b>{cash(item.price)}</b>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="manifesto">
              <img
                src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1100&q=85"
                alt="NEXORA fashion inspiration"
              />
              <div>
                <p className="eyebrow">THE NEXORA APPROACH</p>
                <h2>
                  Made for the
                  <br />
                  <em>in-between.</em>
                </h2>
                <p>
                  For slow mornings, long days and everything
                  that happens in between. We believe getting
                  dressed should feel simple, expressive and
                  entirely your own.
                </p>
                <a onClick={() => go("story")}>
                  Discover our point of view <ArrowUpRight />
                </a>
              </div>
            </section>
                        <section className="values section">
              <div>
                <small>01</small>
                <h3>Thoughtful design</h3>
                <p>Clean lines and considered details, without the noise.</p>
              </div>
              <div>
                <small>02</small>
                <h3>Everyday comfort</h3>
                <p>Easy-to-wear pieces that fit naturally into your day.</p>
              </div>
              <div>
                <small>03</small>
                <h3>Timeless palette</h3>
                <p>Grounded shades designed to work beautifully together.</p>
              </div>
            </section>

            <section className="newsletter">
              <p className="eyebrow light">A NOTE FROM NEXORA</p>
              <h2>
                A little more
                <br />
                <em>in your inbox.</em>
              </h2>
              <p>New collections, styling notes and considered things.</p>
              <form onSubmit={subscribe}>
                <input
                  type="email"
                  required
                  placeholder="Your email address"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
                <button type="submit" aria-label="Subscribe">
                  <ArrowRight />
                </button>
              </form>
              {subscribed && (
                <small>✓ Thank you for your interest in NEXORA.</small>
              )}
            </section>
          </>
        )}

        {page === "product" && product && (
          <section className="detail section">
            <button className="back" onClick={shop}>
              ← Back to shop
            </button>

            <div className="detailGrid">
              <img src={product.image} alt={product.name} />

              <div>
                <p className="eyebrow">
                  {product.category} / {product.type}
                </p>
                <h1>{product.name}</h1>
                <b className="detailPrice">{cash(product.price)}</b>
                <p>{product.desc}</p>

                {product.variants?.length > 0 && (
                  <>
                    <p className="muted">Choose size / colour</p>
                    <select value={selectedVariant}
                      onChange={e => setSelectedVariant(e.target.value)}>
                      {product.variants.map(variant => (
                        <option key={variant.id} value={variant.id}>
                          {[variant.size, variant.color].filter(Boolean).join(" / ") || "Standard"}
                          {" — "}
                          {Number(variant.stock_quantity || 0) > 0
                            ? `${variant.stock_quantity} available` : "Sold out"}
                        </option>
                      ))}
                    </select>
                    {(() => {
                      const chosen = product.variants.find(v => v.id === selectedVariant);
                      const available = Number(chosen?.stock_quantity || 0);
                      return <p className={available > 0 ? "muted" : "formError"}>
                        {available > 0 ? `Only ${available} unit(s) currently available.` : "This item is currently sold out."}
                      </p>;
                    })()}
                  </>
                )}
                <button className="darkBtn" onClick={() => add(product)}
                  disabled={!product.variants?.some(v =>
                    v.id === selectedVariant && Number(v.stock_quantity || 0) > 0
                  )}>
                  Add to bag <ShoppingBag />
                </button>

                <button
                  className="outlineBtn"
                  onClick={() => toggleSaved(product.id)}
                >
                  <Heart />
                  {saved.includes(product.id)
                    ? "Saved to wishlist"
                    : "Add to wishlist"}
                </button>
              </div>
            </div>
          </section>
        )}

        {page === "wishlist" && (
          <section className="section page">
            <p className="eyebrow">SAVED FOR LATER</p>
            <h1>Your wishlist</h1>

            <div className="grid">
              {products
                .filter(item => saved.includes(item.id))
                .map(item => (
                  <article className="product" key={item.id}>
                    <div className="photo">
                      <img
                        src={item.image}
                        alt={item.name}
                        onClick={() => openProduct(item)}
                      />
                      <button
                        className="wish chosen"
                        onClick={() => toggleSaved(item.id)}
                      >
                        <Heart fill="currentColor" />
                      </button>
                    </div>
                    <div className="productInfo">
                      <h3>{item.name}</h3>
                      <b>{cash(item.price)}</b>
                    </div>
                  </article>
                ))}
            </div>

            {saved.length === 0 && (
              <p className="muted">You haven't saved any pieces yet.</p>
            )}
          </section>
        )}

        {page === "story" && (
          <section className="section page story">
            <p className="eyebrow">THE NEXORA APPROACH</p>
            <h1>
              Less noise.
              <br />
              <em>More you.</em>
            </h1>
            <p>
              NEXORA is built around considered everyday clothing,
              calm colours and simple pieces that work together.
              Our approach is straightforward: thoughtful design,
              versatile essentials and a wardrobe that feels personal.
            </p>
            <button className="darkBtn" onClick={shop}>
              Explore the collection <ArrowRight />
            </button>
          </section>
        )}

        {page === "shipping" && (
          <section className="section page">
            <p className="eyebrow">CUSTOMER INFORMATION</p>
            <h1>Shipping & delivery</h1>
            <p className="muted">
              Delivery areas, estimated times, charges and return
              arrangements should be confirmed before accepting orders.
            </p>
            <div className="values">
              <div>
                <Truck />
                <h3>Delivery</h3>
                <p>Delivery details will be confirmed with your order.</p>
              </div>
              <div>
                <RefreshCw />
                <h3>Returns</h3>
                <p>Our return and exchange policy will be published here.</p>
              </div>
              <div>
                <ShieldCheck />
                <h3>Secure checkout</h3>
                <p>Orders are processed through our secure backend.</p>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer>
        <div className="footerTop">
          <a className="logo" onClick={() => go("home")}>
            NEXORA<span>®</span>
          </a>
          <p>Wear your identity.</p>
          <a
            href="https://instagram.com"
            target="_blank"
            rel="noreferrer"
          >
            INSTAGRAM <ArrowUpRight />
          </a>
        </div>

        <div className="footerBottom">
          <span>© 2026 NEXORA STUDIO. ALL RIGHTS RESERVED.</span>
          <a onClick={() => go("story")}>OUR STORY</a>
          <a onClick={() => go("admin")}>ADMIN</a>
          <a onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            BACK TO TOP ↑
          </a>
        </div>
      </footer>

      {/* SHOPPING BAG */}

      {drawer && (
        <div
          className="overlay"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setDrawer(false);
          }}
        >
          <aside className="drawer">
            <div className="drawerHead">
              <div>
                <p className="eyebrow">YOUR SELECTION</p>
                <h2>Your bag ({count})</h2>
              </div>
              <button className="icon" onClick={() => setDrawer(false)}>
                <X />
              </button>
            </div>

            {!cart.length ? (
              <div className="cartEmpty">
                <ShoppingBag />
                                <h3>Your bag is taking a break.</h3>
                <p>Find something that feels like you.</p>
                <button
                  className="darkBtn"
                  onClick={() => {
                    setDrawer(false);
                    shop();
                  }}
                >
                  Explore the collection
                </button>
              </div>
            ) : (
              <>
                <div className="cartItems">
                  {cart.map(item => (
                    <div className="cartItem" key={item.variant_id}>
                      <img src={item.image} alt={item.name} />
                      <div>
                        <h3>{item.name}</h3>
                        <p>{item.size} {item.color}</p>
                        <b>{cash(item.price)}</b>
                        <div className="qty">
                          <button
                            onClick={() => changeQuantity(item.variant_id, -1)}
                          >
                            <Minus />
                          </button>
                          {item.qty}
                          <button
                            onClick={() => changeQuantity(item.variant_id, 1)}
                            disabled={item.qty >= Number(item.stock_quantity || 0)}
                            aria-label="Increase quantity"
                          >
                            <Plus />
                          </button>
                        </div>
                        <small className="muted">
                          {item.stock_quantity} available
                        </small>
                      </div>
                      <button
                        className="remove"
                        onClick={() => changeQuantity(
                          item.variant_id,
                          -item.qty
                        )}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                <div className="cartSummary">
                  <p>
                    <span>Subtotal</span>
                    <b>{cash(total)}</b>
                  </p>
                  <small>Shipping charges will be confirmed separately.</small>
                  <button
                    className="darkBtn full"
                    onClick={startCheckout}
                  >
                    Checkout <ArrowRight />
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {/* CHECKOUT */}

      {checkoutOpen && (
        <div className="overlay checkoutOverlay">
          <section className="checkoutPanel">
            <div className="drawerHead">
              <div>
                <p className="eyebrow">NEXORA CHECKOUT</p>
                <h2>Delivery details</h2>
              </div>
              <button
                className="icon"
                onClick={() => setCheckoutOpen(false)}
              >
                <X />
              </button>
            </div>

            <form className="adminForm" onSubmit={placeOrder}>
              <label>Full name</label>
              <input
                name="customer_name"
                required
                value={checkoutForm.customer_name}
                onChange={updateCheckout}
              />

              <label>Email address</label>
              <input
                type="email"
                name="customer_email"
                required
                value={checkoutForm.customer_email}
                onChange={updateCheckout}
              />

              <label>Phone number</label>
              <input
                name="customer_phone"
                required
                value={checkoutForm.customer_phone}
                onChange={updateCheckout}
              />

              <label>Shipping address</label>
              <textarea
                name="shipping_address"
                required
                value={checkoutForm.shipping_address}
                onChange={updateCheckout}
              />

              <label>City</label>
              <input
                name="shipping_city"
                required
                value={checkoutForm.shipping_city}
                onChange={updateCheckout}
              />

              <label>Postal code</label>
              <input
                name="postal_code"
                value={checkoutForm.postal_code}
                onChange={updateCheckout}
              />

              <label>Payment method</label>
              <select
                name="payment_method"
                value={checkoutForm.payment_method}
                onChange={updateCheckout}
              >
                <option value="COD">Cash on Delivery</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
              </select>

              <div className="checkoutTotal">
                <span>Order total</span>
                <strong>{cash(total)}</strong>
              </div>

              {checkoutForm.payment_method === "BANK_TRANSFER" && (
                <div className="bankTransferDetails">
                  <h3>Bank transfer details</h3>
                  <p><strong>Bank:</strong> {BANK_DETAILS.bankName}</p>
                  <p><strong>Account title:</strong> {BANK_DETAILS.accountTitle}</p>
                  <p><strong>Account number:</strong> {BANK_DETAILS.accountNumber}</p>
                  <p><strong>IBAN:</strong> {BANK_DETAILS.iban}</p>
                  <p className="muted">{BANK_DETAILS.instructions}</p>
                  <p className="muted">Your payment remains pending until NEXORA verifies the transfer. Please keep your transaction receipt.</p>
                </div>
              )}

              <button
                className="darkBtn full"
                type="submit"
                disabled={checkoutLoading}
              >
                {checkoutLoading ? "Placing order..." : "Place order"}
                <ArrowRight />
              </button>
            </form>
          </section>
        </div>
      )}

      {/* ORDER CONFIRMATION */}

      {notice && (
        <div className="overlay">
          <div className="confirmationPanel">
            <Check />
            <h2>Thank you for your order.</h2>
            <p>{notice}</p>
            <button
              className="darkBtn"
              onClick={() => setNotice("")}
            >
              Continue shopping
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          <Check />
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;