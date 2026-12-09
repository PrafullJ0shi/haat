import { loadState, saveState } from "./store.js";
import {
  addLine,
  calcTotals,
  cartCount,
  cartItems,
  escapeHTML,
  filterProducts,
  formatClock,
  formatINR,
  imageSrc,
  msUntilMidnight,
  newest,
  pickDeal,
  placeOrder,
  STATES,
  toggleWish,
  topRated,
  trending
} from "./format.js";

const base = document.body.dataset.base || "";
const filters = { q: "", cat: "all", min: "", max: "", sort: "newest" };
let catalogueHash = "#/";
let cartOpen = false;
let lastFocus = null;

const $ = (id) => document.getElementById(id);

function announce(message) {
  const live = $("live");
  live.textContent = "";
  window.setTimeout(() => {
    live.textContent = message;
  }, 30);
}

function parseHash() {
  const raw = (location.hash || "#/").replace(/^#/, "") || "/";
  const [path, query = ""] = raw.split("?");
  const parts = path.split("/").filter(Boolean);
  return { parts, params: new URLSearchParams(query) };
}

function readFilters() {
  const { parts, params } = parseHash();
  if (parts.length) return;
  filters.q = params.get("q") || "";
  filters.cat = params.get("cat") || "all";
  filters.min = params.get("min") || "";
  filters.max = params.get("max") || "";
  const sort = params.get("sort") || "newest";
  filters.sort = ["newest", "price-asc", "price-desc", "rating"].includes(sort) ? sort : "newest";
}

function catalogueHref(next = filters) {
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.cat && next.cat !== "all") params.set("cat", next.cat);
  if (next.min !== "") params.set("min", next.min);
  if (next.max !== "") params.set("max", next.max);
  if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
  const query = params.toString();
  return query ? `#/?${query}` : "#/";
}

function writeFilters() {
  const hash = catalogueHref();
  catalogueHash = hash;
  const current = location.hash || "#/";
  if (current !== hash) history.replaceState(null, "", hash);
}

function categoryName(state, id) {
  return state.categories.find((category) => category.id === id)?.name || "Uncategorised";
}

function stockLabel(stock) {
  if (stock <= 0) return "Out of stock";
  if (stock <= 5) return `Low, ${stock} left`;
  return `${stock} in stock`;
}

function bindImages(root) {
  root.querySelectorAll("img").forEach((img) => {
    img.addEventListener("error", () => {
      const missing = document.createElement("div");
      missing.className = "missing";
      missing.textContent = "Photograph missing";
      img.replaceWith(missing);
    });
  });
}

function syncControls() {
  const search = $("q");
  const min = $("min");
  const max = $("max");
  const sort = $("sort");
  if (document.activeElement !== search) search.value = filters.q;
  if (document.activeElement !== min) min.value = filters.min;
  if (document.activeElement !== max) max.value = filters.max;
  if (document.activeElement !== sort) sort.value = filters.sort;
  document.querySelectorAll('#cat-filters input[name="cat"]').forEach((input) => {
    input.checked = input.value === filters.cat;
  });
}

function renderNav(state) {
  const links = [{ id: "all", name: "All" }, ...state.categories];
  $("cat-nav").innerHTML = links.map((category) => {
    const href = catalogueHref({ ...filters, cat: category.id });
    const current = filters.cat === category.id ? ' aria-current="true"' : "";
    return `<li><a href="${href}"${current}>${escapeHTML(category.name)}</a></li>`;
  }).join("");
  const sig = state.categories.map((category) => `${category.id}:${category.name}`).join("|");
  const host = $("cat-filters");
  if (host.dataset.sig !== sig) {
    host.dataset.sig = sig;
    host.innerHTML = links.map((category) => `
      <label>
        <input type="radio" name="cat" value="${escapeHTML(category.id)}">
        ${escapeHTML(category.name)}
      </label>
    `).join("");
  }
  syncControls();
}

