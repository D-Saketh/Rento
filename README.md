# Rento – Peer-to-Peer Bike Rental Platform

Rento is a full-stack peer-to-peer bike rental platform that allows users to list their bikes for rent and book bikes listed by other users. It provides a simple rental workflow with role-based access control, bike approval, booking management, and date-overlap validation.

The platform includes separate experiences for customers and administrators. Customers can browse available bikes, submit their own bikes for approval, and manage their bookings. Administrators can review bike submissions and manage rental bookings.

## Features

### Authentication and Authorization
- User registration and login.
- JWT-based authentication.
- Protected routes for authenticated users.
- Role-based access control for customers and administrators.
- Persistent login sessions using browser session storage.
- Logout and session cleanup.

### Bike Management
- Browse approved bikes available for rent.
- View individual bike details.
- Submit a bike for rental.
- View and manage bikes submitted by the logged-in user.
- Update bike details.
- Newly submitted or updated bikes require administrative approval.
- Administrators can review pending bike submissions.
- Administrators can approve or reject submitted bikes.
- Only approved bikes are displayed in the public listings.

### Booking Management
- Book an approved bike by selecting rental dates.
- Booking prices are calculated on the backend.
- Prevent invalid rental date ranges.
- Prevent overlapping bookings for the same bike.
- View personal booking history.
- Cancel eligible bookings.
- Administrators can view and manage bookings.
- Booking status management, including approval, rejection, and completion.
- Booking history refreshes when the browser tab becomes visible again.

### Admin Dashboard
- Access restricted to administrator accounts.
- Review pending bike submissions.
- Approve or reject bikes.
- View and manage customer bookings.
- Update booking statuses.

### Validation and Security
- Server-side validation of booking dates and pricing.
- Ownership checks for bike and booking operations.
- Protected administrative operations.
- Separate rate limits for login and registration endpoints.
- Centralized API error handling.
- Environment-based configuration for sensitive values.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML5, CSS3 |
| Build Tool | Vite |
| Routing | React Router |
| HTTP Requests | Axios |
| Icons | Lucide React |
| Backend | Node.js, Express.js |
| Database | MongoDB, MongoDB Atlas |
| ODM | Mongoose |
| Authentication | JSON Web Tokens (JWT) |
| Password Security | bcrypt |
| API Style | REST APIs |
| Version Control | Git, GitHub |

## Project Architecture

Rento follows a client-server architecture.

- **Frontend:** React provides the user interface and communicates with the backend through REST APIs.
- **Backend:** Express.js handles authentication, authorization, validation, business logic, and API requests.
- **Database:** MongoDB stores user accounts, bike listings, and booking information.
- **Authentication:** JWT tokens are used to authenticate users and protect restricted endpoints.

### Application Flow

1. A user registers and logs in.
2. The backend validates credentials and issues an authentication token.
3. The frontend uses the token when making protected API requests.
4. Customers browse approved bikes or submit their own bikes.
5. Administrators review submitted bikes and approve or reject them.
6. Customers book approved bikes for selected dates.
7. The backend validates the booking and checks for date conflicts before saving it.
8. Customers and administrators manage bookings according to their permissions.

## Project Structure

The project is organized into separate frontend and backend applications.

```text
Rento/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   └── ...
│   ├── .env.example
│   └── package.json
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── test/
│   ├── utils/
│   ├── .env.example
│   └── package.json
│
└── README.md
```

## Getting Started

Follow these instructions to run Rento locally.

### Prerequisites

Install the following before starting:

- Node.js and npm
- MongoDB Atlas account or a local MongoDB instance
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/D-Saketh/Rento.git
cd Rento
```

### 2. Install Backend Dependencies

```bash
npm --prefix server install
```

### 3. Configure Backend Environment Variables

Create a `.env` file inside the `server` directory.

```env
PORT=5001

MONGO_URI=your_mongodb_connection_string

CLIENT_URL=http://localhost:5173

JWT_SECRET=your_secure_random_secret

