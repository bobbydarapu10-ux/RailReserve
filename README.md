# RailReserve — Full-Stack Train Reservation Management System

**RailReserve** is a full-stack train reservation management web application built strictly on the **MERN stack** (**MongoDB** with **Mongoose**, **Express.js**, **React.js** with **Vite**, and **Node.js**). It supports role-based access control for **Customers** and **Administrators**, real-time atomic seat inventory updates, auto-generated 10-character PNR codes, multi-passenger ticket booking, ticket cancellation with automatic seat restoration, and an Admin control panel.

---

## Table of Contents

1. [System Architecture & Folder Structure](#system-architecture--folder-structure)
2. [MongoDB Database Schema Design](#mongodb-database-schema-design)
3. [REST API Documentation](#rest-api-documentation)
4. [Local Setup & Seeding](#local-setup--seeding)
5. [Default Seeded Accounts](#default-seeded-accounts)

---

## System Architecture & Folder Structure

RailReserve is organized as a clean monorepo with separate `backend/` (MVC Express + Mongoose REST API) and `frontend/` (React + Vite + Tailwind CSS SPA) workspaces:

```text
Railreserve/
├── backend/
│   ├── config/
│   │   └── db.js                 # MongoDB Mongoose connection
│   ├── controllers/
│   │   ├── authController.js     # Register, Login, Profile
│   │   ├── trainController.js    # Search, Details, Admin CRUD
│   │   └── bookingController.js  # Atomic booking, History, Cancel
│   ├── middleware/
│   │   ├── authMiddleware.js     # JWT protect & role authorize
│   │   └── errorMiddleware.js    # 404 & global Mongoose/JWT error handler
│   ├── models/
│   │   ├── User.js               # User schema + bcryptjs password hashing
│   │   ├── Train.js              # Train & embedded TrainClass schema
│   │   └── Booking.js            # Booking & Passenger schema + PNR hook
│   ├── routes/
│   │   ├── authRoutes.js         # /api/auth/*
│   │   ├── trainRoutes.js        # /api/trains/*
│   │   └── bookingRoutes.js      # /api/bookings/*
│   ├── utils/
│   │   ├── generateToken.js      # JWT signing helper
│   │   └── generatePnr.js        # 10-char PNR & seat assignment helper
│   ├── .env.example
│   ├── app.js                    # Express app & middleware mounting
│   ├── seed.js                   # Seeds admin, customer, 8 trains & sample bookings
│   ├── server.js                 # Entry point connecting MongoDB & HTTP server
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── BookingModal.jsx
│   │   │   ├── ConfirmDialog.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── Loader.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── SeatClassBadge.jsx
│   │   │   ├── TicketQRCode.jsx
│   │   │   └── TrainCard.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx   # JWT session verification & auth state
│   │   ├── pages/
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── BookTicket.jsx
│   │   │   ├── BookingConfirmation.jsx
│   │   │   ├── BookingHistory.jsx
│   │   │   ├── CustomerDashboard.jsx
│   │   │   ├── Home.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── NotFound.jsx
│   │   │   ├── Profile.jsx
│   │   │   └── Register.jsx
│   │   ├── services/
│   │   │   └── api.js            # Axios instance with JWT interceptors
│   │   ├── utils/
│   │   │   ├── formatters.js
│   │   │   └── generateTicketPDF.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
├── .gitignore
└── README.md
```

---

## MongoDB Database Schema Design

### 1. `User` (`backend/models/User.js`)
| Field | Type | Constraints |
| :--- | :--- | :--- |
| `name` | `String` | Required, trimmed (2–80 chars) |
| `email` | `String` | Required, unique, lowercase, regex-validated |
| `password` | `String` | Required, min 6 chars, hashed via `bcryptjs` (`select: false`) |
| `role` | `String` | `enum: ['customer', 'admin']`, default `'customer'` |
| `timestamps` | `Date` | `createdAt`, `updatedAt` |

### 2. `Train` (`backend/models/Train.js`)
| Field | Type | Constraints |
| :--- | :--- | :--- |
| `trainNumber` | `String` | Required, unique, uppercase |
| `trainName` | `String` | Required, trimmed |
| `source` | `String` | Required, trimmed |
| `destination` | `String` | Required, trimmed |
| `departureTime` | `String` | Required |
| `arrivalTime` | `String` | Required |
| `daysOfOperation` | `[String]` | `enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']`, non-empty |
| `classes` | `[TrainClass]` | Non-empty array of `{ classType, totalSeats, availableSeats, fare }` |
| `timestamps` | `Date` | `createdAt`, `updatedAt` |

### 3. `Booking` (`backend/models/Booking.js`)
| Field | Type | Constraints |
| :--- | :--- | :--- |
| `pnr` | `String` | Auto-generated unique 10-character uppercase code |
| `user` | `ObjectId` | `ref: 'User'`, required |
| `train` | `ObjectId` | `ref: 'Train'`, required |
| `journeyDate` | `Date` | Required |
| `classType` | `String` | Required |
| `passengers` | `[Passenger]` | 1–6 items: `{ name, age, gender, seatNumber }` |
| `totalFare` | `Number` | Computed server-side (`fare * passengers.length`) |
| `bookingStatus` | `String` | `enum: ['Confirmed', 'Cancelled']`, default `'Confirmed'` |
| `timestamps` | `Date` | `createdAt`, `updatedAt` |

---

## REST API Documentation

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new customer account & return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user & return JWT + role |
| `GET` | `/api/auth/me` | Private | Fetch current logged-in user profile |

### Trains (`/api/trains`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/trains` | Public | List trains; supports `?source=...&destination=...&date=YYYY-MM-DD` |
| `GET` | `/api/trains/:id` | Public | Fetch details for a single train |
| `POST` | `/api/trains` | Admin | Create a new train |
| `PUT` | `/api/trains/:id` | Admin | Update train schedule, fares, or seat quotas |
| `DELETE` | `/api/trains/:id` | Admin | Delete a train |

### Bookings (`/api/bookings`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/bookings` | Private | Book ticket, atomically decrement `availableSeats`, assign seats & PNR |
| `GET` | `/api/bookings/my-bookings` | Private | Get logged-in user's booking history (with populated train info) |
| `GET` | `/api/bookings/:id` | Private | Get single booking details (owner or admin) |
| `GET` | `/api/bookings` | Admin | View all bookings across all users |
| `PUT` | `/api/bookings/:id/cancel` | Private | Cancel confirmed booking & restore `availableSeats` atomically |

---

## Local Setup & Seeding

### Quick Launch on Windows (Double-Click)
Two launcher scripts are included in the project root folder:
- **`Seed-Database.bat`**: Installs backend packages if missing, creates `backend/.env` if needed, and runs `npm run seed` to populate MongoDB.
- **`Start-RailReserve.bat`**: Creates `.env` files if missing, installs any missing `node_modules`, starts the backend and frontend servers in separate windows, and opens `http://localhost:5173` in your browser.

### Prerequisites
- **Node.js** (v18+ recommended) and **npm**
- **MongoDB** (local `mongod` instance or MongoDB Atlas connection string)

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```
Update `backend/.env` with your MongoDB URI and a strong `JWT_SECRET`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/railreserve
JWT_SECRET=your_super_secret_jwt_key_change_in_production
NODE_ENV=development
```

Seed the database (Admin user, Customer user, 8 trains, and sample bookings):
```bash
npm run seed
```

Start the backend server:
```bash
npm run dev
```

### 2. Frontend Setup
Open a new terminal:
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
The React app will start on `http://localhost:5173` and communicate with the backend at `http://localhost:5000/api`.

---

## Default Seeded Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Administrator** | `admin@railreserve.com` | `Admin@123` |
| **Customer** | `customer@railreserve.com` | `Customer@123` |
