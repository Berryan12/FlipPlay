// =============================================
// CODELAB MODUL 2 - FETCH API DENGAN METHOD GET
// API: Kitsu (Anime, Manga, dan Light Novel)
// =============================================

const KITSU_BASE_URL = "https://kitsu.io/api/edge";

// Mayoritas anime dipilih dari era 2020-an.
// Hanya dua judul lama yang dipakai sebagai variasi.
const ANIME_TITLES = [
  { displayTitle: "Frieren: Beyond Journey's End", queries: ["Frieren", "Sousou no Frieren"] },
  { displayTitle: "Dandadan", queries: ["Dandadan"] },
  { displayTitle: "Chainsaw Man", queries: ["Chainsaw Man"] },
  { displayTitle: "Bocchi the Rock!", queries: ["Bocchi the Rock"] },
  { displayTitle: "SPY x FAMILY", queries: ["Spy x Family"] },
  { displayTitle: "Jujutsu Kaisen", queries: ["Jujutsu Kaisen"] },
  { displayTitle: "Cowboy Bebop", queries: ["Cowboy Bebop"] },
  { displayTitle: "Fullmetal Alchemist: Brotherhood", queries: ["Fullmetal Alchemist Brotherhood"] }
];

// Manga: enam judul yang diminta + dua tambahan.
const MANGA_TITLES = [
  { displayTitle: "Odd Taxi", queries: ["Odd Taxi"] },
  { displayTitle: "Doraemon", queries: ["Doraemon"] },
  {
    displayTitle: "20th Century Boys",
    queries: ["20th Century Boys"],
    fallbackImage: "https://dw9to29mmj727.cloudfront.net/products/1421599619.jpg"
  },
  { displayTitle: "Detective Conan", queries: ["Detective Conan", "Meitantei Conan"] },
  { displayTitle: "Gurren Lagann", queries: ["Tengen Toppa Gurren Lagann", "Gurren Lagann"] },
  { displayTitle: "Frieren", queries: ["Frieren", "Sousou no Frieren"] },
  { displayTitle: "Berserk", queries: ["Berserk"] },
  { displayTitle: "Vagabond", queries: ["Vagabond"] }
];

// Kitsu menyimpan light novel melalui resource manga/reading media,
// jadi pencarian tetap menggunakan endpoint /manga.
const LIGHT_NOVEL_TITLES = [
  { displayTitle: "Re:ZERO", queries: ["Re:Zero", "Re Zero"] },
  { displayTitle: "86—EIGHTY-SIX", queries: ["86 Eighty Six", "86"] },
  { displayTitle: "Spice and Wolf", queries: ["Spice and Wolf", "Ookami to Koushinryou"] },
  { displayTitle: "Classroom of the Elite", queries: ["Classroom of the Elite", "Youkoso Jitsuryoku"] },
  { displayTitle: "Mushoku Tensei", queries: ["Mushoku Tensei"] },
  { displayTitle: "Sword Art Online", queries: ["Sword Art Online"] }
];

const loadingMessage = document.getElementById("loading-message");
const errorBox = document.getElementById("error-box");
const errorMessage = document.getElementById("error-message");
const retryButton = document.getElementById("retry-button");
const animeList = document.getElementById("anime-list");
const mangaList = document.getElementById("manga-list");
const lightNovelList = document.getElementById("light-novel-list");
const searchInput = document.getElementById("search-input");
const searchButton = document.getElementById("search-button");
const searchMessage = document.getElementById("search-message");
let apiRequestFailures = 0;

// =============================================
// 1. NAVBAR TOGGLE
// =============================================
const apiMenuButton = document.getElementById("api-menu-button");
const apiMobileMenu = document.getElementById("api-mobile-menu");

if (apiMenuButton && apiMobileMenu) {
  apiMenuButton.addEventListener("click", function () {
    apiMobileMenu.classList.toggle("hidden");

    const isOpen = !apiMobileMenu.classList.contains("hidden");
    apiMenuButton.setAttribute("aria-expanded", isOpen);
    apiMenuButton.textContent = isOpen ? "Tutup" : "Menu";
  });

  const mobileLinks = apiMobileMenu.querySelectorAll("a");
  mobileLinks.forEach(function (link) {
    link.addEventListener("click", function () {
      apiMobileMenu.classList.add("hidden");
      apiMenuButton.setAttribute("aria-expanded", "false");
      apiMenuButton.textContent = "Menu";
    });
  });
}

