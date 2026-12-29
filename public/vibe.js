// FlipPlay frontend client for the Laravel 12 REST API.
const API_BASE = window.FLIPPLAY_CONFIG.API_BASE_URL;
const token = localStorage.getItem("flipplay_token");
let currentUser = null;
try { currentUser = JSON.parse(localStorage.getItem("flipplay_user") || "null"); } catch (_) {}


let allMedia = [];
let selectedCategory = "All";
let selectedAura = "All";

const mediaGrid = document.getElementById("media-grid");
const loadingState = document.getElementById("loading-state");
const errorState = document.getElementById("error-state");
const errorMessage = document.getElementById("error-message");
const retryButton = document.getElementById("retry-button");
const emptyState = document.getElementById("empty-state");
const searchInput = document.getElementById("search-input");
const resultCount = document.getElementById("result-count");
const categoryButtons = document.querySelectorAll(".category-btn");
const auraButtons = document.querySelectorAll(".aura-btn");
const collectionList = document.getElementById("collection-list");
const collectionMessage = document.getElementById("collection-message");
const createMediaForm = document.getElementById("create-media-form");
const createMediaMessage = document.getElementById("create-media-message");

async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const validation = payload.errors
      ? Object.values(payload.errors).flat().join(" ")
      : payload.message;
    throw new Error(validation || `Request failed (${response.status})`);
  }
  return payload;
}

async function fetchAllMedia() {
  const keyword = searchInput.value.trim();
  const params = new URLSearchParams({ per_page: "100" });
  if (keyword) params.set("search", keyword);
  if (selectedCategory !== "All") params.set("category", selectedCategory);

  const payload = await apiRequest(`/media?${params.toString()}`);
  const saved = payload.data || [];
  if (!keyword) return saved;

  // Saat mencari, tambahkan juga hasil dari Kitsu yang belum ada di database.
  const normalize = text => String(text).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  const known = new Set(saved.map(item => `${item.category}|${normalize(item.title)}`));
  const fromKitsu = await searchKitsu(keyword).catch(error => {
    console.warn("Kitsu search failed:", error.message);
    return [];
  });
  return saved.concat(fromKitsu.filter(item => !known.has(`${item.category}|${normalize(item.title)}`)));
}

