import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";

class MemoryStorage {
  constructor() { this.map = new Map(); }
  getItem(key) { return this.map.has(key) ? this.map.get(key) : null; }
  setItem(key, value) { this.map.set(key, String(value)); }
  removeItem(key) { this.map.delete(key); }
}

globalThis.localStorage = new MemoryStorage();

const format = await import("../js/format.js");
const catalog = await import("../js/catalog.js");
const store = await import("../js/store.js");
const auth = await import("../js/auth.js");

const customer = {
  name: "Meera Iyer",
  email: "meera@example.com",
  phone: "9845012345",
  address: "12 Langford Road",
  city: "Bengaluru",
  state: "Karnataka",
  pin: "560025",
  note: ""
};

test("catalogue shape", () => {
  assert.equal(catalog.SEED_CATEGORIES.length, 6);
  assert.ok(catalog.SEED_PRODUCTS.length >= 24 && catalog.SEED_PRODUCTS.length <= 36);
  const ids = new Set();
  for (const product of catalog.SEED_PRODUCTS) {
    assert.equal(ids.has(product.id), false);
    ids.add(product.id);
    assert.ok(catalog.SEED_CATEGORIES.some((category) => category.id === product.categoryId));
    assert.equal(Number.isInteger(product.price), true);
    assert.ok(product.price > 0);
    assert.ok(product.description.length >= 10);
    assert.match(product.image, /^assets\/products\/.+\.jpg$/);
  }
  assert.equal(catalog.SEED_PRODUCTS.filter((product) => product.deal).length, 1);
});

test("money, tax and shipping", () => {
  assert.equal(format.formatINR(890), "₹890");
  assert.equal(format.formatINR(1460), "₹1,460");
  assert.equal(format.formatINR(100000), "₹1,00,000");
  const small = format.calcTotals([{ price: 1460, qty: 1 }]);
  assert.equal(small.subtotal, 1460);
  assert.equal(small.gst, 263);
  assert.equal(small.shipping, 80);
  assert.equal(small.total, 1803);
  const large = format.calcTotals([{ price: 2800, qty: 1 }]);
  assert.equal(large.gst, 504);
  assert.equal(large.shipping, 0);
  assert.equal(large.total, 3304);
});

test("filters and sorts", () => {
  const products = catalog.SEED_PRODUCTS;
  const categories = catalog.SEED_CATEGORIES;
  const ceramics = format.filterProducts(products, categories, { cat: "ceramics", sort: "price-asc" });
  assert.ok(ceramics.every((product) => product.categoryId === "ceramics"));
  assert.ok(ceramics.every((product, index) => index === 0 || product.price >= ceramics[index - 1].price));
  const priced = format.filterProducts(products, categories, { min: 400, max: 500, sort: "price-asc" });
  assert.ok(priced.every((product) => product.price >= 400 && product.price <= 500));
  const found = format.filterProducts(products, categories, { q: "assam" });
  assert.ok(found.some((product) => product.id === "pn-tea"));
  const rated = format.filterProducts(products, categories, { sort: "rating" });
  assert.ok(rated[0].rating >= rated[1].rating);
});

test("cart, order, stock and cancellation", () => {
  const base = {
    products: catalog.SEED_PRODUCTS.map((product) => ({ ...product })),
    categories: catalog.SEED_CATEGORIES.map((category) => ({ ...category })),
    cart: [],
    wishlist: [],
    orders: []
  };
  const cups = base.products.find((product) => product.id === "ce-cups");
  const before = cups.stock;
  let state = format.addLine(base, "ce-cups", 2);
  assert.equal(state.cart[0].qty, 2);
  state = format.addLine(state, "ce-cups", 100);
  assert.equal(state.cart[0].qty, before);
  state = format.toggleWish(state, "ce-cups");
  assert.deepEqual(state.wishlist, ["ce-cups"]);
  const bad = format.placeOrder(state, { ...customer, email: "nope" });
  assert.equal(bad.ok, false);
  const when = new Date(2026, 11, 9, 15, 0, 0);
  const placed = format.placeOrder(state, customer, when, new Uint8Array([1, 2, 3, 4]));
  assert.equal(placed.ok, true);
  assert.equal(placed.order.status, "Pending");
  assert.equal(placed.order.id, "HT-261209-BCDE");
  assert.equal(placed.state.cart.length, 0);
  assert.equal(placed.state.products.find((product) => product.id === "ce-cups").stock, 0);
  const cancelled = format.changeStatus(placed.state, placed.order.id, "Cancelled");
  assert.equal(cancelled.ok, true);
  assert.equal(cancelled.state.products.find((product) => product.id === "ce-cups").stock, before);
  const reopened = format.changeStatus(cancelled.state, placed.order.id, "Packed");
  assert.equal(reopened.ok, true);
  assert.equal(reopened.state.products.find((product) => product.id === "ce-cups").stock, 0);
  const blocked = format.changeStatus(
    { ...reopened.state, products: reopened.state.products.map((product) => product.id === "ce-cups" ? { ...product, stock: 0 } : product) },
    placed.order.id,
    "Cancelled"
  );
  assert.equal(blocked.ok, true);
  const drained = {
    ...blocked.state,
    products: blocked.state.products.map((product) => product.id === "ce-cups" ? { ...product, stock: 0 } : product)
  };
  const stuck = format.changeStatus(drained, placed.order.id, "Shipped");
  assert.equal(stuck.ok, false);
});

