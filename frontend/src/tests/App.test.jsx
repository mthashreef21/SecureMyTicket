import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

describe("Frontend Testing", () => {
    it("should render a heading", () => {
        render(<h1>SecureMyTicket</h1>);

        expect(
            screen.getByRole("heading", { name: "SecureMyTicket" })
        ).toBeInTheDocument();
    });
});