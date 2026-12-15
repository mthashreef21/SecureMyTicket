import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";

import API from "../services/api";
import Navbar from "../Components/Navbar";

import {
    setSelectedMovie,
    setSelectedShow,
    setSelectedTime,
    setSelectedSeats,
    setBooking,
    setBookingLoading,
    setBookingError
} from "../redux/Slices/bookingSlice";


function Booking() {
    const { movieId } = useParams();

    const dispatch = useDispatch();
    const navigate = useNavigate();

    // Redux - Booking state
    const {
        selectedMovie,
        selectedShow,
        selectedTime,
        selectedSeats,
        loading: bookingLoading,
        error: bookingError
    } = useSelector((state) => state.booking);

    // Redux - Authentication state
    const { user, token } = useSelector((state) => state.auth);

    // Local states
    const [shows, setShows] = useState([]);
    const [seats, setSeats] = useState([]);

    // Seat prices
    const seatPrices = {
        A: 120,
        B: 120,
        C: 150,
        D: 150,
        E: 180,
        F: 180
    };

    // Calculate total amount
    const totalAmount = selectedSeats.reduce((total, seat) => {
        const row = seat.charAt(0);
        return total + (seatPrices[row] || 0);
    }, 0);


    // ==========================================
    // Fetch available shows
    // ==========================================

    useEffect(() => {
        const fetchShows = async () => {
            try {
                const response = await API.get(`/shows/${movieId}`);
                setShows(response.data.data);

            } catch (error) {
                console.log("Error fetching shows:", error.message);
            }
        };

        fetchShows();

    }, [movieId]);


    // ==========================================
    // Fetch movie details
    // ==========================================

    useEffect(() => {
        const fetchMovie = async () => {
            try {
                const response = await API.get(`/movies/${movieId}`);

                dispatch(setSelectedMovie(response.data.data));

            } catch (error) {
                console.log("Error fetching movie:", error.message);
            }
        };

        fetchMovie();

    }, [movieId, dispatch]);


    // ==========================================
    // Fetch available seats
    // ==========================================

    useEffect(() => {
        if (!selectedShow || !selectedTime) return;

        const fetchSeats = async () => {
            try {
                const date = new Date(selectedShow.showDate)
                    .toISOString()
                    .split("T")[0];

                const response = await API.get("/shows/seats", {
                    params: {
                        movieId,
                        date,
                        time: selectedTime
                    }
                });

                console.log("Seat API Response:", response.data);

                const seatData = response.data?.data;

                setSeats(Array.isArray(seatData) ? seatData : []);

                dispatch(setSelectedSeats([]));

            } catch (error) {
                console.log("Error fetching seats:", error);

                setSeats([]);
            }
        };

        fetchSeats();

    }, [movieId, selectedShow, selectedTime, dispatch]);


    // ==========================================
    // Create booking
    // ==========================================

    const handleBookNow = async () => {

        // Check login
        if (!token || !user) {
            navigate("/login");
            return;
        }

        // Validate selection
        if (!selectedShow || !selectedTime || selectedSeats.length === 0) {
            return;
        }

        try {
            dispatch(setBookingLoading(true));
            dispatch(setBookingError(null));

            const date = new Date(selectedShow.showDate)
                .toISOString()
                .split("T")[0];

            const response = await API.post(
                "/bookings",
                {
                    customerName: user.name,
                    email: user.email,
                    movieId: Number(movieId),
                    date,
                    time: selectedTime,
                    seats: selectedSeats
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            // Save booking in Redux
            dispatch(setBooking(response.data.data));

            alert("Booking created successfully!");

            // Navigate to My Bookings
            navigate("/bookings");

        } catch (error) {

            const message =
                error.response?.data?.message ||
                "Booking failed. Please try again.";

            dispatch(setBookingError(message));

            alert(message);

        } finally {
            dispatch(setBookingLoading(false));
        }
    };


    // ==========================================
    // Select and deselect seats
    // ==========================================

    const handleSeatClick = (seat) => {
        if (seat.status === "booked") return;

        const updatedSeats = selectedSeats.includes(seat.seatNumber)
            ? selectedSeats.filter(
                (number) => number !== seat.seatNumber
            )
            : [...selectedSeats, seat.seatNumber];

        dispatch(setSelectedSeats(updatedSeats));
    };


    // ==========================================
    // Get seat colour
    // ==========================================

    const getSeatColor = (seat) => {

        // Booked seats
        if (seat.status === "booked") {
            return "bg-gray-300 text-gray-500 border border-gray-300 cursor-not-allowed opacity-60";
        }

        // Selected seats
        if (selectedSeats.includes(seat.seatNumber)) {
            return "bg-white text-gray-900 border-2 border-gray-900 ring-2 ring-white";
        }

        // Available seat categories
        return "bg-white text-gray-900 border border-gray-300 hover:bg-gray-100 transition";
    };


    // Loading condition

    if (!selectedMovie) {
        return (
            <div className="min-h-screen bg-gray-950 text-white">
                <Navbar />
                <p className="p-10">Loading movie...</p>
            </div>
        );
    }

    // Booking page UI

    return (
        <div className="min-h-screen bg-gray-950 text-white">

            <Navbar />

            <main className="max-w-7xl mx-auto px-6 py-10">

                <h1 className="text-3xl font-bold mb-8">
                    Book Your Tickets
                </h1>


                {/* Movie Details */}

                <div className="flex flex-col md:flex-row gap-8">

                    <img
                        src={`http://localhost:3000${selectedMovie.poster}`}
                        alt={selectedMovie.title}
                        className="w-64 rounded-xl object-cover"
                    />

                    <div>
                        <h2 className="text-3xl font-bold mb-4">
                            {selectedMovie.title}
                        </h2>

                        {/* movie Description */}
                        <p className="text-gray-300 mb-4 leading-relaxed max-w-2xl">
                            {selectedMovie.description || "No description available"}
                        </p>

                        <p className="text-gray-400 mb-2">
                            {selectedMovie.genre}
                        </p>

                        <p className="text-gray-400 mb-2">
                            {selectedMovie.language}
                        </p>

                        <p className="text-gray-400">
                            {selectedMovie.duration} minutes
                        </p>
                    </div>

                </div>


                {/* Date Selection */}

                <section className="mt-12">

                    <h2 className="text-2xl font-bold mb-5">
                        Select Date
                    </h2>

                    <div className="flex flex-wrap gap-4">

                        {shows.map((show) => (

                            <button
                                key={show._id}
                                onClick={() => {
                                    dispatch(setSelectedShow(show));
                                    dispatch(setSelectedTime(""));
                                    setSeats([]);
                                    dispatch(setSelectedSeats([]));
                                }}
                                className={`px-6 py-3 rounded-lg border transition ${
                                    selectedShow?._id === show._id
                                        ? "bg-red-600 border-red-600"
                                        : "bg-gray-900 border-gray-700 hover:border-red-500"
                                }`}
                            >
                                {new Date(show.showDate).toLocaleDateString(
                                    "en-IN",
                                    {
                                        day: "numeric",
                                        month: "short"
                                    }
                                )}
                            </button>

                        ))}

                    </div>

                </section>


                {/* Showtime Selection */}

                {selectedShow && (

                    <section className="mt-10">

                        <h2 className="text-2xl font-bold mb-5">
                            Select Showtime
                        </h2>

                        <div className="flex flex-wrap gap-4">

                            {selectedShow.showTimes.map((showTime, index) => (

                                <button
                                    key={index}
                                    onClick={() => {
                                        dispatch(setSelectedTime(showTime.time));
                                        dispatch(setSelectedSeats([]));
                                    }}
                                    className={`px-6 py-3 rounded-lg border transition ${
                                        selectedTime === showTime.time
                                            ? "bg-red-600 border-red-600"
                                            : "bg-gray-900 border-gray-700 hover:border-red-500"
                                    }`}
                                >
                                    {showTime.time}
                                </button>

                            ))}

                        </div>

                    </section>

                )}


                {/* Seat Selection */}

                {selectedShow && selectedTime && (

                    <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6 mt-12">


                        {/* LEFT SIDE - SEAT SELECTION */}

                        <section className="bg-gray-900 border border-gray-800 rounded-2xl p-6">

                            <h2 className="text-2xl font-bold mb-8">
                                Select Your Seats
                            </h2>


                            {/* Screen */}

                            <div className="max-w-xl mx-auto mb-12 text-center">

                                <div className="h-2 rounded-full bg-gradient-to-r from-purple-500 via-pink-400 to-purple-500"></div>

                                <p className="text-gray-400 text-sm tracking-[0.5em] mt-4">
                                    SCREEN
                                </p>

                            </div>


                            {/* Seat Legend */}

                            <div className="flex justify-center gap-5 mb-10 flex-wrap text-sm">

                                <span className="flex items-center gap-2">
                                    <span className="w-4 h-4 bg-gray-400 rounded"></span>
                                    Silver ₹120
                                </span>

                                <span className="flex items-center gap-2">
                                    <span className="w-4 h-4 bg-yellow-600 rounded"></span>
                                    Gold ₹150
                                </span>

                                <span className="flex items-center gap-2">
                                    <span className="w-4 h-4 bg-blue-600 rounded"></span>
                                    Platinum ₹180
                                </span>

                                <span className="flex items-center gap-2">
                                    <span className="w-4 h-4 bg-red-600 rounded"></span>
                                    Booked
                                </span>

                                <span className="flex items-center gap-2">
                                    <span className="w-4 h-4 bg-purple-600 rounded"></span>
                                    Selected
                                </span>

                            </div>


                            {/* Seat Layout */}

                            <div className="overflow-x-auto">

                                <div className="space-y-5 min-w-[500px]">

                                    {["A", "B", "C", "D", "E", "F"].map((row) => {

                                        const rowSeats = seats.filter((seat) =>
                                            seat.seatNumber.startsWith(row)
                                        );

                                        const middle = Math.ceil(rowSeats.length / 2);

                                        return (

                                            <div
                                                key={row}
                                                className={`flex items-center justify-center gap-3 ${
                                                    row === "C" || row === "E" ? "mt-10" : ""
                                                }`}
                                            >

                                                <span className="w-5 text-gray-400 font-bold">
                                                    {row}
                                                </span>


                                                {/* Left Seats */}

                                                <div className="flex gap-2">

                                                    {rowSeats.slice(0, middle).map((seat) => (

                                                        <button
                                                            key={seat._id || seat.seatNumber}
                                                            disabled={seat.status === "booked"}
                                                            onClick={() => handleSeatClick(seat)}
                                                            className={`w-9 h-9 rounded-t-lg text-xs font-bold ${getSeatColor(seat)}`}
                                                        >
                                                            {seat.seatNumber.replace(row, "")}
                                                        </button>

                                                    ))}

                                                </div>


                                                {/* Aisle */}

                                                <div className="w-8 text-center text-gray-600">
                                                    |
                                                </div>


                                                {/* Right Seats */}

                                                <div className="flex gap-2">

                                                    {rowSeats.slice(middle).map((seat) => (

                                                        <button
                                                            key={seat._id || seat.seatNumber}
                                                            disabled={seat.status === "booked"}
                                                            onClick={() => handleSeatClick(seat)}
                                                            className={`w-9 h-9 rounded-t-lg text-xs font-bold ${getSeatColor(seat)}`}
                                                        >
                                                            {seat.seatNumber.replace(row, "")}
                                                        </button>

                                                    ))}

                                                </div>

                                            </div>

                                        );
                                    })}

                                </div>

                            </div>

                        </section>


                        {/* RIGHT SIDE - BOOKING SUMMARY */}

                        <aside className="bg-gray-900 border border-gray-800 rounded-2xl p-6 h-fit xl:sticky xl:top-24">

                            <h2 className="text-2xl font-bold mb-6">
                                Booking Summary
                            </h2>


                            {/* Movie Details */}

                            <div className="flex gap-4 pb-6 border-b border-gray-800">

                                <img
                                    src={`http://localhost:3000${selectedMovie.poster}`}
                                    alt={selectedMovie.title}
                                    className="w-20 h-28 object-cover rounded-lg"
                                />

                                <div>
                                    <h3 className="font-bold text-lg">
                                        {selectedMovie.title}
                                    </h3>

                                    <p className="text-gray-400 text-sm mt-2">
                                        {selectedMovie.language}
                                    </p>

                                    <p className="text-gray-400 text-sm">
                                        {selectedMovie.duration} minutes
                                    </p>
                                </div>

                            </div>


                            {/* Show Details */}

                            <div className="py-5 border-b border-gray-800">

                                <p className="text-gray-400 text-sm mb-2">
                                    Date
                                </p>

                                <p className="font-semibold mb-4">
                                    {new Date(selectedShow.showDate).toLocaleDateString("en-IN")}
                                </p>

                                <p className="text-gray-400 text-sm mb-2">
                                    Showtime
                                </p>

                                <p className="font-semibold">
                                    {selectedTime}
                                </p>

                            </div>


                            {/* Selected Seats */}

                            <div className="py-5 border-b border-gray-800">

                                <h3 className="font-semibold mb-4">
                                    Selected Seats ({selectedSeats.length})
                                </h3>

                                {selectedSeats.length > 0 ? (

                                    <div className="space-y-3">

                                        {selectedSeats.map((seat) => {

                                            const price = seatPrices[seat.charAt(0)];

                                            return (

                                                <div
                                                    key={seat}
                                                    className="flex justify-between text-sm"
                                                >

                                                    <span className="text-gray-300">
                                                        Seat {seat}
                                                    </span>

                                                    <span>₹{price}</span>

                                                </div>

                                            );
                                        })}

                                    </div>

                                ) : (

                                    <p className="text-gray-500 text-sm">
                                        No seats selected yet.
                                    </p>

                                )}

                            </div>


                            {/* Total */}

                            <div className="py-5">

                                <div className="flex justify-between items-center mb-2">

                                    <span className="text-gray-400">
                                        Total Amount
                                    </span>

                                    <span className="text-2xl font-bold text-white">
                                        ₹{totalAmount}
                                    </span>

                                </div>

                                <p className="text-gray-500 text-xs">
                                    {selectedSeats.length} ticket(s) selected
                                </p>

                            </div>


                            {/* Booking Error */}

                            {bookingError && (
                                <p className="text-red-400 text-sm mb-4">
                                    {bookingError}
                                </p>
                            )}


                            {/* Book Button */}

                            <button
                                onClick={handleBookNow}
                                disabled={selectedSeats.length === 0 || bookingLoading}
                                className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-700 disabled:cursor-not-allowed py-3 rounded-xl font-bold transition"
                            >
                                {bookingLoading ? "Processing..." : "Book Now"}
                            </button>

                        </aside>

                    </div>

                )}

            </main>

        </div>
    );
}

export default Booking;