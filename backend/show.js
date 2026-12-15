// shows schema creating or defining 
const mongoose = require("mongoose");

// const { schema } = require("./Movie");

// individual seatSchema
const seatSchema = new mongoose.Schema({
    seatNumber:{
        type:String,
        required: true
    },
    status:{
        type:String,
        enum: ["available", "booked"],
        default:"available"
    }
});

// individula ShowTime Schema
const showTimeSchema = new mongoose.Schema({
    time:{
        type: String,
        required: true
    },
    seats: [seatSchema]
});


// Main Show Schema
const showSchema = new mongoose.Schema({
    movieId:{
        type:Number,
        required: true
    },
    showDate:{
        type:Date,
        required: true
    },

    showTimes:[showTimeSchema]
}, {timestamps: true});

const Show = mongoose.model("Show", showSchema);

module.exports = Show;