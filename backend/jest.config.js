module.exports = {
    testEnvironment: "node",

    testMatch: [
        "**/tests/**/*.test.js"
    ],

    setupFiles: [
        "dotenv/config"
    ],

    collectCoverageFrom: [
        "routes/**/*.js",
        "middleware/**/*.js"
    ],

    coverageDirectory: "coverage",
    clearMocks: true
};