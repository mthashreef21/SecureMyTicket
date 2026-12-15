const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);


const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express()
const connectDB = require("./config/db");
const path = require("path");

// importing movie routing methods 
const movieRoutes = require("./routes/movie");

// importing show's routes
const showRoutes = require("./routes/show");

// booking routes
const bookingRoutes = require("./routes/booking");

// authentication route
const authRoutes = require("./routes/auth");

// middleware
app.use(cors());
app.use(express.json())
app.use("/api/movies", movieRoutes);
app.use("/api/shows", showRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/auth", authRoutes);
app.use("/posters", express.static(path.join(__dirname, "Public/posters")));

// Test APi
app.get("/", (req,res)=>{
    res.status(200).json({
        message: "Welcome to SecureMyTicket",
        status: "Server running successfully"
    });
});

// // server
// const PORT = process.env.PORT || 3000;

// app.listen(PORT, () => {
//     console.log(`Server running on port ${PORT}`)
// });

// database base connection

const startServer = async () =>{
    await connectDB();

    const PORT = process.env.PORT || 3000;

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
};


startServer();