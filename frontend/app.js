// Twiggy Genie — Complete Customer-Facing Food Delivery Frontend.
// Uses real FastAPI endpoints and local food photographs in frontend/images/.
// Never exposes API keys, passwords, JWTs, or internal backend technology.

const TOKEN_STORAGE_KEY = "twiggy_genie_access_token";
const API_BASE_URL = window.location.pathname.startsWith("/app")
  ? window.location.origin
  : "https://twiggy-genie-backend-service.onrender.com";

function apiUrl(path) {
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL.replace(/\/+$/, "")}${normalized}`;
}

// ---- Verified Local Dish & Category Photography ----
const CUISINE_IMAGES = {
  "South Indian": "images/tg-south-indian.jpg",
  "North Indian": "images/tg-north-indian.jpg",
  Biryani: "images/tg-biryani.jpg",
  Chinese: "images/tg-chinese.jpg",
  "Street Food": "images/tg-street-food.jpg",
  Seafood: "images/tg-seafood.jpg",
  Healthy: "images/tg-healthy.jpg",
  Desserts: "images/tg-desserts.jpg",
};

const DISH_IMAGES = [
  ["mysore masala dosa", "images/tg-d-masala-dosa.jpg"],
  ["masala dosa", "images/tg-d-masala-dosa.jpg"],
  ["idli sambar", "images/tg-d-idli-sambar.jpg"],
  ["medu vada", "images/tg-d-medu-vada.jpg"],
  ["rava upma", "images/tg-d-rava-upma.jpg"],
  ["lemon rice", "images/tg-d-lemon-rice.jpg"],
  ["chettinad chicken", "images/tg-d-chettinad-chicken.jpg"],
  ["butter chicken", "images/tg-d-butter-chicken.jpg"],
  ["dal makhani", "images/tg-d-dal-makhani.jpg"],
  ["paneer butter masala", "images/tg-d-paneer-butter-masala.jpg"],
  ["kadai paneer", "images/tg-d-kadai-paneer.jpg"],
  ["rogan josh", "images/tg-d-rogan-josh.jpg"],
  ["chole bhature", "images/tg-d-chole-bhature.jpg"],
  ["aloo paratha", "images/tg-d-aloo-paratha.jpg"],
  ["jeera rice", "images/tg-d-jeera-rice.jpg"],
  ["hyderabadi chicken biryani", "images/tg-d-chicken-biryani.jpg"],
  ["mutton biryani", "images/tg-d-mutton-biryani.jpg"],
  ["egg biryani", "images/tg-d-egg-biryani.jpg"],
  ["veg dum biryani", "images/tg-d-veg-biryani.jpg"],
  ["paneer biryani", "images/tg-d-paneer-biryani.jpg"],
  ["veg manchurian", "images/tg-d-veg-manchurian.jpg"],
  ["veg hakka noodles", "images/tg-d-hakka-noodles.jpg"],
  ["chilli paneer", "images/tg-d-chilli-paneer.jpg"],
  ["schezwan fried rice", "images/tg-d-schezwan-rice.jpg"],
  ["egg fried rice", "images/tg-d-egg-fried-rice.jpg"],
  ["kung pao chicken", "images/tg-d-kung-pao-chicken.jpg"],
  ["pav bhaji", "images/tg-d-pav-bhaji.jpg"],
  ["pani puri", "images/tg-d-pani-puri.jpg"],
  ["bhel puri", "images/tg-d-bhel-puri.jpg"],
  ["vada pav", "images/tg-d-vada-pav.jpg"],
  ["dabeli", "images/tg-d-dabeli.jpg"],
  ["chicken kathi roll", "images/tg-d-kathi-roll.jpg"],
  ["prawn curry", "images/tg-d-prawn-curry.jpg"],
  ["crab masala", "images/tg-d-crab-masala.jpg"],
  ["fish fry", "images/tg-d-fish-fry.jpg"],
  ["veg thali", "images/tg-d-veg-thali.jpg"],
  ["quinoa salad", "images/tg-d-quinoa-salad.jpg"],
  ["paneer tikka salad", "images/tg-d-paneer-salad.jpg"],
  ["sprouts chaat", "images/tg-d-sprouts-chaat.jpg"],
  ["millet khichdi", "images/tg-d-millet-khichdi.jpg"],
  ["grilled chicken bowl", "images/tg-d-grilled-chicken-bowl.jpg"],
  ["gulab jamun", "images/tg-d-gulab-jamun.jpg"],
  ["rasmalai", "images/tg-d-rasmalai.jpg"],
  ["fruit custard", "images/tg-d-fruit-custard.jpg"],
  ["chocolate brownie", "images/tg-d-chocolate-brownie.jpg"],
  ["peanut chikki", "images/tg-d-peanut-chikki.jpg"],
];

const CATEGORIES = [
  { id: "veg", label: "Vegetarian", image: "images/tg-d-veg-thali.jpg", filter: (d) => d.veg_type === "veg" },
  { id: "nonveg", label: "Non-Vegetarian", image: "images/tg-d-butter-chicken.jpg", filter: (d) => d.veg_type === "nonveg" },
  { id: "jain", label: "Jain Food", image: "images/tg-d-idli-sambar.jpg", filter: (d) => d.veg_type === "veg" && d.jain_friendly === true },
  { id: "spicy", label: "Spicy Food", image: "images/tg-d-chettinad-chicken.jpg", filter: (d) => Number(d.spice_level) >= 3 },
  { id: "desserts", label: "Desserts", image: "images/tg-d-gulab-jamun.jpg", filter: (d, r) => r && r.cuisine === "Desserts" },
  { id: "fastfood", label: "Fast Food", image: "images/tg-d-pav-bhaji.jpg", filter: (d, r) => r && r.cuisine === "Street Food" },
  { id: "pizza", label: "Pizza", image: "images/tg-cat-pizza.jpg", filter: (d) => d.name.toLowerCase().includes("pizza") },
  { id: "burgers", label: "Burgers", image: "images/tg-cat-burger.jpg", filter: (d) => d.name.toLowerCase().includes("burger") },
  { id: "indian", label: "Indian", image: "images/tg-d-paneer-butter-masala.jpg", filter: (d, r) => r && ["North Indian", "South Indian", "Biryani", "Street Food", "Seafood"].includes(r.cuisine) },
  { id: "chinese", label: "Chinese", image: "images/tg-d-hakka-noodles.jpg", filter: (d, r) => r && r.cuisine === "Chinese" },
  { id: "south", label: "South Indian", image: "images/tg-d-masala-dosa.jpg", filter: (d, r) => r && r.cuisine === "South Indian" },
  { id: "biryani", label: "Biryani", image: "images/tg-d-chicken-biryani.jpg", filter: (d, r) => r && r.cuisine === "Biryani" },
  { id: "healthy", label: "Healthy Food", image: "images/tg-d-quinoa-salad.jpg", filter: (d, r) => r && r.cuisine === "Healthy" },
  { id: "beverages", label: "Beverages", image: "images/tg-cat-beverage.jpg", filter: (d) => ["tea", "coffee", "juice", "lassi", "shake", "drink"].some((w) => d.name.toLowerCase().includes(w)) },
];

const FALLBACK_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200">' +
    '<rect width="320" height="200" fill="#2E1418"/>' +
    '<text x="160" y="108" font-family="sans-serif" font-size="22" font-weight="700" text-anchor="middle" fill="#FF8C42" font-family="Georgia,serif">Twiggy Genie ✦</text>' +
    "</svg>"
  );

// Multiple distinct real photos for popular dishes so different restaurants serving the same dish
// show genuinely different photographs.
const DISH_IMAGE_POOLS = {
  "mysore masala dosa": [
    "images/alt/mysore-dosa-alt-1.jpg",
    "images/alt/mysore-dosa-alt-2.jpg",
    "images/tg-d-masala-dosa.jpg",
    "images/alt/masala-dosa-alt-1.jpg",
    "images/alt/masala-dosa-alt-2.jpg",
  ],
  "masala dosa": [
    "images/tg-d-masala-dosa.jpg",
    "images/alt/masala-dosa-alt-1.jpg",
    "images/alt/masala-dosa-alt-2.jpg",
    "images/alt/mysore-dosa-alt-1.jpg",
    "images/alt/mysore-dosa-alt-2.jpg",
  ],
  "pav bhaji": [
    "images/tg-d-pav-bhaji.jpg",
    "images/alt/pav-bhaji-alt-1.jpg",
  ],
  "mutton biryani": [
    "images/tg-d-mutton-biryani.jpg",
    "images/alt/mutton-biryani-alt-1.jpg",
  ],
};

function getDishImage(dish, cuisine = "", dishImageCounter = null) {
  const lower = String(dish.name || "").toLowerCase();
  const restKey = String(dish.restaurant_id || dish.restaurant_name || dish.id || dish.dish_id || "");
  for (const [needle, pool] of Object.entries(DISH_IMAGE_POOLS)) {
    if (lower.includes(needle) && pool.length) {
      if (dishImageCounter) {
        const idx = dishImageCounter.get(needle) || 0;
        dishImageCounter.set(needle, idx + 1);
        return pool[idx % pool.length];
      }
      const seed = stableHash(`${restKey}|${dish.name || ""}`);
      return pool[seed % pool.length];
    }
  }
  for (const [needle, path] of DISH_IMAGES) {
    if (lower.includes(needle)) {
      return path;
    }
  }
  return CUISINE_IMAGES[cuisine] || "images/tg-hero-feast.jpg";
}

// Distinct photo pools per cuisine so different restaurants show varied food photography.
const CUISINE_IMAGE_POOLS = {
  "South Indian": [
    "images/tg-d-masala-dosa.jpg",
    "images/tg-d-idli-sambar.jpg",
    "images/tg-d-medu-vada.jpg",
    "images/tg-d-rava-upma.jpg",
    "images/tg-d-lemon-rice.jpg",
    "images/tg-d-chettinad-chicken.jpg",
    "images/tg-south-indian.jpg",
  ],
  "North Indian": [
    "images/tg-d-butter-chicken.jpg",
    "images/tg-d-dal-makhani.jpg",
    "images/tg-d-paneer-butter-masala.jpg",
    "images/tg-d-kadai-paneer.jpg",
    "images/tg-d-rogan-josh.jpg",
    "images/tg-d-chole-bhature.jpg",
    "images/tg-d-aloo-paratha.jpg",
    "images/tg-d-jeera-rice.jpg",
    "images/tg-d-veg-thali.jpg",
    "images/tg-north-indian.jpg",
  ],
  Biryani: [
    "images/tg-d-chicken-biryani.jpg",
    "images/tg-d-mutton-biryani.jpg",
    "images/tg-d-veg-biryani.jpg",
    "images/tg-d-paneer-biryani.jpg",
    "images/tg-d-egg-biryani.jpg",
    "images/tg-biryani.jpg",
  ],
  Chinese: [
    "images/tg-d-hakka-noodles.jpg",
    "images/tg-d-veg-manchurian.jpg",
    "images/tg-d-chilli-paneer.jpg",
    "images/tg-d-schezwan-rice.jpg",
    "images/tg-d-egg-fried-rice.jpg",
    "images/tg-d-kung-pao-chicken.jpg",
    "images/tg-chinese.jpg",
  ],
  "Street Food": [
    "images/tg-d-pav-bhaji.jpg",
    "images/tg-d-pani-puri.jpg",
    "images/tg-d-bhel-puri.jpg",
    "images/tg-d-vada-pav.jpg",
    "images/tg-d-dabeli.jpg",
    "images/tg-d-kathi-roll.jpg",
    "images/tg-street-food.jpg",
  ],
  Seafood: [
    "images/tg-d-prawn-curry.jpg",
    "images/tg-d-crab-masala.jpg",
    "images/tg-d-fish-fry.jpg",
    "images/tg-seafood.jpg",
  ],
  Healthy: [
    "images/tg-d-quinoa-salad.jpg",
    "images/tg-d-paneer-salad.jpg",
    "images/tg-d-sprouts-chaat.jpg",
    "images/tg-d-millet-khichdi.jpg",
    "images/tg-d-grilled-chicken-bowl.jpg",
    "images/tg-healthy.jpg",
  ],
  Desserts: [
    "images/tg-d-gulab-jamun.jpg",
    "images/tg-d-rasmalai.jpg",
    "images/tg-d-fruit-custard.jpg",
    "images/tg-d-chocolate-brownie.jpg",
    "images/tg-d-peanut-chikki.jpg",
    "images/tg-desserts.jpg",
  ],
};

// Food keywords in a restaurant's name map to matching food photos.
const RESTAURANT_KEYWORD_IMAGES = [
  ["biryani", CUISINE_IMAGE_POOLS.Biryani],
  ["dosa", ["images/tg-d-masala-dosa.jpg", "images/tg-south-indian.jpg", "images/tg-d-idli-sambar.jpg", "images/tg-d-medu-vada.jpg"]],
  ["tiffin", ["images/tg-d-idli-sambar.jpg", "images/tg-d-medu-vada.jpg", "images/tg-d-rava-upma.jpg", "images/tg-d-lemon-rice.jpg", "images/tg-d-masala-dosa.jpg", "images/tg-d-veg-thali.jpg"]],
  ["chaat", ["images/tg-d-pani-puri.jpg", "images/tg-d-bhel-puri.jpg", "images/tg-d-dabeli.jpg", "images/tg-d-sprouts-chaat.jpg", "images/tg-d-pav-bhaji.jpg", "images/tg-street-food.jpg"]],
  ["sweet", CUISINE_IMAGE_POOLS.Desserts],
  ["coastal", CUISINE_IMAGE_POOLS.Seafood],
  ["dragon", CUISINE_IMAGE_POOLS.Chinese],
  ["green", ["images/tg-d-quinoa-salad.jpg", "images/tg-d-paneer-salad.jpg", "images/tg-d-millet-khichdi.jpg", "images/tg-d-sprouts-chaat.jpg", "images/tg-healthy.jpg"]],
  ["grill", ["images/tg-d-grilled-chicken-bowl.jpg", "images/tg-d-butter-chicken.jpg", "images/tg-d-chettinad-chicken.jpg", "images/tg-d-rogan-josh.jpg", "images/tg-d-kathi-roll.jpg"]],
];

function stableHash(str) {
  let h = 2166136261;
  const s = String(str || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

// Match restaurant food keywords first (when present in the restaurant's name),
// otherwise rotate through the restaurant's actual cuisine pool so cards stay varied.
function getRestaurantImage(rest, seenPoolCounter = null) {
  const nameLower = String(rest.name || "").toLowerCase();
  let poolKey = `cuisine:${rest.cuisine}`;
  let pool = CUISINE_IMAGE_POOLS[rest.cuisine];
  for (const [keyword, kwPool] of RESTAURANT_KEYWORD_IMAGES) {
    if (nameLower.includes(keyword) && kwPool && kwPool.length) {
      poolKey = `kw:${keyword}`;
      pool = kwPool;
      break;
    }
  }
  if (pool && pool.length) {
    if (seenPoolCounter) {
      const idx = seenPoolCounter.get(poolKey) || 0;
      seenPoolCounter.set(poolKey, idx + 1);
      return pool[idx % pool.length];
    }
    const idxSeed = stableHash(`${rest.id || ""}|${rest.name || ""}`);
    return pool[idxSeed % pool.length];
  }
  return CUISINE_IMAGES[rest.cuisine] || "images/tg-hero-feast.jpg";
}

// Round-robin dishes by base name so adjacent cards never repeat the same photo.
function interleaveByDishBase(list) {
  const buckets = new Map();
  for (const d of list) {
    const base = String(d.name || "").replace(/\s*\([^)]*\)$/, "").trim().toLowerCase();
    if (!buckets.has(base)) buckets.set(base, []);
    buckets.get(base).push(d);
  }
  const queues = [...buckets.values()];
  const out = [];
  let added = true;
  while (added) {
    added = false;
    for (const q of queues) {
      if (q.length) {
        out.push(q.shift());
        added = true;
      }
    }
  }
  return out;
}

function createImg(src, alt, className) {
  const img = document.createElement("img");
  img.src = src;
  img.alt = alt;
  img.className = className;
  img.loading = "lazy";
  img.addEventListener("error", () => {
    if (img.src !== FALLBACK_SVG) {
      img.src = FALLBACK_SVG;
    }
  });
  return img;
}

// ---- App State ----
let currentUser = null;
let allRestaurants = [];
let restaurantsById = {};
let allDishes = [];
let currentCart = { items: [], item_count: 0, subtotal: 0, total: 0 };
let savedAddresses = [];
let selectedAddressId = null;
let activeCategory = null;
let currentPreview = null;
let coConfirmStage = 0; // 0/1 = 1st confirm, 2 = 2nd confirm (> ₹2,000)
let isStreaming = false;
let isUpdatingCart = false;
let isSubmittingOrder = false;
let lastOrder = null;
let pendingAction = null; // {type:"add"|"chat"|"navigate", ...} completed after sign-in
let trackingPoll = null;
let catalogLoaded = false;
let backendOnline = null;
let exploreMode = "restaurants";
const PENDING_PROMPT_KEY = "twiggy_genie_pending_prompt";
let lastSection = "home";
const OFFLINE_MSG = "Genie is resting right now — this needs the Twiggy backend running. Start the backend and refresh.";

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (v) => `₹${Number(v || 0).toLocaleString("en-IN")}`;
function formatOrderDateTime(iso) {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return String(iso);
  const dd = String(dt.getDate()).padStart(2, "0");
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const yyyy = dt.getFullYear();
  const hh = String(dt.getHours()).padStart(2, "0");
  const min = String(dt.getMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${yyyy}, ${hh}:${min}`;
}
function friendlyError(err, fallback = "Something went wrong. Please try again.") {
  if (!err) return fallback;
  if (err.status === 401) return "Please sign in to continue.";
  if (err.offline || backendOnline === false) return OFFLINE_MSG;
  const m = String(err.message || "");
  if (/failed to fetch|network|load failed|request could not/i.test(m)) return OFFLINE_MSG;
  if (/HTTP \d+|returned HTTP|api[_ ]?key|\.env|traceback|exception/i.test(m)) return fallback;
  return m || fallback;
}
function offlineError() { const e = new Error(OFFLINE_MSG); e.offline = true; return e; }
function renderOffline(el, what, retry) {
  el.innerHTML = "";
  const box = document.createElement("div"); box.className = "empty-box offline-box";
  const orn = document.createElement("span"); orn.className = "empty-orn"; orn.setAttribute("aria-hidden", "true"); orn.textContent = "✦";
  const title = document.createElement("strong"); title.textContent = "Genie is resting right now";
  const text = document.createElement("span");
  text.textContent = `${what} needs the Twiggy backend running. Start the backend, then tap retry — no need to reload the page.`;
  const btn = document.createElement("button"); btn.type = "button"; btn.className = "btn btn-primary btn-sm offline-retry"; btn.textContent = "Retry connection";
  btn.addEventListener("click", async () => { btn.disabled = true; btn.textContent = "Waking Genie…"; await loadCatalog(); if (retry) retry(); });
  box.append(orn, title, text, document.createElement("br"), btn);
  el.appendChild(box);
}
function skeletonCards(n = 8) {
  return Array.from({ length: n }, () => '<div class="skeleton-card" aria-hidden="true"><div class="skeleton-img"></div><div class="skeleton-lines"><div class="skeleton-line"></div><div class="skeleton-line short"></div></div></div>').join("");
}
function emptyBox(title, text) {
  return `<div class="empty-box"><span class="empty-orn" aria-hidden="true">✦</span><strong>${esc(title)}</strong><span>${esc(text)}</span></div>`;
}
function requireAuth(action) {
  if (currentUser && getToken()) return true;
  pendingAction = action || null;
  openAuth("Sign in to continue — browsing stays free for everyone.");
  return false;
}
function openAuth(msg = "") {
  $("auth-view").hidden = false;
  document.body.style.overflow = "hidden";
  if (msg) showAuthMsg(msg, false); else clearAuthMsg();
  setTimeout(() => $("login-email").focus(), 60);
}
function closeAuth() {
  $("auth-view").hidden = true;
  document.body.style.overflow = "";
  clearAuthMsg();
}
async function runPendingAction() {
  const a = pendingAction; pendingAction = null;
  if (!a) return;
  if (a.type === "add") await handleAddToCart(a.dishId, a.quantity || 1);
  else if (a.type === "chat") { navigate("chat"); $("chat-input").value = a.message; $("chat-form").requestSubmit(); }
  else if (a.type === "navigate") navigate(a.section);
  else if (a.type === "checkout") { closeCartDrawer(); navigate("checkout"); }
}
function askConfirm(title, text, yesLabel = "Yes, do it") {
  return new Promise((resolve) => {
    $("confirm-title").textContent = title;
    $("confirm-text").textContent = text;
    $("confirm-yes-btn").textContent = yesLabel;
    $("confirm-modal").hidden = false;
    $("confirm-modal-backdrop").hidden = false;
    const done = (v) => { $("confirm-modal").hidden = true; $("confirm-modal-backdrop").hidden = true; $("confirm-yes-btn").onclick = null; $("confirm-cancel-btn").onclick = null; $("confirm-modal-backdrop").onclick = null; resolve(v); };
    $("confirm-yes-btn").onclick = () => done(true);
    $("confirm-cancel-btn").onclick = () => done(false);
    $("confirm-modal-backdrop").onclick = () => done(false);
    $("confirm-yes-btn").focus();
  });
}

