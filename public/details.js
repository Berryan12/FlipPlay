// Pop-up detail (sinopsis, trailer, info rilis) dipakai di index.html dan api.html.
(function () {
  const API = "https://kitsu.io/api/edge";

  const dialog = document.createElement("dialog");
  dialog.className = "m-auto w-[min(92vw,48rem)] max-h-[90vh] overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-950 p-0 text-white backdrop:bg-black/80";
  document.body.append(dialog);
  // Kosongkan isi saat ditutup supaya trailer berhenti.
  dialog.addEventListener("close", () => { dialog.innerHTML = ""; current++; });
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });

  let current = 0;

  // textContent dipakai supaya teks dari API tidak dijalankan sebagai HTML.
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function link(label, href, primary) {
    if (!/^https?:\/\//i.test(href || "")) return null;
    const node = el("a", `rounded-lg px-4 py-2 text-sm font-semibold ${primary ? "bg-red-600 hover:bg-red-500" : "border border-zinc-700 hover:bg-zinc-800"}`, label);
    node.href = href;
    node.target = "_blank";
    node.rel = "noopener noreferrer";
    return node;
  }

  async function getJson(path) {
    const response = await fetch(API + path, { headers: { Accept: "application/vnd.api+json" } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }

  async function findOnKitsu(media) {
    if (!["Anime", "Manga", "Light Novel"].includes(media.category)) return null;
    const type = media.category === "Anime" ? "anime" : "manga";
    const slug = String(media.url || "").match(/kitsu\.(?:io|app)\/(?:anime|manga)\/([^/?#]+)/)?.[1];
    const filter = slug
      ? `filter%5Bslug%5D=${encodeURIComponent(slug)}`
      : `filter%5Btext%5D=${encodeURIComponent(media.title)}`;
    const payload = await getJson(`/${type}?${filter}&page%5Blimit%5D=1`);
    const item = payload.data?.[0];
    return item ? { type, id: item.id, ...item.attributes } : null;
  }

  function render(media, kitsu, message) {
    const close = el("button", "absolute right-3 top-3 z-10 h-9 w-9 rounded-full bg-black/80 text-xl hover:bg-red-600", "×");
    close.type = "button";
    close.setAttribute("aria-label", "Tutup");
    close.addEventListener("click", () => dialog.close());

    const videoId = /^[\w-]{11}$/.test(kitsu?.youtubeVideoId || "") ? kitsu.youtubeVideoId : null;
    let banner;
    if (videoId) {
      banner = el("iframe", "aspect-video w-full");
      banner.src = `https://www.youtube-nocookie.com/embed/${videoId}`;
      banner.title = `Trailer ${media.title}`;
      banner.allow = "encrypted-media; picture-in-picture; fullscreen";
      banner.referrerPolicy = "strict-origin-when-cross-origin";
    } else {
      banner = el("img", "h-72 w-full bg-zinc-900 object-contain");
      banner.src = kitsu?.coverImage?.large || media.image || kitsu?.posterImage?.large || "";
      banner.alt = media.title;
    }

    const body = el("div", "space-y-4 p-5");
    body.append(el("h2", "text-2xl font-bold", media.title));

    const facts = [
      ["Category", media.category],
      ["Release", kitsu?.startDate || media.year],
      ["Ended", kitsu?.endDate],
      ["Status", media.status],
      ["Rating", media.score ? `★ ${media.score}/10` : null],
      ["Age rating", kitsu?.ageRatingGuide || kitsu?.ageRating],
      ["Episodes", kitsu?.episodeCount],
      ["Duration", kitsu?.episodeLength ? `${kitsu.episodeLength} min` : null],
      ["Chapters", kitsu?.chapterCount],
      ["Volumes", kitsu?.volumeCount],
      ["Origin", media.origin]
    ];
    const list = el("dl", "grid grid-cols-2 gap-3 text-sm sm:grid-cols-3");
    facts.filter(([, value]) => value).forEach(([name, value]) => {
      const box = el("div");
      box.append(el("dt", "text-zinc-500", name), el("dd", "text-zinc-200", value));
      list.append(box);
    });

    const genres = el("div", "flex flex-wrap gap-2");
    (media.genres || []).forEach(genre => genres.append(el("span", "rounded-full bg-zinc-800 px-3 py-1 text-xs", genre)));

    const synopsis = el("p", "whitespace-pre-line text-sm leading-relaxed text-zinc-300",
      message || kitsu?.synopsis || "Deskripsi belum tersedia untuk judul ini.");

    const actions = el("div", "flex flex-wrap gap-2");
    const trailer = videoId
      ? link("Watch trailer on YouTube", `https://www.youtube.com/watch?v=${videoId}`, true)
      : link("Search trailer on YouTube", `https://www.youtube.com/results?search_query=${encodeURIComponent(media.title + " trailer")}`, true);
    [trailer, link("View source", media.url)].forEach(node => node && actions.append(node));

    body.append(list, genres, synopsis, actions);
    dialog.innerHTML = "";
    dialog.append(close, banner, body);
    return actions;
  }

  window.openDetails = async function (media) {
    const request = ++current;
    render(media, null, "Loading...");
    dialog.showModal();

    let kitsu = null;
    try { kitsu = await findOnKitsu(media); } catch (error) { console.warn("Kitsu detail failed:", error.message); }
    if (request !== current || !dialog.open) return;
    const actions = render(media, kitsu);
    if (!kitsu) return;

    // Link streaming resmi (kalau Kitsu punya datanya).
    if (kitsu.type !== "anime") return;
    try {
      const payload = await getJson(`/anime/${kitsu.id}/streaming-links`);
      if (request !== current) return;
      (payload.data || []).forEach(item => {
        const url = item.attributes.url;
        if (!/^https?:\/\//i.test(url || "")) return;
        const host = new URL(url).hostname.replace(/^www\./, "");
        actions.append(link(`Watch on ${host}`, url));
      });
    } catch (error) { console.warn("Streaming links failed:", error.message); }
  };

  // Klik kartu (selain tombol/link) membuka detail. Enter juga bisa.
  window.makeClickable = function (card, media) {
    card.classList.add("cursor-pointer");
    card.tabIndex = 0;
    card.addEventListener("click", event => {
      if (!event.target.closest("a, button")) window.openDetails(media);
    });
    card.addEventListener("keydown", event => {
      if (event.key === "Enter" && event.target === card) window.openDetails(media);
    });
  };
})();