function indexList(items, mode) {
  if (!items.length) return `<p class="meta">None listed.</p>`;
  return `<ol class="index${mode === "rated" ? " rated" : ""}">${items.map((product, index) => `
    <li>
      <span class="num">${String(index + 1).padStart(2, "0")}</span>
      <a href="#/product/${encodeURIComponent(product.id)}">${escapeHTML(product.name)}</a>
      ${mode === "rated" ? `<span class="rate meta">${product.rating.toFixed(1)}</span>` : ""}
      <span class="price">${formatINR(product.price)}</span>
    </li>
  `).join("")}</ol>`;
}

function renderLists(state) {
  const arrivals = newest(state.products, 4);
  $("arrivals").innerHTML = `
    <div class="section-head">
      <h2 id="arrivals-heading">New arrivals</h2>
      <span>${String(arrivals.length).padStart(2, "0")}</span>
    </div>
    ${indexList(arrivals)}
  `;
  const rated = topRated(state.products, 5);
  $("top-rated").innerHTML = `
    <div class="section-head">
      <h2 id="rated-heading">Top rated</h2>
      <span>${String(rated.length).padStart(2, "0")}</span>
    </div>
    ${indexList(rated, "rated")}
  `;
  const hot = trending(state.products, 5);
  $("trending").innerHTML = `
    <div class="section-head">
      <h2 id="trending-heading">Trending</h2>
      <span>${String(hot.length).padStart(2, "0")}</span>
    </div>
    ${indexList(hot)}
  `;
}

function renderDeal(state) {
  const product = pickDeal(state.products);
  if (!product) {
    $("deal").innerHTML = "";
    return;
  }
  const saved = state.wishlist.includes(product.id);
  const src = imageSrc(product.image, base);
  $("deal").innerHTML = `
    <div class="section-head">
      <h2 id="deal-heading">Deal of the day</h2>
    </div>
    <a class="media" href="#/product/${encodeURIComponent(product.id)}">
      <img src="${escapeHTML(src)}" alt="${escapeHTML(product.imageAlt || product.name)}" width="800" height="1000" loading="eager" decoding="async">
    </a>
    <h3><a href="#/product/${encodeURIComponent(product.id)}">${escapeHTML(product.name)}</a></h3>
    <p class="price">${formatINR(product.price)}</p>
    ${product.was && product.was > product.price ? `<p class="was">Was ${formatINR(product.was)}</p>` : ""}
    <p>Ends at midnight.</p>
    <p class="clock" id="deal-clock" aria-hidden="true">${formatClock(msUntilMidnight())}</p>
    <div class="card-actions">
      <button type="button" class="btn" data-add="${escapeHTML(product.id)}" ${product.stock < 1 ? "disabled" : ""}>${product.stock < 1 ? "Out of stock" : "Add to cart"}</button>
      <button type="button" class="btn ghost" data-wish="${escapeHTML(product.id)}" aria-pressed="${saved ? "true" : "false"}">${saved ? "Saved" : "Save"}</button>
    </div>
  `;
  bindImages($("deal"));
}

