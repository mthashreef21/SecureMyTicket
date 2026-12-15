import { useState, useRef, useEffect } from "react";
import {
    Ticket,
    User,
    ChevronDown,
    LogOut
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";

import { logout } from "../redux/Slices/authSlice";

function Navbar() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);

    const { user, isAuthenticated } = useSelector(
        (state) => state.auth
    );

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target)
            ) {
                setDropdownOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener(
                "mousedown",
                handleClickOutside
            );
        };
    }, []);

    const handleLogout = () => {
        dispatch(logout());
        setDropdownOpen(false);
        navigate("/login");
    };

    return (
        <nav className="sticky top-0 z-50 bg-gray-950/95 backdrop-blur-lg border-b border-gray-800">

            <div className="w-full px-8 py-4 flex items-center justify-between">

                {/* Logo */}
                <Link to="/" className="flex items-center gap-3">

                    <div className="bg-red-600 p-2 rounded-xl">
                        <Ticket size={27} className="text-white" />
                    </div>

                    <h1 className="text-2xl font-extrabold tracking-tight">
                        <span className="text-white">Secure</span>
                        <span className="text-red-500">MyTicket</span>
                    </h1>

                </Link>

                {/* Navigation Links */}
                <div className="hidden md:flex items-center gap-8 text-gray-300">

                    <Link to="/" className="hover:text-red-500 transition">
                        Home
                    </Link>

                    <Link to="/bookings" className="hover:text-red-500 transition">
                        MyBookings
                    </Link>

                </div>

                {/* Authentication */}
                {isAuthenticated ? (

                    <div className="relative" ref={dropdownRef}>

                        <button
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                            className="flex items-center gap-2 text-white hover:text-red-400 transition"
                        >
                            <User size={20} className="text-red-500" />

                            <span className="font-semibold">
                                {user?.name || "User"}
                            </span>

                            <ChevronDown
                                size={17}
                                className={`transition-transform ${
                                    dropdownOpen ? "rotate-180" : ""
                                }`}
                            />
                        </button>

                        {/* Dropdown Menu */}
                        {dropdownOpen && (

                            <div className="absolute right-0 mt-3 w-48 bg-gray-900 border border-gray-700 rounded-xl shadow-xl overflow-hidden">

                                <button
                                    onClick={handleLogout}
                                    className="w-full flex items-center gap-3 px-4 py-3 text-gray-300 hover:bg-red-600 hover:text-white transition"
                                >
                                    <LogOut size={18} />
                                    Logout
                                </button>

                            </div>

                        )}

                    </div>

                ) : (

                    <button
                        onClick={() => navigate("/login")}
                        className="bg-red-600 hover:bg-red-700 text-white w-32 py-2 rounded-full font-semibold transition shadow-lg shadow-red-600/20"
                    >
                        Login
                    </button>

                )}

            </div>

        </nav>
    );
}

export default Navbar;