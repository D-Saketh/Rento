# Rento – Peer-to-Peer Bike Rental Platform

A full-stack bike rental application built using the MERN stack (MongoDB, Express.js, React.js, and Node.js).

Rento allows users to list their bikes for rent and book bikes listed by other users. The application provides a simple rental workflow with user authentication, bike management, administrative approval, and booking management.

The project was developed as part of the **Software Developer Intern Technical Assessment at Frigga Cloud Labs**, with Code0 used as an AI-assisted development tool.

---

## 1. Project Overview

Finding and renting bikes through informal channels can make it difficult to manage availability, bookings, and rental requests.

Rento addresses this by providing a centralized platform where:

- Users can list their bikes for rent.
- Other users can browse and book approved bikes.
- Administrators can review submitted bikes.
- Customers can manage their bookings.
- Booking validation prevents conflicting reservations.

The application has two primary user roles: Customer and Administrator.

## 2. Features and Functionality

### Authentication and Authorization

- User registration and login.
- JWT-based authentication.
- Protected routes for authenticated users.
- Role-based access control.
- Session management using browser session storage.
- Secure password hashing.
- Logout and session cleanup.

### Bike Management

- Browse publicly available bikes.
- View individual bike details.
- Submit bikes for rental.
- View bikes submitted by the logged-in user.
- Update owned bike listings.
- Newly submitted and updated bikes require administrative approval.
- Administrators can approve or reject bike submissions.
- Only approved bikes appear in public listings.

### Booking Management

- Book approved bikes by selecting rental dates.
- Backend-calculated booking prices.
- Rental date validation.
- Prevention of overlapping bookings.
- View personal booking history.
- Cancel eligible bookings.
- Administrators can manage customer bookings.
- Booking status management, including approval, rejection, and completion.
- Booking history refreshes when the browser tab becomes visible again.

### Admin Dashboard

- Restricted administrator access.
- View pending bike submissions.
- Approve or reject bikes.
- View customer bookings.
- Manage booking statuses.

### Validation and Error Handling

- Server-side validation of booking dates.
- Server-side price calculation.
- Bike ownership validation.
- Booking ownership validation.
- Prevention of conflicting bookings.
- Authentication and authorization middleware.
- API error handling.
- Separate rate limits for login and registration endpoints.

## 3. Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML5, CSS3 |
| Build Tool | Vite |
| Routing | React Router |
| HTTP Client | Axios |
| Icons | Lucide React |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Authentication | JSON Web Tokens (JWT) |
| Password Hashing | bcrypt |
| API Architecture | REST APIs |
| Version Control | Git, GitHub |
| AI Development Tool | Code0 VS Code Extension |

## 4. Application Architecture

Rento follows a client-server architecture.

### Frontend – React.js

The frontend provides the user interface and handles:

- User interactions and form validation.
- Navigation and protected pages.
- Authentication state.
- API communication.
- Bike listing and booking interfaces.
- Customer and administrator dashboards.

### Backend – Node.js and Express.js

The backend handles:

- REST API endpoints.
- Authentication and authorization.
- Business logic.
- Request validation.
- Booking calculations.
- Bike and booking management.
- Database operations.

### Database – MongoDB

MongoDB stores the application's data, including:

- User accounts and roles.
- Bike listings and approval statuses.
- Booking information and rental statuses.

### Application Workflow

1. A customer registers and logs in.
2. The backend authenticates the user and provides a JWT.
3. The frontend uses the token for protected API requests.
4. Customers browse approved bikes or submit their own bikes.
5. Administrators review and approve or reject submitted bikes.
6. Customers book approved bikes for selected rental dates.
7. The backend validates the dates, calculates the price, and checks for overlapping bookings.
8. Customers and administrators manage bookings according to their permissions.

### Project Structure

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

## 5. Screenshots and Application Demonstration

The following sections are reserved for application screenshots.

Add your screenshots to a folder such as `docs/screenshots/` and replace the placeholders with their actual file paths.

### Home Page

<!-- Add home page screenshot here -->

![Rento Home Page](docs/screenshots/home.png)![Uploading Screenshot 2026-12-12 at 3.09.32 PM.png…]()


### User Authentication

<!-- Add login and registration screenshots here -->

![Login Page](docs/screenshots/login.png)

![Registration Page](docs/screenshots/register.png)

### Bike Listings