function renderGrid(state) {
  const min = filters.min === "" ? null : Number(filters.min);
  const max = filters.max === "" ? null : Number(filters.max);
  const badRange = min != null && max != null && !Number.isNaN(min) && !Number.isNaN(max) && max < min;
  const products = badRange ? [] : filterProducts(state.products, state.categories, filters);
  const noun = products.length === 1 ? "good" : "goods";
  $("result-meta").textContent = badRange
    ? "Maximum is below the minimum."
    : `${products.length} ${noun}`;
  if (!products.length) {
    $("grid").innerHTML = `<p>Nothing matches. <button type="button" class="btn ghost" id="empty-clear">Clear filters</button></p>`;
    return;
  }
  $("grid").innerHTML = products.map((product, index) => {
    const saved = state.wishlist.includes(product.id);
    const src = imageSrc(product.image, base);
    const loading = index < 3 ? "eager" : "lazy";
    return `
      <article class="card">
        <div class="frame">
          <a class="media" href="#/product/${encodeURIComponent(product.id)}">
            <img src="${escapeHTML(src)}" alt="${escapeHTML(product.imageAlt || product.name)}" width="800" height="1000" loading="${loading}" decoding="async">
          </a>
        </div>
        <h3><a href="#/product/${encodeURIComponent(product.id)}">${escapeHTML(product.name)}</a></h3>
        <p class="meta">${escapeHTML(categoryName(state, product.categoryId))} · ${product.rating == null ? "Not yet rated" : product.rating.toFixed(1)} · ${escapeHTML(stockLabel(product.stock))}</p>
        <p class="price">${formatINR(product.price)}</p>
        <p class="desc">${escapeHTML(product.description)}</p>
        <div class="card-actions">
          <button type="button" class="btn" data-add="${escapeHTML(product.id)}" ${product.stock < 1 ? "disabled" : ""}>${product.stock < 1 ? "Out of stock" : "Add to cart"}</button>
          <button type="button" class="btn ghost" data-wish="${escapeHTML(product.id)}" aria-pressed="${saved ? "true" : "false"}">${saved ? "Saved" : "Save"}</button>
        </div>
      </article>
    `;
  }).join("");
  bindImages($("grid"));
}

function updateCounts(state) {
  $("cart-count").textContent = String(cartCount(state.cart));
  $("wish-count").textContent = String(state.wishlist.length);
  $("cart-open").setAttribute("aria-label", `Cart, ${cartCount(state.cart)} items`);
  $("wish-link").setAttribute("aria-label", `Wishlist, ${state.wishlist.length} items`);
}

function renderCart() {
  const state = loadState();
  const lines = cartItems(state);
  const body = $("cart-body");
  if (!lines.length) {
    body.innerHTML = `<p>The cart is empty.</p><p class="demo-line"><a href="${catalogueHash}">Back to the catalogue</a></p>`;
    return;
  }
  const totals = calcTotals(lines.map((line) => ({ price: line.product.price, qty: line.qty })));
  body.innerHTML = `
    ${lines.map((line) => `
      <div class="line">
        <div>
          <h3><a href="#/product/${encodeURIComponent(line.id)}">${escapeHTML(line.product.name)}</a></h3>
          <p class="price">${formatINR(line.lineTotal)}</p>
          <div class="qty">
            <button type="button" data-dec="${escapeHTML(line.id)}" aria-label="Decrease ${escapeHTML(line.product.name)}">−</button>
            <label class="sr-only" for="qty-${escapeHTML(line.id)}">Quantity for ${escapeHTML(line.product.name)}</label>
            <input id="qty-${escapeHTML(line.id)}" type="number" min="1" max="${line.product.stock}" value="${line.qty}" data-qty="${escapeHTML(line.id)}">
            <button type="button" data-inc="${escapeHTML(line.id)}" aria-label="Increase ${escapeHTML(line.product.name)}">+</button>
          </div>
        </div>
        <button type="button" class="btn ghost" data-remove="${escapeHTML(line.id)}">Remove</button>
      </div>
    `).join("")}
    <div class="totals">
      <div><span>Subtotal</span><span>${formatINR(totals.subtotal)}</span></div>
      <div><span>GST 18%</span><span>${formatINR(totals.gst)}</span></div>
      <div><span>Shipping${totals.shipping === 0 ? " (none over ₹2,500)" : ""}</span><span>${formatINR(totals.shipping)}</span></div>
      <div><span>Total</span><span>${formatINR(totals.total)}</span></div>
    </div>
    <a class="btn" href="#/checkout">Checkout</a>
    <p class="demo-line">Demonstration shop. No payment is taken.</p>
  `;
}

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const revealObserver = reduceMotion ? null : new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add("is-in");
    revealObserver.unobserve(entry.target);
  }
}, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

