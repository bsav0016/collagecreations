import { MemoryRouter } from "react-router-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import NavBar from "./navBar";

vi.mock("../../context/customerAuthContext", () => ({ useCustomerAuth: () => ({ customerToken: null, customerEmail: "", signOut: vi.fn() }) }));

const open = () => render(<MemoryRouter initialEntries={["/support"]}><NavBar /></MemoryRouter>);

describe("the header", () => {
    it("the logo is a real link to the home page, so a keyboard, a screen reader and 'open in a new tab' all work", () => {
        open();
        const link = screen.getByRole("link", { name: "Collage Creations home" });
        expect(link.getAttribute("href")).toBe("/");
        expect(link.querySelector("img")).toBeTruthy();
    });

    it("the logo can be reached with the Tab key (it was a clickable picture that keyboards skipped)", () => {
        open();
        const link = screen.getByRole("link", { name: "Collage Creations home" });
        expect(link.tabIndex).toBeGreaterThanOrEqual(0);
        expect(screen.queryByRole("img", { name: "Collage Creations Logo" })).toBeNull();
    });

    it("the menu button and the light/dark button are at least 44 pixels (a thumb), and the menu button says if it is open", () => {
        open();
        const menu = screen.getByRole("button", { name: "Toggle menu" });
        expect(menu.className).toMatch(/\bh-11\b/);
        expect(menu.className).toMatch(/\bw-11\b/);
        expect(menu.getAttribute("aria-expanded")).toBe("false");
        fireEvent.click(menu);
        expect(screen.getByRole("button", { name: "Toggle menu" }).getAttribute("aria-expanded")).toBe("true");
        const theme = screen.getByRole("button", { name: /Switch to (dark|light) mode/ });
        expect(theme.className).toMatch(/\bh-11\b/);
        expect(theme.className).toMatch(/\bw-11\b/);
    });

    it("tapping the logo while the menu is open closes the menu", () => {
        open();
        fireEvent.click(screen.getByRole("button", { name: "Toggle menu" }));
        expect(screen.getByRole("button", { name: "Gift Ideas" })).toBeTruthy();
        fireEvent.click(screen.getByRole("link", { name: "Collage Creations home" }));
        expect(screen.queryByRole("button", { name: "Gift Ideas" })).toBeNull();
        expect(screen.getByRole("button", { name: "Toggle menu" }).getAttribute("aria-expanded")).toBe("false");
    });

    it("names its navigation, so a screen reader can tell it from the footer's", () => {
        open();
        expect(screen.getByRole("navigation", { name: "Main" })).toBeTruthy();
    });
});
