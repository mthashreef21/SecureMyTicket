const mongoose = require("mongoose");

const movieSchema = new mongoose.Schema(
    {
        movieId: {
            type: Number,
            unique: true
        },

        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String
        },

        genre: {
            type: String
        },

        language: {
            type: String
        },

        duration: {
            type: Number
        },

        poster: {
            type: String
        },

        releaseDate: {
            type: Date
        },

        rating: {
            type: Number,
            default: 0
        },

        banner: {
            type: String
        },

        trailer: {
            type: String
        }
    },
    {
        timestamps: true
    }
);

const Movie = mongoose.model("Movie", movieSchema);

module.exports = Movie;