# Dawaa API

Backend for **Dawaa**, a web app where a couple creates an online wedding invitation and gets a shareable public link.

The owner registers, enters the couple's names (Arabic and English), the wedding date, the venue location, and uploads a photo gallery. The API returns a unique link (slug) that anyone can open without logging in.

## Tech stack

| Area | Choice |
|---|---|
| Runtime / framework | Node.js, Express 5 |
| Language | TypeScript (ESM) |
| Database | PostgreSQL (Neon) |
| ORM | Prisma 7 with the `pg` driver adapter |
| Validation | Zod 4 |
| Auth | JWT (access token) + bcrypt, implemented manually |
| File uploads | Multer (memory storage) + Cloudinary |

## Architecture

Feature-based modules. Each module has the same layers:

```
Route  ->  Controller  ->  Service  ->  Prisma
(URL +     (HTTP only)     (business     (database)
middleware)                 rules)
```

Dependencies are passed through constructors (manual dependency injection) and wired in one place, `src/container.ts`.

```
src/
├── config/          env validation (Zod), Prisma client
├── common/
│   ├── errors/      AppError
│   └── middlewares/ authenticate, validate, upload, errorHandler
├── modules/
│   ├── auth/
│   ├── invitations/
│   └── photos/
├── container.ts     composition root
├── app.ts           Express app
└── server.ts        entry point
prisma/schema.prisma
```

## Getting started

### Requirements

- Node.js 20+
- A PostgreSQL database (for example a free Neon project)
- A Cloudinary account with an API key that is allowed to upload

### Setup

```bash
npm install
cp .env.example .env      # then fill in the values
npx prisma migrate dev
npm run dev
```

The API runs on `http://localhost:3000` by default.

### Environment variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `CLIENT_URL` | Frontend origin allowed by CORS (e.g. `http://localhost:4200`) |
| `PORT` | Server port (default `3000`) |
| `JWT_SECRET` | Secret used to sign tokens, at least 32 characters |
| `JWT_EXPIRES_IN` | Access token lifetime (default `15m`) |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

The server validates these on startup and exits with a clear message if something is missing.

### Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start with auto-reload (`tsx watch`) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled build |

## Data model

```
User 1 ──< Invitation 1 ──< Photo
```

- **User**: `id`, `email` (unique), `name`, `passwordHash`
- **Invitation**: `id`, `userId`, `slug` (unique), `groomNameAr`, `groomNameEn`, `brideNameAr`, `brideNameEn`, `weddingDate`, `venueName?`, `venueAddress?`, `lat`, `lng`
- **Photo**: `id`, `invitationId`, `url`, `publicId` (Cloudinary id), `order`

Deleting a user deletes their invitations, and deleting an invitation deletes its photos (`onDelete: Cascade`). Photos are also removed from Cloudinary.

## Authentication

Protected endpoints require a header:

```
Authorization: Bearer <accessToken>
```

The token is returned by `register` and `login`. It expires after `JWT_EXPIRES_IN`.

## API reference

Base URL: `http://localhost:3000`

### Health

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | No | Server status |
| GET | `/health/db` | No | Database connectivity check |

### Auth

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | No | Create an account |
| POST | `/api/auth/login` | No | Log in |
| GET | `/api/auth/me` | Yes | Current user |

**POST `/api/auth/register`**

```json
{ "name": "Ahmed", "email": "ahmed@test.com", "password": "12345678" }
```

- `name`: 2 to 60 characters
- `email`: valid email (trimmed and lowercased)
- `password`: 8 to 72 characters

Response `201`:

```json
{
  "user": { "id": "uuid", "email": "ahmed@test.com", "name": "Ahmed", "createdAt": "..." },
  "accessToken": "eyJ..."
}
```

Errors: `400` validation, `409` email already in use.

**POST `/api/auth/login`**

```json
{ "email": "ahmed@test.com", "password": "12345678" }
```