JWT_EXPIRES_IN=7d
```

Replace the MongoDB connection string with your own database connection string.

Generate a secure JWT secret rather than using the example value.

### 4. Install Frontend Dependencies

```bash
npm --prefix client install
```

### 5. Configure Frontend Environment Variables

Create a `.env` file inside the `client` directory.

```env
VITE_API_BASE_URL=/api
VITE_DEV_API_TARGET=http://localhost:5001
```

The frontend uses the `/api` prefix, and the Vite development proxy forwards API requests to the backend.

### 6. Start the Backend

Open a terminal in the project root:

```bash
npm --prefix server run dev
```

The backend should run at:

```text
http://localhost:5001
```

### 7. Start the Frontend

Open another terminal in the project root:

```bash
npm --prefix client run dev
```

Open the application in your browser:

```text
http://localhost:5173
```

## User Roles

Rento supports two roles:

### Customer

A customer can:

- Register and log in.
- Browse approved bikes.
- View bike details.
- Submit bikes for rental.
- Update their own bike listings.
- View their submitted bikes and approval statuses.
- Book available bikes.
- View personal booking history.
- Cancel eligible bookings.

### Administrator

An administrator can:

- Access the admin dashboard.
- View pending bike submissions.
- Approve or reject submitted bikes.
- View customer bookings.
- Approve or reject bookings.
- Mark eligible bookings as completed.

Administrative access is assigned separately from public registration. Users cannot select the administrator role during registration.

## Booking Validation

Booking validation is handled by the backend to maintain consistency and prevent invalid reservations.

The backend handles:

- Required rental dates.
- Date-only validation using UTC.
- Rejection of invalid date ranges.
- Server-side price calculation.
- Booking ownership validation.
- Bike availability validation.
- Overlapping booking prevention.

The frontend does not determine the final booking price. The backend calculates and stores the booking amount.

## API Overview

The backend exposes REST API endpoints under the `/api` prefix.

| Resource | Method | Endpoint | Purpose |
|---|---|---|---|
| Authentication | POST | `/api/auth/register` | Register a customer |
| Authentication | POST | `/api/auth/login` | Authenticate a user |
| Authentication | GET | `/api/auth/me` | Retrieve the authenticated user |
| Bikes | GET | `/api/bikes` | Retrieve publicly available bikes |
| Bikes | GET | `/api/bikes/:id` | Retrieve bike details |
| Bikes | GET | `/api/bikes/mine` | Retrieve the logged-in user's bikes |
| Bikes | GET | `/api/bikes/pending` | Retrieve pending bikes for administrators |
| Bikes | POST | `/api/bikes` | Submit a bike |
| Bikes | PUT | `/api/bikes/:id` | Update an owned bike |

Booking operations include creating bookings, retrieving personal booking history, cancelling eligible bookings, and administrative booking management.

All protected endpoints require authentication. Administrative endpoints additionally require the administrator role.

## Testing

The backend includes automated tests for important application workflows and validation rules.

Run backend tests:

```bash
npm --prefix server test
```

Run frontend linting:

```bash
npm --prefix client run lint
```

Create a production frontend build:

```bash
npm --prefix client run build
```

Check Git whitespace and patch errors:

```bash
git diff --check
```

The latest reported verification results:

- Backend: 53 tests passed.
- Frontend lint: passed.
- Frontend production build: passed.
- Git diff check: passed.

## Environment and Security Notes

- Keep `.env` files out of version control.
- Never commit database credentials or JWT secrets.
- Configure MongoDB connection access appropriately.
- Do not expose administrator privileges through public registration.
- Keep authentication and authorization checks on the backend.
- Use HTTPS when deploying the application.

## Future Improvements

Potential improvements for future versions include:

- Bike image upload and storage.
- Search and filtering by bike location and specifications.
- Improved booking availability calendar.
- Email notifications for booking updates.
- Online payment integration.
- Deployment with a public demo URL.

These are potential extensions and are not required for the current implementation.

## Author

**Saketh Ram Darimireddy**

- GitHub: [D-Saketh](https://github.com/D-Saketh)
- LinkedIn: [Saketh Ram Darimireddy](https://www.linkedin.com/in/saketh-ram-darimireddy-093761255/)

---

**Rento – Making peer-to-peer bike rentals simple.**
