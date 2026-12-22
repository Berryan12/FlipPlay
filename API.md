# FlipPlay API Reference

Base URL (local): `http://127.0.0.1:8000/api`

All responses are JSON. Protected endpoints require `Authorization: Bearer <access_token>`.
Public registration always creates a `user` account; creator accounts must be provisioned by an administrator/database seeder.

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| POST | `/register` | No | Guest | Register a normal user; returns `access_token` |
| POST | `/login` | No | Guest | Authenticate and return JWT access token + user |
| GET | `/media` | No | Any | Paginated catalog; supports `search` and `category` |
| GET | `/media/{media}` | No | Any | Show one media item |
| GET | `/me` | Bearer | User/Creator | Return current authenticated profile |
| POST | `/logout` | Bearer | User/Creator | Revoke current JWT |
| GET | `/users/{user}/collection` | Bearer | User/Creator (owner) | List a user's saved media |
| POST | `/users/{user}/collection/{media}` | Bearer | User/Creator (owner) | Add media to own collection |
| DELETE | `/users/{user}/collection/{media}` | Bearer | User/Creator (owner) | Remove media from own collection |
| POST | `/creator/media` | Bearer | Creator | Create media; optional cover upload (`file_path`) |
| PATCH | `/creator/media/{media}` | Bearer | Creator | Update media fields |
| POST + `_method=PATCH` | `/creator/media/{media}` | Bearer | Creator | Update fields and cover using `FormData` method spoofing |
| DELETE | `/creator/media/{media}` | Bearer | Creator | Delete media and its uploaded cover |
| POST | `/media` | Bearer | Creator | Compatibility route for creating media |
| PATCH/PUT | `/media/{media}` | Bearer | Creator | Compatibility update route |
| DELETE | `/media/{media}` | Bearer | Creator | Compatibility delete route |

## Register payload

```json
{
  "name": "Example User",
  "email": "user@example.com",
  "password": "password123",
  "password_confirmation": "password123"
}
```

## Login payload

```json
{ "email": "user@example.com", "password": "password123" }
```

## Create media

Use `multipart/form-data` when uploading a cover. Fields include `title`, `category`, `genres[]`, `score`, `year`, `status`, `origin`, `url`, `source`, and optional `file_path`. Supported cover types: JPG, PNG, WebP, max 5 MB.

## Error handling

- `201`: resource created.
- `401`: missing, invalid, expired, or revoked token.
- `403`: authenticated account lacks required role/ownership.
- `422`: validation errors; response includes an `errors` object keyed by field.
- `404`: resource not found.

The media resource returns `image` and `file_url` URLs. The frontend should render the returned URL rather than reconstructing storage paths.
