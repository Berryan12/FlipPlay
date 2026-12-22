# FlipPlay Module 5 — Implementation and Demo Notes

## 1. What changed in the existing application

The project remains the same FlipPlay Laravel 12 application. The existing media catalog, media search and category scopes, Eloquent relationships, user collection, seed data, and public catalog frontend were retained.

| Area | Changes |
|---|---|
| User account | Added a `role` column (`user` by default; `creator` for content publishers). |
| JWT | Added `JwtService` to issue and verify signed JWT access tokens. |
| Token revocation | Added `api_tokens` table. Only a SHA-256 hash of each token's unique ID is stored. |
| Authentication | Added `AuthController` endpoints for register, login, logout, and current user. |
| Middleware | Added `AuthenticateJwt` and `RequireRole`, registered as `auth.jwt` and `role`. |
| API routes | Kept public catalog reads; protected account and collection routes; restricted content writes to creators. |
| Creator Studio | Added creator-only CRUD endpoints and a browser interface at `/creator.html`. |
| File upload | Added `media.file_path`, validation, public-disk storage, public file URLs, and replacement/deletion cleanup. |
| CORS | Added `config/cors.php` and `CORS_ALLOWED_ORIGINS` environment setting. |
| Testing | Added a Postman collection and feature tests for JWT and role restrictions. |

## 2. How a request is authenticated

1. A user sends email and password to `POST /api/login`.
2. Laravel checks the password against the password hash stored in the `users` table.
3. `JwtService` creates a JWT containing the user's ID (`sub`), a unique token ID (`jti`), issue time (`iat`), and expiry (`exp`).
4. The token is signed using HMAC-SHA256 (HS256) and the application's `APP_KEY`.
5. The token is returned to the client. The client sends it on protected requests in the HTTP header: `Authorization: Bearer <token>`.
6. `AuthenticateJwt` checks the token format, signature, expiry, and matching non-revoked database token record.
7. If valid, Laravel makes the associated user available to the controller through `$request->user()`.
8. For Creator Studio, `RequireRole` additionally checks whether that user has the `creator` role.
9. Logout marks the matching token record as revoked. The token then fails authentication even if its expiry time has not passed.

Public registration always creates a `user`. The role is not accepted from the registration payload, preventing a client from making itself a creator.

## 3. Important files

| File | Responsibility |
|---|---|
| `app/Services/JwtService.php` | Creates, verifies, and revokes signed tokens. |
| `app/Http/Controllers/Api/AuthController.php` | Register, login, logout, and `/me`. |
| `app/Http/Middleware/AuthenticateJwt.php` | Requires and validates the Bearer token. |
| `app/Http/Middleware/RequireRole.php` | Checks the authenticated user's role. |
| `bootstrap/app.php` | Registers the middleware aliases. |
| `routes/api.php` | Declares public and protected endpoints. |
| `app/Models/ApiToken.php` | Represents a revocable login token in the database. |
| `app/Models/User.php` | Stores user role and relationships. |
| `app/Http/Requests/StoreMediaRequest.php` | Validates new media, including uploaded cover file. |
| `app/Http/Requests/UpdateMediaRequest.php` | Validates partial media updates. |
| `app/Http/Controllers/Api/MediaController.php` | Performs media CRUD and file storage. |
| `app/Http/Resources/MediaResource.php` | Shapes media JSON and exposes the public file URL. |
| `config/filesystems.php` | Configures Laravel's `public` disk and symbolic link. |
| `config/cors.php` | Controls which frontend origins can call the API. |
| `public/creator.html` / `public/creator.js` | Creator Studio browser interface. |

## 4. Buzzwords from the module and demo

### Authentication and authorization