async function searchKitsu(keyword) {
  // Kitsu hanya punya anime, manga, dan light novel.
  if (!["All", "Anime", "Manga", "Light Novel"].includes(selectedCategory)) return [];
  const types = selectedCategory === "All" ? ["anime", "manga"]
    : [selectedCategory === "Anime" ? "anime" : "manga"];
  const query = `filter%5Btext%5D=${encodeURIComponent(keyword)}&page%5Blimit%5D=12&include=categories`;

  const results = await Promise.all(types.map(async type => {
    const response = await fetch(`https://kitsu.io/api/edge/${type}?${query}`, {
      headers: { Accept: "application/vnd.api+json" }
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    const genreNames = new Map((payload.included || []).map(item => [item.id, item.attributes.title]));

    return (payload.data || []).map(item => {
      const data = item.attributes;
      return {
        id: null, // belum ada di database, jadi tidak bisa disimpan ke koleksi
        title: data.canonicalTitle || "Untitled",
        category: type === "anime" ? "Anime" : data.subtype === "novel" ? "Light Novel" : "Manga",
        genres: (item.relationships?.categories?.data || [])
          .map(ref => genreNames.get(ref.id)).filter(Boolean).slice(0, 3),
        image: data.posterImage?.medium,
        score: data.averageRating ? (data.averageRating / 10).toFixed(1) : null,
        year: data.startDate?.slice(0, 4),
        status: { finished: "Finished", current: "Ongoing" }[data.status] || data.status,
        source: "Kitsu",
        url: `https://kitsu.io/${type}/${data.slug}`
      };
    });
  }));

  return results.flat().filter(item => selectedCategory === "All" || item.category === selectedCategory);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function matchesAura(media, aura) {
  if (aura === "All") return true;
  const genres = (media.genres || []).map(genre => String(genre).toLowerCase());
  const status = String(media.status || "").toLowerCase();

  if (aura === "High Energy") {
    return genres.some(genre => ["action", "adventure", "sports", "thriller", "supernatural", "horror", "mecha", "crime", "sci-fi"].includes(genre));
  }
  if (aura === "Melancholy") {
    return genres.some(genre => ["drama", "romance", "psychological", "slice of life", "music", "historical", "food"].includes(genre));
  }
  if (aura === "Binge Mode") {
    return ["finished", "ended", "complete"].some(word => status.toLowerCase().includes(word)) || media.category === "J-Drama";
  }
  return true;
}

function createCard(media) {
  const title = escapeHtml(media.title);
  const category = escapeHtml(media.category);
  const image = escapeHtml(media.image || "https://placehold.co/400x560?text=No+Image");
  const genres = (media.genres || []).map(genre =>
    `<span class="rounded-full bg-zinc-800 px-2.5 py-1 text-xs text-zinc-300">${escapeHtml(genre)}</span>`
  ).join("");
  const score = media.score ? `${escapeHtml(media.score)}/10` : "N/A";
  const sourceUrl = media.url ? escapeHtml(media.url) : "";
  return `
    <article class="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 transition hover:-translate-y-1 hover:border-red-500/50">
      <img src="${image}" alt="Poster ${title}" class="aspect-[5/7] w-full bg-zinc-900 object-contain" loading="lazy"
        onerror="this.onerror=null;this.src='https://placehold.co/400x560?text=No+Image';">
      <div class="p-4">
        <div class="flex items-center justify-between gap-3">
          <span class="text-sm font-semibold text-red-400">${category}</span>
          <span class="text-xs text-zinc-400">★ ${score}</span>
        </div>
        <h3 class="mt-2 text-lg font-bold">${title}</h3>
        <div class="mt-3 flex flex-wrap gap-2">${genres}</div>
        <p class="mt-3 text-sm text-zinc-400">${escapeHtml(media.year || "Year unknown")} · ${escapeHtml(media.status || "Status unknown")}</p>
        <p class="mt-1 text-xs text-zinc-500">${escapeHtml(media.origin || "")} ${media.source ? "· " + escapeHtml(media.source) : ""}</p>
        ${sourceUrl ? `<a href="${sourceUrl}" target="_blank" rel="noopener noreferrer" class="mt-3 inline-block text-sm font-semibold text-red-400 hover:text-red-300">View source →</a>` : ""}
        ${media.id ? `<button type="button" data-save-id="${media.id}" ${!currentUser ? "disabled" : ""} class="mt-4 w-full rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50">${currentUser ? "Add to My Collection" : "Log in to save"}</button>` : ""}
      </div>
    </article>`;
}

function setActiveButton(buttons, activeButton) {
  buttons.forEach(button => {
    button.classList.remove("bg-red-600", "font-semibold", "text-white");
    button.classList.add("bg-zinc-800", "text-zinc-200");
  });
  activeButton.classList.remove("bg-zinc-800", "text-zinc-200");
  activeButton.classList.add("bg-red-600", "font-semibold", "text-white");
}

function renderMedia() {
  const filtered = allMedia.filter(media => matchesAura(media, selectedAura));
  mediaGrid.innerHTML = filtered.map(createCard).join("");
  mediaGrid.querySelectorAll("article").forEach((card, index) => makeClickable(card, filtered[index]));
  emptyState.classList.toggle("hidden", filtered.length !== 0);
  resultCount.textContent = `Showing ${filtered.length} of ${allMedia.length} titles`;
}

let latestLoad = 0;

async function loadAllMedia() {
  const loadId = ++latestLoad;
  loadingState.classList.remove("hidden");
  errorState.classList.add("hidden");
  emptyState.classList.add("hidden");
  mediaGrid.innerHTML = "";
  resultCount.textContent = "Loading catalog...";

  try {
    const items = await fetchAllMedia();
    if (loadId !== latestLoad) return;
    allMedia = items;
    renderMedia();
  } catch (error) {
    if (loadId !== latestLoad) return;
    errorMessage.textContent = `${error.message}. Make sure Laravel is running and the database has been seeded.`;
    errorState.classList.remove("hidden");
    resultCount.textContent = "Could not load the catalog";
  } finally {
    if (loadId === latestLoad) loadingState.classList.add("hidden");
  }
}

async function loadCollection() {
  if (!currentUser || !token) {
    collectionMessage.textContent = "Log in to view and manage your collection.";
    collectionList.innerHTML = "";
    return;
  }
  try {
    const payload = await apiRequest(`/users/${currentUser.id}/collection`);
    const items = payload.data?.collection || [];
    collectionMessage.textContent = `${items.length} saved title(s).`;
    collectionList.innerHTML = items.map(item => `
      <span class="inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm">
        ${escapeHtml(item.title)}
        <button type="button" data-remove-id="${item.id}" aria-label="Remove ${escapeHtml(item.title)}" class="font-bold text-red-400 hover:text-red-300">×</button>
      </span>
    `).join("");
    if (!items.length) collectionMessage.textContent = "Your collection is empty. Add a title from the catalog above.";
  } catch (error) {
    collectionMessage.textContent = `Could not load collection: ${error.message}`;
  }
}

mediaGrid.addEventListener("click", async event => {
  const button = event.target.closest("[data-save-id]");
  if (!button) return;
  button.disabled = true;
  try {
    await apiRequest(`/users/${currentUser.id}/collection/${button.dataset.saveId}`, { method: "POST" });
    collectionMessage.textContent = "Title added to your collection.";
    await loadCollection();
  } catch (error) {
    collectionMessage.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

collectionList.addEventListener("click", async event => {
  const button = event.target.closest("[data-remove-id]");
  if (!button) return;
  try {
    await apiRequest(`/users/${currentUser.id}/collection/${button.dataset.removeId}`, { method: "DELETE" });
    await loadCollection();
  } catch (error) {
    collectionMessage.textContent = error.message;
  }
});

document.getElementById("refresh-collection").addEventListener("click", loadCollection);

createMediaForm.addEventListener("submit", async event => {
  event.preventDefault();
  const form = new FormData(createMediaForm);
  const payload = {
    title: form.get("title").trim(),
    category: form.get("category"),
    genres: form.get("genres").split(",").map(value => value.trim()).filter(Boolean),
    year: form.get("year") ? Number(form.get("year")) : null,
    image: form.get("image") || null,
    url: form.get("url") || null
  };

  try {
    await apiRequest("/media", { method: "POST", body: JSON.stringify(payload) });
    createMediaMessage.textContent = "Media created successfully (HTTP 201).";
    createMediaMessage.className = "mt-3 text-sm text-green-400";
    createMediaForm.reset();
    await loadAllMedia();
  } catch (error) {
    createMediaMessage.textContent = error.message;
    createMediaMessage.className = "mt-3 text-sm text-red-400";
  }
});

let searchTimer;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadAllMedia, 400);
});
categoryButtons.forEach(button => button.addEventListener("click", () => {
  selectedCategory = button.dataset.category;
  setActiveButton(categoryButtons, button);
  loadAllMedia();
}));
auraButtons.forEach(button => button.addEventListener("click", () => {
  selectedAura = button.dataset.aura;
  setActiveButton(auraButtons, button);
  renderMedia();
}));
retryButton.addEventListener("click", loadAllMedia);

// Role-aware navigation: Creator Studio is only shown to authenticated creators.
const navLinks = document.querySelectorAll('a[href="creator.html"]');
navLinks.forEach(link => {
  if (!currentUser || currentUser.role !== "creator") link.classList.add("hidden");
});
if (createMediaForm) {
  const canCreate = currentUser && currentUser.role === "creator";
  createMediaForm.closest("section")?.classList.toggle("hidden", !canCreate);
}
const accountSlot = document.createElement("div");
accountSlot.className = "flex items-center gap-3 text-sm";
if (currentUser && token) {
  const label = document.createElement("span");
  label.className = "text-zinc-400";
  label.textContent = `${currentUser.name} · ${currentUser.role}`;
  const logout = document.createElement("button");
  logout.className = "rounded-lg border border-zinc-700 px-3 py-2 hover:bg-zinc-800";
  logout.textContent = "Log out";
  logout.addEventListener("click", async () => {
    logout.disabled = true;
    try { await apiRequest("/logout", {method:"POST"}); }
    catch (error) { console.warn("Server logout failed:", error.message); }
    finally { localStorage.removeItem("flipplay_token"); localStorage.removeItem("flipplay_user"); location.reload(); }
  });
  accountSlot.append(label, logout);
} else {
  const login = document.createElement("a");
  login.href = "auth.html"; login.className = "rounded-lg bg-red-600 px-3 py-2 font-semibold"; login.textContent = "Login / Register";
  accountSlot.append(login);
}
document.querySelector("header nav > div")?.append(accountSlot);

loadAllMedia();
loadCollection();
