const request = require("supertest");
const mongoose = require("mongoose");
const os = require("os");

const app = require("../app");
const User = require("../user");

describe("SecureMyTicket Authentication Tests", () => {

    // Connect to test database
    beforeAll(async () => {
        await mongoose.connect(process.env.MONGO_URI_TEST, {
            serverSelectionTimeoutMS: 10000,
            runtimeAdapters: {
                os: os
            }
        });

        if (mongoose.connection.name !== "securemyticket_test") {
            throw new Error("Wrong test database!");
        }

        console.log("Connected to test database");
    }, 15000);

    // Clear users before every test
    beforeEach(async () => {
        await User.deleteMany({});
    });

    // Disconnect after testing
    afterAll(async () => {
        await mongoose.disconnect();
    });

    // TEST 1: Successful registration
    test("Should register a new user successfully", async () => {

        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: "test@example.com",
                password: "Test@123"
            });

        expect(response.statusCode).toBe(201);

        expect(response.body.success).toBe(true);

        expect(response.body.message).toBe(
            "User registered successfully"
        );

        expect(response.body.data.name).toBe("Test User");

        expect(response.body.data.email).toBe(
            "test@example.com"
        );

        // Verify user exists in database
        const user = await User.findOne({
            email: "test@example.com"
        });

        expect(user).not.toBeNull();

    });

    // TEST 2: Duplicate email registration
test("Should reject registration with an existing email", async () => {

    // First registration
    await request(app)
        .post("/api/auth/register")
        .send({
            name: "Test User",
            email: "test@example.com",
            password: "Test@123"
        });

    // Attempt duplicate registration
    const response = await request(app)
        .post("/api/auth/register")
        .send({
            name: "Another User",
            email: "test@example.com",
            password: "Another@123"
        });

    expect(response.statusCode).toBe(409);

    expect(response.body.success).toBe(false);

    expect(response.body.message).toBe(
        "Email already registered"
    );

    });

    // TEST 3: Registration with missing fields
test("Should reject registration when required fields are missing", async () => {

    const response = await request(app)
        .post("/api/auth/register")
        .send({
            name: "Test User",
            email: ""
        });

    expect(response.statusCode).toBe(400);

    expect(response.body.success).toBe(false);

    expect(response.body.message).toBe(
        "All fields are required"
    );

    });

    // TEST 4: Successful login
test("Should login user with correct credentials", async () => {

    // Register user first
    await request(app)
        .post("/api/auth/register")
        .send({
            name: "Test User",
            email: "test@example.com",
            password: "Test@123"
        });

    // Login with registered credentials
    const response = await request(app)
        .post("/api/auth/login")
        .send({
            email: "test@example.com",
            password: "Test@123"
        });

    expect(response.statusCode).toBe(200);

    expect(response.body.success).toBe(true);

    expect(response.body.message).toBe("Login Successful");

    expect(response.body.token).toBeDefined();

    expect(response.body.data.email).toBe("test@example.com");

    });

    // TEST 5: Login with incorrect password
test("Should reject login with incorrect password", async () => {

    // Register user
    await request(app)
        .post("/api/auth/register")
        .send({
            name: "Test User",
            email: "test@example.com",
            password: "Test@123"
        });

    // Attempt login with incorrect password
    const response = await request(app)
        .post("/api/auth/login")
        .send({
            email: "test@example.com",
            password: "Wrong@123"
        });

    expect(response.statusCode).toBe(401);

    expect(response.body.success).toBe(false);

    expect(response.body.message).toBe(
        "Invalid email or password"
    );

    });

    // TEST 6: Login with missing credentials
test("Should reject login when email or password is missing", async () => {

    const response = await request(app)
        .post("/api/auth/login")
        .send({
            email: "test@example.com",
            password: ""
        });

    expect(response.statusCode).toBe(400);

    expect(response.body.success).toBe(false);

    expect(response.body.message).toBe(
        "Email and Password are required"
    );

    });

    // TEST 7: Access profile without token
