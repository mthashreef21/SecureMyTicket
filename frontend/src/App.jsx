import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Routes, Route, Navigate } from "react-router-dom";

import API from "./services/api";
import { setUser, logout } from "./redux/Slices/authSlice";

import Home from "./Pages/Home";
import Booking from "./Pages/Booking";
import Login from "./Pages/Login";
import Register from "./Pages/Register";
import MyBookings from "./Pages/MyBookings";

function App() {
    const dispatch = useDispatch();

    const token = useSelector((state) => state.auth.token);
    const isAuthenticated = useSelector(
        (state) => state.auth.isAuthenticated
    );

    const [checkingAuth, setCheckingAuth] = useState(!!token);

    useEffect(() => {
        const restoreUser = async () => {
            if (!token) {
                setCheckingAuth(false);
                return;
            }

            setCheckingAuth(true);

            try {
                const response = await API.get("/auth/profile", {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });

                dispatch(setUser(response.data.data));
            } catch (error) {
                console.log("Session expired:", error);
                dispatch(logout());
            } finally {
                setCheckingAuth(false);
            }
        };

        restoreUser();
    }, [token, dispatch]);

    if (checkingAuth) {
        return (
            <div className="min-h-screen bg-gray-950 flex items-center justify-center">
                <p className="text-white text-lg">
                    Checking your session...
                </p>
            </div>
        );
    }

    return (
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/booking/:movieId" element={<Booking />}/>
            <Route path="/login" element={ isAuthenticated ? <Navigate to="/" replace />: <Login />}/>
            <Route path="/register"element={isAuthenticated? <Navigate to="/" replace />: <Register />}/>
            <Route path="/bookings" element={isAuthenticated ? <MyBookings />: <Navigate to="/login" replace />}/>
        </Routes>
    );
}

export default App;