// =============================================
// 2. FETCH DATA DARI KITSU PUBLIC API
// =============================================
async function fetchKitsu(url) {
  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/vnd.api+json"
    }
  });

  if (!response.ok) {
    throw new Error("HTTP status " + response.status);
  }

  return response.json();
}

// Cari satu judul melalui endpoint anime/manga.
// Jika query pertama tidak menemukan data, query alternatif akan dicoba.
async function fetchOneMedia(type, item) {
  for (const query of item.queries) {
    const url = `${KITSU_BASE_URL}/${type}?filter%5Btext%5D=${encodeURIComponent(query)}&page%5Blimit%5D=5`;
    const result = await fetchKitsu(url);

    if (result.data && result.data.length > 0) {
      return {
        ...result.data[0],
        displayTitle: item.displayTitle,
        fallbackImage: item.fallbackImage || null
      };
    }
  }

  throw new Error(`Data ${item.displayTitle} tidak ditemukan di Kitsu.`);
}

// Batasi jumlah request bersamaan agar Kitsu tidak menerima semua request sekaligus.
async function fetchSelectedMedia(type, titleList) {
  const results = new Array(titleList.length);
  let nextIndex = 0;

  const workers = Array.from({ length: Math.min(2, titleList.length) }, async function () {
    while (true) {
      const index = nextIndex;
      nextIndex += 1;
      if (index >= titleList.length) return;

      try {
        results[index] = { status: "fulfilled", value: await fetchOneMedia(type, titleList[index]) };
      } catch (error) {
        results[index] = { status: "rejected", reason: error };
      }
    }
  });

  await Promise.all(workers);

  const successfulItems = results
    .filter(function (result) { return result.status === "fulfilled"; })
    .map(function (result) { return result.value; });

  apiRequestFailures += results.filter(function (result) {
    return result.status === "rejected";
  }).length;

  return successfulItems;
}

async function getMediaData() {
  loadingMessage.classList.remove("hidden");
  errorBox.classList.add("hidden");
  searchMessage.classList.add("hidden");
  animeList.innerHTML = "";
  mangaList.innerHTML = "";
  lightNovelList.innerHTML = "";
  apiRequestFailures = 0;

  try {
    // Anime memakai endpoint anime. Manga dan light novel memakai endpoint manga Kitsu.
    const [animeData, mangaData, lightNovelData] = await Promise.all([
      fetchSelectedMedia("anime", ANIME_TITLES),
      fetchSelectedMedia("manga", MANGA_TITLES),
      fetchSelectedMedia("manga", LIGHT_NOVEL_TITLES)
    ]);

    const totalItems = animeData.length + mangaData.length + lightNovelData.length;
    if (totalItems === 0) {
      throw new Error("Tidak ada data yang berhasil diterima.");
    }

    renderMedia(animeData, animeList, "Anime");
    renderMedia(mangaData, mangaList, "Manga");
    renderMedia(lightNovelData, lightNovelList, "Light Novel");

    if (apiRequestFailures > 0) {
      errorBox.classList.remove("hidden");
      errorMessage.textContent =
        `${apiRequestFailures} judul tidak berhasil dimuat. Data lain tetap ditampilkan; tekan Coba Lagi untuk mengulang.`;
    }
  } catch (error) {
    errorBox.classList.remove("hidden");
    errorMessage.textContent =
      "Data gagal dimuat. Periksa koneksi internet lalu coba lagi. " + error.message;
  } finally {
    loadingMessage.classList.add("hidden");
  }
}

