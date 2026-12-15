import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Ticket, X } from "lucide-react";

import API from "../services/api";
import { login } from "../redux/Slices/authSlice";

function Login() {
    const [movies, setMovies] = useState([]);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const dispatch = useDispatch();
    const navigate = useNavigate();

    useEffect(() => {
        const fetchMovies = async () => {
            try {
                const response = await API.get("/movies");
                setMovies(response.data.data || []);
            } catch (error) {
                console.log("Failed to load movies:", error);
            }
        };

        fetchMovies();
    }, []);

    const handleLogin = async (e) => {
        e.preventDefault();

        setError("");
        setLoading(true);

        try {
            const response = await API.post("/auth/login", {
                email,
                password
            });

            dispatch(login({
                user: response.data.data,
                token: response.data.token
            }));

            navigate("/");
        } catch (error) {
            setError(
                error.response?.data?.message || "Login failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#090b12] flex items-center justify-center p-4">

            <div className="relative w-full max-w-6xl min-h-[750px] overflow-hidden rounded-3xl border border-white/30 bg-black/40 shadow-2xl">

                <div className="absolute inset-0 bg-gradient-to-br from-gray-800 via-gray-950 to-black" />

                {/* Movie Posters */}
                <div className="absolute inset-0 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 p-6 opacity-60">

                    {movies.slice(0, 15).map((movie) => (
                        <div key={movie._id} className="overflow-hidden rounded-xl">
                            <img
                                src={
                                    movie.poster
                                        ? `http://localhost:3000${movie.poster}`
                                        : "https://placehold.co/400x600"
                                }
                                alt={movie.title}
                                className="w-full h-full min-h-48 object-cover"
                            />
                        </div>
                    ))}

                </div>

                <div className="absolute inset-0 bg-black/65 backdrop-blur-[2px]" />

                <Link
                    to="/"
                    className="absolute top-5 right-5 z-20 p-3 rounded-full bg-black/60 text-white hover:bg-red-600 transition"
                >
                    <X size={20} />
                </Link>

                {/* Login Card */}
                <div className="relative z-10 flex items-center justify-center min-h-[750px] p-6">

                    <div className="w-full max-w-md rounded-2xl border border-white/20 bg-black/75 backdrop-blur-xl p-8 shadow-2xl">

                        <div className="flex justify-center items-center gap-3 mb-8">
                            <Ticket size={35} className="text-red-500" />

                            <h1 className="text-2xl font-bold text-white">
                                Secure <span className="text-red-500">MyTicket</span>
                            </h1>
                        </div>

                        <h2 className="text-3xl font-bold text-white text-center mb-2">
                            Welcome Back
                        </h2>

                        <p className="text-gray-400 text-center mb-8">
                            Sign in to continue your movie experience.
                        </p>

                        <form onSubmit={handleLogin} className="space-y-5">

                            <div>
                                <label className="text-sm text-gray-300">
                                    Email Address
                                </label>

                                <input
                                    type="email"
                                    placeholder="Enter your email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    className="w-full mt-2 p-3 rounded-lg bg-white/10 border border-white/20 text-white outline-none focus:border-red-500"
                                />
                            </div>

                            <div>
                                <label className="text-sm text-gray-300">
                                    Password
                                </label>

                                <input
                                    type="password"
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    className="w-full mt-2 p-3 rounded-lg bg-white/10 border border-white/20 text-white outline-none focus:border-red-500"
                                />
                            </div>

                            {error && (
                                <p className="text-red-500 text-sm">{error}</p>
                            )}

                            <div className="text-right">
                                <button
                                    type="button"
                                    className="text-sm text-gray-400 hover:text-red-400"
                                >
                                    Forgot Password?
                                </button>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition duration-300"
                            >
                                {loading ? "Signing In..." : "Sign In"}
                            </button>

                        </form>

                        <p className="text-center text-gray-400 text-sm mt-8">
                            Don't have an account?{" "}
                            <Link
                                to="/register"
                                className="text-red-500 font-semibold hover:text-red-400"
                            >
                                Sign Up
                            </Link>
                        </p>

                        <p className="text-center text-gray-600 text-xs mt-8">
                            © 2026 SecureMyTicket. All rights reserved.
                        </p>

                    </div>
                </div>
            </div>
        </div>
    );
}

export default Login;