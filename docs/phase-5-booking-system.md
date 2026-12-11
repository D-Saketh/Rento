# Phase 5: Rental booking system

## Booking schema

`server/models/Booking.js` defines required references to a bike and customer, UTC date-only `startDate` and `endDate` values stored as MongoDB dates, a positive `totalPrice`, and a status restricted to `pending`, `approved`, `rejected`, `completed`, or `cancelled`. New bookings default to `pending`; timestamps are enabled.

Booking responses expose only the booking ID, bike and customer IDs, date-only dates, calculated price, status, and timestamps.

## API endpoints

| Method | Endpoint | Access | Behavior |
|---|---|---|---|
| `POST` | `/api/bookings` | Customer | Request a booking for an approved bike |
| `GET` | `/api/bookings/mine` | Customer | List the caller's bookings |
| `GET` | `/api/bookings` | Admin | List all bookings |
| `GET` | `/api/bookings/:id` | Customer or admin | View own booking or any booking as admin |
| `PATCH` | `/api/bookings/:id/approve` | Admin | Approve a pending booking if dates are available |
| `PATCH` | `/api/bookings/:id/reject` | Admin | Reject a pending booking |
| `PATCH` | `/api/bookings/:id/cancel` | Customer | Cancel own pending or approved booking |
| `PATCH` | `/api/bookings/:id/complete` | Admin | Complete an approved booking |

Example request:

```json
{
  "bike": "BIKE_ID",
  "startDate": "2026-12-12",
  "endDate": "2026-12-14"
}
```

Successful requests return `201 Created` with a pending booking. Customer ID, price, and status are assigned by the server, not taken from the request.

## Date, price, and availability rules

Dates must be valid `YYYY-MM-DD` calendar dates. They are parsed as midnight UTC, and the start date is compared against the current UTC calendar date to avoid local-time-zone shifts. The end date must be after the start date.

Rental duration is the calendar-day difference between the UTC dates, with a minimum of one day. Thus December 12 through December 14 is two rental days. The server calculates `totalPrice = bike.pricePerDay × rentalDays`.

Two ranges overlap when `newStartDate < existingEndDate` and `newEndDate > existingStartDate`; adjacent ranges do not overlap. Only bookings with `approved` status block availability. Creation checks existing approved bookings, and approval checks again inside a MongoDB transaction. Each approval transaction writes the bike's version key before checking conflicts, serializing concurrent approvals for that bike; a retry then sees the already-approved booking and rejects an overlapping request. MongoDB transactions require a replica set, as provided by MongoDB Atlas.

## Status transitions and authorization

- Booking requests start `pending`.
- Admins can transition pending bookings to `approved` or `rejected`.
- Customers can transition their own pending or approved bookings to `cancelled`.
- Admins can transition approved bookings to `completed`.
- Rejected, cancelled, and completed bookings do not block availability.
- Only authenticated customers can create, list, or cancel their bookings. Admins can list all bookings and perform approval, rejection, and completion actions.
- Customers can view only their own booking details; admins can view any booking. Customers cannot book their own bikes.
- Client-supplied `customer`, `totalPrice`, and `status` fields are ignored.

Invalid input returns `400`; unauthenticated requests return `401`; forbidden actions return `403`; missing records return `404`. Requests that conflict with an approved booking return `400`.

## Files created or modified

- Added `server/models/Booking.js`, `server/controllers/bookingController.js`, `server/routes/bookingRoutes.js`, and `server/utils/dateOnly.js`.
- Updated `server/app.js` to mount the booking routes.
- Added `server/test/booking.test.js` and this documentation.

## Tests and verification

`server/test/booking.test.js` uses mocked bike/booking operations and in-process JWTs; it does not connect to MongoDB. Coverage includes server-calculated pricing and protected fields, validation, approved-bike and self-booking rules, customer/admin access, status transitions, date overlap and adjacent ranges, conflict rechecking during approval, non-blocking terminal statuses, and invalid/unknown IDs.

Verification results: `cd server && npm test` passed all 37 backend tests, including the existing authentication and bike-management suites. JavaScript syntax checks passed for the new model, utility, controller, routes, test, and updated app. `git diff --check` passed. No `server/.env` access was used.