function watchReveal(root = document) {
  root.querySelectorAll(".reveal").forEach((el) => {
    if (el.classList.contains("is-in")) return;
    const visible = el.getBoundingClientRect().top < window.innerHeight * 0.92;
    if (reduceMotion || visible) {
      el.classList.add("is-in");
      return;
    }
    revealObserver.observe(el);
  });
}

function renderTicker(state) {
  const track = $("ticker");
  if (!track) return;
  const bits = state.products.slice(0, 14).map((product) => `${product.name}  ${formatINR(product.price)}`);
  const line = bits.join("   ·   ");
  track.innerHTML = `<span>${escapeHTML(line)}</span><span>${escapeHTML(line)}</span>`;
}

function finishClose() {
  $("scrim").hidden = true;
  $("cart-drawer").hidden = true;
  $("cart-open").setAttribute("aria-expanded", "false");
  $("site-header").inert = false;
  $("content").inert = false;
  $("site-footer").inert = false;
  if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
}

function openCart() {
  if (cartOpen) return;
  lastFocus = document.activeElement;
  cartOpen = true;
  $("scrim").hidden = false;
  $("cart-drawer").hidden = false;
  $("cart-open").setAttribute("aria-expanded", "true");
  $("site-header").inert = true;
  $("content").inert = true;
  $("site-footer").inert = true;
  renderCart();
  window.requestAnimationFrame(() => {
    $("scrim").classList.add("is-open");
    $("cart-drawer").classList.add("is-open");
    $("cart-close").focus();
  });
}

function closeCart() {
  if (!cartOpen) return;
  cartOpen = false;
  $("scrim").classList.remove("is-open");
  $("cart-drawer").classList.remove("is-open");
  if (reduceMotion) {
    finishClose();
    return;
  }
  const drawer = $("cart-drawer");
  const timer = window.setTimeout(finishClose, 420);
  drawer.addEventListener("transitionend", function onEnd(event) {
    if (event.propertyName !== "transform") return;
    window.clearTimeout(timer);
    drawer.removeEventListener("transitionend", onEnd);
    finishClose();
  });
}

function showHome() {
  $("view-home").hidden = false;
  $("view-sub").hidden = true;
  document.title = "Haat";
}

function showSub(html, title) {
  $("view-home").hidden = true;
  const sub = $("view-sub");
  sub.hidden = false;
  sub.innerHTML = html;
  bindImages(sub);
  document.title = `${title} — Haat`;
  const heading = sub.querySelector("h1");
  if (heading) {
    heading.tabIndex = -1;
    if (!cartOpen) heading.focus();
  }
  watchReveal(sub);
}

function renderProduct(id) {
  const state = loadState();
  const product = state.products.find((item) => item.id === id);
  if (!product) {
    showSub(`<p class="back"><a href="${catalogueHash}">Catalogue</a></p><h1>Not in the catalogue</h1><p>That piece is not listed.</p>`, "Not listed");
    return;
  }
  const saved = state.wishlist.includes(product.id);
  const src = imageSrc(product.image, base);
  showSub(`
    <p class="back"><a href="${catalogueHash}">Catalogue</a></p>
    <article class="detail">
      <img src="${escapeHTML(src)}" alt="${escapeHTML(product.imageAlt || product.name)}" width="800" height="1000">
      <div>
        <p class="sku">${escapeHTML(product.id)}</p>
        <h1>${escapeHTML(product.name)}</h1>
        <p class="meta">${escapeHTML(categoryName(state, product.categoryId))} · ${product.rating == null ? "Not yet rated" : `${product.rating.toFixed(1)} out of 5`} · ${escapeHTML(stockLabel(product.stock))}</p>
        <p class="price">${formatINR(product.price)}</p>
        ${product.was && product.was > product.price ? `<p class="was">Was ${formatINR(product.was)}</p>` : ""}
        <p class="desc">${escapeHTML(product.description)}</p>
        <div class="qty">
          <button type="button" id="detail-dec" aria-label="Decrease quantity" ${product.stock < 1 ? "disabled" : ""}>−</button>
          <label class="sr-only" for="detail-qty">Quantity</label>
          <input id="detail-qty" type="number" min="1" max="${Math.max(product.stock, 1)}" value="1" ${product.stock < 1 ? "disabled" : ""}>
          <button type="button" id="detail-inc" aria-label="Increase quantity" ${product.stock < 1 ? "disabled" : ""}>+</button>
        </div>
        <div class="card-actions">
          <button type="button" class="btn" id="detail-add" ${product.stock < 1 ? "disabled" : ""}>${product.stock < 1 ? "Out of stock" : "Add to cart"}</button>
          <button type="button" class="btn ghost" id="detail-wish" aria-pressed="${saved ? "true" : "false"}">${saved ? "Saved" : "Save"}</button>
        </div>
      </div>
    </article>
  `, product.name);
  const qty = $("detail-qty");
  const clamp = () => {
    const n = Math.max(1, Math.min(product.stock, Math.floor(Number(qty.value) || 1)));
    qty.value = String(n);
    return n;
  };
  $("detail-dec")?.addEventListener("click", () => { qty.value = String(Math.max(1, clamp() - 1)); });
  $("detail-inc")?.addEventListener("click", () => { qty.value = String(Math.min(product.stock, clamp() + 1)); });
  $("detail-add")?.addEventListener("click", () => addProduct(product.id, clamp()));
  $("detail-wish")?.addEventListener("click", (event) => wishProduct(product.id, event.currentTarget));
}

