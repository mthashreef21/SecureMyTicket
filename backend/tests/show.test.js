const request = require("supertest");
const mongoose = require("mongoose");
const os = require("os");

const app = require("../app");
const Show = require("../show");
const Movie = require("../Movie");

describe("SecureMyTicket Show API Tests", () => {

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

    beforeEach(async () => {
        await Show.deleteMany({});
        await Movie.deleteMany({});
    });

    afterAll(async () => {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    });

    // Test 1: Get all shows
test("Should get all shows", async () => {

    const response = await request(app)
        .get("/api/shows");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(0);
    expect(response.body.data).toEqual([]);
});

// Test 2: Get seating layout
test("Should return 60 seats in seating layout", async () => {

    const response = await request(app)
        .get("/api/shows/seating-layout");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.totalSeats).toBe(60);
    expect(response.body.data).toHaveLength(60);
});


// Test 3: Create show successfully
test("Should create a show for an existing movie", async () => {

    await Movie.create({
        movieId: 1,
        title: "Test Movie"
    });

    const response = await request(app)
        .post("/api/shows")
        .send({
            movieId: 1,
            showDate: "2026-12-20",
            showTimes: ["10:00 AM", "2:00 PM", "6:00 PM"]
        });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.movieId).toBe(1);
    expect(response.body.data.showTimes).toHaveLength(3);
});

// Test 4: Create show for a non-existing movie
test("Should not create a show if movie does not exist", async () => {

    const response = await request(app)
        .post("/api/shows")
        .send({
            movieId: 999,
            showDate: "2026-12-20",
            showTimes: ["10:00 AM", "2:00 PM"]
        });

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Movie not found");
});

// Test 5: Get shows by movie ID
test("Should get shows by movie ID", async () => {

    await Movie.create({
        movieId: 1,
        title: "Test Movie"
    });

    await Show.create({
        movieId: 1,
        showDate: new Date("2026-12-20"),
        showTimes: [
            {
                time: "10:00 AM",
                seats: []
            },
            {
                time: "2:00 PM",
                seats: []
            }
        ]
    });

    const response = await request(app)
        .get("/api/shows/1");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(1);
    expect(response.body.data[0].movieId).toBe(1);
});

// Test 6: Get seats for a particular movie, date and time
test("Should get seats for a particular movie and showtime", async () => {

    await Movie.create({
        movieId: 1,
        title: "Test Movie"
    });

    await Show.create({
        movieId: 1,
        showDate: new Date("2026-12-20"),
        showTimes: [
            {
                time: "10:00 AM",
                seats: [
                    { seatNumber: "A1", status: "available" },
                    { seatNumber: "A2", status: "available" }
                ]
            }
        ]
    });

    const response = await request(app)
        .get("/api/shows/seats")
        .query({
            movieId: 1,
            date: "2026-12-20",
            time: "10:00 AM"
        });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.movieId).toBe(1);
    expect(response.body.showTime).toBe("10:00 AM");
    expect(response.body.totalSeats).toBe(2);
    expect(response.body.data).toHaveLength(2);
});


// Test 7: Missing query parameters
test("Should reject seat requests with missing query parameters", async () => {

    const response = await request(app)
        .get("/api/shows/seats")
        .query({
            movieId: 1,
            date: "2026-12-20"
        });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
        "movieId, date and time are required"
    );
});


// Test 8: Invalid date format
test("Should reject an invalid date format", async () => {

    const response = await request(app)
        .get("/api/shows/seats")
        .query({
            movieId: 1,
            date: "invalid-date",
            time: "10:00 AM"
        });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
        "Invalid date format. Use YYYY-MM-DD"
    );
});

// Test 9: Show not found
test("Should return 404 when show does not exist", async () => {

    const response = await request(app)
        .get("/api/shows/seats")
        .query({
            movieId: 999,
            date: "2026-12-20",
            time: "10:00 AM"
        });

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Show not found");
});


// Test 10: Showtime not found
test("Should return 404 when showtime does not exist", async () => {

    await Show.create({
        movieId: 1,
        showDate: new Date("2026-12-20"),
        showTimes: [
            {
                time: "10:00 AM",
                seats: [
                    { seatNumber: "A1", status: "available" }
                ]
            }
        ]
    });

    const response = await request(app)
        .get("/api/shows/seats")
        .query({
            movieId: 1,
            date: "2026-12-20",
            time: "6:00 PM"
        });

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Showtime not found");
});


