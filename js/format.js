export const GST_RATE = 0.18;
export const SHIPPING_FLAT = 80;
export const SHIPPING_FREE_FROM = 2500;
export const LOW_STOCK = 5;
export const STATUSES = ["Pending", "Packed", "Shipped", "Delivered", "Cancelled"];

export const STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry"
];

export function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatINR(value) {
  const n = Math.round(Number(value) || 0);
  const sign = n < 0 ? "-" : "";
  const digits = String(Math.abs(n));
  if (digits.length <= 3) return `${sign}₹${digits}`;
  const head = digits.slice(0, -3);
  const tail = digits.slice(-3);
  const grouped = `${head.replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${tail}`;
  return `${sign}₹${grouped}`;
}

export function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso ?? "");
  return date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export function localKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function msUntilMidnight(now = new Date()) {
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  return next.getTime() - now.getTime();
}

export function formatClock(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
}

export function safeImage(path) {
  const value = String(path || "").trim();
  if (/^https:\/\/[^\s"'<>]+$/i.test(value)) return value;
  if (/^assets\/[a-z0-9][a-z0-9._/-]*$/i.test(value)) return value;
  return "";
}

export function imageSrc(path, base = "") {
  const safe = safeImage(path);
  if (!safe) return "";
  if (/^https:\/\//i.test(safe)) return safe;
  return `${base}${safe}`;
}

export function calcTotals(items) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const gst = Math.round(subtotal * GST_RATE);
  const shipping = subtotal === 0 || subtotal >= SHIPPING_FREE_FROM ? 0 : SHIPPING_FLAT;
  return { subtotal, gst, shipping, total: subtotal + gst + shipping };
}

export function reconcile(state) {
  const byId = new Map(state.products.map((product) => [product.id, product]));
  const cart = [];
  for (const line of state.cart || []) {
    const product = byId.get(line.id);
    if (!product) continue;
    const qty = Math.max(0, Math.min(product.stock, Math.floor(Number(line.qty) || 0)));
    if (qty > 0) cart.push({ id: line.id, qty });
  }
  const wishlist = (state.wishlist || []).filter((id) => byId.has(id));
  return { ...state, cart, wishlist };
}

export function setLineQty(state, id, qty) {
  const product = state.products.find((item) => item.id === id);
  const next = state.cart.filter((line) => line.id !== id);
  if (!product) return { ...state, cart: next };
  const amount = Math.max(0, Math.min(product.stock, Math.floor(Number(qty) || 0)));
  if (amount > 0) {
    const existing = state.cart.findIndex((line) => line.id === id);
    if (existing === -1) next.push({ id, qty: amount });
    else {
      next.length = 0;
      state.cart.forEach((line) => {
        next.push(line.id === id ? { id, qty: amount } : line);
      });
    }
  }
  return { ...state, cart: next };
}

export function addLine(state, id, addQty) {
  const current = state.cart.find((line) => line.id === id)?.qty ?? 0;
  return setLineQty(state, id, current + addQty);
}

export function toggleWish(state, id) {
  const has = state.wishlist.includes(id);
  const wishlist = has ? state.wishlist.filter((item) => item !== id) : [...state.wishlist, id];
  return { ...state, wishlist };
}

export function filterProducts(products, categories, query) {
  const q = String(query.q || "").trim().toLowerCase();
  const cat = query.cat || "all";
  const min = query.min === "" || query.min == null ? null : Number(query.min);
  const max = query.max === "" || query.max == null ? null : Number(query.max);
  const sort = query.sort || "newest";
  let list = products.slice();
  if (cat && cat !== "all") list = list.filter((product) => product.categoryId === cat);
  if (q) {
    list = list.filter((product) => {
      const category = categories.find((item) => item.id === product.categoryId);
      const hay = `${product.name} ${product.description} ${category ? category.name : ""}`.toLowerCase();
      return hay.includes(q);
    });
  }
  if (min != null && !Number.isNaN(min)) list = list.filter((product) => product.price >= min);
  if (max != null && !Number.isNaN(max)) list = list.filter((product) => product.price <= max);
  const byName = (a, b) => a.name.localeCompare(b.name);
  if (sort === "price-asc") list.sort((a, b) => a.price - b.price || byName(a, b));
  else if (sort === "price-desc") list.sort((a, b) => b.price - a.price || byName(a, b));
  else if (sort === "rating") list.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1) || byName(a, b));
  else list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)) || byName(a, b));
  return list;
}

