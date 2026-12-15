import { Play, Ticket } from "lucide-react";
import { useNavigate } from "react-router-dom";

function Hero({ movie }) {
    const navigate = useNavigate();

    if (!movie) return null;

    const poster = movie.poster
        ? `http://localhost:3000${movie.poster}`
        : "https://placehold.co/1200x700/1f2937/ffffff?text=No+Image";

    return (
        <section
            className="relative min-h-[500px] flex items-center bg-cover bg-center"
            style={{
                backgroundImage: `linear-gradient(to right, #030712 35%, rgba(3,7,18,0.7), rgba(3,7,18,0.3)), url(${poster})`,
            }}
        >
            <div className="relative z-10 max-w-3xl px-8 md:px-16 py-20">

                <p className="text-red-500 font-semibold uppercase tracking-widest mb-4">
                    Now Showing
                </p>

                <h1 className="text-4xl md:text-6xl font-extrabold mb-4">
                    {movie.title}
                </h1>

                <div className="flex flex-wrap gap-3 text-gray-300 mb-6">
                    <span>{movie.genre}</span>
                    <span>•</span>
                    <span>{movie.language}</span>
                </div>

                <div className="flex flex-wrap gap-4">

                    <button
                        onClick={() => navigate(`/booking/${movie.movieId}`)}
                        className="flex items-center gap-2 bg-red-600 hover:bg-red-700 px-6 py-3 rounded-lg font-semibold transition"
                    >
                        <Ticket size={20} />
                        Book Tickets
                    </button>

                    <button
                        className="flex items-center gap-2 border border-gray-400 hover:bg-white hover:text-black px-6 py-3 rounded-lg font-semibold transition"
                    >
                        <Play size={20} />
                        Watch Trailer
                    </button>

                </div>
            </div>
        </section>
    );
}

export default Hero;