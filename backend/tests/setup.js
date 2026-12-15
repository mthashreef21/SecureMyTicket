require("dotenv").config();

const mongoose = require("mongoose");

beforeAll(async () => {
    const testURI = process.env.MONGO_URI_TEST;

    if (!testURI) {
        throw new Error("MONGO_URI_TEST is not configured");
    }

    await mongoose.connect(testURI);

    const databaseName = mongoose.connection.name;

    if (databaseName !== "securemyticket_test") {
        await mongoose.disconnect();
        throw new Error("Refusing to run tests on a non-test database");
    }

    console.log("Connected to test database:", databaseName);
});

beforeEach(async () => {
    const collections = mongoose.connection.collections;

    for (const key of Object.keys(collections)) {
        await collections[key].deleteMany({});
    }
});

afterAll(async () => {
    await mongoose.disconnect();
});