function renderWishlist() {
  const state = loadState();
  const items = state.wishlist.map((id) => state.products.find((product) => product.id === id)).filter(Boolean);
  const rows = items.length ? `<ul class="wish-list">${items.map((product) => `
    <li>
      <a href="#/product/${encodeURIComponent(product.id)}" aria-label="${escapeHTML(product.name)}"><img src="${escapeHTML(imageSrc(product.image, base))}" alt="" width="96" height="120"></a>
      <div>
        <h2><a href="#/product/${encodeURIComponent(product.id)}">${escapeHTML(product.name)}</a></h2>
        <p class="price">${formatINR(product.price)}</p>
        <p class="meta">${escapeHTML(stockLabel(product.stock))}</p>
      </div>
      <div class="row-actions">
        <button type="button" class="btn" data-add="${escapeHTML(product.id)}" ${product.stock < 1 ? "disabled" : ""}>${product.stock < 1 ? "Out of stock" : "Add to cart"}</button>
        <button type="button" class="btn ghost" data-wish="${escapeHTML(product.id)}" aria-pressed="true">Remove</button>
      </div>
    </li>
  `).join("")}</ul>` : `<p>Nothing saved.</p>`;
  showSub(`<p class="back"><a href="${catalogueHash}">Catalogue</a></p><h1>Wishlist</h1>${rows}`, "Wishlist");
}

function field(id, label, control, error) {
  return `
    <div class="field${id === "address" || id === "note" ? " wide" : ""}">
      <label for="${id}"><span>${label}</span></label>
      ${control}
      ${error ? `<p class="field-error" id="${id}-error">${escapeHTML(error)}</p>` : ""}
    </div>
  `;
}

