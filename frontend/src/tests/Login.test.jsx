import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";

import Login from "../Pages/Login";
import authReducer from "../redux/Slices/authSlice";
import API from "../services/api";

vi.mock("../services/api", () => ({
    default: {
        get: vi.fn(),
        post: vi.fn()
    }
}));

function LocationDisplay() {
    const location = useLocation();
    return <p data-testid="current-location">{location.pathname}</p>;
}

function renderLogin() {
    const store = configureStore({
        reducer: {
            auth: authReducer
        }
    });

    return {
        store,
        ...render(
            <Provider store={store}>
                <MemoryRouter initialEntries={["/login"]}>
                    <Routes>
                        <Route path="/login" element={<Login />} />
                        <Route path="/" element={<LocationDisplay />} />
                    </Routes>
                </MemoryRouter>
            </Provider>
        )
    };
}

describe("Login Component Tests", () => {

    beforeEach(() => {
        vi.clearAllMocks();
        API.get.mockResolvedValue({
            data: { data: [] }
        });
    });

    it("should render the Login page", () => {
        renderLogin();

        expect(screen.getByText("Welcome Back")).toBeInTheDocument();
        expect(screen.getByText("Secure")).toBeInTheDocument();
    });

    it("should display email and password inputs", () => {
        renderLogin();

        expect(screen.getByPlaceholderText("Enter your email"))
            .toBeInTheDocument();

        expect(screen.getByPlaceholderText("Enter your password"))
            .toBeInTheDocument();
    });

    it("should allow users to enter email and password", () => {
        renderLogin();

        fireEvent.change(
            screen.getByPlaceholderText("Enter your email"),
            { target: { value: "test@example.com" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Enter your password"),
            { target: { value: "password123" } }
        );

        expect(screen.getByPlaceholderText("Enter your email"))
            .toHaveValue("test@example.com");

        expect(screen.getByPlaceholderText("Enter your password"))
            .toHaveValue("password123");
    });

    it("should prevent submission when required fields are empty", () => {
        renderLogin();

        const emailInput = screen.getByPlaceholderText("Enter your email");
        const passwordInput = screen.getByPlaceholderText("Enter your password");

        expect(emailInput).toBeRequired();
        expect(passwordInput).toBeRequired();

        expect(API.post).not.toHaveBeenCalled();
    });

    it("should call login API with email and password", async () => {
        API.post.mockResolvedValue({
            data: {
                data: { _id: "123", name: "Test User" },
                token: "test-token"
            }
        });

        renderLogin();

        fireEvent.change(
            screen.getByPlaceholderText("Enter your email"),
            { target: { value: "test@example.com" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Enter your password"),
            { target: { value: "password123" } }
        );

        fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

        await waitFor(() => {
            expect(API.post).toHaveBeenCalledWith("/auth/login", {
                email: "test@example.com",
                password: "password123"
            });
        });
    });

    it("should navigate to home after successful login", async () => {
        API.post.mockResolvedValue({
            data: {
                data: { _id: "123", name: "Test User" },
                token: "test-token"
            }
        });

        renderLogin();

        fireEvent.change(
            screen.getByPlaceholderText("Enter your email"),
            { target: { value: "test@example.com" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Enter your password"),
            { target: { value: "password123" } }
        );

        fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

        await waitFor(() => {
            expect(screen.getByTestId("current-location"))
                .toHaveTextContent("/");
        });
    });

    it("should display error message when login fails", async () => {
        API.post.mockRejectedValue({
            response: {
                data: {
                    message: "Invalid email or password"
                }
            }
        });

        renderLogin();

        fireEvent.change(
            screen.getByPlaceholderText("Enter your email"),
            { target: { value: "wrong@example.com" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Enter your password"),
            { target: { value: "wrongpassword" } }
        );

        fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

        expect(
            await screen.findByText("Invalid email or password")
        ).toBeInTheDocument();
    });

    it("should display default error when API fails without a message", async () => {
        API.post.mockRejectedValue(new Error("Network error"));

        renderLogin();

        fireEvent.change(
            screen.getByPlaceholderText("Enter your email"),
            { target: { value: "test@example.com" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Enter your password"),
            { target: { value: "password123" } }
        );

        fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

        expect(
            await screen.findByText("Login failed. Please try again.")
        ).toBeInTheDocument();
    });

    it("should display Sign Up link", () => {
        renderLogin();

        expect(screen.getByRole("link", { name: "Sign Up" }))
            .toHaveAttribute("href", "/register");
    });

    it("should display close button linking to home", () => {
        renderLogin();

        const homeLink = screen.getByRole("link", {
            name: ""
        });

        expect(homeLink).toHaveAttribute("href", "/");
    });

});