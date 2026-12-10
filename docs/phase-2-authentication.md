# Phase 2: Backend user authentication

## User schema

`server/models/User.js` defines a Mongoose user with a required, trimmed name; a required, unique, lowercase, trimmed email; a required password hash that is excluded from query results by default; and a role restricted to `customer` or `admin`, defaulting to `customer`. The registration API does not accept or copy a role from the request, so public sign-ups are always customers.

Passwords are hashed with bcryptjs before a new user is saved. Login selects the otherwise-hidden hash and compares it with bcryptjs; API responses include only the user's ID, name, email, and role.

## Endpoints

### `POST /api/auth/register`

Request:

```json
{
  "name": "Saketh",
  "email": "saketh@example.com",
  "password": "Password123"
}
```

Successful response (`201 Created`):

```json
{
  "message": "Registration successful",
  "user": {
    "id": "USER_ID",
    "name": "Saketh",
    "email": "saketh@example.com",
    "role": "customer"
  }
}
```

Name, email, and password are validated; passwords must be at least eight characters. Emails are trimmed and lowercased. An existing email returns `409 Conflict`; invalid input returns `400 Bad Request`.

### `POST /api/auth/login`

Request:

```json
{
  "email": "saketh@example.com",
  "password": "Password123"
}
```

Successful response (`200 OK`):

```json
{
  "message": "Login successful",
  "token": "SIGNED_JWT",
  "user": {
    "id": "USER_ID",
    "name": "Saketh",
    "email": "saketh@example.com",
    "role": "customer"
  }
}
```

Unknown email and incorrect password both return `401 Unauthorized` with `{"message":"Invalid email or password"}`.

## JWT configuration

Tokens are signed with `JWT_SECRET` and `JWT_EXPIRES_IN`. Configure both in the developer's ignored `server/.env`; `server/.env.example` contains placeholders only. The actual `server/.env` was not read or modified.

## Files changed

- Added `server/models/User.js`, `server/controllers/authController.js`, and `server/routes/authRoutes.js`.
- Added `server/app.js` to keep the Express app independently testable, and updated `server/server.js` to mount the app while preserving MongoDB connection-before-listen startup.
- Updated `server/.env.example` and the `server/package.json` test script.
- Added `server/test/auth.test.js` and this documentation.

## Verification

Run `cd server && npm test` to exercise registration, duplicate-email handling (including a duplicate-key race), password hashing and response redaction, customer-only public registration, successful login/JWT signing, generic login failures, validation, and the root endpoint.

Verification results: `cd server && npm test` passed all 6 tests. `node --check` passed for the server entry point, Express app, model, controller, routes, and test file. `git check-ignore -v server/.env` confirmed the actual environment file is ignored.

The test suite uses an in-memory user store and does not read `server/.env` or connect to MongoDB. MongoDB connection startup remains in `server/server.js` and is syntax-checked separately; a live Atlas connection was not exercised because the real environment file and its credentials were intentionally left untouched.