function renderCheckout(errors = {}, values = {}) {
  const state = loadState();
  const lines = cartItems(state);
  if (!lines.length) {
    showSub(`<p class="back"><a href="${catalogueHash}">Catalogue</a></p><h1>Checkout</h1><p>The cart is empty.</p>`, "Checkout");
    return;
  }
  const totals = calcTotals(lines.map((line) => ({ price: line.product.price, qty: line.qty })));
  const val = (name) => escapeHTML(values[name] || "");
  const invalid = (name) => errors[name] ? ` aria-invalid="true" aria-describedby="${name}-error"` : "";
  const options = [`<option value="">Select a state</option>`]
    .concat(STATES.map((name) => `<option value="${escapeHTML(name)}"${values.state === name ? " selected" : ""}>${escapeHTML(name)}</option>`))
    .join("");
  showSub(`
    <p class="back"><a href="${catalogueHash}">Catalogue</a></p>
    <div class="slip">
      <h1>Checkout</h1>
      <p class="demo-line">Demonstration shop. No payment is taken and nothing will be sent.</p>
      ${errors.form ? `<p class="form-error" role="alert">${escapeHTML(errors.form)}</p>` : ""}
      <form id="checkout-form" class="form-grid" novalidate>
        ${field("name", "Full name", `<input id="name" name="name" autocomplete="name" value="${val("name")}"${invalid("name")} required>`, errors.name)}
        ${field("email", "Email", `<input id="email" name="email" type="email" autocomplete="email" value="${val("email")}"${invalid("email")} required>`, errors.email)}
        ${field("phone", "Mobile", `<input id="phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" value="${val("phone")}"${invalid("phone")} required>`, errors.phone)}
        ${field("address", "Address", `<input id="address" name="address" autocomplete="street-address" value="${val("address")}"${invalid("address")} required>`, errors.address)}
        ${field("city", "City", `<input id="city" name="city" autocomplete="address-level2" value="${val("city")}"${invalid("city")} required>`, errors.city)}
        ${field("state", "State", `<select id="state" name="state" autocomplete="address-level1"${invalid("state")} required>${options}</select>`, errors.state)}
        ${field("pin", "PIN code", `<input id="pin" name="pin" inputmode="numeric" autocomplete="postal-code" value="${val("pin")}"${invalid("pin")} required>`, errors.pin)}
        ${field("note", "Note, optional", `<textarea id="note" name="note"${invalid("note")}>${val("note")}</textarea>`, errors.note)}
        <div class="wide">
          <div class="totals">
            <div><span>Subtotal</span><span>${formatINR(totals.subtotal)}</span></div>
            <div><span>GST 18%</span><span>${formatINR(totals.gst)}</span></div>
            <div><span>Shipping</span><span>${formatINR(totals.shipping)}</span></div>
            <div><span>Total</span><span>${formatINR(totals.total)}</span></div>
          </div>
          <button type="submit" class="btn">Place order</button>
        </div>
      </form>
    </div>
  `, "Checkout");
  $("checkout-form").addEventListener("submit", onCheckout);
  const first = Object.keys(errors)[0];
  if (first && $(first)) $(first).focus();
}

function onCheckout(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
  const state = loadState();
  const result = placeOrder(state, data);
  if (!result.ok) {
    renderCheckout(result.errors, data);
    return;
  }
  saveState(result.state);
  updateCounts(result.state);
  location.hash = `#/order/${encodeURIComponent(result.order.id)}`;
}

function renderOrder(id) {
  const state = loadState();
  const order = state.orders.find((item) => item.id === id);
  if (!order) {
    showSub(`<p class="back"><a href="${catalogueHash}">Catalogue</a></p><h1>No such order</h1>`, "No such order");
    return;
  }
  showSub(`
    <p class="back"><a href="${catalogueHash}">Catalogue</a></p>
    <div class="slip">
      <h1>Order placed</h1>
      <p class="oid">${escapeHTML(order.id)}</p>
      <p>This is a demonstration shop. No payment was taken, and nothing will be sent.</p>
      <p class="meta">${escapeHTML(order.customer.name)} · ${escapeHTML(order.customer.city)}</p>
      <ul class="index">
        ${order.items.map((item, index) => `
          <li>
            <span class="num">${String(index + 1).padStart(2, "0")}</span>
            <span>${escapeHTML(item.name)} × ${item.qty}</span>
            <span class="price">${formatINR(item.price * item.qty)}</span>
          </li>
        `).join("")}
      </ul>
      <div class="totals">
        <div><span>Subtotal</span><span>${formatINR(order.subtotal)}</span></div>
        <div><span>GST 18%</span><span>${formatINR(order.gst)}</span></div>
        <div><span>Shipping</span><span>${formatINR(order.shipping)}</span></div>
        <div><span>Total</span><span>${formatINR(order.total)}</span></div>
      </div>
    </div>
  `, order.id);
}

