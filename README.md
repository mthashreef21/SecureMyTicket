# 🎬 SecureMyTicket

A full-stack Movie Ticket Booking System built using the MERN stack. SecureMyTicket allows users to explore movies, select showtimes, choose seats, and manage their bookings through a responsive web application.

## 🌐 Live Demo

- **Frontend:** https://securemyticket.onrender.com
- **Backend API:** https://securemyticket-backend.onrender.com

## ✨ Features

- User Registration and Login
- JWT-based Authentication
- Browse Available Movies
- Movie Details and Posters
- Show Date and Showtime Selection
- Interactive Seat Selection
- Dynamic Seat Pricing
- Booking Management
- Booking Cancellation
- Booking QR Code Generation
- My Bookings Dashboard
- Password Reset Functionality (when implemented)

## 🛠️ Technology Stack

### Frontend
- React.js
- Vite
- Tailwind CSS
- Redux Toolkit
- Axios
- React Router
- Lucide React

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- bcryptjs

### Testing
- Jest
- Supertest
- Vitest
- React Testing Library

### Deployment
- Render
- MongoDB Atlas
- GitHub

## 📁 Project Structure

```text
SecureMyTicket/
│
├── backend/
│   ├── config/
│   ├── middleware/
│   ├── routes/
│   ├── tests/
│   ├── Public/
│   ├── server.js
│   ├── app.js
│   ├── user.js
│   ├── Movie.js
│   ├── booking.js
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── Components/
│   │   ├── Pages/
│   │   ├── Redux/
│   │   ├── Services/
│   │   └── tests/
│   ├── index.html
│   └── package.json
│
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

```bash
cd SecureMyTicket
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder.

Configure the following environment variables:

```env
PORT=3000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
NODE_ENV=development
```

Start the backend:

```bash
npm run dev
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Start the frontend:

```bash
npm run dev
```

The application will be available at the local Vite development address displayed in your terminal.

## 🗄️ Database

MongoDB Atlas is used to store application data.

Main collections:

- Users
- Movies
- Shows
- Bookings

## 🔐 Authentication and Security

- Password hashing using bcryptjs.
- JWT-based authentication.
- Protected API routes.
- Environment variables for sensitive configuration.
- Password reset using secure, expiring tokens (once implemented).

## 🧪 Testing

Backend tests:

```bash
npm test
```

Frontend tests:

```bash
npm run test:run
```

## 🚀 Deployment

The application is deployed using Render.

- Frontend: Render Static Site
- Backend: Render Web Service
- Database: MongoDB Atlas

## 👨‍💻 Author
**Muhammed Thashreef **

**SecureMyTicket**

MERN Stack Full-Stack Development Project.

---

⭐ If you find this project interesting, consider giving it a star!
