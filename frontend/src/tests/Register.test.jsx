import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";

import Register from "../Pages/Register";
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

function renderRegister() {
    return render(
        <MemoryRouter initialEntries={["/register"]}>
            <Routes>
                <Route path="/register" element={<Register />} />
                <Route path="/login" element={<LocationDisplay />} />
                <Route path="/" element={<LocationDisplay />} />
            </Routes>
        </MemoryRouter>
    );
}

describe("Register Component Tests", () => {

    beforeEach(() => {
        vi.clearAllMocks();

        API.get.mockResolvedValue({
            data: { data: [] }
        });

        window.alert = vi.fn();
    });

    it("should render the Register page", () => {
    renderRegister();

    expect(
        screen.getByRole("heading", { name: "Create Account" })
    ).toBeInTheDocument();

    expect(
        screen.getByText("Join us and enjoy your movie experience.")
    ).toBeInTheDocument();
    });

    it("should display all four input fields", () => {
        renderRegister();

        expect(screen.getByPlaceholderText("Enter your full name"))
            .toBeInTheDocument();

        expect(screen.getByPlaceholderText("Enter your email"))
            .toBeInTheDocument();

        expect(screen.getByPlaceholderText("Create a password"))
            .toBeInTheDocument();

        expect(screen.getByPlaceholderText("Confirm your password"))
            .toBeInTheDocument();
    });

    it("should allow users to enter registration details", () => {
        renderRegister();

        fireEvent.change(
            screen.getByPlaceholderText("Enter your full name"),
            { target: { value: "Test User" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Enter your email"),
            { target: { value: "test@example.com" } }
        );

        expect(screen.getByPlaceholderText("Enter your full name"))
            .toHaveValue("Test User");

        expect(screen.getByPlaceholderText("Enter your email"))
            .toHaveValue("test@example.com");
    });

    it("should require all input fields", () => {
        renderRegister();

        expect(screen.getByPlaceholderText("Enter your full name"))
            .toBeRequired();

        expect(screen.getByPlaceholderText("Enter your email"))
            .toBeRequired();

        expect(screen.getByPlaceholderText("Create a password"))
            .toBeRequired();

        expect(screen.getByPlaceholderText("Confirm your password"))
            .toBeRequired();
    });

    it("should require passwords to contain at least six characters", () => {
        renderRegister();

        expect(screen.getByPlaceholderText("Create a password"))
            .toHaveAttribute("minLength", "6");

        expect(screen.getByPlaceholderText("Confirm your password"))
            .toHaveAttribute("minLength", "6");
    });

    it("should display an error when passwords do not match", async () => {
        renderRegister();

        fireEvent.change(
            screen.getByPlaceholderText("Enter your full name"),
            { target: { value: "Test User" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Enter your email"),
            { target: { value: "test@example.com" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Create a password"),
            { target: { value: "password123" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Confirm your password"),
            { target: { value: "different123" } }
        );

        fireEvent.click(screen.getByRole("button", {
            name: "Create Account"
        }));

        expect(await screen.findByText("Passwords do not match."))
            .toBeInTheDocument();

        expect(API.post).not.toHaveBeenCalled();
    });

    it("should call registration API with correct details", async () => {
        API.post.mockResolvedValue({ data: {} });

        renderRegister();

        fireEvent.change(
            screen.getByPlaceholderText("Enter your full name"),
            { target: { value: "Test User" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Enter your email"),
            { target: { value: "test@example.com" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Create a password"),
            { target: { value: "password123" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Confirm your password"),
            { target: { value: "password123" } }
        );

        fireEvent.click(screen.getByRole("button", {
            name: "Create Account"
        }));

        await waitFor(() => {
            expect(API.post).toHaveBeenCalledWith("/auth/register", {
                name: "Test User",
                email: "test@example.com",
                password: "password123"
            });
        });
    });

    it("should navigate to Login after successful registration", async () => {
        API.post.mockResolvedValue({ data: {} });

        renderRegister();

        fireEvent.change(
            screen.getByPlaceholderText("Enter your full name"),
            { target: { value: "Test User" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Enter your email"),
            { target: { value: "test@example.com" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Create a password"),
            { target: { value: "password123" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Confirm your password"),
            { target: { value: "password123" } }
        );

        fireEvent.click(screen.getByRole("button", {
            name: "Create Account"
        }));

        await waitFor(() => {
            expect(screen.getByTestId("current-location"))
                .toHaveTextContent("/login");
        });

        expect(window.alert).toHaveBeenCalledWith(
            "Registration successful! Please sign in."
        );
    });

    it("should display API error message when registration fails", async () => {
        API.post.mockRejectedValue({
            response: {
                data: {
                    message: "Email already exists"
                }
            }
        });

        renderRegister();

        fireEvent.change(
            screen.getByPlaceholderText("Enter your full name"),
            { target: { value: "Test User" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Enter your email"),
            { target: { value: "test@example.com" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Create a password"),
            { target: { value: "password123" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Confirm your password"),
            { target: { value: "password123" } }
        );

        fireEvent.click(screen.getByRole("button", {
            name: "Create Account"
        }));

        expect(await screen.findByText("Email already exists"))
            .toBeInTheDocument();
    });

    it("should display default error when API fails without a message", async () => {
        API.post.mockRejectedValue(new Error("Network error"));

        renderRegister();

        fireEvent.change(
            screen.getByPlaceholderText("Enter your full name"),
            { target: { value: "Test User" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Enter your email"),
            { target: { value: "test@example.com" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Create a password"),
            { target: { value: "password123" } }
        );

        fireEvent.change(
            screen.getByPlaceholderText("Confirm your password"),
            { target: { value: "password123" } }
        );

        fireEvent.click(screen.getByRole("button", {
            name: "Create Account"
        }));

        expect(
            await screen.findByText(
                "Registration failed. Please try again."
            )
        ).toBeInTheDocument();
    });

    it("should display Sign In link", () => {
        renderRegister();

        expect(screen.getByRole("link", { name: "Sign In" }))
            .toHaveAttribute("href", "/login");
    });

});