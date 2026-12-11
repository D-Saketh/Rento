# Phase 3: JWT authentication and role-based authorization

## Authentication middleware

`server/middleware/authMiddleware.js` exports `protect`. It requires an `Authorization` header in `Bearer <token>` format, verifies the JWT with `JWT_SECRET`, and attaches only the token subject and role to `req.user`. Missing or malformed credentials, invalid tokens, expired tokens, and tokens without a supported subject or role are rejected without returning token or verification details.

## Admin authorization middleware

The same module exports `adminOnly`. It returns `401 Unauthorized` when no authenticated user is attached, permits `admin` users, and returns `403 Forbidden` for authenticated customers. The middleware relies on the verified role in `req.user`; it does not read a role from request data.

## Current user endpoint

`GET /api/auth/me` is protected by `protect`. Send the JWT returned from login as:

```http
Authorization: Bearer <token>
```

Successful response (`200 OK`):

```json
{
  "id": "USER_ID",
  "role": "customer"
}
```

Unauthenticated, malformed, invalid, and expired credentials return `401 Unauthorized`. A valid customer reaching an admin-only route receives `403 Forbidden`.

## Files created or modified

- Added `server/middleware/authMiddleware.js`.
- Updated `server/routes/authRoutes.js` to add the protected `/me` endpoint.
- Added `server/test/authMiddleware.test.js` with isolated signed-token and authorization tests.
- Added this documentation.

## Verification

Run `cd server && npm test` to test missing and malformed headers, invalid and expired tokens, customer identity attachment, admin access, customer denial, and the safe `/api/auth/me` response. Tests use generated in-process JWT secrets and do not read `server/.env` or connect to MongoDB.

Verification results: `cd server && npm test` passed all 13 tests (6 Phase 2 authentication tests and 7 Phase 3 middleware tests). The tests use in-process JWTs and an isolated Express app; they do not read `server/.env` or connect to MongoDB.