<!-- Add bike listing screenshot here -->

![Bike Listings](docs/screenshots/bikes.png)

### Bike Details and Booking

<!-- Add bike details and booking screenshot here -->

![Bike Details and Booking](docs/screenshots/booking.png)

### Customer Dashboard

<!-- Add customer dashboard screenshot here -->

![Customer Dashboard](docs/screenshots/customer-dashboard.png)

### Admin Dashboard

<!-- Add administrator dashboard screenshot here -->

![Admin Dashboard](docs/screenshots/admin-dashboard.png)

### Demonstration

**Live Application:** Add deployment URL if available.

**Demo Video:** Add demonstration link if available.

## 6. Setup and Installation

### Prerequisites

Ensure the following are installed:

- Node.js
- npm
- MongoDB Atlas account or local MongoDB instance
- Git

### Step 1: Clone the Repository

```bash
git clone https://github.com/D-Saketh/Rento.git

cd Rento
```

### Step 2: Install Backend Dependencies

```bash
npm --prefix server install
```

### Step 3: Configure Backend Environment Variables

Create a `.env` file inside the `server` directory.

```env
PORT=5001
MONGO_URI=your_mongodb_connection_string
CLIENT_URL=http://localhost:5173
JWT_SECRET=your_secure_random_secret
JWT_EXPIRES_IN=7d
```

Replace the example values with your own configuration.

### Step 4: Install Frontend Dependencies

```bash
npm --prefix client install
```

### Step 5: Configure Frontend Environment Variables

Create a `.env` file inside the `client` directory.

```env
VITE_API_BASE_URL=/api
VITE_DEV_API_TARGET=http://localhost:5001
```

The Vite development proxy forwards API requests to the backend.

### Step 6: Start the Backend

Open a terminal in the project root:

```bash
npm --prefix server run dev
```

The backend runs at:

```text
http://localhost:5001
```

### Step 7: Start the Frontend

Open another terminal:

```bash
npm --prefix client run dev
```

Open the application:

```text
http://localhost:5173
```

## 7. User Roles

### Customer

Customers can:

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

Administrators can:

- Access the admin dashboard.
- View pending bike submissions.
- Approve or reject submitted bikes.
- View customer bookings.
- Approve or reject bookings.
- Mark eligible bookings as completed.

Administrator privileges are assigned separately. Public registration does not allow users to select the administrator role.

## 8. Booking Validation and Business Logic

Booking validation is performed on the backend to maintain data consistency.

The application handles:

- Required rental dates.
- UTC date-only validation.
- Invalid rental date ranges.
- Server-side price calculation.
- Booking ownership validation.
- Bike availability validation.
- Overlapping booking prevention during booking creation and approval.

The frontend does not determine the final booking price. The backend calculates and stores the booking amount.

## 9. API Overview

All backend endpoints use the `/api` prefix.

| Resource | Method | Endpoint | Description |
|---|---|---|---|
| Authentication | POST | `/api/auth/register` | Register a customer |
| Authentication | POST | `/api/auth/login` | User login |
| Authentication | GET | `/api/auth/me` | Get authenticated user |
| Bikes | GET | `/api/bikes` | Get approved bikes |
| Bikes | GET | `/api/bikes/:id` | Get bike details |
| Bikes | GET | `/api/bikes/mine` | Get current user's bikes |
| Bikes | GET | `/api/bikes/pending` | Get pending bikes for administrators |
| Bikes | POST | `/api/bikes` | Submit a bike |
| Bikes | PUT | `/api/bikes/:id` | Update an owned bike |

The booking API also supports booking creation, personal booking history, cancellation, and administrative booking management.

Protected endpoints require authentication. Administrative operations additionally require the administrator role.

## 10. Testing and Debugging

The project includes automated backend tests covering authentication, bike management, booking workflows, and validation.

### Run Backend Tests

```bash
npm --prefix server test
```

### Run Frontend Linting

```bash
npm --prefix client run lint
```

### Create Production Build

```bash
npm --prefix client run build
```

### Check Git Changes

```bash
git diff --check
```

### Latest Verification Results

| Verification | Result |
|---|---|
| Backend automated tests | 53 passed |
| Frontend lint | Passed |
| Frontend production build | Passed |
| Git diff check | Passed |

These are the latest reported development verification results.

## 11. AI Development Experience – Code0

