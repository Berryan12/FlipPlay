# FlipPlay

FlipPlay is a media discovery catalogue for anime, manga, light novels, J-dramas, and selected movies. The Laravel REST API stores catalogue entries and user collections. The static JavaScript frontend fetches the catalogue, supports JWT account authentication, and exposes Creator Studio only to creator-role accounts.

## Technology

- Laravel 12 / PHP 8.2+
- MySQL
- Vanilla JavaScript, HTML, Tailwind CSS browser CDN
- JWT authentication implemented by the project
- Postman collection: `postman/FlipPlay-Module5.postman_collection.json`

## Requirements

- PHP 8.2 or newer with PDO MySQL enabled
- Composer
- MySQL (Laragon is suitable on Windows)
- Git (optional)
- A modern browser

## Local setup (Windows / Laragon)

1. Extract/clone the repository into `C:\laragon\www\flipplay-laravel`.
2. Start MySQL in Laragon and create a database named `flipplay_db`.
3. Open PowerShell in the project root.
4. Install PHP dependencies:

   ```powershell
   composer install
   ```

5. Create your local environment file and generate app/JWT secrets:

   ```powershell
   Copy-Item .env.example .env
   php artisan key:generate
   ```

   Set `JWT_SECRET` to a long random value in `.env` for a dedicated JWT signing key. If it is blank, this project remains compatible with Module 5 by signing with `APP_KEY`.

6. Set `DB_DATABASE`, `DB_USERNAME`, and `DB_PASSWORD` in `.env` to match your local MySQL setup.
7. Run migrations and seed demo records:

   ```powershell
   php artisan migrate --seed
   php artisan storage:link
   ```

8. Start the backend:

   ```powershell
   php artisan serve
   ```

9. Open `http://127.0.0.1:8000` for the main page. The static frontend is served from Laravel's `public` directory, so the same origin is used locally.

If using Live Server or another frontend origin, add that exact origin to `CORS_ALLOWED_ORIGINS` in `.env`, then run `php artisan config:clear`.

## Demo accounts

After `php artisan migrate --seed`:

- User: `demo@flipplay.test` / `password`
- Creator: `creator@flipplay.test` / `password`

Change these credentials and remove public demo credentials before a real public launch. Registration intentionally creates only the `user` role; it does not allow users to self-assign `creator`.

## Module 6 demo flow

1. Open `auth.html`, register a new account, then log in.
2. The JWT is saved in `localStorage` under `flipplay_token`; user information is saved under `flipplay_user`.
3. The main page loads the catalogue through `GET /api/media`. A logged-in user can add/remove titles in their own collection.
4. A normal `user` does not see Creator Studio.
5. Log in using the seeded creator account. Creator Studio appears in the navigation.
6. Open `creator.html`, publish media with a JPG/PNG/WebP cover. The form sends `FormData`; the API returns `file_url` and the catalogue displays the returned image URL.
7. Edit an entry. For multipart updates the frontend sends POST with `_method=PATCH`, which Laravel interprets as PATCH.
8. Try Creator Studio as a normal user and as a guest; both should be blocked. Direct API calls should return 403 for a non-creator and 401 for a guest.
9. Log out. The frontend calls `POST /api/logout` and removes the local token. A later protected request must be rejected.

## Project structure

- `app/Http/Controllers/Api`: authentication, media, collection controllers
- `app/Http/Middleware`: JWT and role middleware
- `app/Http/Requests`: input validation
- `app/Http/Resources`: JSON response formatting
- `database/migrations` and `database/seeders`: schema and demo data
- `public/index.html`, `public/vibe.js`: catalogue UI and API integration
- `public/auth.html`, `public/auth.js`: registration/login
- `public/creator.html`, `public/creator.js`: creator-only content management
- `public/config.js`: one centralized API base URL
- `API.md`: endpoint documentation with method, endpoint, auth, role, and description

## Environment variables

Never commit `.env`. Use `.env.example` as the template. The frontend API URL is centralized in `public/config.js`. Local same-origin default is `${window.location.origin}/api`; change it to `https://YOUR-BACKEND.up.railway.app/api` when frontend and backend are hosted separately.

## Tests and Postman

Run automated tests:

```powershell
php artisan test
```

Import `postman/FlipPlay-Module5.postman_collection.json` into Postman. Set its base URL variable to the local or production API URL, then test register/login, public media, protected `/me` and logout, creator CRUD, upload, and role denial.

## Deployment (optional Module 6 extra credit)

### Backend on Railway

1. Push the Laravel project to GitHub. Confirm `.env` is ignored and only `.env.example` is committed.
2. In Railway, create a project and deploy this GitHub repository.
3. Add a MySQL database service. In the Laravel service Variables, map `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, and `DB_PASSWORD` to Railway's MySQL service variables.
4. Set `APP_ENV=production`, `APP_DEBUG=false`, `APP_KEY` (generate with `php artisan key:generate --show` locally), `JWT_SECRET` (unique production secret), `APP_URL` (Railway domain), and database variables.
5. Set `LOG_CHANNEL=stderr` and `LOG_STDERR_FORMATTER=\Monolog\Formatter\JsonFormatter`.
6. In the Railway service Shell run:

   ```bash
   php artisan migrate --force
   php artisan storage:link
   ```

7. Add a Railway Volume mounted at `/app/storage/app/public` so uploaded covers survive redeployments. Run `php artisan storage:link` again after attaching the volume.
8. Open the Railway public domain and check Deployments → View Logs.

### Frontend on Vercel

This project currently serves the static frontend from Laravel's `public` directory. For a separate Vercel deployment, deploy the contents of `public/` as a static project (Framework Preset: Other, Build Command empty, Output Directory `.`). Before deployment, edit `public/config.js`:

```js
window.FLIPPLAY_CONFIG = {
  API_BASE_URL: "https://YOUR-BACKEND.up.railway.app/api"
};
```

Then add the exact Vercel frontend origin to `CORS_ALLOWED_ORIGINS` on Railway, for example `https://your-project.vercel.app`. Redeploy the backend after changing variables. Verify login, catalogue loading, image URLs, and protected routes from another browser/device.

### After changing code

- Local: run `php artisan config:clear` after changing Laravel `.env`/config.
- Frontend: edit `public/config.js` for the API address; refresh the browser.
- Backend changes: commit and push to GitHub to trigger Railway deployment.
- Frontend changes: commit and push to GitHub to trigger Vercel deployment.


## Security note

The Module 6 demonstration stores the JWT in `localStorage` so it survives refreshes. Any JavaScript executing on the page can read it, so never insert creator/user-generated titles or descriptions with unsanitized `innerHTML`; use `textContent` or sanitize trusted markup. For a production-grade system, consider an HttpOnly-cookie or short-lived in-memory access-token design.
