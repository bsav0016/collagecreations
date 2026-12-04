import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ThemeToggle } from "./themeToggle";

describe("the light/dark button", () => {
    it("is a button with a name, and at least 44 pixels square", async () => {
        render(<ThemeToggle />);
        const button = await screen.findByRole("button", { name: /Switch to (dark|light) mode/ });
        expect(button.className).toMatch(/\bh-11\b/);
        expect(button.className).toMatch(/\bw-11\b/);
    });
});
