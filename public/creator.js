<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Creator Studio | FlipPlay</title>
  <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
  <script src="config.js"></script>
  <style>
    #notice.error {
      display: block;
      color: #fecaca;
      background: #450a0a;
      border-color: #dc2626;
    }

    #notice.success {
      display: block;
      color: #bbf7d0;
      background: #052e16;
      border-color: #16a34a;
    }
  </style>
  <script src="creator.js" defer></script>
</head>
<body class="min-h-screen bg-zinc-950 text-white">
  <header class="border-b border-zinc-800">
    <nav class="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
      <a href="/" class="text-xl font-bold text-red-500">FlipPlay</a>
      <a href="/" class="text-sm text-zinc-400 hover:text-white">Back to catalog</a>
    </nav>
  </header>

  <main class="mx-auto max-w-5xl px-5 py-10">
    <p class="text-sm font-semibold uppercase tracking-widest text-red-400">Content management</p>
    <h1 class="mt-2 text-3xl font-bold">Creator Studio</h1>
    <p class="mt-2 text-zinc-400">Sign in with a creator account to publish, edit, and remove catalog entries.</p>
    <p id="notice" class="mt-5 hidden rounded-lg border border-zinc-700 bg-zinc-900 p-3 text-sm" role="status"></p>

    <section id="login-panel" class="mt-8 max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
      <h2 class="text-xl font-semibold">Creator login</h2>
      <form id="login-form" class="mt-5 space-y-4">
        <label class="block text-sm">
          Email
          <input id="email" type="email" required value="creator@flipplay.test"
            class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3">
        </label>
        <label class="block text-sm">
          Password
          <input id="password" type="password" required value="password"
            class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3">
        </label>
        <button class="w-full rounded-lg bg-red-600 px-4 py-3 font-semibold hover:bg-red-500">
          Sign in
        </button>
      </form>
    </section>

    <section id="studio-panel" class="mt-8 hidden">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p id="account-label" class="text-sm text-zinc-400"></p>
        <button id="logout-button" class="rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:bg-zinc-800">
          Log out
        </button>
      </div>

      <div class="mt-6 grid gap-8 lg:grid-cols-[1fr_1fr]">
        <form id="media-form" class="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <h2 id="form-title" class="text-xl font-semibold">Publish media</h2>
          <input id="media-id" type="hidden">

          <label class="block text-sm">
            Title
            <input id="title" required maxlength="180"
              class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3">
          </label>

          <label class="block text-sm">
            Category
            <select id="category" class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3">
              <option>Anime</option>
              <option>Manga</option>
              <option>Light Novel</option>
              <option>J-Drama</option>
              <option>Movie</option>
            </select>
          </label>

          <label class="block text-sm">
            Genres (comma-separated)
            <input id="genres" required placeholder="Action, Drama"
              class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3">
          </label>

          <div class="grid grid-cols-2 gap-3">
            <label class="block text-sm">
              Score
              <input id="score" type="number" min="0" max="10" step="0.1"
                class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3">
            </label>
            <label class="block text-sm">
              Year
              <input id="year" type="number" min="1900" max="2100"
                class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3">
            </label>
          </div>

          <label class="block text-sm">
            Status
            <input id="status" class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3">
          </label>
          <label class="block text-sm">
            Origin
            <input id="origin" value="Japan" class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3">
          </label>
          <label class="block text-sm">
            External URL
            <input id="url" type="url" class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3">
          </label>
          <label class="block text-sm">
            Source
            <input id="source" class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3">
          </label>
          <label class="block text-sm">
            Cover image (JPG, PNG, WebP; max 5 MB)
            <input id="file_path" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              class="mt-1 block w-full text-sm text-zinc-400">
          </label>

          <div class="flex gap-3">
            <button class="flex-1 rounded-lg bg-red-600 px-4 py-3 font-semibold hover:bg-red-500">
              Save media
            </button>
            <button id="cancel-edit" type="button" class="hidden rounded-lg border border-zinc-700 px-4 py-3">
              Cancel
            </button>
          </div>
        </form>

        <section>
          <h2 class="text-xl font-semibold">Catalog entries</h2>
          <div id="media-list" class="mt-4 space-y-3"></div>
        </section>
      </div>
    </section>
  </main>
</body>
</html>
