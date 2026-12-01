import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EXAMPLE_IMAGES, GiftsHubPage, OccasionPage } from "./giftPage";
import { GIFTS_HUB, OCCASIONS } from "./occasions";
import { PUBLIC_ROUTES } from "../../../utils/seo";

vi.mock("../../../layout/navBars/navBar", () => ({ default: () => <nav /> }));
const deadline = vi.hoisted(() => ({ value: null as string | null, valentines: null as string | null }));
vi.mock("./deadline", () => ({ get PRINT_ORDER_BY() { return deadline.value; }, get VALENTINES_PRINT_ORDER_BY() { return deadline.valentines; } }));

const open = (page: React.ReactElement) =>
    render(
        <HelmetProvider>
            <MemoryRouter initialEntries={["/here"]}>
                <Routes>
                    <Route path="/here" element={page} />
                    <Route path="/collage/:step" element={<p>The wizard</p>} />
                    <Route path="/gifts" element={<p>The hub</p>} />
                </Routes>
            </MemoryRouter>
        </HelmetProvider>,
    );

const christmas = OCCASIONS.find((occasion) => occasion.path === "gifts/christmas")!;
const memorial = OCCASIONS.find((occasion) => occasion.path === "gifts/memorial")!;
const valentines = OCCASIONS.find((occasion) => occasion.path === "gifts/valentines")!;

describe("the gift occasions", () => {
    it("have unique paths under gifts/ and search text within the limits seo.ts checks", () => {
        expect(new Set(OCCASIONS.map((o) => o.path)).size).toBe(OCCASIONS.length);
        for (const o of [...OCCASIONS, { ...GIFTS_HUB, path: GIFTS_HUB.path }]) {
            expect(o.path.startsWith("gifts")).toBe(true);
            expect(o.title.length).toBeLessThanOrEqual(70);
            expect(o.description.length).toBeLessThanOrEqual(170);
        }
    });

    it("are all listed for search, with the hub", () => {
        const paths = PUBLIC_ROUTES.map((r) => r.path);
        for (const o of OCCASIONS) expect(paths).toContain(o.path);
        expect(paths).toContain("gifts");
    });

    it("each have their own copy, so no two pages read alike", () => {
        for (const field of ["title", "description", "heading", "intro", "tip"] as const) {
            expect(new Set(OCCASIONS.map((o) => o[field])).size).toBe(OCCASIONS.length);
        }
        const ideaTitles = OCCASIONS.flatMap((o) => o.ideas.map((i) => i.title));
        expect(ideaTitles.length).toBeGreaterThanOrEqual(OCCASIONS.length * 3);
        for (const o of OCCASIONS) {
            expect(o.ideas.length).toBeGreaterThanOrEqual(3);
            expect(o.intro.length).toBeGreaterThan(80);
        }
    });

    it("show a picture that fits them: every page has a real example, and no picture is on more than three pages", () => {
        const count = new Map<string, number>();
        for (const o of OCCASIONS) {
            expect(EXAMPLE_IMAGES[o.example]?.src).toBeTruthy();
            count.set(o.example, (count.get(o.example) ?? 0) + 1);
        }
        expect(Math.max(...count.values())).toBeLessThanOrEqual(3);
        expect(count.size).toBeGreaterThanOrEqual(7);
        expect(new Set(OCCASIONS.map((o) => EXAMPLE_IMAGES[o.example].src)).size).toBe(count.size);
    });

    it("only promise symbols the product has (Heart, Flower, Paw, Rings)", () => {
        const text = JSON.stringify(OCCASIONS).toLowerCase();
        expect(text).not.toMatch(/\bcross\b|\bstar\b|\bdove\b/);
    });
});

describe("an occasion page", () => {
    it("shows its own example picture with matching alt text", () => {
        open(<OccasionPage occasion={valentines} />);
        const img = screen.getByAltText(EXAMPLE_IMAGES[valentines.example].alt) as HTMLImageElement;
        expect(img.getAttribute("src")).toBe(EXAMPLE_IMAGES["heart-red"].src);
        expect(screen.queryByAltText("A word made of many small photos")).toBeNull();
    });

    it("shows the heading, the ideas and a start button that opens the wizard", async () => {
        open(<OccasionPage occasion={memorial} />);
        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(memorial.heading);
        for (const idea of memorial.ideas) expect(screen.getByText(idea.title)).toBeTruthy();
        fireEvent.click(screen.getAllByRole("button", { name: "Start your collage" })[0]);
        expect(await screen.findByText("The wizard")).toBeTruthy();
    });

    it("links back to all gift ideas", async () => {
        open(<OccasionPage occasion={memorial} />);
        fireEvent.click(screen.getByRole("link", { name: "all gift ideas" }));
        expect(await screen.findByText("The hub")).toBeTruthy();
    });

    it("tells Christmas visitors a download is instant, and promises no print date until one is set", () => {
        deadline.value = null;
        open(<OccasionPage occasion={christmas} />);
        expect(screen.getByText(/Running out of time/)).toBeTruthy();
        expect(screen.queryByText(/order by/i)).toBeNull();
    });

    it("gives the last day to order a print once one is set", () => {
        deadline.value = "December 15";
        open(<OccasionPage occasion={christmas} />);
        expect(screen.getByText("December 15")).toBeTruthy();
        expect(screen.getByText(/For a printed collage, order by/)).toBeTruthy();
    });

    it("tells Valentine's visitors a download is instant, with no print date until one is set", () => {
        deadline.valentines = null;
        open(<OccasionPage occasion={valentines} />);
        expect(screen.getByText(/Running out of time/)).toBeTruthy();
        expect(screen.queryByText(/order by/i)).toBeNull();
    });

    it("gives the Valentine's print date once one is set, separately from Christmas", () => {
        deadline.valentines = "February 5";
        deadline.value = "December 15";
        open(<OccasionPage occasion={valentines} />);
        expect(screen.getByText("February 5")).toBeTruthy();
        expect(screen.queryByText("December 15")).toBeNull();
    });

    it("has no delivery note on other occasions", () => {
        open(<OccasionPage occasion={memorial} />);
        expect(screen.queryByText(/Running out of time/)).toBeNull();
    });
});

describe("the gifts hub", () => {
    it("links to every occasion", () => {
        open(<GiftsHubPage />);
        for (const o of OCCASIONS) {
            expect(screen.getByRole("link", { name: new RegExp(o.name) }).getAttribute("href")).toBe(`/${o.path}`);
        }
    });
});
