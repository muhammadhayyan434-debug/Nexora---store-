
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
  Pencil,
  Trash2
} from "lucide-react";
import "./styles.css";

const seed = [
  { id: 1, name: "The Everyday Overshirt", category: "Men", type: "Shirts", price: 4890, color: "Sand", tag: "BESTSELLER", desc: "An easy, versatile layer with a relaxed silhouette. Made for everyday plans and changing seasons.", image: "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=900&q=85" },
  { id: 2, name: "Relaxed Linen Shirt", category: "Men", type: "Shirts", price: 4250, color: "Ivory", tag: "NEW", desc: "A breathable-feel classic with a clean collar and an effortless fit.", image: "https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=900&q=85" },
  { id: 3, name: "Soft Structure Blazer", category: "Women", type: "Outerwear", price: 8290, color: "Oat", tag: "", desc: "A modern tailored layer that brings polish without feeling too formal.", image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=85" },
  { id: 4, name: "Essential Knit Sweater", category: "Women", type: "Knitwear", price: 5690, color: "Mocha", tag: "POPULAR", desc: "A wardrobe staple in a warm, versatile neutral shade.", image: "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=85" },
  { id: 5, name: "Classic Straight Trousers", category: "Men", type: "Bottoms", price: 5390, color: "Stone", tag: "", desc: "A clean straight-leg shape designed to pair with everyday essentials.", image: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=85" },
  { id: 6, name: "The Weekend Tote", category: "Accessories", type: "Bags", price: 2990, color: "Natural", tag: "NEW", desc: "A roomy everyday carry-all for the essentials you take everywhere.", image: "https://images.unsplash.com/photo-1590878741589-bd4e4f1b2f8f?auto=format&fit=crop&w=900&q=85" },
  { id: 7, name: "Minimal Everyday Tee", category: "Women", type: "T-shirts", price: 2490, color: "Cream", tag: "", desc: "A simple, easy-to-style tee with a timeless everyday feel.", image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85" },
  { id: 8, name: "Modern Utility Jacket", category: "Men", type: "Outerwear", price: 7490, color: "Olive", tag: "LIMITED", desc: "A practical outer layer with considered details and a contemporary shape.", image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85" }
];

const cash = n => "Rs. " + Number(n).toLocaleString("en-PK");

const load = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
};

function App() {
  const [products, setProducts] = useState(() => load("nx_products", seed));
  const [cart, setCart] = useState(() => load("nx_cart", []));
  const [saved, setSaved] = useState(() => load("nx_saved", []));
  const [orders, setOrders] = useState(() => load("nx_orders", []));

  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("featured");
  const [search, setSearch] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [page, setPage] = useState("home");
  const [product, setProduct] = useState(null);
  const [checkout, setCheckout] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState("");
  const [done, setDone] = useState(null);
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => localStorage.setItem("nx_products", JSON.stringify(products)), [products]);
  useEffect(() => localStorage.setItem("nx_cart", JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.setItem("nx_saved", JSON.stringify(saved)), [saved]);
  useEffect(() => localStorage.setItem("nx_orders", JSON.stringify(orders)), [orders]);

  const say = t => {
    setToast(t);
    setTimeout(() => setToast(""), 2200);
  };

  const count = cart.reduce((s, x) => s + x.qty, 0);
  const total = cart.reduce((s, x) => s + x.price * x.qty, 0);

  const visible = useMemo(() => {
    let a = products.filter(p =>
      (category === "All" || p.category === category) &&
      `${p.name} ${p.color} ${p.type}`.toLowerCase().includes(query.toLowerCase())
    );

    if (sort === "low") a.sort((x, y) => x.price - y.price);
    if (sort === "high") a.sort((x, y) => y.price - x.price);

    return a;
  }, [products, category, query, sort]);

  const go = p => {
    setPage(p);
    setMobile(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const shop = () => {
    go("home");
    setTimeout(() => document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  const add = p => {
    setCart(a => {
      const old = a.find(x => x.id === p.id);
      return old
        ? a.map(x => x.id === p.id ? { ...x, qty: x.qty + 1 } : x)
        : [...a, { ...p, qty: 1 }];
    });
    say("Added to your bag");
  };

  const change = (id, n) =>
    setCart(a => a.map(x => x.id === id ? { ...x, qty: x.qty + n } : x).filter(x => x.qty > 0));

  const toggle = id =>
    setSaved(a => a.includes(id) ? a.filter(x => x !== id) : [...a, id]);

  const order = e => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const o = {
      id: "NX" + Date.now().toString().slice(-7),
      date: new Date().toLocaleString(),
      name: f.get("name"),
      email: f.get("email"),
      phone: f.get("phone"),
      address: f.get("address"),
      payment: f.get("payment"),
      status: "Received",
      items: cart.map(({ id, name, price, qty }) => ({ id, name, price, qty })),
      total
    };

    setOrders(a => [o, ...a]);
    setDone(o);
    setCart([]);
    setCheckout(false);
    setDrawer(false);
    go("success");
  };

  const productSave = e => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const p = {
      id: editing?.id || Date.now(),
      name: f.get("name"),
      category: f.get("category"),
      type: f.get("type"),
      price: +f.get("price"),
      color: f.get("color"),
      tag: f.get("tag"),
      image: f.get("image"),
      desc: f.get("desc")
    };

    setProducts(a => editing
      ? a.map(x => x.id === p.id ? p : x)
      : [p, ...a]
    );

    setAdmin(false);
    setEditing(null);
    say("Product saved");
  };

  return (
    <div className="app">
      <div className="announcement">
        COMPLIMENTARY SHIPPING ON ORDERS OVER RS. 8,000 <i>✦</i> THOUGHTFULLY MADE, MADE TO LAST
      </div>

      <header className="header">
        <button className="icon mobileMenu" onClick={() => setMobile(!mobile)}><Menu /></button>
        <nav>
          <a onClick={shop}>Shop</a>
          <a onClick={() => go("story")}>Our story</a>
          <a onClick={() => go("orders")}>My orders</a>
        </nav>
        <a className="logo" onClick={() => go("home")}>NEXORA<span>®</span></a>
        <div className="headRight">
          <button className="icon" onClick={() => setSearch(!search)}><Search /></button>
          <button className="icon" onClick={() => go("wishlist")}><Heart /><small>{saved.length}</small></button>
          <button className="bag" onClick={() => setDrawer(true)}>Bag ({count}) <ShoppingBag /></button>
        </div>
      </header>

      {search && (
        <div className="searchbar">
          <Search />
          <input autoFocus placeholder="Search the collection..." value={query}
            onChange={e => { setQuery(e.target.value); setPage("home"); }} />
          <button onClick={() => { setQuery(""); setSearch(false); }}><X /></button>
        </div>
      )}

      {mobile && (
        <div className="mobileNav">
          <a onClick={shop}>Shop</a>
          <a onClick={() => go("story")}>Our story</a>
          <a onClick={() => go("orders")}>My orders</a>
          <a onClick={() => go("admin")}>Demo admin</a>
        </div>
      )}

      <main>
        {page === "home" && (
          <>
            <section className="hero">
              <img src="https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=2000&q=90" alt="Fashion collection" />
              <div className="shade" />
              <div className="heroText">
                <p className="eyebrow light">THE NEW EVERYDAY — COLLECTION 01</p>
                <h1>Wear your<br /><em>identity.</em></h1>
                <p>Considered pieces. Effortless confidence.<br />A wardrobe that feels like you.</p>
                <button className="lightBtn" onClick={shop}>Explore the collection <ArrowRight /></button>
              </div>
              <div className="heroIndex">01 / 03 <span /> NEW SEASON</div>
            </section>

            <section className="intro">
              <p className="eyebrow">LESS, BUT BETTER</p>
              <h2>Style is personal.<br /><em>Make it yours.</em></h2>
              <p>NEXORA is a study in everyday essentials — thoughtful silhouettes, grounded tones and pieces made to move with you.</p>
            </section>

            <section className="shop section" id="shop">
              <div className="sectionHead">
                <div><p className="eyebrow">CURATED FOR YOU</p><h2>Shop the collection</h2></div>
                <small>{visible.length.toString().padStart(2, "0")} PIECES</small>
              </div>

              <div className="controls">
                <div className="filters">
                  {["All", "Men", "Women", "Accessories"].map(c => (
                    <button className={category === c ? "active" : ""} onClick={() => setCategory(c)} key={c}>{c}</button>
                  ))}
                </div>
                <label>
                  <SlidersHorizontal />
                  <select value={sort} onChange={e => setSort(e.target.value)}>
                    <option value="featured">Featured</option>
                    <option value="low">Price: low to high</option>
                    <option value="high">Price: high to low</option>
                  </select>
                </label>
              </div>

              {visible.length === 0
                ? <p className="empty">No pieces found. Try another search.</p>
                : (
                  <div className="grid">
                    {visible.map(p => (
                      <article className="product" key={p.id}>
                        <div className="photo">
                          <img src={p.image} alt={p.name} onClick={() => { setProduct(p); go("product"); }} />
                          {p.tag && <span className="tag">{p.tag}</span>}
                          <button className={`wish ${saved.includes(p.id) ? "chosen" : ""}`} onClick={() => toggle(p.id)}>
                            <Heart fill={saved.includes(p.id) ? "currentColor" : "none"} />
                          </button>
                          <button className="quick" onClick={() => add(p)}>ADD TO BAG <Plus /></button>
                        </div>
                        <div className="productInfo">
                          <div onClick={() => { setProduct(p); go("product"); }}>
                            <h3>{p.name}</h3><p>{p.color} · {p.type}</p>
                          </div>
                          <b>{cash(p.price)}</b>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
            </section>

            <section className="manifesto">
              <img src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1100&q=85" alt="Fashion inspiration" />
              <div>
                <p className="eyebrow">THE NEXORA APPROACH</p>
                <h2>Made for the<br /><em>in-between.</em></h2>
                <p>For slow mornings, long days and everything that happens in between. We believe getting dressed should feel simple, expressive and entirely your own.</p>
                <a onClick={() => go("story")}>Discover our point of view <ArrowUpRight /></a>
              </div>
            </section>

            <section className="values section">
              <div><small>01</small><h3>Thoughtful design</h3><p>Clean lines and considered details, without the noise.</p></div>
              <div><small>02</small><h3>Everyday comfort</h3><p>Easy-to-wear pieces that fit naturally into your day.</p></div>
              <div><small>03</small><h3>Timeless palette</h3><p>Grounded shades designed to work beautifully together.</p></div>
            </section>

            <section className="newsletter">
              <p className="eyebrow light">A NOTE FROM NEXORA</p>
              <h2>A little more<br /><em>in your inbox.</em></h2>
              <p>New collections, styling notes and considered things.</p>
              <form onSubmit={e => { e.preventDefault(); setSubscribed(true); setEmail(""); }}>
                <input type="email" required placeholder="Your email address" value={email} onChange={e => setEmail(e.target.value)} />
                <button><ArrowRight /></button>
              </form>
              {subscribed && <small>✓ You're on the list. Thank you.</small>}
            </section>
          </>
        )}

        {page === "product" && product && (
          <section className="detail section">
            <button className="back" onClick={shop}>← Back to shop</button>
            <div className="detailGrid">
              <img src={product.image} alt={product.name} />
              <div>
                <p className="eyebrow">{product.category} / {product.type}</p>
                <h1>{product.name}</h1>
                <b className="detailPrice">{cash(product.price)}</b>
                <p>{product.desc}</p>
                <p className="muted">Colour: {product.color}</p>
                <button className="darkBtn" onClick={() => add(product)}>Add to bag <ShoppingBag /></button>
                <button className="outlineBtn" onClick={() => toggle(product.id)}><Heart /> {saved.includes(product.id) ? "Saved" : "Add to wishlist"}</button>
                <p className="detailNote">Complimentary shipping on orders over Rs. 8,000.</p>
              </div>
            </div>
          </section>
        )}

        {page === "wishlist" && (
          <section className="section page">
            <p className="eyebrow">SAVED FOR LATER</p>
            <h1>Your wishlist</h1>
            {saved.length === 0
              ? <p className="muted">You haven't saved any pieces yet.</p>
              : (
                <div className="grid">
                  {products.filter(p => saved.includes(p.id)).map(p => (
                    <article className="product" key={p.id}>
                      <div className="photo">
                        <img src={p.image} alt={p.name} onClick={() => { setProduct(p); go("product"); }} />
                        <button className="wish chosen" onClick={() => toggle(p.id)}><Heart fill="currentColor" /></button>
                        <button className="quick" onClick={() => add(p)}>ADD TO BAG <Plus /></button>
                      </div>
                      <div className="productInfo"><h3>{p.name}</h3><b>{cash(p.price)}</b></div>
                    </article>
                  ))}
                </div>
              )}
          </section>
        )}

        {page === "story" && (
          <section className="section page story">
            <p className="eyebrow">THE NEXORA APPROACH</p>
            <h1>Less noise.<br /><em>More you.</em></h1>
            <p>NEXORA is a fictional fashion label created as a portfolio demonstration. The concept is built around considered everyday clothing, calm colours and simple pieces that work together.</p>
            <button className="darkBtn" onClick={shop}>Explore the collection <ArrowRight /></button>
          </section>
        )}

        {page === "success" && done && (
          <section className="section page success">
            <div className="successIcon"><Check /></div>
            <p className="eyebrow">ORDER PLACED — DEMO</p>
            <h1>Thank you, {done.name}.</h1>
            <p>Your demo order <b>{done.id}</b> has been created.</p>
            <div className="orderCard">
              <p><span>Order total</span><b>{cash(done.total)}</b></p>
              <p><span>Payment method</span><b>{done.payment}</b></p>
              <p><span>Status</span><b>{done.status}</b></p>
            </div>
            <button className="darkBtn" onClick={() => go("orders")}>View my orders <ArrowRight /></button>
          </section>
        )}

        {page === "orders" && (
          <section className="section page">
            <p className="eyebrow">YOUR ACCOUNT</p>
            <h1>Order history</h1>
            {orders.length === 0
              ? <p className="muted">No orders yet. Demo orders appear here after checkout.</p>
              : orders.map(o => (
                <div className="orderRow" key={o.id}>
                  <div><b>{o.id}</b><small>{o.date} · {o.items.length} item(s)</small></div>
                  <div><b>{cash(o.total)}</b><small>{o.payment} · {o.status}</small></div>
                </div>
              ))}
          </section>
        )}

        {page === "admin" && (
          <section className="section page admin">
            <div className="adminHead">
              <div>
                <p className="eyebrow">STORE MANAGEMENT — DEMO</p>
                <h1>Admin dashboard</h1>
                <p className="muted">This demo admin area stores changes in this browser only.</p>
              </div>
              <button className="darkBtn" onClick={() => { setEditing(null); setAdmin(true); }}><Plus /> Add product</button>
            </div>

            <div className="stats">
              <div><small>Products</small><b>{products.length}</b></div>
              <div><small>Orders</small><b>{orders.length}</b></div>
              <div><small>Wishlist saves</small><b>{saved.length}</b></div>
              <div><small>Order value</small><b>{cash(orders.reduce((s, o) => s + o.total, 0))}</b></div>
            </div>

            <h2>Products</h2>
            {products.map(p => (
              <div className="adminRow" key={p.id}>
                <img src={p.image} alt={p.name} />
                <b>{p.name}<small>{p.category} · {cash(p.price)}</small></b>
                <button className="icon" onClick={() => { setEditing(p); setAdmin(true); }}><Pencil /></button>
                <button className="icon" onClick={() => setProducts(a => a.filter(x => x.id !== p.id))}><Trash2 /></button>
              </div>
            ))}

            <h2>Recent orders</h2>
            {orders.map(o => (
              <div className="orderRow" key={o.id}>
                <div><b>{o.id} · {o.name}</b><small>{o.phone} · {o.address}</small></div>
                <b>{cash(o.total)}</b>
                <select value={o.status} onChange={e => setOrders(a => a.map(x => x.id === o.id ? { ...x, status: e.target.value } : x))}>
                  <option>Received</option>
                  <option>Processing</option>
                  <option>Shipped</option>
                  <option>Delivered</option>
                  <option>Cancelled</option>
                </select>
              </div>
            ))}
          </section>
        )}
      </main>

      <footer>
        <div className="footerTop">
          <a className="logo" onClick={() => go("home")}>NEXORA<span>®</span></a>
          <p>Wear your identity.</p>
          <a href="https://instagram.com" target="_blank" rel="noreferrer">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
            </svg>
            INSTAGRAM <ArrowUpRight />
          </a>
        </div>

        <div className="footerBottom">
          <span>© 2026 NEXORA STUDIO. PORTFOLIO DEMO.</span>
          <a onClick={() => go("admin")}>DEMO ADMIN</a>
          <a onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>BACK TO TOP ↑</a>
        </div>
      </footer>

      {drawer && (
        <div className="overlay" onMouseDown={e => e.target === e.currentTarget && setDrawer(false)}>
          <aside className="drawer">
            <div className="drawerHead">
              <div><p className="eyebrow">YOUR SELECTION</p><h2>Your bag ({count})</h2></div>
              <button className="icon" onClick={() => setDrawer(false)}><X /></button>
            </div>

            {cart.length === 0
              ? (
                <div className="cartEmpty">
                  <ShoppingBag />
                  <h3>Your bag is taking a break.</h3>
                  <p>Find something that feels like you.</p>
                  <button className="darkBtn" onClick={() => { setDrawer(false); shop(); }}>Explore the collection</button>
                </div>
              )
              : (
                <>
                  <div className="cartItems">
                    {cart.map(i => (
                      <div className="cartItem" key={i.id}>
                        <img src={i.image} alt={i.name} />
                        <div>
                          <h3>{i.name}</h3>
                          <p>{i.color}</p>
                          <b>{cash(i.price)}</b>
                          <div className="qty">
                            <button onClick={() => change(i.id, -1)}><Minus /></button>
                            {i.qty}
                            <button onClick={() => change(i.id, 1)}><Plus /></button>
                          </div>
                        </div>
                        <button className="remove" onClick={() => change(i.id, -i.qty)}>Remove</button>
                      </div>
                    ))}
                  </div>

                  <div className="cartSummary">
                    <p><span>Subtotal</span><b>{cash(total)}</b></p>
                    <small>Shipping is complimentary over Rs. 8,000.</small>
                    <button className="darkBtn full" onClick={() => setCheckout(true)}>Proceed to checkout <ArrowRight /></button>
                    <small className="demoNote">Demo checkout only — no real payment is taken.</small>
                  </div>
                </>
              )}
          </aside>
        </div>
      )}

      {checkout && (
        <div className="overlay modalOverlay">
          <form className="modal" onSubmit={order}>
            <button type="button" className="close icon" onClick={() => setCheckout(false)}><X /></button>
            <p className="eyebrow">CHECKOUT — DEMO</p>
            <h2>Delivery details</h2>
            <p className="muted">Create a sample order. No real payment or delivery will occur.</p>
            <label>Full name<input name="name" required placeholder="Your full name" /></label>
            <label>Email address<input name="email" type="email" required placeholder="you@example.com" /></label>
            <label>Phone number<input name="phone" required placeholder="+92 3xx xxxxxxx" /></label>
            <label>Shipping address<textarea name="address" required placeholder="House, street, city" /></label>
            <label>Payment method
              <select name="payment">
                <option>Cash on Delivery (demo)</option>
                <option>Card payment (simulated)</option>
                <option>Bank transfer (simulated)</option>
              </select>
            </label>
            <p className="checkoutTotal"><span>Order total</span><b>{cash(total)}</b></p>
            <button className="darkBtn full">Place demo order <Check /></button>
          </form>
        </div>
      )}

      {admin && (
        <div className="overlay modalOverlay">
          <form className="modal" onSubmit={productSave}>
            <button type="button" className="close icon" onClick={() => { setAdmin(false); setEditing(null); }}><X /></button>
            <p className="eyebrow">PRODUCT MANAGEMENT</p>
            <h2>{editing ? "Edit product" : "Add a product"}</h2>
            <label>Product name<input name="name" required defaultValue={editing?.name} /></label>
            <label>Category
              <select name="category" defaultValue={editing?.category || "Men"}>
                <option>Men</option><option>Women</option><option>Accessories</option>
              </select>
            </label>
            <label>Product type<input name="type" required defaultValue={editing?.type} /></label>
            <label>Price (PKR)<input name="price" type="number" min="1" required defaultValue={editing?.price} /></label>
            <label>Colour<input name="color" required defaultValue={editing?.color} /></label>
            <label>Tag<input name="tag" defaultValue={editing?.tag} /></label>
            <label>Image URL<input name="image" type="url" required defaultValue={editing?.image} /></label>
            <label>Description<textarea name="desc" defaultValue={editing?.desc} /></label>
            <button className="darkBtn full">Save product <Check /></button>
          </form>
        </div>
      )}

      {toast && <div className="toast"><Check />{toast}</div>}
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
