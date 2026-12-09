import { SEED_CATEGORIES, SEED_PRODUCTS } from "./catalog.js";
import { reconcile } from "./format.js";

const KEYS = {
  products: "haat.products",
  categories: "haat.categories",
  cart: "haat.cart",
  wishlist: "haat.wishlist",
  orders: "haat.orders"
};

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function ensureSeed() {
  if (!localStorage.getItem(KEYS.products)) {
    localStorage.setItem(KEYS.products, JSON.stringify(SEED_PRODUCTS));
  }
  if (!localStorage.getItem(KEYS.categories)) {
    localStorage.setItem(KEYS.categories, JSON.stringify(SEED_CATEGORIES));
  }
  for (const key of [KEYS.cart, KEYS.wishlist, KEYS.orders]) {
    if (!localStorage.getItem(key)) localStorage.setItem(key, "[]");
  }
}

export function saveState(state) {
  localStorage.setItem(KEYS.products, JSON.stringify(state.products));
  localStorage.setItem(KEYS.categories, JSON.stringify(state.categories));
  localStorage.setItem(KEYS.cart, JSON.stringify(state.cart));
  localStorage.setItem(KEYS.wishlist, JSON.stringify(state.wishlist));
  localStorage.setItem(KEYS.orders, JSON.stringify(state.orders));
}

export function loadState() {
  ensureSeed();
  const state = {
    products: readJSON(KEYS.products, []),
    categories: readJSON(KEYS.categories, []),
    cart: readJSON(KEYS.cart, []),
    wishlist: readJSON(KEYS.wishlist, []),
    orders: readJSON(KEYS.orders, [])
  };
  const clean = reconcile(state);
  if (JSON.stringify(clean.cart) !== JSON.stringify(state.cart) || JSON.stringify(clean.wishlist) !== JSON.stringify(state.wishlist)) {
    saveState(clean);
    return clean;
  }
  return clean;
}

export function resetDemo() {
  const state = {
    products: SEED_PRODUCTS.map((product) => ({ ...product })),
    categories: SEED_CATEGORIES.map((category) => ({ ...category })),
    cart: [],
    wishlist: [],
    orders: []
  };
  saveState(state);
  return state;
}