export function pickDeal(products) {
  return products.find((product) => product.deal) || products.find((product) => product.featured) || products[0] || null;
}

export function newest(products, count = 4) {
  return [...products].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, count);
}

export function trending(products, count = 5) {
  return products.filter((product) => product.trending).slice(0, count);
}

export function topRated(products, count = 5) {
  return [...products]
    .filter((product) => product.rating != null)
    .sort((a, b) => b.rating - a.rating || a.name.localeCompare(b.name))
    .slice(0, count);
}

export function validateCustomer(input) {
  const errors = {};
  const name = String(input.name || "").trim();
  if (name.length < 2 || name.length > 60) errors.name = "Enter the full name.";
  const email = String(input.email || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address.";
  const phone = String(input.phone || "").trim();
  if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = "Enter a 10-digit mobile number.";
  const address = String(input.address || "").trim();
  if (address.length < 8 || address.length > 160) errors.address = "Enter the street address.";
  const city = String(input.city || "").trim();
  if (city.length < 2 || city.length > 40) errors.city = "Enter the city.";
  if (!STATES.includes(input.state)) errors.state = "Choose a state or union territory.";
  const pin = String(input.pin || "").trim();
  if (!/^\d{6}$/.test(pin)) errors.pin = "Enter a 6-digit PIN code.";
  const note = String(input.note || "").trim();
  if (note.length > 200) errors.note = "Keep the note under 200 characters.";
  return errors;
}

function wholeNumber(value) {
  return /^\d+$/.test(String(value ?? "").trim());
}

export function validateProduct(input, categories) {
  const errors = {};
  const name = String(input.name || "").trim();
  if (name.length < 2 || name.length > 80) errors.name = "Enter a name, 2 to 80 characters.";
  if (!categories.some((category) => category.id === input.categoryId)) errors.categoryId = "Choose a category.";
  if (!wholeNumber(input.price) || Number(input.price) < 1 || Number(input.price) > 1000000) {
    errors.price = "Enter a price in whole rupees, from 1 to 10,00,000.";
  }
  if (!wholeNumber(input.stock) || Number(input.stock) > 9999) {
    errors.stock = "Enter a whole number from 0 to 9,999.";
  }
  const image = String(input.image || "").trim();
  if (!safeImage(image)) errors.image = "Use an https address, or a path starting with assets/.";
  const description = String(input.description || "").trim();
  if (description.length < 10 || description.length > 500) {
    errors.description = "Enter a description, 10 to 500 characters.";
  }
  return errors;
}

export function slugify(value) {
  const slug = String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return slug || "item";
}

export function uniqueId(existing, base) {
  const used = new Set(existing);
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

export function todayISO(date = new Date()) {
  return localKey(date);
}

export function upsertProduct(state, input, editingId) {
  const errors = validateProduct(input, state.categories);
  if (Object.keys(errors).length) return { ok: false, errors };
  const name = input.name.trim();
  const image = input.image.trim();
  const description = input.description.trim();
  if (editingId) {
    const current = state.products.find((product) => product.id === editingId);
    if (!current) return { ok: false, errors: { form: "That product is no longer listed." } };
    const next = {
      ...current,
      name,
      categoryId: input.categoryId,
      price: Number(String(input.price).trim()),
      stock: Number(String(input.stock).trim()),
      image,
      description,
      featured: Boolean(input.featured),
      imageAlt: image !== current.image ? name : current.imageAlt || name
    };
    const products = state.products.map((product) => (product.id === editingId ? next : product));
    return { ok: true, state: reconcile({ ...state, products }) };
  }
  const id = uniqueId(state.products.map((product) => product.id), slugify(name));
  const product = {
    id,
    name,
    categoryId: input.categoryId,
    price: Number(String(input.price).trim()),
    stock: Number(String(input.stock).trim()),
    image,
    imageAlt: name,
    description,
    featured: Boolean(input.featured),
    trending: false,
    deal: false,
    was: null,
    rating: null,
    createdAt: todayISO(),
    source: ""
  };
  return { ok: true, state: { ...state, products: [product, ...state.products] }, id };
}

export function deleteProduct(state, id) {
  return reconcile({
    ...state,
    products: state.products.filter((product) => product.id !== id),
    cart: state.cart.filter((line) => line.id !== id),
    wishlist: state.wishlist.filter((item) => item !== id)
  });
}

export function setStock(state, id, stock) {
  if (!/^\d+$/.test(String(stock ?? "").trim())) return { ok: false, error: "Enter a whole number from 0 to 9,999." };
  const n = Number(String(stock).trim());
  if (n > 9999) return { ok: false, error: "Enter a whole number from 0 to 9,999." };
  if (!state.products.some((product) => product.id === id)) return { ok: false, error: "Product not found." };
  const products = state.products.map((product) => (product.id === id ? { ...product, stock: n } : product));
  return { ok: true, state: reconcile({ ...state, products }) };
}

export function makeOrderId(date = new Date(), randBytes) {
  const bytes = randBytes || crypto.getRandomValues(new Uint8Array(4));
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (const byte of bytes) suffix += alphabet[byte % alphabet.length];
  const y = String(date.getFullYear()).slice(2);
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `HT-${y}${m}${d}-${suffix}`;
}

export function placeOrder(state, customer, now = new Date(), randBytes) {
  const errors = validateCustomer(customer);
  if (Object.keys(errors).length) return { ok: false, errors };
  if (!state.cart.length) return { ok: false, errors: { form: "The cart is empty." } };
  const items = [];
  for (const line of state.cart) {
    const product = state.products.find((item) => item.id === line.id);
    if (!product) return { ok: false, errors: { form: "An item in the cart is no longer listed." } };
    const qty = Math.floor(Number(line.qty));
    if (qty < 1 || qty > product.stock) {
      return { ok: false, errors: { form: `Only ${product.stock} of ${product.name} left. Review the cart.` } };
    }
    items.push({ id: product.id, name: product.name, price: product.price, qty });
  }
  const totals = calcTotals(items);
  const order = {
    id: makeOrderId(now, randBytes),
    createdAt: now.toISOString(),
    customer: {
      name: customer.name.trim(),
      email: customer.email.trim(),
      phone: customer.phone.trim(),
      address: customer.address.trim(),
      city: customer.city.trim(),
      state: customer.state,
      pin: customer.pin.trim(),
      note: String(customer.note || "").trim()
    },
    items,
    ...totals,
    status: "Pending"
  };
  const products = state.products.map((product) => {
    const line = items.find((item) => item.id === product.id);
    return line ? { ...product, stock: product.stock - line.qty } : product;
  });
  return {
    ok: true,
    order,
    state: { ...state, products, cart: [], orders: [order, ...state.orders] }
  };
}

export function changeStatus(state, orderId, status) {
  if (!STATUSES.includes(status)) return { ok: false, error: "Unknown status." };
  const order = state.orders.find((item) => item.id === orderId);
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status === status) return { ok: true, state };
  const wasCancelled = order.status === "Cancelled";
  const nowCancelled = status === "Cancelled";
  let products = state.products;
  if (wasCancelled !== nowCancelled) {
    if (!nowCancelled) {
      for (const line of order.items) {
        const product = products.find((item) => item.id === line.id);
        if (!product || product.stock < line.qty) {
          return { ok: false, error: "Not enough stock to reopen this order." };
        }
      }
    }
    const direction = nowCancelled ? 1 : -1;
    products = products.map((product) => {
      const line = order.items.find((item) => item.id === product.id);
      if (!line) return product;
      return { ...product, stock: product.stock + direction * line.qty };
    });
  }
  const orders = state.orders.map((item) => (item.id === orderId ? { ...item, status } : item));
  return { ok: true, state: reconcile({ ...state, products, orders }) };
}

export function addCategory(state, name) {
  const clean = String(name || "").trim();
  if (clean.length < 2 || clean.length > 40) return { ok: false, error: "Enter a category name, 2 to 40 characters." };
  if (state.categories.some((category) => category.name.toLowerCase() === clean.toLowerCase())) {
    return { ok: false, error: "That category already exists." };
  }
  const id = uniqueId(state.categories.map((category) => category.id), slugify(clean));
  return { ok: true, state: { ...state, categories: [...state.categories, { id, name: clean }] } };
}

export function renameCategory(state, id, name) {
  const clean = String(name || "").trim();
  if (clean.length < 2 || clean.length > 40) return { ok: false, error: "Enter a category name, 2 to 40 characters." };
  if (!state.categories.some((category) => category.id === id)) return { ok: false, error: "Category not found." };
  const clash = state.categories.some((category) => category.id !== id && category.name.toLowerCase() === clean.toLowerCase());
  if (clash) return { ok: false, error: "That category already exists." };
  const categories = state.categories.map((category) => (category.id === id ? { ...category, name: clean } : category));
  return { ok: true, state: { ...state, categories } };
}

export function deleteCategory(state, id) {
  const count = state.products.filter((product) => product.categoryId === id).length;
  if (count > 0) {
    const category = state.categories.find((item) => item.id === id);
    const label = category ? category.name : "This category";
    return { ok: false, error: `${label} still has ${count} ${count === 1 ? "product" : "products"}. Move or delete them first.` };
  }
  return { ok: true, state: { ...state, categories: state.categories.filter((category) => category.id !== id) } };
}

export function csvCell(value) {
  const text = String(value ?? "");
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function ordersToCSV(orders) {
  const headers = ["id", "date", "status", "name", "email", "phone", "address", "city", "state", "pin", "items", "subtotal", "gst", "shipping", "total"];
  const lines = [headers.join(",")];
  for (const order of orders) {
    const items = order.items.map((item) => `${item.name} x ${item.qty}`).join("; ");
    const row = [
      order.id,
      order.createdAt,
      order.status,
      order.customer.name,
      order.customer.email,
      order.customer.phone,
      order.customer.address,
      order.customer.city,
      order.customer.state,
      order.customer.pin,
      items,
      order.subtotal,
      order.gst,
      order.shipping,
      order.total
    ];
    lines.push(row.map(csvCell).join(","));
  }
  return `\uFEFF${lines.join("\r\n")}`;
}

export function recentOrders(orders, count = 5) {
  return [...orders].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, count);
}

export function overviewStats(state) {
  const active = state.orders.filter((order) => order.status !== "Cancelled");
  const revenue = active.reduce((sum, order) => sum + order.total, 0);
  return {
    orders: state.orders.length,
    revenue,
    average: active.length ? Math.round(revenue / active.length) : null,
    lowStock: state.products.filter((product) => product.stock <= LOW_STOCK).length
  };
}

export function last7Days(orders, now = new Date()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = new Date(start);
    date.setDate(start.getDate() - i);
    const key = localKey(date);
    const count = orders.filter((order) => localKey(new Date(order.createdAt)) === key).length;
    days.push({
      key,
      label: date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      count
    });
  }
  return days;
}

