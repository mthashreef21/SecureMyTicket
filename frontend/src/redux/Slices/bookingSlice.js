import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    selectedMovie: null,
    selectedShow: null,
    selectedTime: null,
    selectedSeats: [],

    booking: null,
    loading: false,
    error: null
};

const bookingSlice = createSlice({
    name: "booking",
    initialState,

    reducers: {
        setSelectedMovie: (state, action) => {
            state.selectedMovie = action.payload;
        },

        setSelectedShow: (state, action) => {
            state.selectedShow = action.payload;
        },

        setSelectedTime: (state, action) => {
            state.selectedTime = action.payload;
        },

        setSelectedSeats: (state, action) => {
            state.selectedSeats = action.payload;
        },

        setBooking: (state, action) => {
            state.booking = action.payload;
        },

        setBookingLoading: (state, action) => {
            state.loading = action.payload;
        },

        setBookingError: (state, action) => {
            state.error = action.payload;
        },

        clearBooking: () => initialState
    }
});

export const {
    setSelectedMovie,
    setSelectedShow,
    setSelectedTime,
    setSelectedSeats,
    setBooking,
    setBookingLoading,
    setBookingError,
    clearBooking
} = bookingSlice.actions;

export default bookingSlice.reducer;