Code0 was used as an AI-assisted development tool during the development of Rento.

It helped with understanding the existing codebase, planning implementation steps, developing components, integrating APIs, debugging issues, and adding regression tests.

The development process involved reviewing the existing implementation, generating an implementation plan, reviewing the proposed changes, and then verifying the results.

### Five Development Activities Using Code0

#### 1. Project Understanding and Development Planning

**Task:** Understand the existing application structure and plan the development of the MERN application.

**How Code0 helped:**
- Inspected the existing frontend and backend structure.
- Helped identify the required implementation steps.
- Assisted in organizing development into smaller phases.
- Helped identify dependencies between frontend and backend functionality.

**Independent verification:**
- Reviewed the proposed implementation plan.
- Checked the existing project structure and requirements.
- Confirmed that the planned changes matched the assessment scope.

**Outcome:** Established a structured development workflow without introducing unnecessary architecture.

#### 2. Authentication and Role-Based Access Control

**Task:** Integrate user authentication and protected routes.

**How Code0 helped:**
- Assisted with frontend authentication context.
- Helped integrate login and registration with backend APIs.
- Assisted with JWT-based session handling.
- Helped implement protected customer and administrator routes.

**Independent verification:**
- Tested customer registration and login.
- Verified protected route behavior.
- Checked logout and session handling.
- Tested administrator-only access.

**Outcome:** Integrated authentication and role-based access into the application.

#### 3. Bike Management and Administrative Approval

**Task:** Connect bike management functionality between React and Express.

**How Code0 helped:**
- Assisted with bike API integration.
- Helped connect bike listing and detail pages.
- Assisted with customer bike submission and updates.
- Helped implement the administrative bike review workflow.

**Independent verification:**
- Submitted bikes using a customer account.
- Verified that pending bikes were not publicly visible.
- Tested administrator approval and rejection.
- Verified that approved bikes appeared in public listings.

**Outcome:** Completed the bike submission, review, and approval workflow.

#### 4. Booking Management and Validation

**Task:** Implement the customer and administrator booking workflows.

**How Code0 helped:**
- Assisted with booking API integration.
- Helped connect booking creation and booking history.
- Assisted with booking status management.
- Helped identify and implement date-overlap validation requirements.

**Independent verification:**
- Tested booking creation.
- Checked server-calculated pricing.
- Tested overlapping date rejection.
- Verified booking approval and customer booking history.

**Outcome:** Implemented booking management with backend validation and administrative controls.

#### 5. Debugging, Security Review, and Automated Testing

**Task:** Review the application and improve reliability before submission.

**How Code0 helped:**
- Assisted in investigating API integration issues.
- Helped review authentication and authorization logic.
- Assisted with login rate-limiting improvements.
- Helped add regression tests for booking and authentication behavior.
- Assisted with reviewing frontend and backend changes.

**Independent verification:**
- Ran backend automated tests.
- Ran frontend linting.
- Generated the production frontend build.
- Reviewed Git changes and checked for patch errors.
- Manually tested the major application workflows.

**Outcome:** Completed the final verification with 53 passing backend tests, successful frontend linting, and a successful production build.

### My Experience Using Code0

Using Code0 helped speed up development and made it easier to work through different parts of the MERN stack.

Rather than accepting generated changes without review, I used an iterative approach: understand the existing implementation, review the proposed changes, approve the implementation, and verify the result through code inspection and testing.

This helped me understand the application structure, API interactions, authentication flow, booking logic, and debugging process more effectively.

## 12. Known Limitations

- The current application focuses on the core bike rental workflow.
- Online payment integration is not included.
- Email notifications are not included.
- Bike image upload and external image storage are not included.
- Advanced location-based search is not included.
- Deployment and production hosting should be configured separately.

## 13. Future Enhancements

Potential improvements include:

- Bike image upload and storage.
- Search and filtering by location and specifications.
- Improved booking availability calendar.
- Email notifications for booking updates.
- Online payment integration.
- Deployment with a public demonstration URL.

## 14. Author

**Saketh Ram Darimireddy**

- GitHub: [D-Saketh](https://github.com/D-Saketh)
- LinkedIn: [Saketh Ram Darimireddy](https://www.linkedin.com/in/saketh-ram-darimireddy-093761255/)

---

**Rento – Making peer-to-peer bike rentals simple.**