export function chartSVG(days) {
  const width = 440;
  const height = 168;
  const max = Math.max(1, ...days.map((day) => day.count));
  const padL = 8;
  const padR = 8;
  const base = 132;
  const gap = 10;
  const barWidth = (width - padL - padR - gap * (days.length - 1)) / days.length;
  const bars = days.map((day, index) => {
    const barHeight = Math.round((day.count / max) * 100);
    const x = padL + index * (barWidth + gap);
    const y = base - barHeight;
    const rect = day.count > 0
      ? `<rect x="${x.toFixed(1)}" y="${y}" width="${barWidth.toFixed(1)}" height="${barHeight}" fill="#0E5C56"></rect>`
      : "";
    const countText = day.count > 0
      ? `<text x="${(x + barWidth / 2).toFixed(1)}" y="${y - 6}" text-anchor="middle" fill="#1B1714" font-size="12" font-family="Figtree, sans-serif">${day.count}</text>`
      : "";
    const label = `<text x="${(x + barWidth / 2).toFixed(1)}" y="156" text-anchor="middle" fill="#1B1714" font-size="12" font-family="Figtree, sans-serif">${escapeHTML(day.label)}</text>`;
    return rect + countText + label;
  }).join("");
  const summary = days.map((day) => `${day.label}: ${day.count}`).join(", ");
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="chart-title chart-desc">
    <title id="chart-title">Orders per day</title>
    <desc id="chart-desc">${escapeHTML(summary)}</desc>
    <line x1="${padL}" y1="${base}" x2="${width - padR}" y2="${base}" stroke="#1B1714" stroke-width="1"></line>
    ${bars}
  </svg>`;
}

export function cartCount(cart) {
  return cart.reduce((sum, line) => sum + line.qty, 0);
}

export function cartItems(state) {
  return state.cart.map((line) => {
    const product = state.products.find((item) => item.id === line.id);
    if (!product) return null;
    return { ...line, product, lineTotal: product.price * line.qty };
  }).filter(Boolean);
}
