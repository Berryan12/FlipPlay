const API = window.FLIPPLAY_CONFIG.API_BASE_URL;
const $ = (id) => document.getElementById(id);
let token = localStorage.getItem("flipplay_token");

function notice(message, error = false) {
  const element = $("notice");

  element.textContent = message;
  element.classList.remove("hidden", "error", "success");
  element.classList.add(error ? "error" : "success");
}

async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!(options.body instanceof FormData) && options.body) headers.set("Content-Type", "application/json");
  const response = await fetch(`${API}${path}`, { ...options, headers });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const details = payload.errors ? Object.values(payload.errors).flat().join(" ") : payload.message;
    throw new Error(details || `Request failed (${response.status})`);
  }
  return payload;
}

async function loadStudio() {
  notice("Loading Creator Studio...");
  const me = await api("/me");
  if (me.data?.role !== "creator" && me.role !== "creator") {
    throw new Error("This account does not have the creator role.");
  }
  $("login-panel").classList.add("hidden");
  $("studio-panel").classList.remove("hidden");
  $("account-label").textContent = `Signed in as ${me.data?.name || me.name} · creator`;
  const response = await api("/media");
  const items = response.data || [];
  $("media-list").innerHTML = "";
  items.forEach((media) => {
    const card = document.createElement("article");
    card.className = "rounded-xl border border-zinc-800 bg-zinc-900 p-4";
    const title = document.createElement("h3");
    title.className = "font-semibold";
    title.textContent = media.title;
    const meta = document.createElement("p");
    meta.className = "mt-1 text-sm text-zinc-400";
    meta.textContent = `${media.category} · ${media.year || "Year unknown"}`;
    const actions = document.createElement("div");
    actions.className = "mt-3 flex gap-2";
    const edit = document.createElement("button");
    edit.className = "rounded-md border border-zinc-700 px-3 py-2 text-sm";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => editMedia(media));
    const remove = document.createElement("button");
    remove.className = "rounded-md border border-red-900 px-3 py-2 text-sm text-red-400";
    remove.textContent = "Delete";
    remove.addEventListener("click", async () => {
      if (!confirm(`Delete ${media.title}?`)) return;
      try { await api(`/creator/media/${media.id}`, { method: "DELETE" }); notice("Media deleted."); await loadStudio(); }
      catch (error) { notice(error.message, true); }
    });
    actions.append(edit, remove);
    card.append(title, meta, actions);
    $("media-list").append(card);
  });
  notice("Creator Studio is ready.");
}

function editMedia(media) {
  $("media-id").value = media.id;
  ["title", "category", "score", "year", "status", "origin", "url", "source"].forEach((key) => {
    $(key).value = media[key] ?? "";
  });
  $("genres").value = (media.genres || []).join(", ");
  $("form-title").textContent = "Edit media";
  $("cancel-edit").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm() {
  $("media-form").reset();
  $("media-id").value = "";
  $("form-title").textContent = "Publish media";
  $("cancel-edit").classList.add("hidden");
}

$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const result = await api("/login", {
      method: "POST",
      body: JSON.stringify({ email: $("email").value, password: $("password").value })
    });
    if (result.user.role !== "creator") throw new Error("This account is not a creator.");
    token = result.access_token;
    localStorage.setItem("flipplay_token", token);
    notice("Login successful.");
    await loadStudio();
  } catch (error) { notice(error.message, true); }
});

$("media-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = $("media-id").value;
  const body = new FormData();
  ["title", "category", "score", "year", "status", "origin", "url", "source"].forEach((key) => {
    if ($(key).value !== "") body.append(key, $(key).value);
  });
  $("genres").value.split(",").map((value) => value.trim()).filter(Boolean)
    .forEach((value, index) => body.append(`genres[${index}]`, value));
  if ($("file_path").files[0]) body.append("file_path", $("file_path").files[0]);
  const submitButton = $("media-form").querySelector('button[type="submit"], button:not([type])');
  if (submitButton) { submitButton.disabled = true; submitButton.textContent = "Saving..."; }
  notice("Saving media...");
  try {
    await api(id ? `/creator/media/${id}` : "/creator/media", {
      method: "POST",
      body: id ? (() => { body.append("_method", "PATCH"); return body; })() : body
    });
    notice(id ? "Media updated." : "Media published.");
    resetForm();
    await loadStudio();
<<<<<<< HEAD
 } catch (error) {
=======
  } catch (error) {
>>>>>>> 1c767f9bf85aee1feb008b58b933a2b119583e8c
  console.error("Publish error:", error);
  notice(error.message || "Failed to publish media.", true);
}
  finally { if (submitButton) { submitButton.disabled = false; submitButton.textContent = "Save media"; } }
});

$("cancel-edit").addEventListener("click", resetForm);
$("logout-button").addEventListener("click", async () => {
  try { await api("/logout", { method: "POST" }); } catch (_) {}
  localStorage.removeItem("flipplay_token");
  token = null;
  $("studio-panel").classList.add("hidden");
  $("login-panel").classList.remove("hidden");
  notice("You have been logged out.");
});

if (token) {
  loadStudio().catch((error) => {
    localStorage.removeItem("flipplay_token");
    token = null;
    notice(error.message, true);
  });
}
