import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import Hero from "../Components/Hero";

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

describe("Hero Component Tests", () => {

    it("should render nothing when movie is not provided", () => {
        const { container } = render(
            <MemoryRouter>
                <Hero movie={null} />
            </MemoryRouter>
        );

        expect(container.querySelector("section")).toBeNull();
    });

    it("should render nothing when movie is undefined", () => {
        const { container } = render(
            <MemoryRouter>
                <Hero />
            </MemoryRouter>
        );

        expect(container.querySelector("section")).toBeNull();
    });

    it("should render the movie title", () => {
        render(
            <MemoryRouter>
                <Hero movie={mockMovie} />
            </MemoryRouter>
        );

        expect(
            screen.getByRole("heading", { name: "King 2026" })
        ).toBeInTheDocument();
    });

    it("should display movie genre and language", () => {
        render(
            <MemoryRouter>
                <Hero movie={mockMovie} />
            </MemoryRouter>
        );

        expect(screen.getByText("Action")).toBeInTheDocument();
        expect(screen.getByText("Hindi")).toBeInTheDocument();
    });

    it("should display Book Tickets and Watch Trailer buttons", () => {
        render(
            <MemoryRouter>
                <Hero movie={mockMovie} />
            </MemoryRouter>
        );

        expect(
            screen.getByRole("button", { name: /book tickets/i })
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", { name: /watch trailer/i })
        ).toBeInTheDocument();
    });

    it("should navigate to booking page when Book Tickets is clicked", () => {
        render(
            <MemoryRouter initialEntries={["/"]}>
                <Hero movie={mockMovie} />
                <LocationDisplay />
            </MemoryRouter>
        );

        fireEvent.click(
            screen.getByRole("button", { name: /book tickets/i })
        );

        expect(screen.getByTestId("current-location"))
            .toHaveTextContent("/booking/1");
    });

});