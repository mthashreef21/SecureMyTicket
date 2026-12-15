const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();

// Import routes
const movieRoutes = require("./routes/movie");
const showRoutes = require("./routes/show");
const bookingRoutes = require("./routes/booking");
const authRoutes = require("./routes/auth");

// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.use("/api/movies", movieRoutes);
app.use("/api/shows", showRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/auth", authRoutes);

// Static posters
app.use("/posters", express.static(
    path.join(__dirname, "public/posters")
));

// Root API
app.get("/", (req, res) => {
    res.status(200).json({
        message: "Welcome to SecureMyTicket",
        status: "Server running successfully"
    });
});

module.exports = app;
