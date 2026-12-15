const express = require("express");
const router = express.Router();

const Movie = require("../Movie");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

// Helper function for handling errors
const handleError = (res, error) => {

    // Duplicate movieId
    if (error.code === 11000) {
        return res.status(400).json({
            success: false,
            message: "Movie ID already exists"
        });
    }

    // Mongoose validation error
    if (error.name === "ValidationError") {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    // Invalid ObjectId
    if (error.name === "CastError") {
        return res.status(400).json({
            success: false,
            message: "Invalid movie ID"
        });
    }

    return res.status(500).json({
        success: false,
        message: error.message
    });
};


// POST - Add a new movie
router.post("/", authMiddleware, adminMiddleware, async (req, res) => {

    try {

        if (!req.body.title || !req.body.title.trim()) {
            return res.status(400).json({
                success: false,
                message: "Movie title is required"
            });
        }

        const movie = await Movie.create(req.body);

        res.status(201).json({
            success: true,
            message: "Movie added successfully",
            data: movie
        });

    } catch (error) {
        handleError(res, error);
    }

});


// GET - All movies
router.get("/", async (req, res) => {

    try {

        const movies = await Movie.find();

        res.status(200).json({
            count: movies.length,
            data: movies
        });

    } catch (error) {
        handleError(res, error);
    }

});


// GET - Search movies by title
router.get("/search/:title", async (req, res) => {

    try {

        const movies = await Movie.find({
            title: {
                $regex: req.params.title,
                $options: "i"
            }
        });

        res.status(200).json({
            success: true,
            count: movies.length,
            data: movies
        });

    } catch (error) {
        handleError(res, error);
    }

});


// GET - Movie by movieId
router.get("/:id", async (req, res) => {

    try {

        const movie = await Movie.findOne({
            movieId: Number(req.params.id)
        });

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found"
            });
        }

        res.status(200).json({
            success: true,
            data: movie
        });

    } catch (error) {
        handleError(res, error);
    }

});


// PUT - Update movie
router.put("/:id", authMiddleware, adminMiddleware, async (req, res) => {

    try {

        if (
            Object.prototype.hasOwnProperty.call(req.body, "title") &&
            (!req.body.title || !req.body.title.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Movie title is required"
            });
        }

        const movie = await Movie.findByIdAndUpdate(
            req.params.id,
            {
                $set: req.body
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Movie updated successfully",
            data: movie
        });

    } catch (error) {
        handleError(res, error);
    }

});


// DELETE - Movie
router.delete("/:id", authMiddleware, adminMiddleware, async (req, res) => {

    try {

        const movie = await Movie.findByIdAndDelete(req.params.id);

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Movie deleted successfully"
        });

    } catch (error) {
        handleError(res, error);
    }

});


module.exports = router;