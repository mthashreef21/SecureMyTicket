import { useNavigate } from "react-router-dom";

const API_URL = "https://securemyticket-backend.onrender.com";

function MovieCard({ movie }) {
    const navigate = useNavigate();

    const posterUrl = movie.poster
        ? `${API_URL}${movie.poster}`
        : "https://placehold.co/400x600/1f2937/ffffff?text=No+Poster";

    return (
        <div className="bg-gray-950 rounded-xl overflow-hidden border border-gray-800 hover:border-red-500 transition duration-300">

            <img
                src={posterUrl}
                alt={movie.title}
                onError={(e) => {
                    e.target.src = "https://placehold.co/400x600/1f2937/ffffff?text=No+Poster";
                }}
                className="w-full h-72 object-cover"
            />

            <div className="p-4">
                <h3 className="text-xl font-bold mb-2">{movie.title}</h3>

                <p className="text-gray-400 text-sm">{movie.genre}</p>
                <p className="text-gray-400 text-sm mb-4">{movie.language}</p>

                <button
                    onClick={() => navigate(`/booking/${movie.movieId}`)}
                    className="w-full bg-red-600 hover:bg-red-700 py-2 rounded-lg font-semibold transition"
                >
                    Book Tickets
                </button>
            </div>
        </div>
    );
}

export default MovieCard;