Response `200`: same shape as register. Error: `401` with a single generic message for a wrong email or password.

**GET `/api/auth/me`**: returns the current user. Error: `401` if the token is missing, invalid or expired.

### Invitations

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/invitations` | Yes | Create an invitation |
| GET | `/api/invitations` | Yes | List my invitations |
| GET | `/api/invitations/:id` | Yes | Get one of my invitations |
| PATCH | `/api/invitations/:id` | Yes | Update (partial) |
| DELETE | `/api/invitations/:id` | Yes | Delete |
| GET | `/api/invitations/public/:slug` | No | Public invitation page data |

**POST `/api/invitations`**

```json
{
  "groomNameAr": "أحمد",
  "groomNameEn": "Ahmed",
  "brideNameAr": "سارة",
  "brideNameEn": "Sara",
  "weddingDate": "2027-02-12T20:00:00+02:00",
  "venueName": "قاعة الياسمين",
  "venueAddress": "optional text address",
  "lat": 30.0444,
  "lng": 31.2357
}
```

Rules:

- Arabic names must contain Arabic letters only; English names Latin letters only (2 to 40 characters).
- `weddingDate` must be an ISO 8601 date-time **with a timezone offset**. It is stored in UTC.
- `lat` is between -90 and 90, `lng` between -180 and 180.
- `venueName` and `venueAddress` are optional.
- A user can create up to 5 invitations.

Response `201`: the invitation, including a generated `slug` such as `ahmed-sara-9f3a1c7e` and an empty `photos` array.

**PATCH `/api/invitations/:id`**: send only the fields you want to change (at least one). The `slug` never changes, so a link that was already shared keeps working.

**DELETE `/api/invitations/:id`**: returns `204`.

**GET `/api/invitations/public/:slug`**: no login needed. Returns only public fields (names, date, venue, coordinates, photos). It never exposes `id` or `userId`.

Ownership: every protected invitation or photo endpoint only works on resources owned by the logged-in user. Someone else's resource returns `404` (not `403`), so its existence is not revealed.

### Photos

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/invitations/:id/photos` | Yes | Upload one or more photos |
| PUT | `/api/invitations/:id/photos/order` | Yes | Reorder photos |
| DELETE | `/api/photos/:photoId` | Yes | Delete a photo |

**POST `/api/invitations/:id/photos`**

- Content type: `multipart/form-data`
- Field name: `photos` (repeat it for multiple files)
- Allowed types: JPEG, PNG, WebP
- Max size: 5 MB per file, 10 files per request, 12 photos per invitation

Response `201`: the full list of photos for the invitation, ordered.

Errors: `400` invalid type, too many files or wrong field name; `413` file too large; `404` invitation not found.

**PUT `/api/invitations/:id/photos/order`**

```json
{ "photoIds": ["uuid-1", "uuid-2", "uuid-3"] }
```

`photoIds` must contain every photo of the invitation exactly once, in the new order. The update runs in a single transaction. Response `200`: the photos in the new order.

**DELETE `/api/photos/:photoId`**: removes the photo from the database and from Cloudinary. Returns `204`.

## Error format

All errors are JSON.

```json
{ "message": "Invitation not found" }
```

Validation errors include the failing fields:

```json
{
  "message": "Validation failed",
  "errors": [{ "field": "password", "message": "Password must be at least 8 characters" }]
}
```

| Status | Meaning |
|---|---|
| 400 | Validation failed or invalid request |
| 401 | Missing, invalid or expired token, or wrong credentials |
| 404 | Resource not found (or not owned by you) |
| 409 | Conflict (email already registered) |
| 413 | Uploaded file too large |
| 500 | Unexpected server error (details are only logged on the server) |

## Not implemented yet

- Refresh tokens (access tokens currently expire and the user logs in again)
- Rate limiting and security headers (`helmet`)
- Automated tests
- Structured logging