const request = require("supertest");
const mongoose = require("mongoose");
const os = require("os");
const jwt = require("jsonwebtoken");

const app = require("../app");
const User = require("../user");
const Booking = require("../booking");
const Show = require("../show");

describe("SecureMyTicket Booking API Tests", () => {

    let user;
    let token;

    const futureDate = "2099-06-15";

    // Connect to test database
    beforeAll(async () => {

        if (mongoose.connection.readyState === 0) {
            await mongoose.connect(process.env.MONGO_URI_TEST, {
                serverSelectionTimeoutMS: 10000,
                runtimeAdapters: {
                    os: os
                }
            });
        }

        if (mongoose.connection.name !== "securemyticket_test") {
            throw new Error("Wrong test database!");
        }

        console.log("Connected to test database");

    }, 15000);

    // Clear collections and create test user
    beforeEach(async () => {

        await Booking.deleteMany({});
        await Show.deleteMany({});
        await User.deleteMany({});

        user = await User.create({
            name: "Test User",
            email: "test@test.com",
            password: "hashedpassword123"
        });

        token = jwt.sign(
            {
                userId: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1h"
            }
        );

    });

    // Disconnect database
    afterAll(async () => {

        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }

    });

    // Helper: Create test show
    const createShow = async (date = futureDate) => {

        return await Show.create({
            movieId: 1,
            showDate: new Date(`${date}T00:00:00.000Z`),
            showTimes: [
                {
                    time: "06:00 PM",
                    seats: [
                        { seatNumber: "A1" },
                        { seatNumber: "A2" },
                        { seatNumber: "B1" },
                        { seatNumber: "C1" },
                        { seatNumber: "D1" },
                        { seatNumber: "E1" },
                        { seatNumber: "F1" },
                        { seatNumber: "Z1" }
                    ]
                }
            ]
        });

    };

    // Helper: Create booking request
    const bookingData = (overrides = {}) => ({
        customerName: "Test User",
        email: "test@test.com",
        movieId: 1,
        date: futureDate,
        time: "06:00 PM",
        seats: ["A1"],
        ...overrides
    });

    // Helper: Send authenticated booking request
    const createBooking = (overrides = {}) => {
        return request(app)
            .post("/api/bookings")
            .set("Authorization", `Bearer ${token}`)
            .send(bookingData(overrides));
    };

    // Test 1: Successful booking
    test("Should create a booking successfully", async () => {

        await createShow();

        const response = await createBooking();

        expect(response.statusCode).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe(
            "Booking created successfully. Payment is pending"
        );

        expect(response.body.data.bookingId).toMatch(/^SMT\d+$/);
        expect(response.body.data.bookingStatus).toBe("pending");

    });


    // Test 2: Booking without authentication
    test("Should reject booking without authentication", async () => {

        const response = await request(app)
            .post("/api/bookings")
            .send(bookingData());

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);

    });


    // Test 3: Missing required fields
    test("Should reject booking when required fields are missing", async () => {

        const response = await createBooking({
            customerName: "",
            email: "test@test.com"
        });

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe("All fields are required");

    });


    // Test 4: Empty seats
    test("Should reject booking with empty seats", async () => {

        const response = await createBooking({
            seats: []
        });

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);

    });


    // Test 5: Duplicate seats
    test("Should reject duplicate seat selection", async () => {

        await createShow();

        const response = await createBooking({
            seats: ["A1", "A1"]
        });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Duplicate seats are not allowed"
        );

    });


    // Test 6: Show not found
    test("Should return 404 when show does not exist", async () => {

        const response = await createBooking();

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe("Show not found");

    });


    // Test 7: Showtime not found
    test("Should reject booking for unavailable showtime", async () => {

        await createShow();

        const response = await createBooking({
            time: "09:00 PM"
        });

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe("Showtime not found");

    });


    // Test 8: Invalid seat
    test("Should reject invalid seat numbers", async () => {

        await createShow();

        const response = await createBooking({
            seats: ["A99"]
        });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "One or more seats are invalid"
        );

    });


    // Test 9: Already booked seat
    test("Should reject booking when seat is already booked", async () => {

        await Show.create({
            movieId: 1,
            showDate: new Date(`${futureDate}T00:00:00.000Z`),
            showTimes: [
                {
                    time: "06:00 PM",
                    seats: [
                        {
                            seatNumber: "A1",
                            status: "booked"
                        }
                    ]
                }
            ]
        });

        const response = await createBooking();

        expect(response.statusCode).toBe(409);
        expect(response.body.message).toBe(
            "Some seats are already booked"
        );

    });


    // Test 10: Seat pricing
    test("Should calculate seat prices correctly", async () => {

        await createShow();

        const response = await createBooking({
            seats: ["A1", "C1", "E1"]
        });

        expect(response.statusCode).toBe(201);

        expect(response.body.data.seatPrices).toEqual(
            expect.arrayContaining([
                { seatNumber: "A1", price: 120 },
                { seatNumber: "C1", price: 150 },
                { seatNumber: "E1", price: 180 }
            ])
        );

    });


    // Test 11: Total amount
    test("Should calculate total booking amount correctly", async () => {

        await createShow();

        const response = await createBooking({
            seats: ["A1", "C1", "E1"]
        });

        expect(response.statusCode).toBe(201);
        expect(response.body.data.totalAmount).toBe(450);

    });


    // Test 12: QR code generation
    test("Should generate a QR code for booking", async () => {

        await createShow();

        const response = await createBooking();

        expect(response.statusCode).toBe(201);
        expect(response.body.data.qrCode).toBeDefined();
        expect(response.body.data.qrCode).toMatch(/^data:image\/png;base64,/);

    });


    // Test 13: Seat reservation
    test("Should mark selected seats as booked", async () => {

        const show = await createShow();

        const response = await createBooking();

        expect(response.statusCode).toBe(201);

        const updatedShow = await Show.findById(show._id);
        const selectedTime = updatedShow.showTimes.find(
            item => item.time === "06:00 PM"
        );

        const seat = selectedTime.seats.find(
            item => item.seatNumber === "A1"
        );

        expect(seat.status).toBe("booked");

    });


    // Test 14: Invalid seat row
    test("Should reject seats with an unsupported row", async () => {

        await createShow();

        const response = await createBooking({
            seats: ["Z1"]
        });

        expect(response.statusCode).toBe(500);
        expect(response.body.message).toBe("Invalid seat row: Z");

    });


    // Test 15: Rollback seats when booking creation fails
    test("Should release reserved seats if booking creation fails", async () => {

        const show = await createShow();

        const createSpy = jest
            .spyOn(Booking, "create")
            .mockRejectedValueOnce(new Error("Booking creation failed"));

        try {

            const response = await createBooking();

            expect(response.statusCode).toBe(500);
            expect(response.body.message).toBe(
                "Booking creation failed"
            );

            const updatedShow = await Show.findById(show._id);

            const seat = updatedShow.showTimes[0].seats.find(
                item => item.seatNumber === "A1"
            );

            expect(seat.status).toBe("available");

        } finally {
            createSpy.mockRestore();
        }

    });


    // =========================================
    // GET BOOKING TESTS
    // =========================================

    // Test 16: Get all bookings
    test("Should get all bookings of logged-in user", async () => {

        await createShow();
        await createBooking();

        const response = await request(app)
            .get("/api/bookings")
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.count).toBe(1);

    });


    // Test 17: Get bookings without authentication
    test("Should reject retrieving bookings without authentication", async () => {

        const response = await request(app)
            .get("/api/bookings");

        expect(response.statusCode).toBe(401);

    });


    // Test 18: Get booking by ID
    test("Should get a booking by its booking ID", async () => {

        await createShow();

        const createResponse = await createBooking();
        const bookingId = createResponse.body.data.bookingId;

        const response = await request(app)
            .get(`/api/bookings/${bookingId}`)
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.bookingId).toBe(bookingId);

    });


    // Test 19: Booking not found
    test("Should return 404 for a non-existing booking", async () => {

        const response = await request(app)
            .get("/api/bookings/SMT999999")
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe("Booking not found");

    });


    // =========================================
    // CANCEL BOOKING TESTS
    // =========================================

    // Test 20: Successful cancellation
    test("Should cancel a booking successfully", async () => {

        const show = await createShow();

        const createResponse = await createBooking();
        const bookingId = createResponse.body.data.bookingId;

        const response = await request(app)
            .patch(`/api/bookings/${bookingId}/cancel`)
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.bookingStatus).toBe("cancelled");

        const updatedShow = await Show.findById(show._id);

        const seat = updatedShow.showTimes[0].seats.find(
            item => item.seatNumber === "A1"
        );

        expect(seat.status).toBe("available");

    });


    // Test 21: Already cancelled booking
    test("Should reject cancellation of an already cancelled booking", async () => {

        await createShow();

        const createResponse = await createBooking();
        const bookingId = createResponse.body.data.bookingId;

        await request(app)
            .patch(`/api/bookings/${bookingId}/cancel`)
            .set("Authorization", `Bearer ${token}`);

        const response = await request(app)
            .patch(`/api/bookings/${bookingId}/cancel`)
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Booking is already cancelled"
        );

    });


    // Test 22: Booking not found during cancellation
    test("Should return 404 when cancelling a non-existing booking", async () => {

        const response = await request(app)
            .patch("/api/bookings/SMT999999/cancel")
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe("Booking not found");

    });


    // Test 23: Cancellation after showtime
    test("Should reject cancellation after the show has started", async () => {

        const pastDate = "2020-01-01";

        const pastBooking = await Booking.create({
            userId: user._id,
            bookingId: "SMT_PAST_TEST",
            customerName: "Test User",
            email: "test@test.com",
            movieId: 1,
            showDate: new Date(`${pastDate}T00:00:00.000Z`),
            showTime: "06:00 PM",
            seats: ["A1"],
            seatPrices: [
                { seatNumber: "A1", price: 120 }
            ],
            totalAmount: 120,
            bookingStatus: "pending"
        });

        const response = await request(app)
            .patch(`/api/bookings/${pastBooking.bookingId}/cancel`)
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Cannot cancel a booking after the show has started"
        );

    });


    // Test 24: Cancellation without authentication
    test("Should reject cancellation without authentication", async () => {

        const response = await request(app)
            .patch("/api/bookings/SMT999999/cancel");

        expect(response.statusCode).toBe(401);

    });

});