// Test 11: Book an available seat
test("Should book an available seat successfully", async () => {

    await Show.create({
        movieId: 1,
        showDate: new Date("2026-12-20"),
        showTimes: [
            {
                time: "10:00 AM",
                seats: [
                    { seatNumber: "A1", status: "available" },
                    { seatNumber: "A2", status: "available" }
                ]
            }
        ]
    });

    const response = await request(app)
        .post("/api/shows/book-seat")
        .send({
            movieId: 1,
            date: "2026-12-20",
            time: "10:00 AM",
            seatNumber: "A1"
        });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("A1 booked successfully");
    expect(response.body.data.status).toBe("booked");
});

// Test 12: Prevent double booking
test("Should not allow booking an already-booked seat", async () => {

    await Show.create({
        movieId: 1,
        showDate: new Date("2026-12-20"),
        showTimes: [
            {
                time: "10:00 AM",
                seats: [
                    { seatNumber: "A1", status: "booked" }
                ]
            }
        ]
    });   

    const response = await request(app)
        .post("/api/shows/book-seat")
        .send({
            movieId: 1,
            date: "2026-12-20",
            time: "10:00 AM",
            seatNumber: "A1"
        });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("seat is already booked");
});


// Test 13: Seat not found
test("Should return 404 when seat does not exist", async () => {

    await Show.create({
        movieId: 1,
        showDate: new Date("2026-12-20"),
        showTimes: [
            {
                time: "10:00 AM",
                seats: [
                    { seatNumber: "A1", status: "available" }
                ]
            }
        ]
    });

    const response = await request(app)
        .post("/api/shows/book-seat")
        .send({
            movieId: 1,
            date: "2026-12-20",
            time: "10:00 AM",
            seatNumber: "Z99"
        });

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Seat not found");
});


// Test 14: Missing booking fields
test("Should reject booking when required fields are missing", async () => {

    const response = await request(app)
        .post("/api/shows/book-seat")
        .send({
            movieId: 1,
            date: "2026-12-20",
            time: "10:00 AM"
        });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("All fields are required");
});

// Test 15: Invalid date during seat booking
test("Should reject invalid date format when booking a seat", async () => {

    const response = await request(app)
        .post("/api/shows/book-seat")
        .send({
            movieId: 1,
            date: "invalid-date",
            time: "10:00 AM",
            seatNumber: "A1"
        });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Invalid Date Format");
});


// Test 16: Show not found during booking
test("Should return 404 when booking a seat for a non-existing show", async () => {

    const response = await request(app)
        .post("/api/shows/book-seat")
        .send({
            movieId: 999,
            date: "2026-12-20",
            time: "10:00 AM",
            seatNumber: "A1"
        });

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Show not found");
});


// Test 17: Showtime not found during booking
test("Should return 404 when booking with a non-existing showtime", async () => {

    await Show.create({
        movieId: 1,
        showDate: new Date("2026-12-20"),
        showTimes: [
            {
                time: "10:00 AM",
                seats: [
                    { seatNumber: "A1", status: "available" }
                ]
            }
        ]
    });

    const response = await request(app)
        .post("/api/shows/book-seat")
        .send({
            movieId: 1,
            date: "2026-12-20",
            time: "6:00 PM",
            seatNumber: "A1"
        });

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("showtime not found");
});


// Test 18: Seat not found during booking
test("Should return 404 when booking a non-existing seat", async () => {

    await Show.create({
        movieId: 1,
        showDate: new Date("2026-12-20"),
        showTimes: [
            {
                time: "10:00 AM",
                seats: [
                    { seatNumber: "A1", status: "available" }
                ]
            }
        ]
    });

    const response = await request(app)
        .post("/api/shows/book-seat")
        .send({
            movieId: 1,
            date: "2026-12-20",
            time: "10:00 AM",
            seatNumber: "Z99"
        });

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Seat not found");
});