test("categories, products and csv", () => {
  let state = {
    products: [{ id: "a", name: "Bowl", categoryId: "ceramics", price: 100, stock: 2, image: "assets/products/ceramics-mug.jpg", description: "A small bowl for rice.", featured: false }],
    categories: [{ id: "ceramics", name: "Ceramics" }],
    cart: [{ id: "a", qty: 4 }],
    wishlist: ["a", "gone"],
    orders: []
  };
  state = format.reconcile(state);
  assert.equal(state.cart[0].qty, 2);
  assert.deepEqual(state.wishlist, ["a"]);
  const blocked = format.deleteCategory(state, "ceramics");
  assert.equal(blocked.ok, false);
  const renamed = format.renameCategory(state, "ceramics", "Clay");
  assert.equal(renamed.state.categories[0].name, "Clay");
  const added = format.addCategory(renamed.state, "Glass");
  assert.equal(added.ok, true);
  const invalid = format.upsertProduct(added.state, { name: "X", categoryId: "glass", price: "0", stock: "", image: "javascript:alert(1)", description: "short", featured: true });
  assert.equal(invalid.ok, false);
  const saved = format.upsertProduct(added.state, {
    name: "Clear tumbler",
    categoryId: "glass",
    price: "640",
    stock: "3",
    image: "https://images.unsplash.com/photo-example",
    description: "A clear tumbler for water.",
    featured: true
  });
  assert.equal(saved.ok, true);
  assert.equal(saved.state.products[0].name, "Clear tumbler");
  const stock = format.setStock(saved.state, "a", "1");
  assert.equal(stock.state.cart[0].qty, 1);
  const order = {
    id: 'HT-1',
    createdAt: "2026-12-09T00:00:00.000Z",
    status: "Pending",
    customer,
    items: [{ name: 'Bowl, "small"', qty: 1, price: 100 }],
    subtotal: 100,
    gst: 18,
    shipping: 80,
    total: 198
  };
  const csv = format.ordersToCSV([order]);
  assert.match(csv, /Bowl, ""small""/);
  assert.ok(csv.startsWith("\uFEFF"));
  const svg = format.chartSVG(format.last7Days([order], new Date(2026, 11, 9, 12, 0, 0)));
  assert.match(svg, /fill="#0E5C56"/);
  const otherColours = svg.replaceAll("#0E5C56", "").replaceAll("#1B1714", "");
  assert.doesNotMatch(otherColours, /#[0-9a-fA-F]{3,8}|linearGradient|drop-shadow/);
});

test("demo password hash", async () => {
  const expected = createHash("sha256").update("haat2026").digest("hex");
  assert.equal(auth.ADMIN_PASS_SHA256, expected);
  assert.equal(await auth.sha256("haat2026"), expected);
  assert.equal(await auth.passwordMatches("admin", "haat2026"), true);
  assert.equal(await auth.passwordMatches("admin", "wrong"), false);
});

test("store seeds once and reset restores it", () => {
  const first = store.loadState();
  assert.equal(first.products.length, catalog.SEED_PRODUCTS.length);
  first.products[0].name = "Changed";
  first.orders.push({ id: "x" });
  store.saveState(first);
  const second = store.loadState();
  assert.equal(second.products[0].name, "Changed");
  const reset = store.resetDemo();
  assert.equal(reset.products[0].name, catalog.SEED_PRODUCTS[0].name);
  assert.equal(reset.orders.length, 0);
  assert.equal(store.loadState().products[0].name, catalog.SEED_PRODUCTS[0].name);
});
