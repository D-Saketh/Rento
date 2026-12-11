# Phase 4: Bike management APIs

## Bike schema

`server/models/Bike.js` defines a Mongoose bike with required, trimmed `name`, `brand`, `description`, and `location` strings; a required `pricePerDay` greater than zero; optional `imageUrl`; a required `owner` reference to `User`; and a `status` enum of `pending`, `approved`, or `rejected` that defaults to `pending`. Mongoose timestamps provide `createdAt` and `updatedAt`.

API responses include only the bike's public fields, owner ID, status, and timestamps.

## API endpoints

| Method | Endpoint | Access | Behavior |
|---|---|---|---|
| `POST` | `/api/bikes` | Authenticated | Create a pending bike owned by the caller |
| `GET` | `/api/bikes` | Public | List approved bikes |
| `GET` | `/api/bikes/mine` | Authenticated | List the caller's bikes in any status |
| `GET` | `/api/bikes/:id` | Public | Return an approved bike; other statuses return `404` |
| `PUT` | `/api/bikes/:id` | Owner | Update editable bike fields |
| `DELETE` | `/api/bikes/:id` | Owner | Delete the caller's bike |
| `PATCH` | `/api/bikes/:id/approve` | Admin | Set status to `approved` |
| `PATCH` | `/api/bikes/:id/reject` | Admin | Set status to `rejected` |

Example create request:

```json
{
  "name": "City Bike",
  "brand": "Rento",
  "description": "Comfortable city bike",
  "pricePerDay": 25,
  "location": "Pune",
  "imageUrl": "https://example.com/city-bike.jpg"
}
```

Successful create response (`201 Created`):

```json
{
  "message": "Bike created successfully",
  "bike": {
    "id": "BIKE_ID",
    "name": "City Bike",
    "brand": "Rento",
    "description": "Comfortable city bike",
    "pricePerDay": 25,
    "location": "Pune",
    "imageUrl": "https://example.com/city-bike.jpg",
    "owner": "USER_ID",
    "status": "pending",
    "createdAt": "2026-12-11T00:00:00.000Z",
    "updatedAt": "2026-12-11T00:00:00.000Z"
  }
}
```

## Authorization and business rules

- `protect` authenticates bike creation and owner-only routes. The owner is always taken from `req.user.id`; request-supplied owner or status fields are ignored.
- `adminOnly` gates approval and rejection. Customers receive `403 Forbidden`; missing authentication is handled as `401 Unauthorized`.
- Public lists and detail lookups expose approved bikes only. Owners can see their own bikes, including pending and rejected listings, via `/mine`.
- Updates accept only bike description fields and cannot directly change owner or approval status. Every successful owner edit resets the bike to `pending`, including edits to previously approved or rejected bikes, so the bike must be reapproved before public display.
- Express Validator checks required create fields, optional update fields, positive prices, and MongoDB ID format.
- Invalid input/IDs return `400`; nonexistent or non-public bikes return `404`; successful reads and updates return `200`; creation returns `201`.

## Files created or modified

- Added `server/models/Bike.js`, `server/controllers/bikeController.js`, and `server/routes/bikeRoutes.js`.
- Updated `server/app.js` to mount the bike router.
- Added `server/test/bike.test.js` and this documentation.

## Tests and verification

`server/test/bike.test.js` uses an in-memory bike store and signed test JWTs. It covers creation and server-assigned owner/status, input validation, approved-only public listing/details, current-user listings, owner checks, resetting approved and rejected bikes to pending after edits, ignoring request-supplied status, admin approval/rejection, customer denial, and missing/invalid/unknown IDs.

Verification results: `cd server && npm test` passed all 24 backend tests, including the existing Phase 2 and Phase 3 suites. `node --check` passed for the new model, controller, routes, test, and updated app. `git diff --check` passed. No live MongoDB connection or `server/.env` access was used.