function renderJournal(slug) {
  const article = document.getElementById(`article-${slug}`);
  if (!article) {
    showSub(`<p class="back"><a href="#/">Catalogue</a></p><h1>Not in the journal</h1>`, "Not in the journal");
    return;
  }
  showSub(`<p class="back"><a href="#/">Catalogue</a></p><div class="article">${article.innerHTML}</div>`, article.dataset.title);
}

function renderHome(state) {
  showHome();
  catalogueHash = catalogueHref();
  renderNav(state);
  renderDeal(state);
  renderLists(state);
  renderGrid(state);
  updateCounts(state);
  renderTicker(state);
  watchReveal($("view-home"));
}

function route() {
  const state = loadState();
  renderTicker(state);
  const { parts } = parseHash();
  readFilters();
  updateCounts(state);
  if (!parts.length) {
    renderHome(state);
    return;
  }
  renderNav(state);
  if (parts[0] === "product" && parts[1]) renderProduct(decodeURIComponent(parts[1]));
  else if (parts[0] === "wishlist") renderWishlist();
  else if (parts[0] === "checkout") {
    closeCart();
    renderCheckout();
  } else if (parts[0] === "order" && parts[1]) renderOrder(decodeURIComponent(parts[1]));
  else if (parts[0] === "journal" && parts[1]) renderJournal(parts[1]);
  else showSub(`<p class="back"><a href="#/">Catalogue</a></p><h1>Not found</h1>`, "Not found");
}

function addProduct(id, qty = 1) {
  const state = loadState();
  const product = state.products.find((item) => item.id === id);
  if (!product || product.stock < 1) return;
  const have = state.cart.find((line) => line.id === id)?.qty ?? 0;
  if (have >= product.stock) {
    announce(`Only ${product.stock} of ${product.name} in stock.`);
    return;
  }
  const next = addLine(state, id, qty);
  const line = next.cart.find((item) => item.id === id);
  saveState(next);
  updateCounts(next);
  if (cartOpen) renderCart();
  announce(`${product.name} added. ${line.qty} in the cart.`);
}

function wishProduct(id, button) {
  const state = loadState();
  if (!state.products.some((product) => product.id === id)) return;
  const next = toggleWish(state, id);
  saveState(next);
  updateCounts(next);
  const on = next.wishlist.includes(id);
  if (button) {
    button.setAttribute("aria-pressed", on ? "true" : "false");
    button.textContent = button.dataset.wish && location.hash.startsWith("#/wishlist") ? "Remove" : (on ? "Saved" : "Save");
  }
  const product = state.products.find((item) => item.id === id);
  announce(on ? `${product.name} saved.` : `${product.name} removed from the wishlist.`);
  if (location.hash.startsWith("#/wishlist")) renderWishlist();
}

function onClick(event) {
  const add = event.target.closest("[data-add]");
  if (add) {
    addProduct(add.dataset.add, 1);
    return;
  }
  const wish = event.target.closest("[data-wish]");
  if (wish) {
    wishProduct(wish.dataset.wish, wish);
    return;
  }
  if (event.target.id === "empty-clear") {
    clearFilters();
  }
}

function clearFilters() {
  filters.q = "";
  filters.cat = "all";
  filters.min = "";
  filters.max = "";
  filters.sort = "newest";
  syncControls();
  if ((location.hash || "#/").startsWith("#/product") || location.hash.startsWith("#/wishlist") || location.hash.startsWith("#/checkout") || location.hash.startsWith("#/order") || location.hash.startsWith("#/journal")) {
    location.hash = catalogueHref();
    return;
  }
  writeFilters();
  const state = loadState();
  renderNav(state);
  renderGrid(state);
}