test("Should reject profile access without authentication token", async () => {

    const response = await request(app)
        .get("/api/auth/profile");

    expect(response.statusCode).toBe(401);

    expect(response.body.success).toBe(false);

    expect(response.body.message).toBe(
        "Access denied. No token provided"
    );

    });

    // TEST 8: Access profile with valid token
test("Should allow profile access with a valid JWT token", async () => {

    // Register user
    await request(app)
        .post("/api/auth/register")
        .send({
            name: "Test User",
            email: "test@example.com",
            password: "Test@123"
        });

    // Login user
    const loginResponse = await request(app)
        .post("/api/auth/login")
        .send({
            email: "test@example.com",
            password: "Test@123"
        });

    const token = loginResponse.body.token;

    // Access protected profile
    const response = await request(app)
        .get("/api/auth/profile")
        .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(200);

    expect(response.body.success).toBe(true);

    expect(response.body.data.name).toBe("Test User");

    expect(response.body.data.email).toBe("test@example.com");

    // Verify password is not exposed
    expect(response.body.data.password).toBeUndefined();

    });

    // TEST 9: Access profile with invalid token
test("Should reject profile access with an invalid JWT token", async () => {

    const response = await request(app)
        .get("/api/auth/profile")
        .set("Authorization", "Bearer invalid.token.123");

    expect(response.statusCode).toBe(401);

    expect(response.body.success).toBe(false);

    expect(response.body.message).toBe(
        "Invalid or expired token"
    );

    });

    // TEST 10: Login with non-existing email
test("Should reject login when user does not exist", async () => {

    const response = await request(app)
        .post("/api/auth/login")
        .send({
            email: "unknown@example.com",
            password: "Test@123"
        });

    expect(response.statusCode).toBe(404);

    expect(response.body.success).toBe(false);

    expect(response.body.message).toBe(
        "User not found"
    );

    });


    // TEST 11: Access profile with expired token
test("Should reject profile access with an expired JWT token", async () => {

    const jwt = require("jsonwebtoken");

    const expiredToken = jwt.sign(
        {
            userId: new mongoose.Types.ObjectId(),
            role: "user"
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "-1s"
        }
    );

    const response = await request(app)
        .get("/api/auth/profile")
        .set("Authorization", `Bearer ${expiredToken}`);

    expect(response.statusCode).toBe(401);

    expect(response.body.success).toBe(false);

    expect(response.body.message).toBe(
        "Invalid or expired token"
    );

    });


    const request = require("supertest");
const mongoose = require("mongoose");
const os = require("os");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = require("../app");
const User = require("../user");

