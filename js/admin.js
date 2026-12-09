import { isSignedIn, passwordMatches, signIn, signOut } from "./auth.js";
import { loadState, resetDemo, saveState } from "./store.js";
import {
  addCategory,
  changeStatus,
  chartSVG,
  deleteCategory,
  deleteProduct,
  escapeHTML,
  formatDate,
  formatINR,
  imageSrc,
  last7Days,
  ordersToCSV,
  overviewStats,
  recentOrders,
  renameCategory,
  setStock,
  STATUSES,
  upsertProduct
} from "./format.js";

const base = document.body.dataset.base || "";
const main = document.getElementById("admin-main");
let productSort = { key: "name", dir: 1 };
let productQuery = "";
let formError = "";

const $ = (id) => document.getElementById(id);

function announce(message) {
  const live = $("live");
  live.textContent = "";
  window.setTimeout(() => { live.textContent = message; }, 30);
}

function parseHash() {
  const raw = (location.hash || "#/").replace(/^#/, "") || "/";
  const parts = raw.split("?")[0].split("/").filter(Boolean);
  return parts;
}

function categoryName(state, id) {
  return state.categories.find((category) => category.id === id)?.name || "—";
}

function showShell(on) {
  $("gate").hidden = on;
  $("shell").hidden = !on;
  $("admin-header").hidden = !on;
  document.title = on ? "Admin — Haat" : "Sign in — Haat";
}

function markNav(parts) {
  const key = parts[0] || "";
  document.querySelectorAll(".admin-nav a").forEach((link) => {
    if ((link.dataset.route || "") === key) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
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

function renderOverview(state) {
  const stats = overviewStats(state);
  const days = last7Days(state.orders);
  const rows = days.map((day) => `<tr><th scope="row">${escapeHTML(day.label)}</th><td>${day.count}</td></tr>`).join("");
  const recent = recentOrders(state.orders, 5);
  main.innerHTML = `
    <h1>Overview</h1>
    <p class="admin-note">Figures are from orders stored in this browser. Revenue and the average exclude cancelled orders.</p>
    <dl class="stats">
      <div><dt>Orders</dt><dd>${stats.orders}</dd></div>
      <div><dt>Revenue</dt><dd>${formatINR(stats.revenue)}</dd></div>
      <div><dt>Average order</dt><dd>${stats.average == null ? "—" : formatINR(stats.average)}</dd></div>
      <div><dt>Low stock</dt><dd>${stats.lowStock}</dd></div>
    </dl>
    <figure class="chart">
      <figcaption>Orders per day</figcaption>
      ${chartSVG(days)}
      <table class="sr-only">
        <caption>Orders per day for the last 7 days</caption>
        <thead><tr><th scope="col">Day</th><th scope="col">Orders</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </figure>
    <div class="section-head"><h2>Recent orders</h2><span>${String(Math.min(recent.length, 5)).padStart(2, "0")}</span></div>
    ${recent.length ? orderTable(recent, false) : `<p>No orders yet. A checkout on the shop will land here.</p>`}
  `;
}

function orderTable(orders, withStatus) {
  return `
    <div class="table-wrap">
      <table>
        <caption>Orders</caption>
        <thead>
          <tr>
            <th scope="col">Order</th>
            <th scope="col">Date</th>
            <th scope="col">Customer</th>
            <th scope="col">Total</th>
            <th scope="col">Status</th>
            <th scope="col"><span class="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody>
          ${orders.map((order) => `
            <tr>
              <td class="sku">${escapeHTML(order.id)}</td>
              <td>${escapeHTML(formatDate(order.createdAt))}</td>
              <td>${escapeHTML(order.customer.name)}</td>
              <td class="price">${formatINR(order.total)}</td>
              <td>${withStatus ? statusSelect(order) : escapeHTML(order.status)}</td>
              <td><a href="#/orders/${encodeURIComponent(order.id)}">View</a></td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function statusSelect(order) {
  const options = STATUSES.map((status) => `<option value="${status}"${status === order.status ? " selected" : ""}>${status}</option>`).join("");
  return `<label class="sr-only" for="st-${escapeHTML(order.id)}">Status for ${escapeHTML(order.id)}</label>
    <select id="st-${escapeHTML(order.id)}" data-status="${escapeHTML(order.id)}">${options}</select>`;
}

function sortedProducts(state) {
  const q = productQuery.trim().toLowerCase();
  let list = state.products.filter((product) => {
    if (!q) return true;
    const category = categoryName(state, product.categoryId).toLowerCase();
    return `${product.name} ${product.description} ${category}`.toLowerCase().includes(q);
  });
  const dir = productSort.dir;
  const key = productSort.key;
  list.sort((a, b) => {
    if (key === "price" || key === "stock") return (a[key] - b[key]) * dir;
    if (key === "featured") return (Number(a.featured) - Number(b.featured)) * dir;
    if (key === "category") return categoryName(state, a.categoryId).localeCompare(categoryName(state, b.categoryId)) * dir;
    return a.name.localeCompare(b.name) * dir;
  });
  return list;
}

function sortHeader(key, label) {
  const active = productSort.key === key;
  const aria = active ? (productSort.dir === 1 ? "ascending" : "descending") : "none";
  return `<th scope="col" aria-sort="${aria}"><button type="button" data-sort="${key}">${label}</button></th>`;
}

function renderProducts(state) {
  const list = sortedProducts(state);
  const focus = document.activeElement?.id === "product-search" ? $("product-search")?.selectionStart : null;
  main.innerHTML = `
    <div class="toolbar">
      <div class="field">
        <label for="product-search"><span>Search products</span></label>
        <input id="product-search" type="search" value="${escapeHTML(productQuery)}">
      </div>
      <a class="btn" href="#/products/new">Add a product</a>
    </div>
    <div class="table-wrap">
      <table>
        <caption>${list.length} products</caption>
        <thead>
          <tr>
            ${sortHeader("name", "Name")}
            ${sortHeader("category", "Category")}
            ${sortHeader("price", "Price")}
            ${sortHeader("stock", "Stock")}
            ${sortHeader("featured", "Featured")}
            <th scope="col"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          ${list.map((product) => `
            <tr>
              <td>${escapeHTML(product.name)}</td>
              <td>${escapeHTML(categoryName(state, product.categoryId))}</td>
              <td class="price">${formatINR(product.price)}</td>
              <td>
                <label class="sr-only" for="stock-${escapeHTML(product.id)}">Stock for ${escapeHTML(product.name)}</label>
                <input id="stock-${escapeHTML(product.id)}" type="number" min="0" max="9999" step="1" value="${product.stock}" data-stock="${escapeHTML(product.id)}">
              </td>
              <td>${product.featured ? "Yes" : "No"}</td>
              <td class="row-actions">
                <a href="#/products/edit/${encodeURIComponent(product.id)}">Edit</a>
                <button type="button" class="btn ghost" data-delete="${escapeHTML(product.id)}">Delete</button>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
  const search = $("product-search");
  if (focus != null && search) {
    search.focus();
    search.setSelectionRange(focus, focus);
  }
}

function productForm(state, product, errors = {}) {
  const value = product || { name: "", categoryId: state.categories[0]?.id || "", price: "", stock: "", image: "", description: "", featured: false };
  const invalid = (name) => errors[name] ? ` aria-invalid="true" aria-describedby="${name}-error"` : "";
  const err = (name) => errors[name] ? `<p class="field-error" id="${name}-error">${escapeHTML(errors[name])}</p>` : "";
  const options = state.categories.map((category) => `
    <option value="${escapeHTML(category.id)}"${category.id === value.categoryId ? " selected" : ""}>${escapeHTML(category.name)}</option>
  `).join("");
  const src = value.image ? imageSrc(value.image, base) : "";
  return `
    <p class="back"><a href="#/products">Products</a></p>
    <h1>${product?.id ? "Edit product" : "New product"}</h1>
    ${errors.form ? `<p class="form-error" role="alert">${escapeHTML(errors.form)}</p>` : ""}
    <form id="product-form" class="form-grid" novalidate>
      <div class="field">
        <label for="name"><span>Name</span></label>
        <input id="name" name="name" value="${escapeHTML(value.name)}"${invalid("name")} required>
        ${err("name")}
      </div>
      <div class="field">
        <label for="categoryId"><span>Category</span></label>
        <select id="categoryId" name="categoryId"${invalid("categoryId")}>${options}</select>
        ${err("categoryId")}
      </div>
      <div class="field">
        <label for="price"><span>Price (₹)</span></label>
        <input id="price" name="price" inputmode="numeric" value="${escapeHTML(value.price)}"${invalid("price")} required>
        ${err("price")}
      </div>
      <div class="field">
        <label for="stock"><span>Stock</span></label>
        <input id="stock" name="stock" inputmode="numeric" value="${escapeHTML(value.stock)}"${invalid("stock")} required>
        ${err("stock")}
      </div>
      <div class="field wide">
        <label for="image"><span>Image URL</span></label>
        <input id="image" name="image" value="${escapeHTML(value.image)}"${invalid("image")} required>
        ${err("image")}
      </div>
      <div class="field wide">
        <label for="description"><span>Description</span></label>
        <textarea id="description" name="description"${invalid("description")} required>${escapeHTML(value.description)}</textarea>
        ${err("description")}
      </div>
      <label class="check-row wide">
        <input type="checkbox" name="featured" ${value.featured ? "checked" : ""}>
        Featured
      </label>
      <div class="preview wide">${src ? `<img src="${escapeHTML(src)}" alt="Preview of the product photograph" width="800" height="1000">` : ""}</div>
      <div class="row-actions wide">
        <button type="submit" class="btn">Save product</button>
        ${product?.id ? `<button type="button" class="btn ghost" id="delete-product" data-delete="${escapeHTML(product.id)}">Delete</button>` : ""}
      </div>
    </form>
  `;
}

function renderProductEditor(state, id) {
  const product = id ? state.products.find((item) => item.id === id) : null;
  if (id && !product) {
    main.innerHTML = `<p class="back"><a href="#/products">Products</a></p><h1>Not listed</h1>`;
    return;
  }
  main.innerHTML = productForm(state, product);
  bindImages(main);
  wireProductForm(product?.id);
}

function readProductForm(form) {
  const data = new FormData(form);
  return {
    name: String(data.get("name") || ""),
    categoryId: String(data.get("categoryId") || ""),
    price: String(data.get("price") || ""),
    stock: String(data.get("stock") || ""),
    image: String(data.get("image") || ""),
    description: String(data.get("description") || ""),
    featured: data.get("featured") === "on"
  };
}

function wireProductForm(id) {
  const form = $("product-form");
  if (!form || form.dataset.bound === "1") return;
  form.dataset.bound = "1";
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = readProductForm(form);
    const current = loadState();
    const result = upsertProduct(current, input, id);
    if (!result.ok) {
      main.innerHTML = productForm(current, { ...input, id }, result.errors);
      bindImages(main);
      wireProductForm(id);
      const first = Object.keys(result.errors)[0];
      if (first && first !== "form") document.getElementById(first)?.focus();
      return;
    }
    saveState(result.state);
    announce(id ? "Product saved." : "Product added.");
    location.hash = "#/products";
  });
  form.querySelector("#image")?.addEventListener("input", (event) => {
    const preview = form.querySelector(".preview");
    const src = imageSrc(event.target.value.trim(), base);
    preview.innerHTML = src ? `<img src="${escapeHTML(src)}" alt="Preview of the product photograph" width="800" height="1000">` : "";
    bindImages(preview);
  });
  form.querySelector("#delete-product")?.addEventListener("click", () => {
    if (!id) return;
    const state = loadState();
    const product = state.products.find((item) => item.id === id);
    if (!product) return;
    if (!window.confirm(`Delete ${product.name}?`)) return;
    saveState(deleteProduct(state, id));
    announce("Product deleted.");
    location.hash = "#/products";
  });
}

function renderOrders(state) {
  main.innerHTML = `
    <h1>Orders</h1>
    <p class="admin-note">Every checkout on the shop is stored here, in this browser.</p>
    ${state.orders.length ? orderTable(recentOrders(state.orders, state.orders.length), true) : `<p>No orders yet.</p>`}
  `;
}

function renderOrder(state, id) {
  const order = state.orders.find((item) => item.id === id);
  if (!order) {
    main.innerHTML = `<p class="back"><a href="#/orders">Orders</a></p><h1>No such order</h1>`;
    return;
  }
  main.innerHTML = `
    <p class="back"><a href="#/orders">Orders</a></p>
    <h1>${escapeHTML(order.id)}</h1>
    <p class="meta">${escapeHTML(formatDate(order.createdAt))}</p>
    <div class="field status-field">
      <label for="detail-status"><span>Status</span></label>
      <select id="detail-status" data-status="${escapeHTML(order.id)}">
        ${STATUSES.map((status) => `<option value="${status}"${status === order.status ? " selected" : ""}>${status}</option>`).join("")}
      </select>
    </div>
    <p id="status-error" class="form-error" role="alert"></p>
    <h2>Customer</h2>
    <p>${escapeHTML(order.customer.name)}<br>${escapeHTML(order.customer.email)}<br>${escapeHTML(order.customer.phone)}</p>
    <p>${escapeHTML(order.customer.address)}<br>${escapeHTML(order.customer.city)}, ${escapeHTML(order.customer.state)} ${escapeHTML(order.customer.pin)}</p>
    ${order.customer.note ? `<p class="meta">${escapeHTML(order.customer.note)}</p>` : ""}
    <h2>Items</h2>
    <div class="table-wrap">
      <table>
        <caption>Items in ${escapeHTML(order.id)}</caption>
        <thead><tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Price</th><th scope="col">Line</th></tr></thead>
        <tbody>
          ${order.items.map((item) => `
            <tr>
              <td>${escapeHTML(item.name)}</td>
              <td>${item.qty}</td>
              <td>${formatINR(item.price)}</td>
              <td class="price">${formatINR(item.price * item.qty)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
    <div class="totals">
      <div><span>Subtotal</span><span>${formatINR(order.subtotal)}</span></div>
      <div><span>GST 18%</span><span>${formatINR(order.gst)}</span></div>
      <div><span>Shipping</span><span>${formatINR(order.shipping)}</span></div>
      <div><span>Total</span><span>${formatINR(order.total)}</span></div>
    </div>
  `;
}

function renderCategories(state) {
  main.innerHTML = `
    <h1>Categories</h1>
    ${formError ? `<p class="form-error" role="alert">${escapeHTML(formError)}</p>` : ""}
    <form id="add-category" class="toolbar">
      <div class="field">
        <label for="cat-name"><span>New category</span></label>
        <input id="cat-name" name="name" required>
      </div>
      <button type="submit" class="btn">Add</button>
    </form>
    <div class="table-wrap">
      <table>
        <caption>Categories</caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Products</th>
            <th scope="col"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          ${state.categories.map((category) => {
            const count = state.products.filter((product) => product.categoryId === category.id).length;
            return `
              <tr>
                <td>
                  <label class="sr-only" for="rename-${escapeHTML(category.id)}">Rename ${escapeHTML(category.name)}</label>
                  <input id="rename-${escapeHTML(category.id)}" value="${escapeHTML(category.name)}" data-rename="${escapeHTML(category.id)}">
                </td>
                <td>${count}</td>
                <td class="row-actions">
                  <button type="button" class="btn ghost" data-rename-save="${escapeHTML(category.id)}">Rename</button>
                  <button type="button" class="btn ghost" data-delete-cat="${escapeHTML(category.id)}">Delete</button>
                </td>
              </tr>
            `;
          }).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderData() {
  main.innerHTML = `
    <h1>Data</h1>
    <p class="admin-note">The catalogue, cart, wishlist and orders live in local storage on this browser. Resetting puts back the original demo goods and clears orders.</p>
    <div class="row-actions">
      <button type="button" class="btn" id="export-orders">Export orders as CSV</button>
      <button type="button" class="btn ghost" id="reset-demo">Reset demo data</button>
    </div>
  `;
}

function render() {
  if (!isSignedIn()) {
    showShell(false);
    return;
  }
  showShell(true);
  const parts = parseHash();
  markNav(parts);
  const state = loadState();
  if (!parts.length) renderOverview(state);
  else if (parts[0] === "products" && parts[1] === "new") renderProductEditor(state, null);
  else if (parts[0] === "products" && parts[1] === "edit") renderProductEditor(state, decodeURIComponent(parts[2] || ""));
  else if (parts[0] === "products") renderProducts(state);
  else if (parts[0] === "orders" && parts[1]) renderOrder(state, decodeURIComponent(parts[1]));
  else if (parts[0] === "orders") renderOrders(state);
  else if (parts[0] === "categories") renderCategories(state);
  else if (parts[0] === "data") renderData();
  else main.innerHTML = `<h1>Not found</h1>`;
}

function applyStatus(id, status) {
  const state = loadState();
  const result = changeStatus(state, id, status);
  if (!result.ok) {
    announce(result.error);
    const note = $("status-error");
    if (note) note.textContent = result.error;
    render();
    return;
  }
  saveState(result.state);
  announce(`Order ${id} marked ${status}.`);
  render();
}

main.addEventListener("click", (event) => {
  const sort = event.target.closest("[data-sort]");
  if (sort) {
    const key = sort.dataset.sort;
    productSort = productSort.key === key ? { key, dir: productSort.dir * -1 } : { key, dir: 1 };
    renderProducts(loadState());
    return;
  }
  const del = event.target.closest("[data-delete]");
  if (del && event.target.id !== "delete-product") {
    const state = loadState();
    const product = state.products.find((item) => item.id === del.dataset.delete);
    if (!product) return;
    if (!window.confirm(`Delete ${product.name}?`)) return;
    saveState(deleteProduct(state, product.id));
    announce("Product deleted.");
    render();
    return;
  }
  const saveName = event.target.closest("[data-rename-save]");
  if (saveName) {
    const input = document.querySelector(`[data-rename="${saveName.dataset.renameSave}"]`);
    const result = renameCategory(loadState(), saveName.dataset.renameSave, input.value);
    formError = result.ok ? "" : result.error;
    if (result.ok) {
      saveState(result.state);
      announce("Category renamed.");
    }
    render();
    return;
  }
  const delCat = event.target.closest("[data-delete-cat]");
  if (delCat) {
    const result = deleteCategory(loadState(), delCat.dataset.deleteCat);
    formError = result.ok ? "" : result.error;
    if (result.ok) {
      saveState(result.state);
      announce("Category deleted.");
    }
    render();
    return;
  }
  if (event.target.id === "export-orders") {
    const orders = loadState().orders;
    const blob = new Blob([ordersToCSV(orders)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "haat-orders.csv";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    announce(orders.length ? "Orders exported." : "Exported an empty order file.");
  }
  if (event.target.id === "reset-demo") {
    if (!window.confirm("Replace the catalogue, orders, cart and wishlist with the original demo data?")) return;
    resetDemo();
    productQuery = "";
    formError = "";
    announce("Demo data reset.");
    location.hash = "#/";
    render();
  }
});

main.addEventListener("change", (event) => {
  const stock = event.target.closest("[data-stock]");
  if (stock) {
    const result = setStock(loadState(), stock.dataset.stock, stock.value);
    if (!result.ok) {
      announce(result.error);
      stock.value = String(loadState().products.find((item) => item.id === stock.dataset.stock)?.stock ?? "");
      return;
    }
    saveState(result.state);
    announce("Stock updated.");
    return;
  }
  const status = event.target.closest("[data-status]");
  if (status) applyStatus(status.dataset.status, status.value);
});

main.addEventListener("input", (event) => {
  if (event.target.id === "product-search") {
    productQuery = event.target.value;
    renderProducts(loadState());
  }
});

main.addEventListener("submit", (event) => {
  if (event.target.id !== "add-category") return;
  event.preventDefault();
  const name = new FormData(event.target).get("name");
  const result = addCategory(loadState(), name);
  formError = result.ok ? "" : result.error;
  if (result.ok) {
    saveState(result.state);
    announce("Category added.");
  }
  render();
});

$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const username = $("user").value.trim();
  const password = $("pass").value;
  let ok = false;
  try {
    ok = await passwordMatches(username, password);
  } catch {
    $("login-error").textContent = "Sign-in needs a secure page, such as https or localhost.";
    return;
  }
  if (!ok) {
    $("login-error").textContent = "That username and password do not match.";
    $("pass").focus();
    return;
  }
  $("login-error").textContent = "";
  $("pass").value = "";
  signIn();
  if (!location.hash || location.hash === "#") location.hash = "#/";
  render();
});

$("sign-out").addEventListener("click", () => {
  signOut();
  showShell(false);
  announce("Signed out.");
});

window.addEventListener("hashchange", render);
window.addEventListener("storage", (event) => {
  if (isSignedIn() && (!event.key || event.key.startsWith("haat."))) render();
});

render();