// ---- DOM Helpers ----
const $ = (id) => document.getElementById(id);
const sections = {
  home: $("section-home"),
  explore: $("section-explore"),
  menu: $("section-menu"),
  categories: $("section-categories"),
  search: $("section-search"),
  chat: $("section-chat"),
  checkout: $("section-checkout"),
  confirmation: $("section-confirmation"),
  orders: $("section-orders"),
  tracking: $("section-tracking"),
  account: $("section-account"),
};

function showToast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { el.hidden = true; }, 2600);
}
function showError(msg) { const b = $("error-banner"); b.textContent = msg; b.hidden = false; }
function clearError() { const b = $("error-banner"); b.textContent = ""; b.hidden = true; }
function showAuthMsg(msg, isErr = true) {
  const el = $("auth-message");
  el.textContent = msg;
  el.className = `auth-message ${isErr ? "auth-message-error" : "auth-message-ok"}`;
  el.hidden = false;
}
function clearAuthMsg() { $("auth-message").hidden = true; }

function getToken() { return sessionStorage.getItem(TOKEN_STORAGE_KEY); }
function setToken(t) { sessionStorage.setItem(TOKEN_STORAGE_KEY, t); }
function clearToken() { sessionStorage.removeItem(TOKEN_STORAGE_KEY); }

function formatApiError(body, fallback) {
  if (!body) return fallback;
  if (typeof body.detail === "string") return body.detail;
  if (Array.isArray(body.detail) && body.detail.length) {
    return body.detail.map((i) => {
      const f = Array.isArray(i.loc) ? i.loc[i.loc.length - 1] : "";
      return f ? `${f}: ${i.msg}` : i.msg;
    }).join(" ");
  }
  return fallback;
}