describe("SecureMyTicket Authentication API Tests", () => {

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
        await User.deleteMany({});
    });


    afterAll(async () => {

        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }

    });


    // =========================================
    // REGISTRATION TESTS
    // =========================================

    // Test 1: Register new user
    test("Should register a new user successfully", async () => {

        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: "test@test.com",
                password: "test123"
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe("User registered successfully");
        expect(response.body.data.email).toBe("test@test.com");
        expect(response.body.data.role).toBe("user");

    });


    // Test 2: Register without name
    test("Should reject registration without name", async () => {

        const response = await request(app)
            .post("/api/auth/register")
            .send({
                email: "test@test.com",
                password: "test123"
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);

    });


    // Test 3: Register without email
    test("Should reject registration without email", async () => {

        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                password: "test123"
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);

    });


    // Test 4: Register without password
    test("Should reject registration without password", async () => {

        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: "test@test.com"
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);

    });


    // Test 5: Duplicate email
    test("Should reject duplicate email registration", async () => {

        await User.create({
            name: "Existing User",
            email: "test@test.com",
            password: await bcrypt.hash("test123", 10)
        });

        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "New User",
                email: "test@test.com",
                password: "new123"
            });

        expect(response.statusCode).toBe(409);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe("Email already registered");

    });


    // Test 6: Password hashing
    test("Should store hashed password instead of plain password", async () => {

        await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: "test@test.com",
                password: "test123"
            });

        const user = await User.findOne({
            email: "test@test.com"
        });

        expect(user.password).not.toBe("test123");

        const isMatch = await bcrypt.compare(
            "test123",
            user.password
        );

        expect(isMatch).toBe(true);

    });


    // =========================================
    // LOGIN TESTS
    // =========================================

    // Test 7: Successful login
    test("Should login successfully with correct credentials", async () => {

        await User.create({
            name: "Test User",
            email: "test@test.com",
            password: await bcrypt.hash("test123", 10)
        });

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "test@test.com",
                password: "test123"
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.token).toBeDefined();
        expect(response.body.data.email).toBe("test@test.com");

    });


    // Test 8: Login without email
    test("Should reject login without email", async () => {

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                password: "test123"
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);

    });


    // Test 9: Login without password
    test("Should reject login without password", async () => {

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "test@test.com"
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);

    });


    // Test 10: Login with unregistered email
    test("Should reject login for unregistered email", async () => {

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "unknown@test.com",
                password: "test123"
            });

        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe("User not found");

    });


    // Test 11: Login with incorrect password
    test("Should reject login with incorrect password", async () => {

        await User.create({
            name: "Test User",
            email: "test@test.com",
            password: await bcrypt.hash("test123", 10)
        });

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "test@test.com",
                password: "wrong123"
            });

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe("Invalid email or password");

    });


    // Test 12: JWT token validation
    test("Should generate a valid JWT token after login", async () => {

        await User.create({
            name: "Test User",
            email: "test@test.com",
            password: await bcrypt.hash("test123", 10)
        });

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "test@test.com",
                password: "test123"
            });

        const decoded = jwt.verify(
            response.body.token,
            process.env.JWT_SECRET
        );

        expect(response.statusCode).toBe(200);
        expect(decoded.userId).toBeDefined();
        expect(decoded.role).toBe("user");

    });


    // =========================================
    // PROFILE TESTS
    // =========================================

    // Test 13: Access profile with valid token
    test("Should access profile with valid token", async () => {

        const user = await User.create({
            name: "Test User",
            email: "test@test.com",
            password: await bcrypt.hash("test123", 10)
        });

        const token = jwt.sign(
            {
                userId: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1h"
            }
        );

        const response = await request(app)
            .get("/api/auth/profile")
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.email).toBe("test@test.com");
        expect(response.body.data.password).toBeUndefined();

    });


    // Test 14: Access profile without token
    test("Should reject profile access without token", async () => {

        const response = await request(app)
            .get("/api/auth/profile");

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe(
            "Access denied. No token provided"
        );

    });


    // Test 15: Access profile with invalid token
    test("Should reject profile access with invalid token", async () => {

        const response = await request(app)
            .get("/api/auth/profile")
            .set("Authorization", "Bearer invalidtoken123");

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe(
            "Invalid or expired token"
        );

    });


    // Test 16: Access profile with expired token
    test("Should reject profile access with expired token", async () => {

        const user = await User.create({
            name: "Test User",
            email: "test@test.com",
            password: await bcrypt.hash("test123", 10)
        });

        const expiredToken = jwt.sign(
            {
                userId: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "-1s"
            }
        );

        const response = await request(app)
            .get("/api/auth/profile")
            .set("Authorization", `Bearer ${expiredToken}`);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);

    });


    // Test 17: Profile after user deletion
    test("Should return 404 if user no longer exists", async () => {

        const user = await User.create({
            name: "Test User",
            email: "test@test.com",
            password: await bcrypt.hash("test123", 10)
        });

        const token = jwt.sign(
            {
                userId: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1h"
            }
        );

        await User.findByIdAndDelete(user._id);

        const response = await request(app)
            .get("/api/auth/profile")
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);

    });

});

});