// Test 19: Verify booked seat is saved in MongoDB
test("Should save booked seat status in database", async () => {

    const show = await Show.create({
        movieId: 1,
        showDate: new Date("2026-12-20"),
        showTimes: [
            {
                time: "10:00 AM",
                seats: [
                    { seatNumber: "A1", status: "available" },
                    { seatNumber: "A2", status: "available" }
                ]
            }
        ]
    });

    await request(app)
        .post("/api/shows/book-seat")
        .send({
            movieId: 1,
            date: "2026-12-20",
            time: "10:00 AM",
            seatNumber: "A1"
        });

    // Fetch updated show from MongoDB
    const updatedShow = await Show.findById(show._id);

    const bookedSeat = updatedShow.showTimes[0].seats.find(
        seat => seat.seatNumber === "A1"
    );

    expect(bookedSeat.status).toBe("booked");
});

// Test 20: No shows available for movie
test("Should return empty array when movie has no shows", async () => {

    const response = await request(app)
        .get("/api/shows/999");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(0);
    expect(response.body.data).toEqual([]);
});

// Test 21: Get multiple shows
test("Should return multiple shows", async () => {

    await Show.create([
        {
            movieId: 1,
            showDate: new Date("2026-12-20"),
            showTimes: [
                { time: "10:00 AM", seats: [] }
            ]
        },
        {
            movieId: 2,
            showDate: new Date("2026-12-21"),
            showTimes: [
                { time: "2:00 PM", seats: [] }
            ]
        }
    ]);

    const response = await request(app)
        .get("/api/shows");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(2);
    expect(response.body.data).toHaveLength(2);
});

// Test 22: Booking one seat should not affect other seats
test("Should keep other seats available after booking one seat", async () => {

    await Show.create({
        movieId: 1,
        showDate: new Date("2026-12-20"),
        showTimes: [
            {
                time: "10:00 AM",
                seats: [
                    { seatNumber: "A1", status: "available" },
                    { seatNumber: "A2", status: "available" }
                ]
            }
        ]
    });

    const response = await request(app)
        .post("/api/shows/book-seat")
        .send({
            movieId: 1,
            date: "2026-12-20",
            time: "10:00 AM",
            seatNumber: "A1"
        });

    expect(response.statusCode).toBe(200);

    const show = await Show.findOne({ movieId: 1 });

    const seats = show.showTimes[0].seats;

    expect(seats[0].status).toBe("booked");
    expect(seats[1].status).toBe("available");
});

// Test 23: Every showtime should have 60 seats
test("Should generate 60 seats for every showtime", async () => {

    await Movie.create({
        movieId: 1,
        title: "Test Movie"
    });

    const response = await request(app)
        .post("/api/shows")
        .send({
            movieId: 1,
            showDate: "2026-12-20",
            showTimes: ["10:00 AM", "2:00 PM", "6:00 PM"]
        });

    expect(response.statusCode).toBe(201);

    const showTimes = response.body.data.showTimes;

    expect(showTimes).toHaveLength(3);

    showTimes.forEach(showTime => {
        expect(showTime.seats).toHaveLength(60);
    });
});

// Test 24: Showtimes should have independent seating layouts
test("Should keep seats independent across showtimes", async () => {

    await Show.create({
        movieId: 1,
        showDate: new Date("2026-12-20"),
        showTimes: [
            {
                time: "10:00 AM",
                seats: [
                    { seatNumber: "A1", status: "available" }
                ]
            },
            {
                time: "2:00 PM",
                seats: [
                    { seatNumber: "A1", status: "available" }
                ]
            }
        ]
    });

    const response = await request(app)
        .post("/api/shows/book-seat")
        .send({
            movieId: 1,
            date: "2026-12-20",
            time: "10:00 AM",
            seatNumber: "A1"
        });

    expect(response.statusCode).toBe(200);

    const show = await Show.findOne({ movieId: 1 });

    expect(show.showTimes[0].seats[0].status).toBe("booked");
    expect(show.showTimes[1].seats[0].status).toBe("available");
});


// Test 25: Invalid movie ID
// Test 25: Invalid movie ID
test("Should reject an invalid movie ID", async () => {

    const response = await request(app)
        .get("/api/shows/abc");

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Invalid movie ID");
});