- **Authentication**: proving who a user is. In this project, the user proves identity by logging in with email and password, then presenting a valid JWT.
- **Authorization**: deciding what an authenticated user is allowed to do. A normal `user` can access their own collection, while a `creator` can publish, edit, and delete catalog media.
- **JWT (JSON Web Token)**: a compact token format that carries claims in a signed JSON payload. It is not encrypted in this implementation, so do not put passwords or secrets inside its payload.
- **Claim**: a named value inside the JWT payload. This app uses `sub` for user ID, `jti` for token ID, `iat` for issue time, and `exp` for expiration time.
- **Bearer token**: an access token sent in the `Authorization` HTTP header. Whoever possesses a valid bearer token can use it, so it must be protected.
- **HS256**: HMAC using SHA-256. It creates a signature using a shared secret (`APP_KEY` here), allowing the server to detect token changes.
- **JTI (JWT ID)**: a unique identifier for one issued token. This app hashes the JTI and stores it in `api_tokens` so logout can revoke that token.
- **Token revocation / blacklist**: invalidating a token before its natural expiry. The middleware rejects tokens whose database record is revoked.
- **Role-based access control (RBAC)**: authorization based on roles such as `user` and `creator`.
- **Middleware**: code that runs between an incoming request and its controller. `auth.jwt` checks identity; `role:creator` checks permission.
- **401 Unauthorized**: the request has no valid authentication, such as a missing, invalid, expired, or revoked token.
- **403 Forbidden**: the user is authenticated but lacks the required permission.
- **Public route**: an endpoint that does not require login, such as `GET /api/media`.
- **Protected route**: an endpoint that requires a valid token, such as `GET /api/me`.
- **Endpoint**: a URL and HTTP method through which a client accesses a feature, for example `POST /api/login`.

### API and data handling

- **API (Application Programming Interface)**: a defined way for another program to communicate with this application.
- **REST API**: an API style that exposes resources through URLs and standard HTTP methods.
- **HTTP methods**: `GET` reads data, `POST` creates or submits data, `PATCH` partially updates, `PUT` replaces/updates, and `DELETE` removes data.
- **CRUD**: Create, Read, Update, Delete. Creator Studio implements these operations for media content.
- **JSON**: a text format for structured data exchanged between the client and server.
- **Request validation**: checking incoming data before saving it. Laravel Form Requests centralize validation rules and return HTTP 422 when the input is invalid.
- **Form Request**: a Laravel class that holds validation and authorization logic for a request. Here, `StoreMediaRequest` and `UpdateMediaRequest` validate catalog data and cover uploads.
- **API Resource**: a Laravel class that controls the JSON structure returned to clients. `MediaResource` adds the public file URL without exposing file contents.
- **Eloquent ORM**: Laravel's object-relational mapper. It lets PHP models such as `Media` and `User` interact with database tables.
- **Migration**: a version-controlled PHP description of a database schema change. The new migrations add user roles, token records, and media file paths.
- **Seeder**: code that inserts demo data. This project seeds a normal demo account, a creator demo account, and catalog records.

### File storage

- **File upload**: the client sends a file to the server, usually as `multipart/form-data`. Laravel validates and stores it.
- **Filesystem**: Laravel's abstraction for working with local or remote file storage without manually handling every filesystem operation.
- **Disk**: a named storage configuration. The app uses the `public` disk for cover images.
- **Public disk**: files are stored under `storage/app/public` and intended to be accessible through a public URL.
- **Private/local disk**: files are stored inside application storage and are not directly exposed as public URLs. Use this for sensitive files.
- **File path**: the relative location of a stored file, saved in the `media.file_path` database column. The database stores the path, not the image's binary contents.
- **Symbolic link (symlink)**: a filesystem link from `public/storage` to `storage/app/public`. `php artisan storage:link` creates it so web requests can access public-disk files.
- **MIME type / file validation**: the app accepts JPEG, PNG, and WebP covers and limits uploads to 5120 KB (5 MB).

### Frontend integration

