const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    bookingId: {
        type: String,
        unique: true,
        required: true
    },

    customerName: {
        type: String,
        required: true
    },

    email: {
        type: String,
        required: true
    },

    movieId: {
        type: Number,
        required: true
    },

    showDate: {
        type: Date,
        required: true
    },

    showTime: {
        type: String,
        required: true
    },

    seats: [{
        type: String,
        required: true
    }],

    seatPrices: [
        {
        _id: false,
        seatNumber: String,
        price: Number
    }
    ],

    totalAmount: {
        type: Number,
        required: true
    },

    bookingStatus: {
        type: String,
        enum: ["pending", "confirmed", "cancelled"],
        default: "pending"
    },

    qrCode: {
        type: String,
        default: null
    }

}, { timestamps: true });

const Booking = mongoose.model("Booking", bookingSchema);

module.exports = Booking;