async function apiRequest(path, opts = {}) {
  const headers = { Accept: "application/json", ...(opts.headers || {}) };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.auth && getToken()) headers["Authorization"] = `Bearer ${getToken()}`;
  let res;
  try {
    res = await fetch(apiUrl(path), {
      method: opts.method || "GET",
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch { backendOnline = false; setStatus("Offline", "status-error"); throw offlineError(); }
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  if (!res.ok) {
    // A static host (e.g. Netlify without the backend) answers API paths with
    // an HTML 404 — that is "backend resting", never a raw failure message.
    if (data === null && [404, 502, 503, 504].includes(res.status)) {
      backendOnline = false; setStatus("Offline", "status-error"); throw offlineError();
    }
    const err = new Error(formatApiError(data, "Genie hit a snag with that request. Please check and try again."));
    err.status = res.status;
    throw err;
  }
  backendOnline = true;
  return data;
}

function handleAuthFailure(err) {
  if (err && err.status === 401) {
    clearToken();
    currentUser = null;
    updateAuthUI();
    updateCartUI({ items: [], item_count: 0, subtotal: 0, total: 0 });
    openAuth("Your session has expired. Please sign in again.");
    return true;
  }
  return false;
}
function updateAuthUI() {
  const signedIn = Boolean(currentUser);
  $("account-nav-btn").hidden = !signedIn;
  $("sign-in-btn").hidden = signedIn;
  if (signedIn) {
    $("user-name").textContent = currentUser.name;
    $("account-avatar").textContent = (currentUser.name || "U").trim().charAt(0).toUpperCase();
  }
}

function navigate(sectionKey) {
  clearError();
  if (sectionKey !== "menu") lastSection = sectionKey;
  if (trackingPoll && sectionKey !== "tracking") { clearInterval(trackingPoll); trackingPoll = null; }
  if (["orders", "account", "checkout"].includes(sectionKey) && !currentUser) {
    requireAuth({ type: "navigate", section: sectionKey });
    if (sectionKey !== "checkout") { /* still show friendly empty view behind modal */ }
  }
  for (const [k, el] of Object.entries(sections)) {
    el.hidden = k !== sectionKey;
  }
  for (const tab of document.querySelectorAll(".nav-tab")) {
    tab.classList.toggle("active", tab.dataset.section === sectionKey || (sectionKey === "menu" && tab.dataset.section === "explore"));
  }
  document.querySelectorAll(".bottom-nav [data-jump]").forEach((b) => b.classList.toggle("active", b.dataset.jump === sectionKey));
  if (sectionKey === "explore") { renderExploreRestaurants(); if (exploreMode === "dishes") renderExploreDishes(); }
  if (sectionKey === "orders") { if (currentUser) refreshOrders(); else $("orders-list-panel").innerHTML = emptyBox("Sign in to see your orders", "Your order history lives behind your account."); }
  if (sectionKey === "account") refreshAccountView();
  if (sectionKey === "chat") $("chat-input").focus();
  if (sectionKey === "checkout" && currentUser) openCheckoutData();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setStatus(text, cls) {
  $("backend-status-text").textContent = text;
  $("backend-status").className = `status-pill ${cls}`;
}

async function loadCatalog() {
  $("home-dishes-grid").innerHTML = skeletonCards(8);
  $("home-restaurants-grid").innerHTML = skeletonCards(8);
  $("explore-dishes-grid").innerHTML = skeletonCards(8);
  try {
    const health = await apiRequest("/health");
    if (!health || (health.status && health.status !== "ok" && health.status !== "healthy")) throw new Error("offline");
    const [r, d] = await Promise.all([apiRequest("/restaurants"), apiRequest("/dishes")]);
    allRestaurants = Array.isArray(r) ? r : [];
    restaurantsById = Object.fromEntries(allRestaurants.map((x) => [x.id, x]));
    allDishes = Array.isArray(d) ? d : [];
    catalogLoaded = true;
    $("hero-rest-count").textContent = allRestaurants.length.toLocaleString("en-IN");
    $("hero-dish-count").textContent = allDishes.length.toLocaleString("en-IN");
    $("hero-rest-count-home").textContent = allRestaurants.length.toLocaleString("en-IN");
    $("hero-dish-count-home").textContent = allDishes.length.toLocaleString("en-IN");
    const cityCount = new Set(allRestaurants.map((x) => x.city).filter(Boolean)).size;
    document.querySelectorAll(".hero-city-count").forEach((el) => { el.textContent = String(cityCount || 6); });
    const cuisines = [...new Set(allRestaurants.map((x) => x.cuisine).filter(Boolean))].sort();
    const cuisineOpts = '<option value="">All cuisines</option>' + cuisines.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
    $("explore-cuisine-filter").innerHTML = cuisineOpts;
    $("explore-rest-cuisine").innerHTML = cuisineOpts;
    setStatus("Online", "status-ok");
    renderCategories();
    await renderHomeSections();
    renderExploreRestaurants();
    renderExploreDishes();
    observeReveals();
  } catch (err) {
    backendOnline = false;
    setStatus("Offline", "status-error");
    renderOffline($("home-dishes-grid"), "Loading dishes");
    renderOffline($("home-restaurants-grid"), "Loading restaurants");
    renderOffline($("explore-restaurants-grid"), "Explore Restaurant");
    renderOffline($("explore-dishes-grid"), "Loading dishes");
    $("explore-rest-count").textContent = "";
    $("home-categories-strip").innerHTML = "";
    renderCategories();
  }
}
function observeReveals() {
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.08 });
  document.querySelectorAll(".dish-card,.restaurant-card,.category-card,.guardrail-grid article").forEach((el, i) => {
    el.classList.add("reveal");
    el.style.transitionDelay = `${Math.min(i % 4, 3) * 70}ms`;
    io.observe(el);
  });
}
function attachTilt(card) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.matchMedia("(hover: none)").matches) return;
  let raf = 0;
  card.addEventListener("pointermove", (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty("--mx", `${(x + 0.5) * 100}%`);
      card.style.setProperty("--my", `${(y + 0.5) * 100}%`);
      card.style.transform = `perspective(900px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg) translateY(-4px)`;
    });
  });
  card.addEventListener("pointerleave", () => { if (raf) cancelAnimationFrame(raf); raf = 0; card.style.transform = ""; });
}

// ---- Auth ----
function switchAuthTab(mode) {
  clearAuthMsg();
  for (const m of ["login", "register"]) {
    $(`tab-${m}`).classList.toggle("active", mode === m);
    $(`tab-${m}`).setAttribute("aria-selected", String(mode === m));
    $(`${m}-form`).hidden = mode !== m;
  }
}

async function showDashboard(user) {
  currentUser = user;
  updateAuthUI();
  closeAuth();
  await Promise.allSettled([refreshCart(), refreshAddresses(), refreshOrders()]);
  if (pendingAction) await runPendingAction();
  else navigate("home");
  showToast(`Welcome${user.name ? ", " + user.name.split(" ")[0] : ""} ✦`);
}

function showAuthView(msg = "", isErr = true) {
  // Guest browsing: dashboard stays visible; auth is a modal.
  updateAuthUI();
  openAuth(msg);
  if (msg) showAuthMsg(msg, isErr);
}

async function restoreSession() {
  updateAuthUI();
  navigate("home");
  if (!getToken()) return; // guest browsing, no login wall
  try {
    currentUser = await apiRequest("/auth/me", { auth: true });
    updateAuthUI();
    await Promise.allSettled([refreshCart(), refreshAddresses(), refreshOrders()]);
  } catch (err) {
    clearToken();
    currentUser = null;
    updateAuthUI();
    if (err.status === 401) showToast("Session expired — sign in again to order.");
  }
}

async function handleLogin(e) {
  e.preventDefault();
  clearAuthMsg();
  const email = $("login-email").value.trim();
  const password = $("login-password").value;
  if (!email || !password) return showAuthMsg("Please enter email and password.");
  $("login-submit-btn").disabled = true;
  try {
    const res = await apiRequest("/auth/login", { method: "POST", body: { email, password } });
    setToken(res.access_token);
    $("login-password").value = "";
    await showDashboard(await apiRequest("/auth/me", { auth: true }));
  } catch (err) {
    clearToken();
    showAuthMsg(friendlyError(err, "Sign-in failed. Please check your details and try again."));
  } finally {
    $("login-submit-btn").disabled = false;
  }
}

async function handleRegister(e) {
  e.preventDefault();
  clearAuthMsg();
  const name = $("register-name").value.trim();
  const email = $("register-email").value.trim();
  const phone = $("register-phone").value.trim();
  const password = $("register-password").value;
  const confirm = $("register-confirm-password").value;

  if (!name) return showAuthMsg("Please enter your full name.");
  if (!email || !email.includes("@")) return showAuthMsg("Please enter a valid email address.");
  if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, ""))) {
    return showAuthMsg("Please enter a valid 10-digit Indian mobile number (+91).");
  }
  if (password.length < 8) return showAuthMsg("Password must be at least 8 characters long.");
  if (password !== confirm) return showAuthMsg("Password and Confirm Password do not match.");

  $("register-submit-btn").disabled = true;
  try {
    await apiRequest("/auth/register", {
      method: "POST",
      body: { name, email, phone: `+91${phone.replace(/\D/g, "")}`, password },
    });
    const login = await apiRequest("/auth/login", { method: "POST", body: { email, password } });
    setToken(login.access_token);
    $("register-password").value = "";
    $("register-confirm-password").value = "";
    await showDashboard(await apiRequest("/auth/me", { auth: true }));
  } catch (err) {
    clearToken();
    showAuthMsg(friendlyError(err, "Sign-in failed. Please check your details and try again."));
  } finally {
    $("register-submit-btn").disabled = false;
  }
}


async function handleLogout() {
  try {
    if (getToken()) await apiRequest("/auth/logout", { method: "POST", auth: true });
  } catch { /* ignore */ }
  clearToken();
  currentUser = null;
  savedAddresses = []; selectedAddressId = null;
  updateCartUI({ items: [], item_count: 0, subtotal: 0, total: 0 });
  updateAuthUI();
  $("login-form").reset();
  $("register-form").reset();
  switchAuthTab("login");
  navigate("home");
  showToast("Logged out. Browse freely, sign in to order.");
}

// ---- Card Builders ----
function cartQtyFor(dishId) {
  const it = (currentCart.items || []).find((i) => String(i.dish_id) === String(dishId));
  return it ? it.quantity : 0;
}
// ---- Dish Variant Grouping (Standard / Regular / Large / Combo / Special / Coastal) ----
const VARIANT_ORDER = { Standard: 0, Regular: 1, Large: 2, Combo: 3, Special: 4, Coastal: 5 };

function parseDishVariant(name) {
  const raw = String(name || "").trim();
  const m = raw.match(/\s*\(([^)]+)\)$/);
  if (m) {
    return {
      baseName: raw.slice(0, m.index).trim(),
      variantLabel: m[1].trim(),
    };
  }
  return { baseName: raw, variantLabel: "Standard" };
}