function trapCart(event) {
  if (!cartOpen || event.key !== "Tab") return;
  const nodes = [...$("cart-drawer").querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])')];
  if (!nodes.length) return;
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function boot() {
  $("search-form").addEventListener("submit", (event) => event.preventDefault());
  $("q").addEventListener("input", () => {
    filters.q = $("q").value.trim();
    if (!(location.hash || "#/").startsWith("#/") || (location.hash || "#/").slice(2).startsWith("/")) {
      location.hash = catalogueHref();
      return;
    }
    const { parts } = parseHash();
    if (parts.length) {
      location.hash = catalogueHref();
      return;
    }
    writeFilters();
    renderGrid(loadState());
    renderNav(loadState());
  });
  $("filter-form").addEventListener("change", (event) => {
    if (event.target.name === "cat") filters.cat = event.target.value;
    if (event.target.id === "sort") filters.sort = event.target.value;
    const { parts } = parseHash();
    if (parts.length) {
      location.hash = catalogueHref();
      return;
    }
    writeFilters();
    const state = loadState();
    renderNav(state);
    renderGrid(state);
  });
  $("min").addEventListener("input", onPrice);
  $("max").addEventListener("input", onPrice);
  $("clear-filters").addEventListener("click", clearFilters);
  $("cart-open").addEventListener("click", () => {
    renderCart();
    openCart();
  });
  $("cart-close").addEventListener("click", closeCart);
  $("scrim").addEventListener("click", closeCart);
  $("content").addEventListener("click", onClick);
  $("cart-body").addEventListener("click", (event) => {
    const dec = event.target.closest("[data-dec]");
    const inc = event.target.closest("[data-inc]");
    const remove = event.target.closest("[data-remove]");
    if (!dec && !inc && !remove) return;
    const state = loadState();
    const id = (dec || inc || remove).dataset.dec || (dec || inc || remove).dataset.inc || remove.dataset.remove;
    const current = state.cart.find((line) => line.id === id)?.qty ?? 1;
    const qty = remove ? 0 : inc ? current + 1 : Math.max(1, current - 1);
    const adjusted = setQty(state, id, qty);
    saveState(adjusted);
    updateCounts(adjusted);
    renderCart();
    announce("Cart updated.");
  });
  $("cart-body").addEventListener("change", (event) => {
    const input = event.target.closest("[data-qty]");
    if (!input) return;
    const state = loadState();
    const next = setQty(state, input.dataset.qty, Number(input.value));
    saveState(next);
    updateCounts(next);
    renderCart();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && cartOpen) {
      event.preventDefault();
      closeCart();
    }
    trapCart(event);
  });
  window.addEventListener("hashchange", () => {
    if (cartOpen && location.hash.startsWith("#/checkout")) closeCart();
    route();
  });
  window.addEventListener("storage", (event) => {
    if (!event.key || event.key.startsWith("haat.")) route();
  });
  window.setInterval(() => {
    const clock = $("deal-clock");
    if (clock) clock.textContent = formatClock(msUntilMidnight());
  }, 1000);
  if (!location.hash) history.replaceState(null, "", "#/");
  const header = $("site-header");
  const onScroll = () => header.classList.toggle("is-shrunk", window.scrollY > 24);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  route();
}

function onPrice() {
  filters.min = $("min").value;
  filters.max = $("max").value;
  const { parts } = parseHash();
  if (parts.length) {
    location.hash = catalogueHref();
    return;
  }
  writeFilters();
  renderGrid(loadState());
}

function setQty(state, id, qty) {
  const product = state.products.find((item) => item.id === id);
  if (!product) return { ...state, cart: state.cart.filter((line) => line.id !== id) };
  const amount = Math.max(0, Math.min(product.stock, Math.floor(Number(qty) || 0)));
  const cart = [];
  let seen = false;
  for (const line of state.cart) {
    if (line.id !== id) cart.push(line);
    else if (amount > 0) {
      cart.push({ id, qty: amount });
      seen = true;
    }
  }
  if (!seen && amount > 0) cart.push({ id, qty: amount });
  return { ...state, cart };
}

boot();
