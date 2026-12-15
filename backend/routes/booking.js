const express = require("express");
const router = express.Router();

const Booking = require("../booking");
const Show = require("../show");
const authMiddleware = require("../middleware/authMiddleware");
const QRCode = require("qrcode");

// POST - Create a new booking

router.post("/", authMiddleware, async (req, res) => {
    let reservedSeats = false;
    let showId;
    let selectedTime;
    let seatsToRelease = [];

    try {
        const {
            customerName,
            email,
            movieId,
            date,
            time,
            seats
        } = req.body;

        const userId = req.user.userId;

        // Validate required fields
        if (
            !customerName ||
            !email ||
            !movieId ||
            !date ||
            !time ||
            !Array.isArray(seats) ||
            seats.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        // Prevent duplicate seat selection
        if (new Set(seats).size !== seats.length) {
            return res.status(400).json({
                success: false,
                message: "Duplicate seats are not allowed"
            });
        }

        // Seat prices based on row
        const seatPricesMap = {
            A: 120,
            B: 120,
            C: 150,
            D: 150,
            E: 180,
            F: 180
        };

        // Find the selected show
        const show = await Show.findOne({
            movieId: Number(movieId),
            showDate: {
                $gte: new Date(`${date}T00:00:00.000Z`),
                $lte: new Date(`${date}T23:59:59.999Z`)
            }
        });

        if (!show) {
            return res.status(404).json({
                success: false,
                message: "Show not found"
            });
        }

        // Find the selected showtime
        const selectedShowTime = show.showTimes.find(
            item => item.time === time
        );

        if (!selectedShowTime) {
            return res.status(404).json({
                success: false,
                message: "Showtime not found"
            });
        }

        // Find selected seats
        const selectedSeats = selectedShowTime.seats.filter(
            seat => seats.includes(seat.seatNumber)
        );

        // Validate seat numbers
        if (selectedSeats.length !== seats.length) {
            return res.status(400).json({
                success: false,
                message: "One or more seats are invalid"
            });
        }

        // Check seat availability
        const unavailableSeats = selectedSeats.filter(
            seat => seat.status !== "available"
        );

        if (unavailableSeats.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Some seats are already booked",
                seats: unavailableSeats.map(seat => seat.seatNumber)
            });
        }

        // Calculate individual seat prices
        const seatPrices = seats.map(seat => {
            const row = seat.charAt(0);
            const price = seatPricesMap[row];

            if (!price) {
                throw new Error(`Invalid seat row: ${row}`);
            }

            return {
                seatNumber: seat,
                price
            };
        });

        // Calculate total amount
        const totalAmount = seatPrices.reduce(
            (total, seat) => total + seat.price,
            0
        );

        // Generate booking ID
        const bookingId = `SMT${Date.now()}`;

        // Generate QR code
        const qrCode = await QRCode.toDataURL(bookingId);

        // Atomically reserve selected seats
        showId = show._id;
        selectedTime = time;
        seatsToRelease = seats;

        const updatedShow = await Show.findOneAndUpdate(
            {
                _id: show._id,
                showTimes: {
                    $elemMatch: {
                        time,
                        seats: {
                            $all: seats.map(seatNumber => ({
                                $elemMatch: {
                                    seatNumber,
                                    status: "available"
                                }
                            }))
                        }
                    }
                }
            },
            {
                $set: {
                    "showTimes.$[showTime].seats.$[seat].status": "booked"
                }
            },
            {
                arrayFilters: [
                    { "showTime.time": time },
                    {
                        "seat.seatNumber": { $in: seats },
                        "seat.status": "available"
                    }
                ],
                new: true
            }
        );

        if (!updatedShow) {
            return res.status(409).json({
                success: false,
                message: "One or more selected seats are no longer available."
            });
        }

        reservedSeats = true;

        // Create booking
        const booking = await Booking.create({
            userId,
            bookingId,
            customerName,
            email,
            movieId: Number(movieId),
            showDate: show.showDate,
            showTime: time,
            seats,
            seatPrices,
            totalAmount,
            qrCode,
            bookingStatus: "pending"
        });

        return res.status(201).json({
            success: true,
            message: "Booking created successfully. Payment is pending",
            data: booking
        });

    } catch (error) {

        // Roll back reserved seats if booking creation fails
        if (reservedSeats) {
            try {
                await Show.updateOne(
                    { _id: showId },
                    {
                        $set: {
                            "showTimes.$[showTime].seats.$[seat].status": "available"
                        }
                    },
                    {
                        arrayFilters: [
                            { "showTime.time": selectedTime },
                            {
                                "seat.seatNumber": { $in: seatsToRelease },
                                "seat.status": "booked"
                            }
                        ]
                    }
                );
            } catch (rollbackError) {
                console.error(
                    "Seat rollback failed:",
                    rollbackError.message
                );
            }
        }

        console.error("Booking error:", error.message);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// GET - All bookings of logged-in user

router.get("/", authMiddleware, async (req, res) => {
    try {
        const bookings = await Booking.find({
            userId: req.user.userId
        });

        res.status(200).json({
            success: true,
            count: bookings.length,
            data: bookings
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// GET - Booking by ID

router.get("/:id", authMiddleware, async (req, res) => {
    try {
        const booking = await Booking.findOne({
            bookingId: req.params.id,
            userId: req.user.userId
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        res.status(200).json({
            success: true,
            data: booking
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// PATCH - Cancel booking

router.patch("/:bookingId/cancel", authMiddleware, async (req, res) => {
    try {
        const { bookingId } = req.params;

        // Find booking belonging to logged-in user
        const booking = await Booking.findOne({
            bookingId,
            userId: req.user.userId
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        if (booking.bookingStatus === "cancelled") {
            return res.status(400).json({
                success: false,
                message: "Booking is already cancelled"
            });
        }

        // Convert showtime into 24-hour format
        const [time, period] = booking.showTime.split(" ");
        let [hours, minutes] = time.split(":").map(Number);

        if (period === "PM" && hours !== 12) {
            hours += 12;
        }

        if (period === "AM" && hours === 12) {
            hours = 0;
        }

        // Create actual show date and time
        const showDateTime = new Date(booking.showDate);
        showDateTime.setHours(hours, minutes, 0, 0);

        // Prevent cancellation after the actual showtime
        if (new Date() >= showDateTime) {
            return res.status(400).json({
                success: false,
                message: "Cannot cancel a booking after the show has started"
            });
        }

        // Find corresponding show
        const startDate = new Date(booking.showDate);
        startDate.setUTCHours(0, 0, 0, 0);

        const endDate = new Date(booking.showDate);
        endDate.setUTCHours(23, 59, 59, 999);

        const show = await Show.findOne({
            movieId: booking.movieId,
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

        // Find corresponding showtime
        const selectedShowTime = show.showTimes.find(
            item => item.time === booking.showTime
        );

        if (!selectedShowTime) {
            return res.status(404).json({
                success: false,
                message: "Showtime not found"
            });
        }

        // Release booked seats
        selectedShowTime.seats.forEach(seat => {
            if (booking.seats.includes(seat.seatNumber)) {
                seat.status = "available";
            }
        });

        await show.save();

        // Update booking status
        booking.bookingStatus = "cancelled";
        await booking.save();

        res.status(200).json({
            success: true,
            message: "Booking cancelled successfully",
            data: booking
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


module.exports = router;