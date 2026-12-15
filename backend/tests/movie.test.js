const request = require("supertest");
const mongoose = require("mongoose");
const os = require("os");

const app = require("../app");
const Movie = require("../Movie");
const User = require("../user");
const bcrypt = require("bcryptjs");

describe("SecureMyTicket Movie API Tests", () => {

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
        await Movie.deleteMany({});
        await User.deleteMany({});
    });

    afterAll(async () => {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    });

    // Test 1: Get all movies
    test("Should return all movies", async () => {

        await Movie.create([
            {
                movieId: 1,
                title: "King 2026"
            },
            {
                movieId: 2,
                title: "Mayan 2026"
            }
        ]);

        const response = await request(app)
            .get("/api/movies");

        expect(response.statusCode).toBe(200);
        expect(response.body.count).toBe(2);
        expect(response.body.data).toHaveLength(2);
    });

    // Test 2: Get movie by ID
test("Should return a movie by ID", async () => {

    await Movie.create({
        movieId: 1,
        title: "King 2026"
    });

    const response = await request(app)
        .get("/api/movies/1");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.title).toBe("King 2026");
    expect(response.body.data.movieId).toBe(1);

    });

    // Test 3: Movie not found
    test("Should return 404 if movie does not exist", async () => {

    const response = await request(app)
        .get("/api/movies/999");

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Movie not found");

    });


    // Test 4: Search movie by title
    test("Should search movies by title", async () => {

    await Movie.create([
        {
            movieId: 1,
            title: "King 2026"
        },
        {
            movieId: 2,
            title: "Mayan 2026"
        },
        {
            movieId: 3,
            title: "Avengers Doomsday"
        }
    ]);

    const response = await request(app)
        .get("/api/movies/search/king");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(1);
    expect(response.body.data[0].title).toBe("King 2026");

    });

    // Test 5: Add movie without token
test("Should reject adding a movie without authentication", async () => {

    const response = await request(app)
        .post("/api/movies")
        .send({
            movieId: 4,
            title: "Avengers Doomsday"
        });

    expect(response.statusCode).toBe(401);
    expect(response.body.success).toBe(false);

});

// Test 6: Admin can add a movie
test("Should allow admin to add a movie", async () => {

    // Create admin user
    const hashedPassword = await bcrypt.hash("admin123", 10);

    await User.create({
        name: "Admin",
        email: "admin@test.com",
        password: hashedPassword,
        role: "admin"
    });

    // Login as admin
    const loginResponse = await request(app)
        .post("/api/auth/login")
        .send({
            email: "admin@test.com",
            password: "admin123"
        });

    const token = loginResponse.body.token;

    expect(loginResponse.statusCode).toBe(200);
    expect(token).toBeDefined();

    // Add movie using admin token
    const response = await request(app)
        .post("/api/movies")
        .set("Authorization", `Bearer ${token}`)
        .send({
            movieId: 10,
            title: "Avengers Doomsday",
            genre: "Action"
        });

    expect(response.statusCode).toBe(201);
    expect(response.body.message).toBe("Movie added successfully");
    expect(response.body.data.title).toBe("Avengers Doomsday");

});