- **CORS (Cross-Origin Resource Sharing)**: a browser security mechanism controlling whether JavaScript from one origin can read responses from another origin.
- **Origin**: the combination of scheme, host, and port. For example, `http://localhost:5173` and `http://localhost:8000` are different origins because their ports differ.
- **Allowed origin**: a frontend origin that the API permits through its CORS configuration.
- **Credentials**: browser-sent authentication information such as cookies or HTTP authentication. This project sends JWTs explicitly in the Authorization header and does not require cookie credentials.
- **Client / frontend**: the application the user interacts with. Here, the public pages and Creator Studio are browser clients.
- **Backend**: the Laravel application that validates requests, applies business rules, accesses the database, and returns responses.
- **API integration**: connecting a client to the backend API to retrieve or modify data.
- **Blade**: Laravel's server-side templating engine. Blade generates HTML on the server. The existing FlipPlay frontend is static HTML/JavaScript, so it calls the API from the browser instead.
- **React / Vue**: JavaScript frontend frameworks. They can also call the same Laravel API; the backend API is not tied to one frontend framework.
- **Fetch API**: the browser's built-in JavaScript function for sending HTTP requests. The Creator Studio uses `fetch()` to call Laravel.
- **Axios**: a third-party JavaScript HTTP client that can also call the same endpoints. It is an alternative to `fetch()`, not a requirement.

### Tools and supporting concepts

- **Postman**: a tool for sending HTTP requests and inspecting responses without building a frontend first. It is used to verify success and failure cases.
- **Multipart/form-data**: an HTTP request body format that can contain text fields and binary file uploads in one request.
- **Pagination**: splitting a large result set into pages. The existing media listing continues to return paginated results.
- **APP_KEY**: Laravel's application secret. This implementation uses it to sign JWTs; keep it private and stable.
- **Environment variable (`.env`)**: a setting kept outside application source code, such as database credentials and CORS origins.

## 5. Postman demo order

1. `POST /api/login` with the creator demo account. Copy the `access_token`.
2. `GET /api/me` with Bearer Token. Explain that the response identifies the logged-in creator.
3. `GET /api/media` without a token. Explain that catalog browsing is public.
4. `POST /api/creator/media` without a token. Expected: 401.
5. Login as `demo@flipplay.test`, then call `POST /api/creator/media`. Expected: 403. This demonstrates the difference between authentication and authorization.
6. Login as `creator@flipplay.test`, then create media. Expected: 201.
7. Upload a cover using `form-data`, with `file_path` set to File. Confirm the returned `file_url` opens in a browser.
8. Update the media with PATCH and delete it with DELETE.
9. Call logout, then reuse the same token on `/api/me`. Expected: 401 because logout revoked it.

## 6. Questions a lecturer may ask

**Why use JWT instead of sending the email and password on every request?**  
The client sends credentials once to log in. The server returns a signed access token. Later requests send the token, not the password.

**What is the difference between authentication and authorization?**  
Authentication verifies identity; authorization checks permissions. The middleware chain performs both checks in order.

**Why does a normal user receive 403 instead of 401?**  
The user's token is valid, so identity is known. The user is blocked because the role does not grant creator permissions.

**Why store a token ID in the database if JWT is stateless?**  
A purely stateless token is difficult to invalidate before expiry. The stored JTI hash gives this demo a way to revoke a token at logout.

**Why store a file path instead of the image in the database?**  
The file system stores the image bytes. The database stores a short path that points to the file. This keeps the database record smaller and lets Laravel's filesystem manage the file.

**Why is `storage:link` needed?**  
The actual file remains in `storage/app/public`. The symbolic link exposes that storage location under `public/storage`, allowing the browser to access the public URL.

**Why validate file type and size?**  
To reject unsupported or excessively large uploads before they are stored.

**When is CORS needed?**  
When browser JavaScript hosted on a different origin calls the Laravel API. Same-origin pages generally do not need cross-origin permission.

**Does CORS authenticate a user?**  
No. CORS controls browser access across origins. JWT middleware authenticates requests, and role middleware authorizes actions.

**Can React use this API?**  
Yes. The API returns JSON and uses HTTP endpoints, so React, Vue, Blade, or another client can consume it.

## 7. Important implementation note

This project implements the HS256 JWT flow directly so the code paths are visible for a classroom demonstration and no extra Composer package is required. It includes signature verification, expiration, and database-backed revocation. For production, use a maintained authentication library, HTTPS, key rotation, rate limiting, and a carefully designed token refresh strategy.
