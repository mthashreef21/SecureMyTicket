import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import API from "../services/api";
import Navbar from "../Components/Navbar";

function MyBookings() {
    const { token } = useSelector((state) => state.auth);

    const [bookings, setBookings] = useState([]);
    const [movies, setMovies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [expandedBookingId, setExpandedBookingId] = useState(null);

    // Fetch bookings and movies
    const fetchBookings = async () => {
        try {
            setLoading(true);
            setError("");

            const [bookingResponse, movieResponse] = await Promise.all([
                API.get("/bookings", {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }),
                API.get("/movies")
            ]);

            setBookings(bookingResponse.data.data || []);
            setMovies(movieResponse.data.data || []);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load your bookings."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (token) {
            fetchBookings();
        } else {
            setLoading(false);
            setError("Please log in to view your bookings.");
        }
    }, [token]);

    // Keep active bookings first and cancelled bookings last
    const sortedBookings = [...bookings].sort((a, b) => {
        if (a.bookingStatus === "cancelled" &&
            b.bookingStatus !== "cancelled") return 1;

        if (a.bookingStatus !== "cancelled" &&
            b.bookingStatus === "cancelled") return -1;

        return 0;
    });

    // Automatically expand the first active booking
    useEffect(() => {
        if (sortedBookings.length > 0 && expandedBookingId === null) {
            const firstBooking =
                sortedBookings.find(
                    (booking) => booking.bookingStatus !== "cancelled"
                ) || sortedBookings[0];

            setExpandedBookingId(firstBooking._id);
        }
    }, [bookings]);

    // Expand / collapse booking
    const toggleBooking = (bookingId) => {
        setExpandedBookingId((current) =>
            current === bookingId ? null : bookingId
        );
    };

    // Cancel booking
    const handleCancelBooking = async (bookingId) => {
        const confirmCancel = window.confirm(
            "Are you sure you want to cancel this booking?"
        );

        if (!confirmCancel) return;

        try {
            await API.patch(
                `/bookings/${bookingId}/cancel`,
                {},
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            alert("Booking cancelled successfully!");
            fetchBookings();

        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to cancel booking."
            );
        }
    };

    // Find movie details
    const getMovie = (movieId) => {
        return movies.find(
            (movie) => Number(movie.movieId) === Number(movieId)
        );
    };

    // Format date
    const formatDate = (date) => {
        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    };

    if (loading) {
        return (
            <>
                <Navbar />
                <div className="min-h-screen bg-[#090909] text-white flex items-center justify-center">
                    Loading your bookings...
                </div>
            </>
        );
    }

    return (
        <div className="min-h-screen bg-[#090909] text-white">
            <Navbar />

            <main className="w-full px-4 sm:px-6 py-10 flex flex-col items-center" style={{ marginInline: "auto" }}>

                {/* Page Heading */}
                <div className="w-full text-center mb-10">
                    <h1 className="text-3xl md:text-4xl font-bold">
                        My Bookings
                    </h1>

                    <p className="text-gray-400 mt-2">
                        View and manage your movie ticket bookings.
                    </p>
                </div>

                {/* Error */}
                {error && (
                    <div className="bg-red-900/30 border border-red-500 text-red-300 p-4 rounded-xl mb-6">
                        {error}
                    </div>
                )}

                {/* Empty State */}
                {!error && bookings.length === 0 && (
                    <div className="text-center py-20 bg-[#151515] rounded-2xl border border-gray-800">
                        <h2 className="text-2xl font-semibold mb-3">
                            No Bookings Yet
                        </h2>

                        <p className="text-gray-400">
                            Your movie bookings will appear here.
                        </p>
                    </div>
                )}

                {/* Booking Cards */}
                <div className="w-full max-w-3xl mx-auto space-y-6"  style={{ maxWidth: "760px", marginInline: "auto" }}>

                    {sortedBookings.map((booking) => {
                        const movie = getMovie(booking.movieId);
                        const isExpanded =
                            expandedBookingId === booking._id;

                        const isCancelled =
                            booking.bookingStatus === "cancelled";

                        return (
                            <article
                                key={booking._id}
                                className="w-full bg-[#151515] border border-gray-800 rounded-2xl overflow-hidden transition"
                            >

                                {/* Booking Header */}
                                <button
                                    type="button"
                                    onClick={() => toggleBooking(booking._id)}
                                    className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 text-left hover:bg-[#1c1c1c] transition"
                                >

                                    <div className="flex items-center gap-4">

                                        {/* Small Poster */}
                                        {movie?.poster ? (
                                            <img
                                                src={`http://localhost:3000${movie.poster}`}
                                                alt={movie.title}
                                                className="w-16 h-20 object-cover rounded-lg"
                                            />
                                        ) : (
                                            <div className="w-16 h-20 bg-gray-800 rounded-lg flex items-center justify-center text-xs text-gray-500">
                                                No Poster
                                            </div>
                                        )}

                                        <div>
                                            <h2 className="text-xl font-bold">
                                                {movie?.title || `Movie #${booking.movieId}`}
                                            </h2>

                                            <p className="text-gray-400 text-sm mt-1">
                                                Booking ID: {booking.bookingId}
                                            </p>

                                            <p className="text-gray-400 text-sm mt-1">
                                                {formatDate(booking.showDate)} · {booking.showTime}
                                            </p>
                                        </div>

                                    </div>

                                    <div className="flex items-center gap-4">

                                        <span
                                            className={`px-4 py-2 rounded-full text-sm font-semibold capitalize ${
                                                booking.bookingStatus === "confirmed"
                                                    ? "bg-green-900/40 text-green-400"
                                                    : isCancelled
                                                    ? "bg-red-900/40 text-red-400"
                                                    : "bg-yellow-900/40 text-yellow-400"
                                            }`}
                                        >
                                            {booking.bookingStatus}
                                        </span>

                                        <span className="text-gray-400 text-xl">
                                            {isExpanded ? "−" : "+"}
                                        </span>

                                    </div>

                                </button>

                                {/* Expanded Booking Details */}
                                {isExpanded && (
                                    <div className="border-t border-gray-800 p-5 md:p-7 flex justify-center items-center">

                                        <div className="w-full max-w-2xl flex flex-col md:flex-row gap-7">

                                            {/* Movie Poster */}
                                            <div className="w-full md:w-48 flex-shrink-0">
                                                {movie?.poster ? (
                                                    <img
                                                        src={`http://localhost:3000${movie.poster}`}
                                                        alt={movie.title}
                                                        className="w-full h-64 object-cover rounded-xl"
                                                    />
                                                ) : (
                                                    <div className="w-full h-64 bg-gray-800 rounded-xl flex items-center justify-center text-gray-500">
                                                        No Poster
                                                    </div>
                                                )}
                                            </div>

                                            {/* Details */}
                                            <div className="flex-1 min-w-0">

                                                {/* Date and Time */}
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">

                                                    <div>
                                                        <p className="text-gray-500 text-sm">
                                                            Show Date
                                                        </p>

                                                        <p className="font-medium mt-1">
                                                            {formatDate(booking.showDate)}
                                                        </p>
                                                    </div>

                                                    <div>
                                                        <p className="text-gray-500 text-sm">
                                                            Show Time
                                                        </p>

                                                        <p className="font-medium mt-1">
                                                            {booking.showTime}
                                                        </p>
                                                    </div>

                                                </div>

                                                {/* Seats */}
                                                <div className="mb-6">
                                                    <p className="text-gray-500 text-sm mb-3">
                                                        Selected Seats
                                                    </p>

                                                    <div className="flex flex-wrap gap-2">
                                                        {booking.seats?.map((seat) => (
                                                            <span
                                                                key={seat}
                                                                className="bg-gray-800 px-4 py-2 rounded-lg text-sm"
                                                            >
                                                                {seat}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>

                                                {/* Seat Pricing */}
                                                <div className="mb-6">
                                                    <p className="text-gray-500 text-sm mb-3">
                                                        Seat Pricing
                                                    </p>

                                                    {booking.seatPrices?.length > 0 ? (
                                                        <div className="space-y-2">
                                                            {booking.seatPrices.map((seat) => (
                                                                <div
                                                                    key={seat.seatNumber}
                                                                    className="flex justify-between text-sm text-gray-300"
                                                                >
                                                                    <span>{seat.seatNumber}</span>
                                                                    <span>₹{seat.price}</span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <p className="text-gray-500 text-sm">
                                                            Seat-wise pricing unavailable for this booking.
                                                        </p>
                                                    )}
                                                </div>

                                                {/* Total and Cancel */}
                                                <div className="border-t border-gray-800 pt-5 flex flex-wrap justify-between items-center gap-4">

                                                    <div>
                                                        <p className="text-gray-500 text-sm">
                                                            Total Amount
                                                        </p>

                                                        <p className="text-2xl font-bold text-green-400">
                                                            ₹{booking.totalAmount}
                                                        </p>
                                                    </div>

                                                    {!isCancelled && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleCancelBooking(booking.bookingId)
                                                            }
                                                            className="bg-red-600 hover:bg-red-700 px-6 py-3 rounded-xl font-semibold transition"
                                                        >
                                                            Cancel Booking
                                                        </button>
                                                    )}

                                                </div>

                                                {/* QR Code */}
                                                {booking.qrCode && (
                                                    <div className="mt-6 border-t border-gray-800 pt-5">

                                                        <p className="text-gray-400 text-sm mb-3">
                                                            Booking QR Code
                                                        </p>

                                                        <img
                                                            src={booking.qrCode}
                                                            alt="Booking QR Code"
                                                            className="w-36 h-36 bg-white p-2 rounded-xl"
                                                        />

                                                    </div>
                                                )}

                                            </div>
                                        </div>
                                    </div>
                                )}

                            </article>
                        );
                    })}

                </div>
            </main>
        </div>
    );
}

export default MyBookings;