// Test 7: Normal user cannot add a movie
test("Should reject movie creation by a normal user", async () => {

    // Create normal user
    const hashedPassword = await bcrypt.hash("user123", 10);

    await User.create({
        name: "Test User",
        email: "user@test.com",
        password: hashedPassword,
        role: "user"
    });

    // Login as normal user
    const loginResponse = await request(app)
        .post("/api/auth/login")
        .send({
            email: "user@test.com",
            password: "user123"
        });

    const token = loginResponse.body.token;

    expect(loginResponse.statusCode).toBe(200);
    expect(token).toBeDefined();

    // Try adding a movie
    const response = await request(app)
        .post("/api/movies")
        .set("Authorization", `Bearer ${token}`)
        .send({
            movieId: 11,
            title: "Test Movie"
        });

    expect(response.statusCode).toBe(403);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Access denied. Admin only.");

});
// Test 8: Update movie
test("Should update a movie successfully", async () => {

    const token = await getAdminToken();

    const movie = await Movie.create({
        movieId: 1,
        title: "King 2026"
    });

    const response = await request(app)
        .put(`/api/movies/${movie._id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({
            movieId: 100
        });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.movieId).toBe(100);

});

// Test 9: Delete movie
// Test 9: Delete movie
test("Should delete a movie successfully", async () => {

    const token = await getAdminToken();

    const movie = await Movie.create({
        movieId: 20,
        title: "Movie to Delete"
    });

    const response = await request(app)
        .delete(`/api/movies/${movie._id}`)
        .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Movie deleted successfully");

    const deletedMovie = await Movie.findById(movie._id);

    expect(deletedMovie).toBeNull();

});

// Test 10: Delete non-existing movie
// Test 10: Delete non-existing movie
test("Should return 404 when deleting a non-existing movie", async () => {

    const token = await getAdminToken();

    const fakeId = new mongoose.Types.ObjectId();

    const response = await request(app)
        .delete(`/api/movies/${fakeId}`)
        .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("Movie not found");

});

// Test 11: Update non-existing movie
// Test 11: Update non-existing movie
test("Should return 404 when updating a non-existing movie", async () => {

    const token = await getAdminToken();

    const fakeId = new mongoose.Types.ObjectId();

    const response = await request(app)
        .put(`/api/movies/${fakeId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({
            movieId: 50
        });

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Movie not found");

});

// Test 12: Update movie without token
test("Should not update movie without token", async () => {
    const movie = await Movie.create({
        movieId: 1,
        title: "Test Movie"
    });

    const response = await request(app)
        .put(`/api/movies/${movie._id}`)
        .send({
            movieId: 2
        });

    expect(response.statusCode).toBe(401);
});

// Test 13: Normal user cannot update movie
test("Should not allow normal user to update movie", async () => {
    const movie = await Movie.create({
        movieId: 1,
        title: "Test Movie"
    });

    const user = await User.create({
        name: "Normal User",
        email: "user@test.com",
        password: await bcrypt.hash("user123", 10),
        role: "user"
    });

    const jwt = require("jsonwebtoken");

    const token = jwt.sign(
        { userId: user._id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
    );

    const response = await request(app)
        .put(`/api/movies/${movie._id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ movieId: 2 });

    expect(response.statusCode).toBe(403);
});

// Test 14: Delete movie without token
test("Should not delete movie without token", async () => {
    const movie = await Movie.create({
        movieId: 1,
        title: "Test Movie"
    });

    const response = await request(app)
        .delete(`/api/movies/${movie._id}`);

    expect(response.statusCode).toBe(401);
});

// Test 14: Should reject unauthenticated movie deletion
test("Should reject movie deletion without authentication", async () => {

    const movie = await Movie.create({
        movieId: 1,
        title: "Test Movie"
    });

    const response = await request(app)
        .delete(`/api/movies/${movie._id}`);

    expect(response.statusCode).toBe(401);
});

// Test 15: Normal user cannot delete movie
test("Should not allow normal user to delete movie", async () => {
    const movie = await Movie.create({
        movieId: 1,
        title: "Test Movie"
    });

    const user = await User.create({
        name: "Normal User",
        email: "user@test.com",
        password: await bcrypt.hash("user123", 10),
        role: "user"
    });

    const jwt = require("jsonwebtoken");

    const token = jwt.sign(
        { userId: user._id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
    );

    const response = await request(app)
        .delete(`/api/movies/${movie._id}`)
        .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(403);
});

// Test 16: Add movie with invalid token
test("Should reject invalid JWT token", async () => {
    const response = await request(app)
        .post("/api/movies")
        .set("Authorization", "Bearer invalidtoken123")
        .send({
            movieId: 6,
            title: "Test Movie"
        });

    expect(response.statusCode).toBe(401);
});

// Test 17: Update movie with invalid token
test("Should reject invalid token when updating movie", async () => {
    const movie = await Movie.create({
        movieId: 1,
        title: "Test Movie"
    });

    const response = await request(app)
        .put(`/api/movies/${movie._id}`)
        .set("Authorization", "Bearer invalidtoken123")
        .send({
            movieId: 2
        });

    expect(response.statusCode).toBe(401);
});

// Test 18: Delete movie with invalid token
test("Should reject invalid token when deleting movie", async () => {
    const movie = await Movie.create({
        movieId: 1,
        title: "Test Movie"
    });

    const response = await request(app)
        .delete(`/api/movies/${movie._id}`)
        .set("Authorization", "Bearer invalidtoken123");

    expect(response.statusCode).toBe(401);
});

// Test 19: Prevent duplicate movie IDs
test("Should reject a movie with an existing movieId", async () => {

    const token = await getAdminToken();

    await Movie.create({
        movieId: 1,
        title: "King 2026"
    });

    const response = await request(app)
        .post("/api/movies")
        .set("Authorization", `Bearer ${token}`)
        .send({
            movieId: 1,
            title: "Duplicate Movie"
        });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
});

// Test 20: Reject movie creation without title
test("Should reject movie creation when title is missing", async () => {

    const token = await getAdminToken();

    const response = await request(app)
        .post("/api/movies")
        .set("Authorization", `Bearer ${token}`)
        .send({
            movieId: 21
        });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
});



// Helper: Generate admin token
async function getAdminToken() {

    const hashedPassword = await bcrypt.hash("admin123", 10);

    await User.create({
        name: "Admin",
        email: "admin@test.com",
        password: hashedPassword,
        role: "admin"
    });

    const loginResponse = await request(app)
        .post("/api/auth/login")
        .send({
            email: "admin@test.com",
            password: "admin123"
        });

    return loginResponse.body.token;
}


});