// =============================================
// 3. RENDER DATA MENJADI CARD
// =============================================
function renderMedia(items, container, category) {
  items.forEach(function (item) {
    const data = item.attributes;

    const title = item.displayTitle || data.canonicalTitle || "Untitled";
    const image = data.posterImage?.medium || item.fallbackImage || "https://placehold.co/400x560?text=No+Image";
    const rating = data.averageRating || "N/A";
    const year = data.startDate ? data.startDate.slice(0, 4) : "N/A";

    let amount;
    if (category === "Anime") {
      amount = "Episodes: " + (data.episodeCount ?? "N/A");
    } else if (category === "Light Novel") {
      amount = "Volumes: " + (data.volumeCount ?? "N/A");
    } else {
      amount = "Chapters: " + (data.chapterCount ?? "N/A");
    }

    const card = document.createElement("article");
    card.className = "media-card overflow-hidden rounded-xl bg-zinc-900";
    card.dataset.title = title.toLowerCase();

    // Light novel covers can have different proportions.
    // object-contain keeps the whole cover visible instead of cropping the top.
    const imageClass = category === "Light Novel"
      ? "h-80 w-full bg-zinc-950 object-contain object-top"
      : "h-72 w-full object-cover";

    card.innerHTML = `
      <img
        src="${image}"
        alt="${title}"
        class="${imageClass}"
        onerror="this.onerror=null; this.src='https://placehold.co/400x560?text=No+Image';"
      >
      <div class="p-4">
        <p class="text-sm font-semibold text-red-400">${category}</p>
        <h3 class="mt-1 text-lg font-bold">${title}</h3>
        <p class="mt-2 text-sm text-zinc-400">Year: ${year}</p>
        <p class="mt-1 text-sm text-zinc-400">Rating: ${rating}</p>
        <p class="mt-1 text-sm text-zinc-500">${amount}</p>
      </div>
    `;

    makeClickable(card, {
      title, category, image, year: data.startDate?.slice(0, 4),
      score: data.averageRating ? (data.averageRating / 10).toFixed(1) : null,
      status: { finished: "Finished", current: "Ongoing" }[data.status] || data.status,
      url: data.slug ? `https://kitsu.io/${category === "Anime" ? "anime" : "manga"}/${data.slug}` : null
    });

    container.appendChild(card);
  });
}

// =============================================
// 4. SEARCH BUTTON
// =============================================
// Cari langsung ke Kitsu, jadi judul di luar daftar pilihan juga bisa ditemukan.
let latestSearch = 0;

async function searchMedia() {
  const keyword = searchInput.value.trim();
  const searchId = ++latestSearch;

  // Kotak pencarian kosong: tampilkan lagi daftar pilihan.
  if (keyword === "") {
    getMediaData();
    return;
  }

  errorBox.classList.add("hidden");
  searchMessage.textContent = `Mencari "${keyword}" di Kitsu...`;
  searchMessage.classList.remove("hidden");

  try {
    const query = `filter%5Btext%5D=${encodeURIComponent(keyword)}&page%5Blimit%5D=12`;
    const [anime, manga] = await Promise.all([
      fetchKitsu(`${KITSU_BASE_URL}/anime?${query}`),
      fetchKitsu(`${KITSU_BASE_URL}/manga?${query}`)
    ]);
    if (searchId !== latestSearch) return; // ada pencarian yang lebih baru

    const isNovel = function (item) { return item.attributes.subtype === "novel"; };
    animeList.innerHTML = "";
    mangaList.innerHTML = "";
    lightNovelList.innerHTML = "";
    renderMedia(anime.data, animeList, "Anime");
    renderMedia(manga.data.filter(function (item) { return !isNovel(item); }), mangaList, "Manga");
    renderMedia(manga.data.filter(isNovel), lightNovelList, "Light Novel");

    const total = anime.data.length + manga.data.length;
    searchMessage.textContent = total
      ? `${total} hasil untuk "${keyword}".`
      : `Tidak ada hasil untuk "${keyword}".`;
  } catch (error) {
    if (searchId !== latestSearch) return;
    searchMessage.textContent = "Pencarian gagal: " + error.message;
  }
}

if (searchButton && searchInput) {
  searchButton.addEventListener("click", searchMedia);

  searchInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      event.preventDefault();
      searchMedia();
    }
  });
}

// Tombol retry jika fetch gagal.
if (retryButton) {
  retryButton.addEventListener("click", getMediaData);
}

getMediaData();