function groupDishesByVariant(dishes) {
  const map = new Map();
  for (const rawDish of dishes) {
    const d = rawDish && rawDish.dish_id != null && rawDish.id == null
      ? { ...rawDish, id: rawDish.dish_id }
      : rawDish;
    const restKey = String(d.restaurant_id ?? d.restaurant_name ?? "");
    const { baseName } = parseDishVariant(d.name);
    const key = `${restKey}::${baseName.toLowerCase()}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(d);
  }
  const groups = [];
  for (const arr of map.values()) {
    arr.sort((a, b) => {
      const va = VARIANT_ORDER[parseDishVariant(a.name).variantLabel] ?? 99;
      const vb = VARIANT_ORDER[parseDishVariant(b.name).variantLabel] ?? 99;
      return va !== vb ? va - vb : Number(a.price || 0) - Number(b.price || 0);
    });
    // Hide duplicate dropdown entries with the exact same (label, price) unless already in cart
    const deduped = [];
    const seenOpt = new Set();
    for (const d of arr) {
      const key = `${parseDishVariant(d.name).variantLabel}::${d.price}`;
      const inCartNow = cartQtyFor(d.id ?? d.dish_id) > 0;
      if (!seenOpt.has(key) || inCartNow) {
        seenOpt.add(key);
        deduped.push(d);
      }
    }
    // Prefer a variant already in cart; otherwise prefer highest-rated
    const inCart = deduped.find((d) => cartQtyFor(d.id ?? d.dish_id) > 0);
    const primary = inCart || [...deduped].sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0))[0];
    groups.push({ primary, variants: deduped });
  }
  return groups;
}

function buildDishCard(dish, restaurant, variantGroup = null, dishImageCounter = null) {
  // Normalise chat recommendation shape {dish_id,name,restaurant_name,...}
  if (dish && dish.dish_id != null && dish.id == null) dish = { ...dish, id: dish.dish_id };
  const variants = Array.isArray(variantGroup) && variantGroup.length > 1 ? variantGroup : null;
  const rawRestName = String(dish.restaurant_name || "").trim();
  const lookupById =
    restaurantsById[dish.restaurant_id] ||
    (/^R\d+$/i.test(rawRestName) ? restaurantsById[rawRestName.toUpperCase()] : null);
  const rest = restaurant || lookupById || (rawRestName && !/^R\d+$/i.test(rawRestName) ? { name: rawRestName, is_open: dish.is_open } : {});
  const card = document.createElement("article");
  card.className = "dish-card";

  const imgWrap = document.createElement("div");
  imgWrap.className = "dish-img-wrap";
  const imgEl = createImg(getDishImage(dish, rest.cuisine || "", dishImageCounter), dish.name, "dish-img");
  imgWrap.appendChild(imgEl);

  const body = document.createElement("div");
  body.className = "dish-body";

  const top = document.createElement("div");
  top.className = "dish-top";
  const title = document.createElement("div");
  title.className = "rec-title";
  const dot = document.createElement("span");
  top.append(title, dot);

  const restName = document.createElement("div");
  restName.className = "rec-meta";
  const resolvedRestName =
    rest.name ||
    (dish.restaurant_name && !/^R\d+$/i.test(String(dish.restaurant_name)) ? dish.restaurant_name : "");
  restName.textContent = resolvedRestName;

  let variantWrap = null;
  let variantSelect = null;
  if (variants) {
    variantWrap = document.createElement("div");
    variantWrap.className = "variant-select-row";
    const vLabel = document.createElement("label");
    vLabel.className = "variant-label";
    vLabel.textContent = "Size / Option";
    variantSelect = document.createElement("select");
    variantSelect.className = "variant-select";
    variantSelect.setAttribute("aria-label", `Choose size or combo for ${parseDishVariant(dish.name).baseName}`);
    for (const v of variants) {
      const opt = document.createElement("option");
      const vId = v.id ?? v.dish_id;
      opt.value = String(vId);
      const { variantLabel } = parseDishVariant(v.name);
      opt.textContent = `${variantLabel} — ₹${v.price}`;
      if (String(vId) === String(dish.id ?? dish.dish_id)) opt.selected = true;
      variantSelect.appendChild(opt);
    }
    variantWrap.append(vLabel, variantSelect);
  }

  const meta = document.createElement("div");
  meta.className = "rec-meta";
  meta.title = "Delivery ETA = prep time + travel time from the restaurant to your address. Travel depends on your address, so only prep time is shown here.";

  const badges = document.createElement("div");
  badges.className = "badge-row";

  const footer = document.createElement("div");
  footer.className = "rec-footer";
  const price = document.createElement("strong");
  const actionSlot = document.createElement("div");
  footer.append(price, actionSlot);

  function renderDishState(active) {
    const { baseName } = parseDishVariant(active.name);
    title.textContent = variants ? baseName : active.name;
    imgEl.alt = active.name;
    dot.className = `diet-dot ${active.veg_type === "nonveg" ? "nonveg" : active.veg_type === "egg" ? "egg" : ""}`;
    dot.title = active.jain_friendly ? "Jain-friendly Veg" : active.veg_type;

    const dietLabel = active.jain_friendly ? "Jain-friendly · Veg" : ({ veg: "Veg", nonveg: "Non-veg", egg: "Egg", jain: "Jain" }[active.veg_type] || active.veg_type || "");
    const prep = active.prep_minutes ? ` · ⏱ Prep ${active.prep_minutes} min (+ travel)` : "";
    meta.textContent = `${dietLabel} · ★ ${active.rating ?? "—"}${prep}`;

    badges.innerHTML = "";
    const addBadge = (t, cls = "") => { const b = document.createElement("span"); b.className = `badge ${cls}`; b.textContent = t; badges.appendChild(b); };
    if (rest.is_open === false || active.is_open === false) addBadge("CLOSED — ordering unavailable", "badge-closed");
    if (active.jain_friendly) addBadge("Jain-friendly", "badge-brand");
    const spice = Number(active.spice_level || 0);
    if (spice > 0) addBadge(`${"🌶".repeat(Math.min(spice, 3))} spice ${spice}/5`, "badge-spice");
    const allergens = Array.isArray(active.allergens) ? active.allergens.filter(Boolean) : [];
    if (allergens.length) allergens.slice(0, 4).forEach((a) => addBadge(`Contains: ${a}`, "badge-allergen"));
    else if (active.allergens) addBadge("No listed allergens", "badge-brand");

    price.textContent = `₹${active.price}`;
    actionSlot.innerHTML = "";

    const isOpen = rest.is_open !== false && active.is_open !== false;
    const dishId = active.id ?? active.dish_id;
    const qty = cartQtyFor(dishId);
    let action;
    if (!isOpen) {
      action = document.createElement("button");
      action.type = "button"; action.className = "btn btn-ghost btn-sm btn-closed"; action.textContent = "CLOSED"; action.disabled = true; action.setAttribute("aria-label", `${active.name} unavailable — restaurant is closed`);
    } else if (qty > 0) {
      action = document.createElement("div");
      action.className = "qty-stepper";
      action.setAttribute("aria-label", `Quantity of ${active.name} in cart`);
      const dec = document.createElement("button"); dec.type = "button"; dec.textContent = "−"; dec.setAttribute("aria-label", "Decrease quantity");
      dec.addEventListener("click", () => qty <= 1 ? handleRemoveCartItem(dishId) : handleUpdateCartItem(dishId, qty - 1));
      const val = document.createElement("span"); val.textContent = String(qty);
      const inc = document.createElement("button"); inc.type = "button"; inc.textContent = "+"; inc.setAttribute("aria-label", "Increase quantity");
      inc.addEventListener("click", () => handleAddToCart(dishId, 1, inc));
      action.append(dec, val, inc);
    } else {
      action = document.createElement("button");
      action.type = "button"; action.className = "btn btn-primary btn-sm"; action.textContent = "ADD +";
      action.setAttribute("aria-label", `Add ${active.name} to cart`);
      action.addEventListener("click", () => handleAddToCart(dishId, 1, action));
    }
    actionSlot.appendChild(action);
  }

  renderDishState(dish);

  if (variantSelect && variants) {
    variantSelect.addEventListener("change", () => {
      const chosen = variants.find((v) => String(v.id ?? v.dish_id) === String(variantSelect.value));
      if (chosen) renderDishState(chosen);
    });
  }

  body.append(top, restName);
  if (variantWrap) body.appendChild(variantWrap);
  body.append(meta, badges, footer);
  card.append(imgWrap, body);
  attachTilt(card);
  return card;
}

function buildRestaurantCard(r, seenPoolCounter = null) {
  const card = document.createElement("article");
  card.className = "restaurant-card";

  const banner = document.createElement("div");
  banner.className = `rest-banner${r.is_open ? "" : " closed"}`;
  banner.appendChild(createImg(getRestaurantImage(r, seenPoolCounter), `${r.name} — ${r.cuisine}`, "rest-img"));

  const tags = document.createElement("div");
  tags.className = "rest-overlay-tags";
  const cTag = document.createElement("span");
  cTag.className = "rest-cuisine-tag";
  cTag.textContent = r.cuisine;
  const oTag = document.createElement("span");
  oTag.className = `rest-open-tag${r.is_open ? "" : " is-closed"}`;
  oTag.textContent = r.is_open ? "Open now" : "CLOSED";
  tags.append(cTag, oTag);
  banner.appendChild(tags);

  const body = document.createElement("div");
  body.className = "rest-body";
  const name = document.createElement("h4");
  name.className = "rest-name";
  name.textContent = r.name;
  const meta = document.createElement("div");
  meta.className = "rest-meta";
  meta.textContent = `${r.city} · ${r.open_hours || ""} · ${"₹".repeat(r.price_band || 1)}`;
  const desc = document.createElement("div");
  desc.className = "rest-meta";
  desc.textContent = r.description || "";

  const footer = document.createElement("div");
  footer.className = "rest-footer";
  const rating = document.createElement("span");
  rating.className = "rating-badge";
  rating.textContent = `★ ${r.rating}`;
  const viewBtn = document.createElement("button");
  viewBtn.type = "button";
  viewBtn.className = "btn btn-ghost btn-sm";
  viewBtn.textContent = r.is_open ? "View Menu" : "View Menu (closed)";
  viewBtn.setAttribute("aria-label", `View menu of ${r.name}${r.is_open ? "" : " (closed — ordering unavailable)"}`);
  viewBtn.addEventListener("click", () => openRestaurantMenu(r));
  footer.append(rating, viewBtn);
  body.append(name, meta, desc, footer);
  attachTilt(card);
  card.append(banner, body);
  return card;
}

// ---- Home, Categories, Explore & Search ----
function renderCategories() {
  const strip = $("home-categories-strip");
  const full = $("all-categories-grid");
  strip.innerHTML = "";
  full.innerHTML = "";

  for (const cat of CATEGORIES) {
    const count = allDishes.filter((d) => cat.filter(d, restaurantsById[d.restaurant_id])).length;

    const mini = document.createElement("button");
    mini.type = "button";
    mini.className = "category-mini";
    mini.appendChild(createImg(cat.image, cat.label, ""));
    const lbl = document.createElement("span");
    lbl.textContent = cat.label;
    mini.appendChild(lbl);
    mini.addEventListener("click", () => {
      activeCategory = cat;
      setExploreMode("dishes");
      navigate("explore");
    });
    strip.appendChild(mini);

    const card = document.createElement("div");
    card.className = "category-card";
    card.appendChild(createImg(cat.image, cat.label, ""));
    const cb = document.createElement("div");
    cb.className = "category-card-body";
    const title = document.createElement("strong");
    title.textContent = cat.label;
    const sub = document.createElement("span");
    sub.textContent = count > 0 ? `${count} dishes available` : "Not currently in catalog";
    cb.append(title, sub);
    card.appendChild(cb);
    card.setAttribute("role", "button"); card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", `Browse ${cat.label}`);
    const goCat = () => { activeCategory = cat; setExploreMode("dishes"); navigate("explore"); };
    card.addEventListener("click", goCat);
    card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); goCat(); } });
    full.appendChild(card);
  }
}

async function renderHomeSections() {
  const dishesGrid = $("home-dishes-grid");
  dishesGrid.innerHTML = skeletonCards(8);
  try {
    const recs = await apiRequest("/recommendations?min_rating=4");
    if (Array.isArray(recs) && recs.length) {
      dishesGrid.innerHTML = "";
      const seen = new Set(); let shown = 0;
      for (const rec of recs) {
        const dish = rec.dish || rec; const rest = rec.restaurant || restaurantsById[dish.restaurant_id];
        const key = String(dish.name || "").replace(/\s*\([^)]*\)$/, "").toLowerCase();
        if (seen.has(key)) continue; seen.add(key);
        dishesGrid.appendChild(buildDishCard(dish, rest));
        if (++shown >= 12) break;
      }
      renderHomeRestaurants();
      return;
    }
  } catch { /* fall back to catalog below */ }
  dishesGrid.innerHTML = "";
  // Pick diverse top-rated dishes (one per unique base name) from open restaurants
  const seenBase = new Set();
  const featured = [];
  for (const d of [...allDishes].sort((a, b) => b.rating - a.rating)) {
    const r = restaurantsById[d.restaurant_id];
    if (!r || !r.is_open) continue;
    const base = d.name.replace(/\s*\([^)]*\)$/, "").toLowerCase();
    if (seenBase.has(base)) continue;
    seenBase.add(base);
    featured.push(d);
    if (featured.length >= 12) break;
  }
  for (const d of featured) dishesGrid.appendChild(buildDishCard(d));

  renderHomeRestaurants();
}
function renderHomeRestaurants() {
  const restsGrid = $("home-restaurants-grid");
  restsGrid.innerHTML = "";
  const pool = allRestaurants;
  $("home-restaurant-count").textContent = `${allRestaurants.length} restaurants`;
  const sorted = [...pool].sort((a, b) => (b.is_open - a.is_open) || (b.rating - a.rating));
  if (!sorted.length) { restsGrid.innerHTML = emptyBox("No restaurants yet", "Please try again in a moment."); return; }
  const homeRestCounter = new Map();
  for (const r of sorted.slice(0, 12)) restsGrid.appendChild(buildRestaurantCard(r, homeRestCounter));
}
function rerenderDishGrids() {
  // Refresh ADD/stepper states after cart changes without refetching catalog
  if (catalogLoaded) { renderExploreDishes(); }
}

async function openRestaurantMenu(restaurant) {
  let dishes = allDishes.filter((d) => d.restaurant_id === restaurant.id);
  if (!dishes.length) {
    try {
      const [detail, all] = await Promise.allSettled([apiRequest(`/restaurants/${encodeURIComponent(restaurant.id)}`), apiRequest("/dishes")]);
      if (detail.status === "fulfilled" && detail.value) restaurant = { ...restaurant, ...detail.value };
      if (all.status === "fulfilled" && Array.isArray(all.value)) { allDishes = all.value; dishes = allDishes.filter((d) => d.restaurant_id === restaurant.id); }
    } catch { /* friendly empty below */ }
  }
  $("menu-restaurant-name").textContent = restaurant.name;
  $("menu-restaurant-meta").textContent = `${restaurant.cuisine} · ${restaurant.city} · ★ ${restaurant.rating} · ${restaurant.open_hours || ""} · ${"₹".repeat(restaurant.price_band || 1)} · ${dishes.length} dishes · ${restaurant.is_open ? "Open now" : "CLOSED"}`;
  // Description is dataset content: rendered as text only, never as markup/instructions.
  $("menu-restaurant-desc").textContent = restaurant.description || "";
  const closedBanner = $("menu-closed-banner");
  if (!restaurant.is_open) {
    closedBanner.textContent = "CLOSED — this restaurant is not taking orders right now. You can browse the menu, but add-to-cart is blocked until it opens.";
    closedBanner.hidden = false;
  } else closedBanner.hidden = true;
  const grid = $("menu-dishes-grid");
  grid.innerHTML = "";
  if (!dishes.length) grid.innerHTML = emptyBox("No dishes listed here yet", "Try another restaurant, or ask Genie for a recommendation.");
  const groupedMenu = groupDishesByVariant(dishes);
  for (const g of groupedMenu) grid.appendChild(buildDishCard(g.primary, restaurant, g.variants));
  navigate("menu");
}

function setExploreMode(mode) {
  exploreMode = mode;
  $("explore-tab-restaurants").classList.toggle("active", mode === "restaurants");
  $("explore-tab-dishes").classList.toggle("active", mode === "dishes");
  $("explore-tab-restaurants").setAttribute("aria-selected", String(mode === "restaurants"));
  $("explore-tab-dishes").setAttribute("aria-selected", String(mode === "dishes"));
  $("explore-restaurant-controls").hidden = mode !== "restaurants";
  $("explore-rest-count").hidden = mode !== "restaurants";
  $("explore-restaurants-grid").hidden = mode !== "restaurants";
  $("explore-dish-panel").hidden = mode !== "dishes";
  if (mode === "restaurants") renderExploreRestaurants(); else renderExploreDishes();
}
function renderExploreRestaurants() {
  const grid = $("explore-restaurants-grid");
  if (!catalogLoaded) { if (backendOnline === false) renderOffline(grid, "Explore Restaurant"); return; }
  const q = $("explore-rest-search").value.trim().toLowerCase();
  const city = $("explore-rest-city").value;
  const cuisine = $("explore-rest-cuisine").value;
  const minRating = Number($("explore-rest-rating").value || 0);
  const open = $("explore-rest-open").value;
  const list = allRestaurants.filter((r) =>
    (!q || r.name.toLowerCase().includes(q)) &&
    (!city || r.city === city) &&
    (!cuisine || r.cuisine === cuisine) &&
    (!minRating || Number(r.rating) >= minRating) &&
    (!open || (open === "open" ? r.is_open : !r.is_open))
  ).sort((a, b) => (b.is_open - a.is_open) || (b.rating - a.rating));
  const openCount = list.filter((r) => r.is_open).length;
  $("explore-rest-count").textContent = `${list.length} of ${allRestaurants.length} restaurants · ${openCount} open now · ${list.length - openCount} closed · tap a restaurant to open its menu (25 dishes each)`;
  $("explore-subtitle").textContent = `${allRestaurants.length} restaurants · ${allDishes.length.toLocaleString("en-IN")} dishes · ${new Set(allRestaurants.map((r) => r.city)).size} cities — pick a restaurant, open its menu.`;
  grid.innerHTML = "";
  if (!list.length) { grid.innerHTML = emptyBox("No restaurants match those filters", "Try another city or cuisine — or ask Genie to find something close."); return; }
  const exploreRestCounter = new Map();
  for (const r of list) grid.appendChild(buildRestaurantCard(r, exploreRestCounter));
  observeReveals();
}
function renderExploreDishes() {
  const diet = $("explore-diet-filter").value;
  const city = $("explore-city-filter").value;
  const cuisine = $("explore-cuisine-filter").value;
  const maxPrice = Number($("explore-price-filter").value || 0);
  const minRating = Number($("explore-rating-filter").value || 0);
  const excludeAllergen = $("explore-allergen-filter").value;
  const maxSpice = Number($("explore-spice-filter").value || 0);
  let list = allDishes.filter((d) => {
    const r = restaurantsById[d.restaurant_id];
    if (activeCategory && !activeCategory.filter(d, r)) return false;
    if (diet === "jain" && !(d.veg_type === "veg" && d.jain_friendly)) return false;
    if (diet && diet !== "jain" && d.veg_type !== diet) return false;
    if (city && (!r || r.city !== city)) return false;
    if (cuisine && (!r || r.cuisine !== cuisine)) return false;
    if (maxPrice && Number(d.price) > maxPrice) return false;
    if (minRating && Number(d.rating) < minRating) return false;
    if (excludeAllergen && Array.isArray(d.allergens) && d.allergens.includes(excludeAllergen)) return false;
    if (maxSpice && Number(d.spice_level || 0) > maxSpice) return false;
    return true;
  }).sort((a, b) => b.rating - a.rating);

  const chip = $("explore-active-chip");
  if (activeCategory) {
    chip.textContent = `Category: ${activeCategory.label} (${list.length} dishes)`;
    chip.hidden = false;
  } else {
    chip.hidden = true;
  }

  if (exploreMode === "dishes") $("explore-subtitle").textContent = `${list.length.toLocaleString("en-IN")} dish${list.length === 1 ? "" : "es"} found across ${allRestaurants.length} restaurants`;
  const grid = $("explore-dishes-grid");
  grid.innerHTML = "";
  if (!list.length) {
    grid.innerHTML = catalogLoaded
      ? emptyBox("Nothing matches those filters", "Try widening the price, rating or diet — or ask Genie to find something close.")
      : skeletonCards(8);
    return;
  }
  const groupedExplore = groupDishesByVariant(interleaveByDishBase(list));
  const exploreDishImgCounter = new Map();
  for (const g of groupedExplore.slice(0, 60)) grid.appendChild(buildDishCard(g.primary, null, g.variants, exploreDishImgCounter));
}

async function runSearch(e) {
  if (e) e.preventDefault();
  const q = $("search-query").value.trim();
  const city = $("search-city").value;
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  $("search-dishes-grid").innerHTML = skeletonCards(6);
  $("search-rests-grid").innerHTML = skeletonCards(6);
  try {
    const qs = params.toString();
    let [dishes, rests] = await Promise.all([
      apiRequest(`/dishes/search${qs ? "?" + qs : ""}`),
      apiRequest(`/restaurants/search${qs ? "?" + qs : ""}`),
    ]);
    if (city) {
      rests = rests.filter((r) => r.city === city);
      const validIds = new Set(allRestaurants.filter((r) => r.city === city).map((r) => r.id));
      dishes = dishes.filter((d) => validIds.has(d.restaurant_id));
    }
    $("search-dish-count").textContent = `${dishes.length} found`;
    $("search-rest-count").textContent = `${rests.length} found`;
    const dg = $("search-dishes-grid");
    dg.innerHTML = dishes.length ? "" : emptyBox("No dishes found", "Try a different craving — dosa, biryani, paneer…");
    const groupedSearch = groupDishesByVariant(interleaveByDishBase(dishes));
    const searchDishImgCounter = new Map();
    groupedSearch.slice(0, 36).forEach((g) => dg.appendChild(buildDishCard(g.primary, null, g.variants, searchDishImgCounter)));
    const rg = $("search-rests-grid");
    rg.innerHTML = rests.length ? "" : emptyBox("No restaurants found", "Try searching a cuisine or a city instead.");
    const searchRestCounter = new Map();
    rests.slice(0, 24).forEach((r) => rg.appendChild(buildRestaurantCard(r, searchRestCounter)));
    observeReveals();
  } catch (err) {
    $("search-dish-count").textContent = "";
    $("search-rest-count").textContent = "";
    if (err.offline || backendOnline === false) {
      renderOffline($("search-dishes-grid"), "Search", () => runSearch());
      $("search-rests-grid").innerHTML = "";
    } else {
      $("search-dishes-grid").innerHTML = emptyBox("Search hit a snag", "Please try a different craving in a moment.");
      $("search-rests-grid").innerHTML = "";
    }
  }
}

// ---- Cart Drawer & Fixed Bottom Bar ----
function openCartDrawer() {
  const d = $("cart-drawer"), b = $("cart-drawer-backdrop");
  d.classList.remove("closing"); b.classList.remove("closing");
  b.hidden = false; d.hidden = false;
  document.body.style.overflow = "hidden";
  renderCartDrawer();
}
function closeCartDrawer() {
  const d = $("cart-drawer"), b = $("cart-drawer-backdrop");
  if (d.hidden) return;
  document.body.style.overflow = "";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { d.hidden = true; b.hidden = true; return; }
  d.classList.add("closing"); b.classList.add("closing");
  setTimeout(() => { d.hidden = true; b.hidden = true; d.classList.remove("closing"); b.classList.remove("closing"); }, 300);
}

function updateCartUI(cart) {
  currentCart = cart || { items: [], item_count: 0, subtotal: 0, total: 0 };
  const count = currentCart.item_count || 0;
  $("bottom-cart-count").textContent = `${count} ${count === 1 ? "item" : "items"}`;
  $("bottom-cart-total").textContent = `₹${currentCart.total || 0}`;
  $("bottom-cart-bar").hidden = !currentUser || count === 0;
  const hc = $("header-cart-count");
  if (hc.textContent !== String(count) && count > 0) { hc.classList.remove("pop"); void hc.offsetWidth; hc.classList.add("pop"); }
  hc.textContent = String(count); hc.hidden = count === 0;
  renderCartDrawer();
  rerenderDishGrids();
}

function renderCartDrawer() {
  const items = currentCart.items || [];
  $("drawer-cart-count").textContent = `${currentCart.item_count || 0} item(s)`;
  $("drawer-subtotal").textContent = `₹${currentCart.subtotal || 0}`;
  $("drawer-total").textContent = `₹${currentCart.total || 0}`;
  $("drawer-checkout-btn").disabled = items.length === 0;
  $("drawer-clear-btn").disabled = items.length === 0;

  const body = $("drawer-cart-items");
  body.innerHTML = "";
  if (!items.length) {
    body.innerHTML = currentUser
      ? emptyBox("Your cart is empty", "Add something delicious — Genie can help you choose.")
      : emptyBox("Sign in to start a cart", "Browsing is free. Sign in when you're ready to add dishes and order.");
    return;
  }
  for (const item of items) {
    const row = document.createElement("div");
    row.className = "cart-item";
    row.innerHTML = `<div class="cart-item-top"><div><div class="cart-item-name"></div><div class="cart-item-rest"></div></div><strong class="cart-item-price">${money(item.line_total)}</strong></div>`;
    row.querySelector(".cart-item-name").textContent = item.name;
    row.querySelector(".cart-item-rest").textContent = `${item.restaurant_name} · ₹${item.unit_price} each`;

    const ctrl = document.createElement("div");
    ctrl.className = "cart-item-controls";
    const qty = document.createElement("div");
    qty.className = "qty-controls";
    const dec = document.createElement("button");
    dec.type = "button"; dec.className = "qty-btn"; dec.textContent = "−";
    dec.addEventListener("click", () => item.quantity <= 1 ? handleRemoveCartItem(item.dish_id) : handleUpdateCartItem(item.dish_id, item.quantity - 1));
    const val = document.createElement("span"); val.textContent = String(item.quantity);
    const inc = document.createElement("button");
    inc.type = "button"; inc.className = "qty-btn"; inc.textContent = "+";
    inc.addEventListener("click", () => handleUpdateCartItem(item.dish_id, item.quantity + 1));
    qty.append(dec, val, inc);

    const rm = document.createElement("button");
    rm.type = "button"; rm.className = "btn btn-danger btn-sm"; rm.textContent = "Remove";
    rm.addEventListener("click", () => handleRemoveCartItem(item.dish_id));
    ctrl.append(qty, rm);
    row.appendChild(ctrl);
    body.appendChild(row);
  }
}

async function refreshCart() {
  if (!getToken()) return;
  try { updateCartUI(await apiRequest("/cart", { auth: true })); }
  catch (err) { handleAuthFailure(err); }
}

async function handleAddToCart(dishId, quantity = 1, btn = null) {
  if (!requireAuth({ type: "add", dishId, quantity })) { showToast("Sign in to add this — we'll add it right after."); return; }
  if (isUpdatingCart) return;
  isUpdatingCart = true;
  if (btn) btn.disabled = true;
  flyToCart(btn);
  try {
    updateCartUI(await apiRequest("/cart/items", { method: "POST", auth: true, body: { dish_id: dishId, quantity } }));
    if (btn && btn.isConnected && btn.textContent.includes("ADD")) {
      btn.classList.add("added"); btn.textContent = "Added ✓";
      setTimeout(() => { if (btn.isConnected) { btn.classList.remove("added"); btn.textContent = "ADD +"; } }, 1400);
    }
    showToast("Added to cart ✦");
  } catch (err) {
    if (!handleAuthFailure(err)) showToast(friendlyError(err, "That cart update did not work. Please try again."));
  } finally {
    isUpdatingCart = false;
    if (btn) btn.disabled = false;
  }
}

async function handleUpdateCartItem(dishId, quantity) {
  if (isUpdatingCart) return;
  isUpdatingCart = true;
  try { updateCartUI(await apiRequest(`/cart/items/${encodeURIComponent(dishId)}`, { method: "PUT", auth: true, body: { quantity } })); }
  catch (err) { if (!handleAuthFailure(err)) showToast(friendlyError(err, "That cart update did not work. Please try again.")); }
  finally { isUpdatingCart = false; }
}

async function handleRemoveCartItem(dishId) {
  if (isUpdatingCart) return;
  isUpdatingCart = true;
  try { updateCartUI(await apiRequest(`/cart/items/${encodeURIComponent(dishId)}`, { method: "DELETE", auth: true })); }
  catch (err) { if (!handleAuthFailure(err)) showToast(friendlyError(err, "That cart update did not work. Please try again.")); }
  finally { isUpdatingCart = false; }
}

async function handleClearCart() {
  if (isUpdatingCart) return;
  if (!(await askConfirm("Clear your cart?", "All items will be removed. This can't be undone.", "Yes, clear it"))) return;
  isUpdatingCart = true;
  try { updateCartUI(await apiRequest("/cart", { method: "DELETE", auth: true })); showToast("Cart cleared"); }
  catch (err) { if (!handleAuthFailure(err)) showToast(friendlyError(err, "That cart update did not work. Please try again.")); }
  finally { isUpdatingCart = false; }
}

// ---- Addresses & Account ----
async function refreshAddresses() {
  if (!getToken()) return;
  try {
    savedAddresses = await apiRequest("/addresses", { auth: true });
    if (!selectedAddressId && savedAddresses.length) {
      const def = savedAddresses.find((a) => a.is_default) || savedAddresses[0];
      selectedAddressId = def.id;
    }
    renderAddressesProfile();
    renderCheckoutAddresses();
  } catch (err) { handleAuthFailure(err); }
}

function formatAddressLine(a) {
  const lm = a.landmark ? `, ${a.landmark}` : "";
  return `${a.house_number}, ${a.street}, ${a.area}${lm}, ${a.city}, ${a.state} - ${a.pin_code}`;
}

function renderAddressesProfile() {
  const el = $("profile-addresses-list");
  el.innerHTML = "";
  if (!savedAddresses.length) {
    el.innerHTML = '<p class="muted">No saved addresses yet. Add your first delivery address.</p>';
    return;
  }
  for (const a of savedAddresses) {
    const card = document.createElement("div");
    card.className = "address-card";
    const info = document.createElement("div");
    info.innerHTML = `<div style="display:flex;gap:6px;align-items:center;margin-bottom:4px;"><strong>${esc(a.full_name)}</strong><span class="addr-badge">${esc(a.address_type)}</span>${a.is_default ? '<span class="addr-badge addr-badge-default">Default</span>' : ""}</div><div class="muted">${esc(formatAddressLine(a))}</div><div class="muted">${esc(a.phone)}</div>`;

    const acts = document.createElement("div");
    acts.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;";
    if (!a.is_default) {
      const defBtn = document.createElement("button");
      defBtn.type = "button"; defBtn.className = "btn btn-ghost btn-sm"; defBtn.textContent = "Set Default";
      defBtn.addEventListener("click", async () => {
        await apiRequest(`/addresses/${a.id}/default`, { method: "POST", auth: true });
        refreshAddresses();
      });
      acts.appendChild(defBtn);
    }
    const editBtn = document.createElement("button");
    editBtn.type = "button"; editBtn.className = "btn btn-ghost btn-sm"; editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => openAddressModal(a));
    const delBtn = document.createElement("button");
    delBtn.type = "button"; delBtn.className = "btn btn-danger btn-sm"; delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async () => {
      if (!(await askConfirm("Delete this address?", `${a.address_type} address in ${a.city} will be removed.`, "Yes, delete"))) return;
      try { await apiRequest(`/addresses/${a.id}`, { method: "DELETE", auth: true }); }
      catch (err) { if (!handleAuthFailure(err)) showToast(friendlyError(err)); return; }
      if (selectedAddressId === a.id) selectedAddressId = null;
      refreshAddresses();
      showToast("Address deleted");
    });
    acts.append(editBtn, delBtn);
    card.append(info, acts);
    el.appendChild(card);
  }
}

function renderCheckoutAddresses() {
  const el = $("checkout-addresses-list");
  el.innerHTML = "";
  if (!savedAddresses.length) {
    el.innerHTML = '<p class="muted">No saved address yet. Click "+ Add Address" to add one.</p>';
    return;
  }
  for (const a of savedAddresses) {
    const card = document.createElement("div");
    card.className = `address-card${selectedAddressId === a.id ? " selected" : ""}`;
    card.style.cursor = "pointer";
    card.addEventListener("click", () => {
      selectedAddressId = a.id;
      const digits = (a.phone || "").replace(/\D/g, "").slice(-10);
      if (digits) $("checkout-phone").value = digits;
      renderCheckoutAddresses();
    });
    const info = document.createElement("div");
    info.innerHTML = `<div style="display:flex;gap:6px;align-items:center;margin-bottom:4px;"><strong>${esc(a.full_name)}</strong><span class="addr-badge">${esc(a.address_type)}</span>${a.is_default ? '<span class="addr-badge addr-badge-default">Default</span>' : ""}</div><div class="muted">${esc(formatAddressLine(a))}</div><div class="muted">${esc(a.phone)}</div>`;
    card.appendChild(info);
    el.appendChild(card);
  }
}

function openAddressModal(addr = null) {
  $("addr-error").hidden = true;
  $("address-modal-title").textContent = addr ? "Edit Delivery Address" : "Add Delivery Address";
  $("addr-id").value = addr ? String(addr.id) : "";
  $("addr-name").value = addr ? addr.full_name : (currentUser?.name || "");
  $("addr-phone").value = addr ? addr.phone.replace(/\D/g, "").slice(-10) : ((currentUser?.phone || "").replace(/\D/g, "").slice(-10));
  $("addr-house").value = addr ? addr.house_number : "";
  $("addr-street").value = addr ? addr.street : "";
  $("addr-area").value = addr ? addr.area : "";
  $("addr-landmark").value = addr ? addr.landmark : "";
  $("addr-city").value = addr ? addr.city : "";
  $("addr-state").value = addr ? addr.state : "";
  $("addr-pin").value = addr ? addr.pin_code : "";
  $("addr-type").value = addr ? addr.address_type : "Home";
  $("addr-default").checked = addr ? Boolean(addr.is_default) : savedAddresses.length === 0;
  $("address-modal-backdrop").hidden = false;
  $("address-modal").hidden = false;
}

function closeAddressModal() {
  $("address-modal-backdrop").hidden = true;
  $("address-modal").hidden = true;
}

async function handleSaveAddress(e) {
  e.preventDefault();
  $("addr-error").hidden = true;
  const id = $("addr-id").value;
  const payload = {
    full_name: $("addr-name").value.trim(),
    phone: `+91${$("addr-phone").value.replace(/\D/g, "")}`,
    house_number: $("addr-house").value.trim(),
    street: $("addr-street").value.trim(),
    area: $("addr-area").value.trim(),
    landmark: $("addr-landmark").value.trim() || null,
    city: $("addr-city").value.trim(),
    state: $("addr-state").value.trim(),
    pin_code: $("addr-pin").value.trim(),
    address_type: $("addr-type").value,
    is_default: $("addr-default").checked,
  };
  if (!payload.full_name || !payload.house_number || !payload.street || !payload.area || !payload.city || !payload.state) { $("addr-error").textContent = "Please fill in name, house, street, area, city and state."; $("addr-error").hidden = false; return; }
  if (!/^[6-9]\d{9}$/.test($("addr-phone").value.replace(/\D/g, ""))) { $("addr-error").textContent = "Please enter a valid 10-digit Indian mobile number."; $("addr-error").hidden = false; return; }
  if (!/^\d{6}$/.test(payload.pin_code)) { $("addr-error").textContent = "PIN code must be 6 digits."; $("addr-error").hidden = false; return; }
  try {
    const saved = id
      ? await apiRequest(`/addresses/${id}`, { method: "PUT", auth: true, body: payload })
      : await apiRequest("/addresses", { method: "POST", auth: true, body: payload });
    selectedAddressId = saved.id;
    closeAddressModal();
    await refreshAddresses();
    showToast("Address saved");
  } catch (err) {
    $("addr-error").textContent = friendlyError(err, "That address could not be saved. Please check the details.");
    $("addr-error").hidden = false;
  }
}

async function refreshAccountView() {
  if (!currentUser) return;
  $("profile-name").textContent = currentUser.name;
  $("profile-email").textContent = currentUser.email;
  $("profile-phone").textContent = currentUser.phone || "Not provided";
  $("profile-created").textContent = new Date(currentUser.created_at).toLocaleDateString();
  await refreshAddresses();
}

// ---- Checkout & Order Confirmation ----
async function openCheckoutData() {
  coConfirmStage = 1;
  await refreshAddresses();
  const list = $("checkout-items-list");
  list.innerHTML = "";
  try {
    currentPreview = await apiRequest("/orders/preview", { auth: true });
    if (!(currentPreview.items || []).length) {
      list.innerHTML = emptyBox("Your cart is empty", "Add a dish first, then come back to checkout.");
      $("co-confirm-btn").disabled = true;
    }
    for (const item of currentPreview.items || []) {
      const row = document.createElement("div");
      row.className = "checkout-item-row";
      row.innerHTML = `<span>${esc(item.name)} × ${esc(item.quantity)} (${esc(item.restaurant_name)})</span><strong>${money(item.line_total)}</strong>`;
      list.appendChild(row);
    }
    $("co-subtotal").textContent = `₹${currentPreview.subtotal}`;
    $("co-total").textContent = `₹${currentPreview.total}`;
    const defPhone = (savedAddresses.find((a) => a.id === selectedAddressId)?.phone || currentUser?.phone || "").replace(/\D/g, "").slice(-10);
    if (!$("checkout-phone").value && defPhone) $("checkout-phone").value = defPhone;
    const warn = $("co-high-value-warning");
    const secondWrap = $("co-second-confirm-wrap");
    $("co-second-confirm").checked = false;
    if (currentPreview.second_confirmation_required) {
      warn.textContent = `High-value order (${money(currentPreview.total)}): above ₹2,000, so a second explicit confirmation is required below. Nothing is placed until you tick it and press confirm.`;
      warn.hidden = false;
      secondWrap.hidden = false;
    } else {
      warn.hidden = true;
      secondWrap.hidden = true;
    }
    $("co-confirm-btn").textContent = `Yes, place order · ${money(currentPreview.total)}`;
    if ((currentPreview.items || []).length) $("co-confirm-btn").disabled = false;
  } catch (err) {
    if (handleAuthFailure(err)) return;
    if (err.offline || backendOnline === false) renderOffline(list, "Checkout", () => openCheckoutData());
    else list.innerHTML = emptyBox("Checkout hit a snag", "Your cart is safe — please try again in a moment.");
    $("co-confirm-btn").disabled = true;
  }
}

async function handleCheckoutConfirm() {
  if (!currentPreview || isSubmittingOrder) return;
  if (currentPreview.second_confirmation_required && !$("co-second-confirm").checked) {
    $("co-high-value-warning").hidden = false;
    $("co-high-value-warning").textContent = `Second confirmation needed: please tick the box confirming this ${money(currentPreview.total)} order, then press confirm. Genie never auto-places.`;
    $("co-second-confirm").focus();
    showToast("Tick the second-confirmation box to continue.");
    return;
  }

  const rawPhone = $("checkout-phone").value.replace(/\D/g, "");
  if (rawPhone && !/^[6-9]\d{9}$/.test(rawPhone)) {
    return showError("Please enter a valid 10-digit Indian contact phone number (+91).");
  }

  isSubmittingOrder = true;
  $("co-confirm-btn").disabled = true;
  try {
    const order = await apiRequest("/orders", {
      method: "POST",
      auth: true,
      body: {
        confirmed: true,
        second_confirmed: Boolean(currentPreview.second_confirmation_required),
        address_id: selectedAddressId || null,
        contact_phone: rawPhone ? `+91${rawPhone}` : null,
        payment_method: "Cash on Delivery",
      },
    });
    lastOrder = order;
    currentPreview = null;
    await Promise.all([refreshCart(), refreshOrders()]);
    const addrText = order.delivery_address ? formatAddressLine(order.delivery_address) : "Not specified";
    $("confirmation-details").innerHTML =
      `<p><strong>Order ID:</strong> ${esc(order.order_id)}</p>` +
      `<p><strong>Status:</strong> ${esc(String(order.status || "").toUpperCase())}</p>` +
      `<p><strong>Total Payable:</strong> ${money(order.total)} (${esc(order.payment_method)})</p>` +
      `<p><strong>Delivery Address:</strong> ${esc(addrText)}</p>` +
      `<p><strong>Items:</strong> ${esc((order.items || []).map((i) => `${i.name} × ${i.quantity}`).join(", "))}</p>`;
    navigate("confirmation");
  } catch (err) {
    if (!handleAuthFailure(err)) showToast(friendlyError(err, "That cart update did not work. Please try again."));
  } finally {
    isSubmittingOrder = false;
    $("co-confirm-btn").disabled = false;
  }
}

// ---- Orders & Honest 7-Step Order Tracking ----
async function refreshOrders() {
  if (!getToken()) return;
  try {
    const orders = await apiRequest("/orders", { auth: true });
    renderOrdersList(orders);
  } catch (err) {
    if (handleAuthFailure(err)) return;
    if (err.offline || backendOnline === false) renderOffline($("orders-list-panel"), "My Orders", () => refreshOrders());
    else $("orders-list-panel").innerHTML = emptyBox("Orders hit a snag", "Your orders are safe — please refresh in a moment.");
  }
}

function renderOrdersList(orders) {
  const el = $("orders-list-panel");
  el.innerHTML = "";
  if (!orders.length) {
    el.innerHTML = emptyBox("No orders yet", "Explore Restaurant or ask Genie — your first order will appear here.");
    return;
  }
  for (const order of [...orders].reverse()) {
    const card = document.createElement("article");
    card.className = "order-card";
    const itemsStr = (order.items || []).map((i) => `${i.name} × ${i.quantity}`).join(", ");
    card.innerHTML =
      `<div class="order-card-header"><span class="order-id">${esc(order.order_id)}</span><span class="order-badge order-badge-${esc(order.status)}">${esc(order.status)}</span></div>` +
      `<div class="muted">${esc(formatOrderDateTime(order.created_at))} · ${esc(order.payment_method || "Cash on Delivery")}</div>` +
      `<div style="margin-top:6px;">${esc(itemsStr)}</div>`;
    const footer = document.createElement("div");
    footer.className = "order-footer";
    const total = document.createElement("strong");
    total.textContent = `Total: ${money(order.total)}`;
    const btns = document.createElement("div");
    btns.style.cssText = "display:flex;gap:8px;";
    const trackBtn = document.createElement("button");
    trackBtn.type = "button"; trackBtn.className = "btn btn-primary btn-sm"; trackBtn.textContent = "Track Order";
    trackBtn.addEventListener("click", () => openOrderTracking(order.order_id));
    btns.appendChild(trackBtn);
    if (order.status === "placed") {
      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button"; cancelBtn.className = "btn btn-danger btn-sm"; cancelBtn.textContent = "Cancel";
      cancelBtn.addEventListener("click", async () => {
        if (!(await askConfirm("Cancel this order?", `Order ${order.order_id} (${money(order.total)}) will be cancelled.`, "Yes, cancel order"))) return;
        cancelBtn.disabled = true;
        try {
          await apiRequest(`/orders/${encodeURIComponent(order.order_id)}/cancel`, { method: "POST", auth: true });
          showToast("Order cancelled");
        } catch (err) { if (!handleAuthFailure(err)) showToast(friendlyError(err, "That order could not be cancelled. It may already be in progress.")); }
        refreshOrders();
      });
      btns.appendChild(cancelBtn);
    }
    footer.append(total, btns);
    card.appendChild(footer);
    el.appendChild(card);
  }
}

async function openOrderTracking(orderId) {
  try {
    const order = await apiRequest(`/orders/${encodeURIComponent(orderId)}`, { auth: true });
    lastOrder = order;
    const restaurantNames = [...new Set((order.items || []).map((i) => i.restaurant_name))].join(", ");
    const addrText = order.delivery_address ? formatAddressLine(order.delivery_address) : "Not provided";
    const isCancelled = order.status === "cancelled";
    const steps = [
      "Order placed",
      "Restaurant accepted order",
      "Food is being prepared",
      "Food is ready for pickup",
      "Delivery partner picked up the order",
      "Out for delivery",
      "Delivered",
    ];
    const statusIdx = { placed: 0, accepted: 1, preparing: 2, ready: 3, picked_up: 4, out_for_delivery: 5, delivered: 6 }[order.status] ?? 0;
    const timelineHtml = steps.map((label, idx) => {
      const cls = isCancelled ? (idx === 0 ? "cancelled" : "") : (idx < statusIdx ? "done" : idx === statusIdx ? "active" : "");
      return `<li class="timeline-step ${cls}"><span class="timeline-dot"></span><span>${esc(label)}${idx === 0 && isCancelled ? " (Cancelled)" : ""}</span></li>`;
    }).join("");

    $("tracking-content").innerHTML =
      `<div class="order-card-header"><span class="order-id" style="font-size:1.1rem;">${esc(order.order_id)}</span><span class="order-badge order-badge-${esc(order.status)}">${esc(order.status)}</span></div>` +
      `<p class="muted" style="margin:6px 0;"><strong>Restaurant:</strong> ${esc(restaurantNames || "—")}</p>` +
      `<p class="muted" style="margin:6px 0;"><strong>Delivery Address:</strong> ${esc(addrText)}</p>` +
      `<p class="muted" style="margin:6px 0;"><strong>Contact Phone:</strong> ${esc(order.contact_phone || "—")}</p>` +
      `<p class="muted" style="margin:6px 0;"><strong>Total:</strong> ${money(order.total)} · ${esc(order.payment_method || "Cash on Delivery")}</p>` +
      `<ul class="tracking-timeline">${timelineHtml}</ul>` +
      `<div class="tracking-notice">Showing the real order status (<strong>${esc(order.status)}</strong>), refreshed automatically while you watch. Live courier GPS and ETA need a delivery-partner integration.</div>` +
      (order.status === "placed" ? `<div class="cart-actions" style="margin-top:14px;"><button type="button" class="btn btn-danger" id="tracking-cancel-btn">Cancel order</button></div>` : "");
    navigate("tracking");
    const tcb = $("tracking-cancel-btn");
    if (tcb) tcb.addEventListener("click", async () => {
      if (!(await askConfirm("Cancel this order?", `Order ${order.order_id} will be cancelled.`, "Yes, cancel order"))) return;
      try { await apiRequest(`/orders/${encodeURIComponent(order.order_id)}/cancel`, { method: "POST", auth: true }); showToast("Order cancelled"); openOrderTracking(order.order_id); refreshOrders(); }
      catch (err) { if (!handleAuthFailure(err)) showToast(friendlyError(err, "That order could not be cancelled.")); }
    });
    if (trackingPoll) clearInterval(trackingPoll);
    if (!["delivered", "cancelled"].includes(order.status)) {
      trackingPoll = setInterval(async () => {
        try {
          const st = await apiRequest(`/orders/${encodeURIComponent(orderId)}/status`, { auth: true });
          if (st && st.status && st.status !== order.status) openOrderTracking(orderId);
        } catch { /* keep watching quietly */ }
      }, 15000);
    }
  } catch (err) {
    if (handleAuthFailure(err)) return;
    navigate("tracking");
    if (err.offline || backendOnline === false) renderOffline($("tracking-content"), "Order tracking", () => openOrderTracking(orderId));
    else $("tracking-content").innerHTML = emptyBox("Tracking hit a snag", "Your order is safe — please try again in a moment.");
  }
}

// ---- Genie AI Chat (SSE — MCP remains completely invisible) ----
function appendChatBubble(role, text, extra = "") {
  const empty = $("chat-messages").querySelector(".empty-state");
  if (empty) empty.remove();
  const b = document.createElement("div");
  b.className = `chat-bubble chat-${role}${extra ? " " + extra : ""}`;
  b.textContent = text;
  $("chat-messages").appendChild(b);
  $("chat-messages").scrollTop = $("chat-messages").scrollHeight;
  return b;
}

const TOOL_LABELS = {
  search_dishes: "Searching dishes", search_restaurants: "Searching restaurants",
  get_recommendations: "Finding recommendations", recommend_dishes: "Finding recommendations",
  get_dish: "Checking dish details", get_restaurant: "Checking restaurant",
  add_to_cart: "Adding to cart", update_cart_item: "Updating cart", remove_from_cart: "Removing from cart",
  clear_cart: "Clearing cart", get_cart: "Checking your cart", view_cart: "Checking your cart",
  preview_order: "Previewing order total", place_order: "Placing order (only with your yes)",
  cancel_order: "Cancelling order", get_orders: "Checking your orders", list_addresses: "Checking addresses",
};
const toolLabel = (t) => TOOL_LABELS[t] || String(t || "Working").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
function renderPreferences(prefs) {
  const box = $("chat-preferences");
  if (!prefs || typeof prefs !== "object") return;
  const entries = Object.entries(prefs).filter(([, v]) => v !== null && v !== undefined && v !== "" && !(Array.isArray(v) && !v.length));
  if (!entries.length) return;
  box.innerHTML = '<span class="pref-label">Genie remembers</span>' + entries.map(([k, v]) =>
    `<span class="badge badge-brand">${esc(k.replace(/_/g, " "))}: ${esc(Array.isArray(v) ? v.join(", ") : v)}</span>`).join("");
  box.hidden = false;
}
function renderChatRecs(items) {
  if (!Array.isArray(items) || !items.length) return;
  const grid = document.createElement("div");
  grid.className = "rec-grid";
  const grouped = groupDishesByVariant(interleaveByDishBase(items));
  const dishImgCounter = new Map();
  for (const g of grouped) grid.appendChild(buildDishCard(g.primary, null, g.variants, dishImgCounter));
  $("chat-messages").appendChild(grid);
  $("chat-messages").scrollTop = $("chat-messages").scrollHeight;
}

async function handleChatSubmit(e) {
  e.preventDefault();
  if (isStreaming) return;
  const message = $("chat-input").value.trim();
  if (!message) return;
  if (!requireAuth({ type: "chat", message })) { showToast("Sign in to chat with Genie — your message is saved."); return; }
  sessionStorage.removeItem(PENDING_PROMPT_KEY);
  isStreaming = true;
  $("chat-input").value = "";
  $("chat-input").disabled = true;
  $("send-btn").disabled = true;
  appendChatBubble("user", message);
  const chips = document.createElement("div");
  chips.className = "tool-chips"; chips.setAttribute("aria-live", "polite");
  $("chat-messages").appendChild(chips);
  const chipByTool = {};
  const setChip = (tool, text, cls) => {
    let c = chipByTool[tool];
    if (!c) { c = document.createElement("span"); chipByTool[tool] = c; chips.appendChild(c); }
    c.className = `tool-chip ${cls}`; c.textContent = text;
    $("chat-messages").scrollTop = $("chat-messages").scrollHeight;
  };
  const bubble = appendChatBubble("assistant", "Genie is thinking…", "typing-indicator");
  let streamed = "";
  let streamFinished = false;
  try {
    let res;
    try {
      res = await fetch(apiUrl("/chat/stream"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ message }),
      });
    } catch { backendOnline = false; setStatus("Offline", "status-error"); throw offlineError(); }
    if (res.status === 401) { pendingAction = { type: "chat", message }; handleAuthFailure({ status: 401 }); bubble.remove(); chips.remove(); return; }
    if (!res.ok) {
      let detail = "";
      try { const j = await res.json(); detail = formatApiError(j, ""); } catch { /* ignore */ }
      if (!detail && [404, 502, 503, 504].includes(res.status)) { backendOnline = false; throw offlineError(); }
      throw new Error(detail || "Genie could not respond just now. Please try again.");
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buf = "";
    const handle = (block) => {
      let ev = "message", lines = [];
      for (const l of block.split(/\r?\n/)) {
        if (l.startsWith("event:")) ev = l.slice(6).trim();
        else if (l.startsWith("data:")) lines.push(l.slice(5).trim());
      }
      if (!lines.length) return;
      let payload; try { payload = JSON.parse(lines.join("\n")); } catch { return; }
      if (ev === "tool_start") {
        setChip(payload.tool, `✦ ${toolLabel(payload.tool)}…`, "running");
      } else if (ev === "tool_result") {
        if (payload.blocked_by_guard) setChip(payload.tool, `🛡 Guardrail: ${payload.result_summary || "blocked to protect your diet / allergen / budget rules"}`, "blocked");
        else if (payload.is_error) {
          setChip(payload.tool, `⚠ ${toolLabel(payload.tool)} hit a snag`, "failed");
          if (payload.result_summary && chipByTool[payload.tool]) {
            chipByTool[payload.tool].title = String(payload.result_summary);
          }
        }
        else setChip(payload.tool, `✓ ${toolLabel(payload.tool)}`, "done");
        if (!payload.is_error) {
          if (["add_to_cart", "update_cart_item", "remove_from_cart", "clear_cart"].includes(payload.tool)) refreshCart();
          if (["place_order", "cancel_order"].includes(payload.tool)) { refreshCart(); refreshOrders(); }
        }
      } else if (ev === "recommendations") renderChatRecs(payload.items || []);
      else if (ev === "token") {
        if (!streamed) { bubble.classList.remove("typing-indicator"); bubble.textContent = ""; }
        bubble.classList.add("streaming");
        streamed += payload.text || ""; bubble.textContent = streamed; $("chat-messages").scrollTop = $("chat-messages").scrollHeight;
      } else if (ev === "error") {
        streamFinished = true;
        bubble.classList.remove("typing-indicator", "streaming");
        bubble.className = "chat-bubble chat-error";
        const rawMsg = String(payload.message || "");
        const errCode = String(payload.code || "");
        if (errCode === "config_error" || errCode === "gemini_auth_error") {
          bubble.textContent = "Genie AI is unavailable because the server's AI API key is missing or invalid.";
        } else if (/traceback|exception/i.test(rawMsg)) {
          bubble.textContent = "Genie hit an unexpected error while replying. Please try again.";
        } else {
          bubble.textContent = rawMsg || "Unable to respond right now.";
        }
      } else if (ev === "done") {
        streamFinished = true;
        bubble.classList.remove("typing-indicator", "streaming");
        if (!streamed && payload.reply) bubble.textContent = payload.reply;
        if (!bubble.textContent.trim()) bubble.textContent = "Done ✦ Anything else you are craving?";
        renderPreferences(payload.preferences);
      }
    };
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const parts = buf.split(/\r?\n\r?\n/); buf = parts.pop() || "";
      parts.forEach((p) => p.trim() && handle(p));
    }
    if (buf.trim()) handle(buf);
    if (!streamFinished) {
      bubble.classList.remove("typing-indicator", "streaming");
      if (!streamed) {
        bubble.className = "chat-bubble chat-error";
        bubble.textContent = "Connection to Genie ended before a reply finished. Please try again.";
      }
    }
  } catch (err) {
    bubble.classList.remove("typing-indicator", "streaming");
    bubble.className = "chat-bubble chat-error";
    bubble.textContent = (err && err.offline) || backendOnline === false
      ? "Genie is resting right now — chat needs the Twiggy backend running. Start the backend and ask again."
      : friendlyError(err, "Genie could not respond just now. Please try again.");
  } finally {
    bubble.classList.remove("streaming");
    isStreaming = false;
    $("chat-input").disabled = false;
    $("send-btn").disabled = false;
    $("chat-input").focus();
  }
}

// ---- Events ----
$("logo-home-btn").addEventListener("click", () => navigate("home"));
$("account-nav-btn").addEventListener("click", () => navigate("account"));
document.querySelectorAll(".nav-tab").forEach((t) => t.addEventListener("click", () => {
  if (t.dataset.section === "explore") { activeCategory = null; setExploreMode("restaurants"); }
  navigate(t.dataset.section);
}));
document.querySelectorAll("[data-jump]").forEach((b) => b.addEventListener("click", () => {
  if (b.dataset.jump === "explore") { activeCategory = null; setExploreMode("restaurants"); }
  navigate(b.dataset.jump);
}));
$("tab-login").addEventListener("click", () => switchAuthTab("login"));
$("tab-register").addEventListener("click", () => switchAuthTab("register"));
$("login-form").addEventListener("submit", handleLogin);
$("register-form").addEventListener("submit", handleRegister);
$("profile-logout-btn").addEventListener("click", handleLogout);
$("close-menu-btn").addEventListener("click", () => navigate(lastSection === "menu" ? "explore" : lastSection));
$("explore-tab-restaurants").addEventListener("click", () => { activeCategory = null; setExploreMode("restaurants"); });
$("explore-tab-dishes").addEventListener("click", () => setExploreMode("dishes"));
["explore-rest-city", "explore-rest-cuisine", "explore-rest-rating", "explore-rest-open"].forEach((id) => $(id).addEventListener("change", renderExploreRestaurants));
$("explore-rest-search").addEventListener("input", renderExploreRestaurants);
$("explore-rest-clear").addEventListener("click", () => { ["explore-rest-search", "explore-rest-city", "explore-rest-cuisine", "explore-rest-rating", "explore-rest-open"].forEach((id) => { $(id).value = ""; }); renderExploreRestaurants(); });
["explore-diet-filter", "explore-cuisine-filter", "explore-price-filter", "explore-rating-filter", "explore-city-filter", "explore-allergen-filter", "explore-spice-filter"].forEach((id) => $(id).addEventListener("change", renderExploreDishes));
$("explore-clear-btn").addEventListener("click", () => { activeCategory = null;["explore-diet-filter", "explore-city-filter", "explore-cuisine-filter", "explore-price-filter", "explore-rating-filter", "explore-allergen-filter", "explore-spice-filter"].forEach((id) => { $(id).value = ""; }); renderExploreDishes(); });
$("search-form").addEventListener("submit", runSearch);
$("search-city").addEventListener("change", runSearch);
$("chat-form").addEventListener("submit", handleChatSubmit);
document.querySelectorAll(".prompt-chip").forEach((b) => b.addEventListener("click", () => { $("chat-input").value = b.dataset.prompt; $("chat-form").requestSubmit(); }));

$("view-cart-btn").addEventListener("click", openCartDrawer);
$("close-cart-btn").addEventListener("click", closeCartDrawer);
$("cart-drawer-backdrop").addEventListener("click", closeCartDrawer);
$("drawer-clear-btn").addEventListener("click", handleClearCart);
$("drawer-checkout-btn").addEventListener("click", () => { if (!requireAuth({ type: "checkout" })) return; closeCartDrawer(); navigate("checkout"); });
$("back-to-home-from-checkout").addEventListener("click", () => navigate("home"));
$("checkout-add-addr-btn").addEventListener("click", () => openAddressModal(null));
$("co-confirm-btn").addEventListener("click", handleCheckoutConfirm);
$("confirm-track-btn").addEventListener("click", () => lastOrder && openOrderTracking(lastOrder.order_id));
$("refresh-orders-btn").addEventListener("click", refreshOrders);
$("open-address-form-btn").addEventListener("click", () => openAddressModal(null));
$("close-address-modal-btn").addEventListener("click", closeAddressModal);
$("cancel-address-btn").addEventListener("click", closeAddressModal);
$("address-modal-backdrop").addEventListener("click", closeAddressModal);
$("address-form").addEventListener("submit", handleSaveAddress);

// Password visibility eye-icon toggles
document.querySelectorAll(".password-toggle").forEach((btn) => {
  btn.addEventListener("click", () => {
    const input = $(btn.dataset.target);
    if (!input) return;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    btn.setAttribute("aria-pressed", String(show));
    const open = btn.querySelector(".eye-open");
    const closed = btn.querySelector(".eye-closed");
    if (open) open.hidden = show;
    if (closed) closed.hidden = !show;
  });
});

$("sign-in-btn").addEventListener("click", () => openAuth());
$("auth-close-btn").addEventListener("click", closeAuth);
$("auth-continue-btn").addEventListener("click", closeAuth);
$("auth-view").addEventListener("click", (e) => { if (e.target === $("auth-view")) closeAuth(); });
$("header-cart-btn").addEventListener("click", openCartDrawer);
$("bottom-nav-cart").addEventListener("click", openCartDrawer);
$("hero-genie-form").addEventListener("submit", (e) => {
  e.preventDefault();
  askGenieFromHero($("hero-genie-input").value.trim());
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!$("confirm-modal").hidden) $("confirm-cancel-btn").click();
  else if (!$("address-modal").hidden) closeAddressModal();
  else if (!$("cart-drawer").hidden) closeCartDrawer();
  else if (!$("auth-view").hidden) closeAuth();
});

// ---- Polish: fly-to-cart, hero tunnel parallax, header condense ----
function flyToCart(fromEl) {
  if (!fromEl || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const card = fromEl.closest(".dish-card,.rec-card");
  const img = card && card.querySelector("img");
  const target = window.innerWidth <= 760 ? $("bottom-nav-cart") : $("header-cart-btn");
  if (!img || !target) return;
  const a = img.getBoundingClientRect(), b = target.getBoundingClientRect();
  const dot = img.cloneNode();
  dot.className = "fly-dot"; dot.removeAttribute("loading");
  dot.style.left = `${a.left}px`; dot.style.top = `${a.top}px`;
  dot.style.width = `${Math.min(a.width, 120)}px`; dot.style.height = `${Math.min(a.height, 90)}px`;
  document.body.appendChild(dot);
  const dx = b.left + b.width / 2 - (a.left + Math.min(a.width, 120) / 2);
  const dy = b.top + b.height / 2 - (a.top + Math.min(a.height, 90) / 2);
  dot.animate([
    { transform: "translate(0,0) scale(1) rotate(0deg)", opacity: 1, borderRadius: "16px" },
    { transform: `translate(${dx * 0.55}px,${dy * 0.55 - 90}px) scale(.55) rotate(-7deg)`, opacity: .95, offset: .55 },
    { transform: `translate(${dx}px,${dy}px) scale(.12) rotate(8deg)`, opacity: .35, borderRadius: "50%" },
  ], { duration: 720, easing: "cubic-bezier(.22,1,.36,1)" }).onfinish = () => dot.remove();
}
function initHeroParallax() {
  const hero = $("hero-banner");
  if (!hero || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
  const tick = () => {
    cx += (tx - cx) * 0.055; cy += (ty - cy) * 0.055;
    hero.style.setProperty("--px", cx.toFixed(4));
    hero.style.setProperty("--py", cy.toFixed(4));
    raf = (Math.abs(tx - cx) > 0.0005 || Math.abs(ty - cy) > 0.0005) ? requestAnimationFrame(tick) : 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  if (window.matchMedia("(hover: hover)").matches) {
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      kick();
    });
    hero.addEventListener("pointerleave", () => { tx = 0; ty = 0; kick(); });
  }
  let scrollRaf = 0;
  window.addEventListener("scroll", () => {
    document.querySelector(".app-header").classList.toggle("scrolled", window.scrollY > 24);
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      const r = hero.getBoundingClientRect();
      const progress = Math.min(Math.max(-r.top, 0), r.height);
      hero.style.setProperty("--sy", progress.toFixed(1));
    });
  }, { passive: true });
}
initHeroParallax();

// Hero Ask Genie — typed text is preserved through sign-in: pendingAction
// re-sends it after login, sessionStorage restores it on reload.
function askGenieFromHero(msg) {
  if (!msg) { $("hero-genie-input").focus(); return; }
  $("hero-genie-input").value = msg;
  $("chat-input").value = msg;
  sessionStorage.setItem(PENDING_PROMPT_KEY, msg);
  navigate("chat");
  $("chat-form").requestSubmit(); // guest -> sign-in modal, message kept + auto-sent after login
}

// Startup — guest browsing first, session restored quietly
const pendingPrompt = sessionStorage.getItem(PENDING_PROMPT_KEY);
if (pendingPrompt) { $("hero-genie-input").value = pendingPrompt; $("chat-input").value = pendingPrompt; }
loadCatalog();
restoreSession();

// ---- Hero dish slideshow (auth hero): auto-advance, caption, progress dots ----
// Pauses on hover / touch / focus, when the sign-in view is closed, or when
// the tab is hidden. prefers-reduced-motion: static slide, dots still work.
(function initHeroSlideshow() {
  const root = $("hero-slideshow");
  if (!root) return;
  const slides = Array.from(root.querySelectorAll(".hero-slide"));
  const dots = Array.from(root.querySelectorAll(".hero-dot"));
  const nameEl = $("hero-slide-name");
  const authView = $("auth-view");
  if (slides.length < 2 || dots.length !== slides.length || !nameEl) return;

  const DELAY = 3500;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const holds = new Set();
  let index = 0;
  let timer = null;
  let remaining = DELAY;
  let startedAt = 0;

  const canRun = () =>
    !reducedMotion.matches && holds.size === 0 && !document.hidden &&
    (!authView || !authView.hidden);

  function syncPausedClass() {
    root.classList.toggle("is-paused", !canRun());
  }

  function schedule() {
    if (timer) { clearTimeout(timer); timer = null; }
    syncPausedClass();
    if (!canRun()) return;
    startedAt = Date.now();
    timer = setTimeout(() => goTo((index + 1) % slides.length), remaining);
  }

  function hold(reason) {
    if (timer) {
      remaining = Math.max(0, remaining - (Date.now() - startedAt));
      clearTimeout(timer);
      timer = null;
    }
    holds.add(reason);
    syncPausedClass();
  }

  function release(reason) {
    holds.delete(reason);
    schedule();
  }

  function goTo(next) {
    const prev = slides[index];
    index = ((next % slides.length) + slides.length) % slides.length;
    const current = slides[index];
    if (prev !== current) {
      prev.classList.remove("is-active");
      prev.classList.add("is-leaving");
      prev.setAttribute("aria-hidden", "true");
      clearTimeout(prev._heroLeaveTimer);
      prev._heroLeaveTimer = setTimeout(() => prev.classList.remove("is-leaving"), 900);
    }
    current.classList.remove("is-leaving");
    current.classList.add("is-active");
    current.removeAttribute("aria-hidden");

    dots.forEach((dot) => {
      dot.classList.remove("is-active");
      dot.removeAttribute("aria-current");
    });
    void root.offsetWidth; // restart the progress-fill animation
    dots[index].classList.add("is-active");
    dots[index].setAttribute("aria-current", "true");

    nameEl.textContent = current.dataset.name || "";
    nameEl.classList.remove("is-swapping");
    void nameEl.offsetWidth;
    nameEl.classList.add("is-swapping");

    remaining = DELAY;
    schedule();
  }

  dots.forEach((dot, i) => dot.addEventListener("click", () => goTo(i)));
  root.addEventListener("mouseenter", () => hold("hover"));
  root.addEventListener("mouseleave", () => release("hover"));
  root.addEventListener("pointerdown", () => hold("pointer"));
  root.addEventListener("pointerup", () => release("pointer"));
  root.addEventListener("pointercancel", () => release("pointer"));
  root.addEventListener("focusin", () => hold("focus"));
  root.addEventListener("focusout", (e) => {
    if (!root.contains(e.relatedTarget)) release("focus");
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hold("hidden"); else release("hidden");
  });
  if (authView) {
    if (authView.hidden) holds.add("auth");
    new MutationObserver(() => {
      if (authView.hidden) hold("auth"); else release("auth");
    }).observe(authView, { attributes: true, attributeFilter: ["hidden"] });
  }
  if (typeof reducedMotion.addEventListener === "function") {
    reducedMotion.addEventListener("change", () => {
      if (reducedMotion.matches) { hold("reduced-motion"); holds.delete("reduced-motion"); syncPausedClass(); if (timer) { clearTimeout(timer); timer = null; } }
      else goTo(index);
    });
  }

  schedule();
})();
