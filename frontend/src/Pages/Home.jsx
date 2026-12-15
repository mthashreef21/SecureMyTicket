import { useEffect } from "react";
import API from "../services/api";
import Navbar from "../Components/Navbar";
import MovieCard from "../Components/MovieCard";

import { useSelector, useDispatch } from "react-redux";
import {
    setMovies,
    setLoading,
    setError
} from "../redux/Slices/movieSlice";

function Home() {
    const dispatch = useDispatch();

    const movies = useSelector((state) => state.movies.movies);
    const loading = useSelector((state) => state.movies.loading);
    const error = useSelector((state) => state.movies.error);

    useEffect(() => {
        const fetchMovies = async () => {
            dispatch(setLoading(true));

            try {
                const response = await API.get("/movies");

                dispatch(setMovies(response.data.data || []));
                dispatch(setError(null));

            } catch (error) {
                dispatch(setError("Failed to load movies"));
                console.log("Error fetching movies:", error.message);

            } finally {
                dispatch(setLoading(false));
            }
        };

        fetchMovies();
    }, [dispatch]);

    return (
        <div className="min-h-screen bg-gray-950 text-white">

            <Navbar />
            <main id="movies" className="px-4 py-8">

                <h2 className="text-2xl font-bold text-center mb-8">
                    Available Movies
                </h2>

                {loading ? (
                    <p className="text-center text-gray-400">
                        Loading movies...
                    </p>
                ) : error ? (
                    <p className="text-center text-red-500">
                        {error}
                    </p>
                ) : (
                    <div className="flex flex-wrap justify-center gap-6">

                        {movies.map((movie) => (
                            <MovieCard
                                key={movie._id}
                                movie={movie}
                            />
                        ))}

                    </div>
                )}

            </main>
        </div>
    );
}

export default Home;