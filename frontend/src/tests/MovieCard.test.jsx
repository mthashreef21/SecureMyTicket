import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import MovieCard from "../Components/MovieCard";

const mockMovie = {
    movieId: 1,
    title: "King 2026",
    genre: "Action",
    language: "Hindi",
    poster: "/uploads/king.jpg"
};

function LocationDisplay() {
    const location = useLocation();
    return <p data-testid="current-location">{location.pathname}</p>;
}

describe("MovieCard Component Tests", () => {

    it("should render the movie title", () => {
        render(
            <MemoryRouter>
                <MovieCard movie={mockMovie} />
            </MemoryRouter>
        );

        expect(
            screen.getByRole("heading", { name: "King 2026" })
        ).toBeInTheDocument();
    });

    it("should display movie genre and language", () => {
        render(
            <MemoryRouter>
                <MovieCard movie={mockMovie} />
            </MemoryRouter>
        );

        expect(screen.getByText("Action")).toBeInTheDocument();
        expect(screen.getByText("Hindi")).toBeInTheDocument();
    });

    it("should display the movie poster", () => {
        render(
            <MemoryRouter>
                <MovieCard movie={mockMovie} />
            </MemoryRouter>
        );

        const poster = screen.getByRole("img");

        expect(poster).toHaveAttribute(
            "src",
            "http://localhost:3000/uploads/king.jpg"
        );
    });

    it("should display fallback image when poster is missing", () => {
        render(
            <MemoryRouter>
                <MovieCard movie={{ ...mockMovie, poster: null }} />
            </MemoryRouter>
        );

        expect(screen.getByRole("img")).toHaveAttribute(
            "src",
            "https://placehold.co/400x600/1f2937/ffffff?text=No+Poster"
        );
    });

    it("should display Book Tickets button", () => {
        render(
            <MemoryRouter>
                <MovieCard movie={mockMovie} />
            </MemoryRouter>
        );

        expect(
            screen.getByRole("button", { name: /book tickets/i })
        ).toBeInTheDocument();
    });

    it("should navigate to booking page when Book Tickets is clicked", () => {
        render(
            <MemoryRouter initialEntries={["/"]}>
                <MovieCard movie={mockMovie} />
                <LocationDisplay />
            </MemoryRouter>
        );

        fireEvent.click(
            screen.getByRole("button", { name: /book tickets/i })
        );

        expect(screen.getByTestId("current-location"))
            .toHaveTextContent("/booking/1");
    });

    it("should display fallback image when poster fails to load", () => {
        render(
            <MemoryRouter>
                <MovieCard movie={mockMovie} />
            </MemoryRouter>
        );

        const poster = screen.getByRole("img");

        fireEvent.error(poster);

        expect(poster).toHaveAttribute(
            "src",
            "https://placehold.co/400x600/1f2937/ffffff?text=No+Poster"
        );
    });

});