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

  // J-Drama tidak ada di Kitsu, jadi gambar lebar dan sinopsisnya diambil dari TVmaze.
  async function findOnTvmaze(media) {
    if (media.category !== "J-Drama") return null;
    const response = await fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(media.title)}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const normalize = text => String(text).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
    // Hanya terima drama Jepang dengan judul atau tahun yang sama.
    const show = (await response.json()).map(result => result.show).find(item =>
      item.language === "Japanese" && (normalize(item.name) === normalize(media.title)
        || String(media.year) === item.premiered?.slice(0, 4)));
    if (!show) return null;

    const images = await fetch(`https://api.tvmaze.com/shows/${show.id}/images`);
    const background = images.ok
      ? (await images.json()).find(image => image.type === "background")
      : null;
    return {
      synopsis: new DOMParser().parseFromString(show.summary || "", "text/html").body.textContent,
      wideImage: background?.resolutions?.original?.url,
      url: show.url
    };
  }

  // Gambar selalu ditampilkan utuh: gambar lebar mengikuti tinggi aslinya,
  // poster tegak ditaruh di atas versi blur-nya.
  function createBanner(media, info) {
    const frame = el("div", "relative w-full overflow-hidden bg-zinc-900");
    const wide = info?.wideImage || info?.coverImage?.large;
    const poster = info?.posterImage?.large || media.image || "";
    const picture = (src, className) => {
      const img = el("img", `absolute inset-0 h-full w-full ${className}`);
      img.src = src;
      return img;
    };
    const showPoster = () => {
      frame.classList.add("h-72", "sm:h-96");
      const back = picture(poster, "scale-110 object-cover blur-xl opacity-60");
      back.alt = "";
      const front = picture(poster, "object-contain");
      front.alt = media.title;
      frame.replaceChildren(back, front);
    };

    if (wide) {
      const img = el("img", "block h-auto w-full");
      img.src = wide;
      img.alt = media.title;
      img.onerror = showPoster;
      frame.append(img);
    } else {
      showPoster();
    }
    return frame;
  }

  function render(media, kitsu, message) {
    const close = el("button", "absolute right-3 top-3 z-10 h-9 w-9 rounded-full bg-zinc-950 text-xl hover:bg-red-600", "×");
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
      banner = createBanner(media, kitsu);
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
    const tvmaze = kitsu?.wideImage || (kitsu && !kitsu.type) ? link("Info: TVmaze", kitsu.url) : null;
    [trailer, link("View source", media.url), tvmaze].forEach(node => node && actions.append(node));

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
    try { kitsu = await findOnKitsu(media) || await findOnTvmaze(media); } catch (error) { console.warn("Detail lookup failed:", error.message); }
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
