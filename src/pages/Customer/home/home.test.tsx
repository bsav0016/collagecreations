import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Home from "./home";

vi.mock("../../../layout/navBars/navBar", () => ({ default: () => <nav /> }));
vi.mock("../../../layout/footer/footer", () => ({ default: () => <footer /> }));
vi.mock("../../../components/seasonBanner/seasonBanner", () => ({ SeasonBanner: () => null }));
vi.mock("../../../context/databaseContext", () => ({ useLocalDatabase: () => ({ setVariable: vi.fn(), loadVariable: vi.fn(), deleteVariable: vi.fn() }) }));

const open = () =>
    render(
        <HelmetProvider>
            <MemoryRouter>
                <Home />
            </MemoryRouter>
        </HelmetProvider>,
    );

describe("the home page", () => {
    it("tells a visitor they need just 5 photos, with a short, plain first screen", () => {
        open();
        expect(screen.getByText("You need just 5 of your own photos to start.")).toBeTruthy();
        const hero = screen.getByRole("heading", { level: 1 }).parentElement!;
        expect(hero.textContent!.length).toBeLessThan(400);
        expect(document.body.textContent).not.toContain("high-resolution mosaic");
    });

    it("shows the tappable examples right after the first screen and before the three choices", () => {
        open();
        const strip = document.querySelector('section[aria-label="Example collages"]')!;
        const choices = screen.getByText("Choose Your Collage Type").closest("section")!;
        expect(strip).toBeTruthy();
        expect(strip.compareDocumentPosition(choices) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("lists the three choices in the same words and order as the builder, Words first, with limits under Details", () => {
        open();
        const tabs = screen.getAllByRole("button", { pressed: false }).concat(screen.getAllByRole("button", { pressed: true })).map((b) => b.textContent);
        for (const label of ["Words", "Symbols", "Photos"]) expect(tabs).toContain(label);
        const choices = screen.getByText("Choose Your Collage Type").closest("section")!;
        const titles = within(choices).getAllByText(/^(Words|A symbol|A photo)$/).map((el) => el.textContent);
        expect(titles).toEqual(["Words", "A symbol", "A photo"]);
        expect(document.querySelectorAll("details")).toHaveLength(3);
        expect(document.body.textContent).not.toContain("Considerations");
    });

    it("keeps the words example selected at first, and switching the tab changes the picture", () => {
        open();
        expect(screen.getByAltText("Words collage example")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Photos" }));
        expect(screen.getByAltText("A photo collage example")).toBeTruthy();
    });

    it("the example tabs and the Details toggles are at least 44 pixels tall (a thumb)", () => {
        open();
        for (const name of ["Words", "Symbols", "Photos"]) expect(screen.getByRole("button", { name }).className, name).toMatch(/\bmin-h-11\b/);
        const toggles = Array.from(document.querySelectorAll("summary"));
        expect(toggles.length).toBeGreaterThan(0);
        for (const summary of toggles) expect(summary.className).toMatch(/\bpy-3\b/);
    });

    it("the three collage types are headings under 'Choose Your Collage Type'", () => {
        open();
        const section = screen.getByText("Choose Your Collage Type").closest("section")!;
        expect(within(section).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Words", "A symbol", "A photo"]);
    });

    it("the big picture at the top offers a half-size copy to phones, and the full-size one to a mouse (it zooms)", () => {
        open();
        const hero = screen.getByRole("img", { name: "Words collage example" });
        expect(hero.getAttribute("src")).toMatch(/exampleTextCollage.*\.png/);
        expect(hero.getAttribute("srcset")).toMatch(/exampleTextCollage-1000.*\.webp 1000w, .*exampleTextCollage.*\.png 2067w/);
        expect(hero.getAttribute("sizes")).toBe("(hover: hover) 2067px, 333px");
        // on a 3x phone screen the browser needs width x 3 pixels: it must fit the half-size copy, or the phone would fetch the big picture anyway
        expect(333 * 3).toBeLessThanOrEqual(1000);
        expect(Number(/(\d+)px$/.exec(hero.getAttribute("sizes")!)?.[1]) * 3).toBeLessThanOrEqual(1000);
    });

    it("the three cards lower down use the half-size copies", () => {
        open();
        const section = screen.getByText("Choose Your Collage Type").closest("section")!;
        const sources = within(section).getAllByRole("img").map((img) => img.getAttribute("src") ?? "");
        expect(sources).toHaveLength(3);
        for (const src of sources) expect(src).toMatch(/-1000.*\.webp/);
    });
});
