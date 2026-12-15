import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./Slices/authSlice";
import movieReducer from "./Slices/movieSlice";
import bookingReducer from "./Slices/bookingSlice";

export const store = configureStore({
    reducer: {
        auth: authReducer,
        movies: movieReducer, 
        booking: bookingReducer
    }
});