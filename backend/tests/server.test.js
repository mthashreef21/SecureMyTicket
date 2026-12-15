const request = require("supertest");
const express = require("express");

const app = express();

app.get("/", (req, res) => {
    res.status(200).json({
        message: "Welcome to SecureMyTicket",
        status: "Server running successfully"
    });
});

describe("SecureMyTicket Server Tests", () => {

    test("GET / should return 200 status", async () => {
        const response = await request(app).get("/");

        expect(response.statusCode).toBe(200);
    });

    test("GET / should return correct message", async () => {
        const response = await request(app).get("/");

        expect(response.body.message).toBe(
            "Welcome to SecureMyTicket"
        );
    });

    test("GET / should confirm server is running", async () => {
        const response = await request(app).get("/");

        expect(response.body.status).toBe(
            "Server running successfully"
        );
    });

});