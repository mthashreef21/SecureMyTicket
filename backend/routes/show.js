const express = require("express");
const router = express.Router();

const Show = require("../show");
const Movie = require("../Movie");

// Generate cinema seating layout
const generateSeats = () => {
    const seats = [];

    const rows = {
        A: 8,
        B: 8,
        C: 10,
        D: 10,
        E: 12,
        F: 12
    };

    for (const [row, count] of Object.entries(rows)) {
        for (let number = 1; number <= count; number++) {
            seats.push({
                seatNumber: `${row}${number}`,
                status: "available"
            });
        }
    }

    return seats;
};


// CREATE SHOW
router.post("/", async (req, res) => {
    try {
        const { movieId, showDate, showTimes } = req.body;

        // Validate required fields
        if (
            !movieId ||
            !showDate ||
            !Array.isArray(showTimes) ||
            showTimes.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "movieId, showDate and showTimes are required"
            });
        }

        // Validate movie ID
        if (!Number.isInteger(Number(movieId)) || Number(movieId) <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid movie ID"
            });
        }

        // Check whether movie exists
        const movie = await Movie.findOne({
            movieId: Number(movieId)
        });

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found"
            });
        }

        // Generate seats for every showtime
        const formattedShowTimes = showTimes.map(time => ({
            time: time,
            seats: generateSeats()
        }));

        const show = await Show.create({
            movieId: Number(movieId),
            showDate,
            showTimes: formattedShowTimes
        });

        res.status(201).json({
            success: true,
            message: "show created successfully",
            data: show
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// GET ALL SHOWS
router.get("/", async (req, res) => {
    try {
        const shows = await Show.find();

        res.status(200).json({
            success: true,
            count: shows.length,
            data: shows
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// GET CINEMA SEATING LAYOUT
router.get("/seating-layout", (req, res) => {
    const seats = generateSeats();

    res.status(200).json({
        success: true,
        totalSeats: seats.length,
        data: seats
    });
});


// GET SEATS FOR A PARTICULAR MOVIE, DATE AND SHOWTIME
router.get("/seats", async (req, res) => {
    try {
        const { movieId, date, time } = req.query;

        if (!movieId || !date || !time) {
            return res.status(400).json({
                success: false,
                message: "movieId, date and time are required"
            });
        }

        // Validate movie ID
        if (!Number.isInteger(Number(movieId)) || Number(movieId) <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid movie ID"
            });
        }

        // Convert date into date objects
        const startDate = new Date(`${date}T00:00:00.000Z`);
        const endDate = new Date(`${date}T23:59:59.999Z`);

        // Validate date
        if (isNaN(startDate.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid date format. Use YYYY-MM-DD"
            });
        }

        const show = await Show.findOne({
            movieId: Number(movieId),
            showDate: {
                $gte: startDate,
                $lte: endDate
            }
        });

        if (!show) {
            return res.status(404).json({
                success: false,
                message: "Show not found"
            });
        }

        // Find selected showtime
        const selectedShowTime = show.showTimes.find(
            item => item.time === time
        );

        if (!selectedShowTime) {
            return res.status(404).json({
                success: false,
                message: "Showtime not found"
            });
        }

        res.status(200).json({
            success: true,
            movieId: show.movieId,
            showDate: show.showDate,
            showTime: selectedShowTime.time,
            totalSeats: selectedShowTime.seats.length,
            data: selectedShowTime.seats
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// BOOK A SEAT
router.post("/book-seat", async (req, res) => {
    try {
        const { movieId, date, time, seatNumber } = req.body;

        // Validate required fields
        if (!movieId || !date || !time || !seatNumber) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        // Validate movie ID
        if (!Number.isInteger(Number(movieId)) || Number(movieId) <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid movie ID"
            });
        }

        // Convert date into date objects
        const startDate = new Date(`${date}T00:00:00.000Z`);
        const endDate = new Date(`${date}T23:59:59.999Z`);

        // Validate date
        if (isNaN(startDate.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid Date Format"
            });
        }

        // Find the show
        const show = await Show.findOne({
            movieId: Number(movieId),
            showDate: {
                $gte: startDate,
                $lte: endDate
            }
        });

        if (!show) {
            return res.status(404).json({
                success: false,
                message: "Show not found"
            });
        }

        // Find selected showtime
        const selectedShowTime = show.showTimes.find(
            item => item.time === time
        );

        if (!selectedShowTime) {
            return res.status(404).json({
                success: false,
                message: "showtime not found"
            });
        }

        // Find selected seat
        const selectedSeat = selectedShowTime.seats.find(
            seat => seat.seatNumber === seatNumber
        );

        if (!selectedSeat) {
            return res.status(404).json({
                success: false,
                message: "Seat not found"
            });
        }

        // Check seat availability
        if (selectedSeat.status === "booked") {
            return res.status(400).json({
                success: false,
                message: "seat is already booked"
            });
        }

        // Update seat status
        selectedSeat.status = "booked";

        await show.save();

        res.status(200).json({
            success: true,
            message: `${seatNumber} booked successfully`,
            data: selectedSeat
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// GET SHOWS BY MOVIE ID
router.get("/:movieId", async (req, res) => {
    try {
        const movieId = Number(req.params.movieId);

        // Validate movie ID
        if (!Number.isInteger(movieId) || movieId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid movie ID"
            });
        }

        const shows = await Show.find({
            movieId
        });

        res.status(200).json({
            success: true,
            count: shows.length,
            data: shows
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


module.exports = router;