// Test 26: Each showtime should have independent seats
test("Should maintain separate seats for each showtime", async () => {

    await Movie.create({
        movieId: 1,
        title: "Test Movie"
    });

    const response = await request(app)
        .post("/api/shows")
        .send({
            movieId: 1,
            showDate: "2026-12-20",
            showTimes: ["10:00 AM", "2:00 PM"]
        });

    expect(response.statusCode).toBe(201);

    const showTimes = response.body.data.showTimes;

    expect(showTimes[0].seats).toHaveLength(60);
    expect(showTimes[1].seats).toHaveLength(60);

    expect(showTimes[0].seats).not.toBe(showTimes[1].seats);
});

// Test 27: Verify correct movie ID
test("Should return shows belonging to the requested movie ID", async () => {

    await Show.create([
        {
            movieId: 1,
            showDate: new Date("2026-12-20"),
            showTimes: [{ time: "10:00 AM", seats: [] }]
        },
        {
            movieId: 2,
            showDate: new Date("2026-12-20"),
            showTimes: [{ time: "2:00 PM", seats: [] }]
        }
    ]);

    const response = await request(app)
        .get("/api/shows/1");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(1);
    expect(response.body.data[0].movieId).toBe(1);
});

// Test 28: Handle database error while fetching all shows
test("Should return 500 when fetching all shows fails", async () => {

    jest.spyOn(Show, "find").mockRejectedValueOnce(
        new Error("Database error")
    );

    const response = await request(app)
        .get("/api/shows");

    expect(response.statusCode).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Database error");
});


// Test 29: Handle database error while fetching seats
test("Should return 500 when fetching seats fails", async () => {

    jest.spyOn(Show, "findOne").mockRejectedValueOnce(
        new Error("Database error")
    );

    const response = await request(app)
        .get("/api/shows/seats")
        .query({
            movieId: 1,
            date: "2026-12-20",
            time: "10:00 AM"
        });

    expect(response.statusCode).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Database error");
});

test("Should return 500 when fetching seats fails", async () => {

    jest.spyOn(Show, "findOne").mockRejectedValueOnce(
        new Error("Database error")
    );

    const response = await request(app)
        .get("/api/shows/seats")
        .query({
            movieId: 1,
            date: "2026-12-20",
            time: "10:00 AM"
        });

    expect(response.statusCode).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Database error");
});


test("Should return 500 when booking fails due to database error", async () => {

    jest.spyOn(Show, "findOne").mockRejectedValueOnce(
        new Error("Database error")
    );

    const response = await request(app)
        .post("/api/shows/book-seat")
        .send({
            movieId: 1,
            date: "2026-12-20",
            time: "10:00 AM",
            seatNumber: "A1"
        });

    expect(response.statusCode).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Database error");
});

test("Should return 500 when fetching shows by movie ID fails", async () => {

    jest.spyOn(Show, "find").mockRejectedValueOnce(
        new Error("Database error")
    );

    const response = await request(app)
        .get("/api/shows/1");

    expect(response.statusCode).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Database error");
});

test("Should return 500 when creating a show fails", async () => {

    await Movie.create({
        movieId: 1,
        title: "Test Movie"
    });

    jest.spyOn(Show, "create").mockRejectedValueOnce(
        new Error("Database error")
    );

    const response = await request(app)
        .post("/api/shows")
        .send({
            movieId: 1,
            showDate: "2026-12-20",
            showTimes: ["10:00 AM"]
        });

    expect(response.statusCode).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Database error");
});


test("Should reject show creation when required fields are missing", async () => {

    const response = await request(app)
        .post("/api/shows")
        .send({
            movieId: 1
        });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
        "movieId, showDate and showTimes are required"
    );
});


// 34 – Reject invalid movie ID when fetching seats
test("Should reject invalid movie ID when fetching seats", async () => {

    const response = await request(app)
        .get("/api/shows/seats")
        .query({
            movieId: "abc",
            date: "2026-12-20",
            time: "10:00 AM"
        });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Invalid movie ID");
});

// Test 35: Invalid movie ID when booking
test("Should reject invalid movie ID when booking a seat", async () => {

    const response = await request(app)
        .post("/api/shows/book-seat")
        .send({
            movieId: "abc",
            date: "2026-12-20",
            time: "10:00 AM",
            seatNumber: "A1"
        });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Invalid movie ID");
});

});