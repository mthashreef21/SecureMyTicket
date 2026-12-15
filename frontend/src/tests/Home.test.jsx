import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

import Home from "../Pages/Home";
import API from "../services/api";

import { setMovies, setLoading, setError } from "../redux/Slices/movieSlice";

// Mock Redux
const { mockDispatch, mockUseSelector } = vi.hoisted(() => ({
    mockDispatch: vi.fn(),
    mockUseSelector: vi.fn()
}));

vi.mock("react-redux", () => ({
    useDispatch: () => mockDispatch,
    useSelector: mockUseSelector
}));

// Mock API
vi.mock("../services/api", () => ({
    default: {
        get: vi.fn()
    }
}));

// Mock child components
vi.mock("../Components/Navbar", () => ({
    default: () => <nav>Navbar</nav>
}));

vi.mock("../Components/Hero", () => ({
    default: () => <section>Hero Section</section>
}));

vi.mock("../Components/MovieCard", () => ({
    default: ({ movie }) => <div>{movie.title}</div>
}));

const mockMovies = [
    { _id: "1", title: "King 2026" },
    { _id: "2", title: "Avengers: Doomsday" }
];

const mockState = {
    movies: {
        movies: mockMovies,
        loading: false,
        error: null
    }
};

describe("Home Page Tests", () => {

    beforeEach(() => {
        vi.clearAllMocks();

        mockUseSelector.mockImplementation(
            (selector) => selector(mockState)
        );
    });

    // Test 1: Render Home Page
    it("should render the Home page", () => {
        render(<Home />);

        expect(screen.getByText("Navbar")).toBeInTheDocument();
        expect(screen.getByText("Hero Section")).toBeInTheDocument();
        expect(
            screen.getByText("Available Movies")
        ).toBeInTheDocument();
    });

    // Test 2: Fetch movies from API
    it("should fetch movies from the backend", async () => {
        API.get.mockResolvedValue({
            data: { data: mockMovies }
        });

        render(<Home />);

        await waitFor(() => {
            expect(API.get).toHaveBeenCalledWith("/movies");
        });
    });

    // Test 3: Display loading message
    it("should display loading message", () => {
        mockUseSelector.mockImplementation((selector) =>
            selector({
                movies: {
                    movies: [],
                    loading: true,
                    error: null
                }
            })
        );

        render(<Home />);

        expect(
            screen.getByText("Loading movies...")
        ).toBeInTheDocument();
    });

    // Test 4: Display movie cards
    it("should display movie cards", () => {
        render(<Home />);

        expect(screen.getByText("King 2026")).toBeInTheDocument();

        expect(
            screen.getByText("Avengers: Doomsday")
        ).toBeInTheDocument();
    });

    // Test 5: Display error message
    it("should display error when API request fails", async () => {
        API.get.mockRejectedValue(new Error("Network Error"));

        mockUseSelector.mockImplementation((selector) =>
            selector({
                movies: {
                    movies: [],
                    loading: false,
                    error: "Failed to load movies"
                }
            })
        );

        const consoleSpy = vi
            .spyOn(console, "log")
            .mockImplementation(() => {});

        render(<Home />);

        expect(
            screen.getByText("Failed to load movies")
        ).toBeInTheDocument();

        await waitFor(() => {
            expect(API.get).toHaveBeenCalledWith("/movies");
        });

        consoleSpy.mockRestore();
    });

});