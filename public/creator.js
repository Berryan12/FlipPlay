const API = window.FLIPPLAY_CONFIG.API_BASE_URL;
const tokenKey = "flipplay_token";
const userKey = "flipplay_user";

const notice = document.getElementById("notice");
const loginPanel = document.getElementById("login-panel");
const studioPanel = document.getElementById("studio-panel");
const loginForm = document.getElementById("login-form");
const mediaForm = document.getElementById("media-form");
const mediaList = document.getElementById("media-list");

function showNotice(message, type = "error") {
  notice.textContent = message;
  notice.className = `mt-5 rounded-lg border border-zinc-700 bg-zinc-900 p-3 text-sm ${type}`;
}

function clearNotice() {
  notice.textContent = "";
  notice.className = "mt-5 hidden rounded-lg border border-zinc-700 bg-zinc-900 p-3 text-sm";
}

async function api(path, options = {}, authenticated = false) {
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");

  if (authenticated) {
    const token = localStorage.getItem(tokenKey);
    if (!token) throw new Error("Please sign in again.");
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const validationErrors = data.errors ? Object.values(data.errors).flat() : [];
    throw new Error(validationErrors.join(" ") || data.message || `Request failed (${response.status})`);
  }

  return data;
}

function saveSession(data) {
  localStorage.setItem(tokenKey, data.access_token);
  localStorage.setItem(userKey, JSON.stringify(data.user));
}

function clearSession() {
  localStorage.removeItem(tokenKey);
  localStorage.removeItem(userKey);
}

function showStudio(user) {
  loginPanel.classList.add("hidden");
  studioPanel.classList.remove("hidden");
  document.getElementById("account-label").textContent =
    `${user.name} (${user.email}) - Creator`;
}

function showLogin() {
  studioPanel.classList.add("hidden");
  loginPanel.classList.remove("hidden");
  clearNotice();
}

async function verifySession() {
  if (!localStorage.getItem(tokenKey)) {
    showLogin();
    return;
  }

  try {
    const user = await api("/me", {}, true);
    if (user.role !== "creator") {
      clearSession();
      showNotice("This account does not have creator access.", "error");
      showLogin();
      return;
    }
    showStudio(user);
    await loadMedia();
  } catch (error) {
    clearSession();
    showNotice(error.message, "error");
    showLogin();
  }
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = event.submitter;
  button.disabled = true;
  button.textContent = "Signing in...";

  try {
    const data = await api("/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: document.getElementById("email").value.trim(),
        password: document.getElementById("password").value,
      }),
    });

    saveSession(data);
    if (data.user.role !== "creator") {
      clearSession();
      showNotice("This account does not have creator access.", "error");
      showLogin();
      return;
    }

    showStudio(data.user);
    showNotice("Login successful.", "success");
    await loadMedia();
  } catch (error) {
    showNotice(error.message, "error");
  } finally {
    button.disabled = false;
    button.textContent = "Sign in";
  }
});

document.getElementById("logout-button").addEventListener("click", async () => {
  try {
    await api("/logout", { method: "POST" }, true);
  } catch (_) {
    // The local session is always cleared; the server may already have revoked it.
  }

  clearSession();
  showLogin();
});

async function loadMedia() {
  const data = await api("/media");
  const items = data.data || [];

  mediaList.innerHTML = "";
  if (items.length === 0) {
    mediaList.innerHTML = '<p class="text-sm text-zinc-500">No catalog entries yet.</p>';
    return;
  }

  items.forEach((item) => {
    const card = document.createElement("article");
    card.className = "rounded-xl border border-zinc-800 bg-zinc-900 p-4";
    card.innerHTML = `
      <div class="flex items-start justify-between gap-3">
        <div>
          <h3 class="font-semibold">${escapeHtml(item.title)}</h3>
          <p class="mt-1 text-sm text-zinc-400">${escapeHtml(item.category)} · ${escapeHtml((item.genres || []).join(", "))}</p>
        </div>
        <div class="flex gap-2">
          <button type="button" class="edit-button rounded-lg border border-zinc-700 px-3 py-1 text-sm hover:bg-zinc-800">Edit</button>
          <button type="button" class="delete-button rounded-lg border border-red-900 px-3 py-1 text-sm text-red-300 hover:bg-red-950">Delete</button>
        </div>
      </div>`;

    card.querySelector(".edit-button").addEventListener("click", () => fillEditForm(item));
    card.querySelector(".delete-button").addEventListener("click", () => deleteMedia(item));
    mediaList.appendChild(card);
  });
}

function escapeHtml(value) {
  const element = document.createElement("span");
  element.textContent = value == null ? "" : String(value);
  return element.innerHTML;
}

function fillEditForm(item) {
  document.getElementById("media-id").value = item.id;
  document.getElementById("title").value = item.title || "";
  document.getElementById("category").value = item.category || "Anime";
  document.getElementById("genres").value = (item.genres || []).join(", ");
  document.getElementById("score").value = item.score ?? "";
  document.getElementById("year").value = item.year ?? "";
  document.getElementById("status").value = item.status || "";
  document.getElementById("origin").value = item.origin || "";
  document.getElementById("url").value = item.url || "";
  document.getElementById("source").value = item.source || "";
  document.getElementById("file_path").value = "";
  document.getElementById("form-title").textContent = "Edit media";
  document.getElementById("cancel-edit").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth"});
}

document.getElementById("cancel-edit").addEventListener("click", resetMediaForm);

function resetMediaForm() {
  mediaForm.reset();
  document.getElementById("media-id").value = "";
  document.getElementById("origin").value = "Japan";
  document.getElementById("form-title").textContent = "Publish media";
  document.getElementById("cancel-edit").classList.add("hidden");
}

mediaForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = event.submitter;
  button.disabled = true;

  try {
    const data = new FormData();
    data.set("title", document.getElementById("title").value.trim());
    data.set("category", document.getElementById("category").value);
    document.getElementById("genres").value
      .split(",")
      .map((genre) => genre.trim())
      .filter(Boolean)
      .forEach((genre) => data.append("genres[]", genre));

    for (const field of ["score", "year", "status", "origin", "url", "source"]) {
      const value = document.getElementById(field).value.trim();
      if (value !== "") data.set(field, value);
    }

    const file = document.getElementById("file_path").files[0];
    if (file) data.set("file_path", file);

    const mediaId = document.getElementById("media-id").value;
    if (mediaId) {
      data.set("_method", "PATCH");
      await api(`/creator/media/${mediaId}`, { method: "POST", body: data }, true);
      showNotice("Media updated successfully.", "success");
    } else {
      await api("/creator/media", { method: "POST", body: data }, true);
      showNotice("Media published successfully.", "success");
    }

    resetMediaForm();
    await loadMedia();
  } catch (error) {
    showNotice(error.message, "error");
  } finally {
    button.disabled = false;
  }
});

async function deleteMedia(item) {
  if (!window.confirm(`Delete "${item.title}"?`)) return;

  try {
    await api(`/creator/media/${item.id}`, { method: "DELETE" }, true);
    showNotice("Media deleted successfully.", "success");
    await loadMedia();
  } catch (error) {
    showNotice(error.message, "error");
  }
}

verifySession();
