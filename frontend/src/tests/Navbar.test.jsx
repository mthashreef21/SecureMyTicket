import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";

import Navbar from "../Components/Navbar";
import authReducer from "../redux/Slices/authSlice";

const mockNavigate = vi.fn();

vi.mock("react-router-dom", async (importOriginal) => {
    const actual = await importOriginal();

    return {
        ...actual,
        useNavigate: () => mockNavigate
    };
});

const renderNavbar = (authState) => {
    const store = configureStore({
        reducer: {
            auth: authReducer
        },
        preloadedState: {
            auth: authState
        }
    });

    return render(
        <Provider store={store}>
            <MemoryRouter>
                <Navbar />
            </MemoryRouter>
        </Provider>
    );
};

describe("Navbar Component Tests", () => {

    beforeEach(() => {
        vi.clearAllMocks();
    });

    // Test 1
    it("should render the website logo", () => {
        renderNavbar({
            user: null,
            isAuthenticated: false,
            token: null
        });

        expect(screen.getByText("Secure")).toBeInTheDocument();
        expect(screen.getByText("MyTicket")).toBeInTheDocument();
    });

    // Test 2
    it("should display navigation links", () => {
        renderNavbar({
            user: null,
            isAuthenticated: false,
            token: null
        });

        expect(screen.getByText("Home")).toBeInTheDocument();
        expect(screen.getByText("MyBookings")).toBeInTheDocument();
    });

    // Test 3
    it("should display Login button when user is not authenticated", () => {
        renderNavbar({
            user: null,
            isAuthenticated: false,
            token: null
        });

        expect(
            screen.getByRole("button", { name: "Login" })
        ).toBeInTheDocument();
    });

    // Test 4
    it("should display authenticated user's name", () => {
        renderNavbar({
            user: { name: "Test User" },
            isAuthenticated: true,
            token: "test-token"
        });

        expect(screen.getByText("Test User")).toBeInTheDocument();
    });

    // Test 5
    it("should open dropdown and display Logout", () => {
        renderNavbar({
            user: { name: "Test User" },
            isAuthenticated: true,
            token: "test-token"
        });

        fireEvent.click(screen.getByText("Test User"));

        expect(
            screen.getByRole("button", { name: /logout/i })
        ).toBeInTheDocument();
    });

    // Test 6
    it("should logout and navigate to login page", () => {
        const { store } = (() => {
            const store = configureStore({
                reducer: { auth: authReducer },
                preloadedState: {
                    auth: {
                        user: { name: "Test User" },
                        isAuthenticated: true,
                        token: "test-token"
                    }
                }
            });

            return { store };
        })();

        render(
            <Provider store={store}>
                <MemoryRouter>
                    <Navbar />
                </MemoryRouter>
            </Provider>
        );

        fireEvent.click(screen.getByText("Test User"));

        fireEvent.click(
            screen.getByRole("button", { name: /logout/i })
        );

        expect(store.getState().auth.isAuthenticated).toBe(false);
        expect(mockNavigate).toHaveBeenCalledWith("/login");
    });

});