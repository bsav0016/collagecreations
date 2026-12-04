import { MemoryRouter } from "react-router-dom";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Footer from "./footer";

const LINKS: Record<string, string> = {
    "Gift Ideas": "/gifts", "Examples": "/examples", "Group Collage": "/collect", "Photographers": "/photographers",
    "Terms of Service": "/terms", "Privacy Policy": "/privacy", "Refund & Return Policy": "/refund-policy", "Support": "/support",
};

describe("the footer", () => {
    const open = () => render(<MemoryRouter><Footer /></MemoryRouter>);

    it("keeps every link it had", () => {
        open();
        const nav = within(screen.getByRole("contentinfo")).getByRole("navigation");
        for (const [name, href] of Object.entries(LINKS)) expect(within(nav).getByRole("link", { name }).getAttribute("href")).toBe(href);
        expect(within(nav).getAllByRole("link")).toHaveLength(Object.keys(LINKS).length);
    });

    it("makes each link at least 44 pixels tall, so a thumb can hit one without hitting its neighbour", () => {
        open();
        for (const name of Object.keys(LINKS)) {
            const link = screen.getByRole("link", { name });
            expect(link.className, name).toMatch(/\bmin-h-11\b/);
            expect(link.className, name).toMatch(/\binline-flex\b/);
        }
    });

    it("lets the links wrap onto more lines on a narrow screen", () => {
        open();
        expect(screen.getByRole("navigation").className).toMatch(/\bflex-wrap\b/);
    });

    it("names its navigation, so a screen reader can tell it from the header's", () => {
        open();
        expect(screen.getByRole("navigation", { name: "Footer" })).toBeTruthy();
    });
});
