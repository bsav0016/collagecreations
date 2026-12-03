import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PartnerLinkPage } from "./partnerLinkPage";
import { PhotographersPage } from "./photographersPage";
import { PHOTOGRAPHERS } from "./photographersMeta";
import { savedPartnerCode } from "../../../utils/partnerCode";
import { trackEvent } from "../../../utils/analytics";
import { buildSitemap, PUBLIC_ROUTES } from "../../../utils/seo";
import robots from "../../../../public/robots.txt?raw";

vi.mock("../../../layout/navBars/navBar", () => ({ default: () => <nav /> }));
vi.mock("../../../utils/analytics", () => ({ trackEvent: vi.fn() }));

const open = (path: string) =>
    render(
        <HelmetProvider>
            <MemoryRouter initialEntries={[path]}>
                <Routes>
                    <Route path="/p/:code" element={<PartnerLinkPage />} />
                    <Route path="/photographers" element={<PhotographersPage />} />
                    <Route path="/collage/:step" element={<p>The wizard</p>} />
                    <Route path="/support" element={<p>Support</p>} />
                    <Route path="/examples" element={<p>Examples</p>} />
                </Routes>
            </MemoryRouter>
        </HelmetProvider>,
    );

beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
});

describe("a photographer's link", () => {
    it("keeps the code, counts the visit, and offers to make a collage with the discount saved", () => {
        open("/p/JanePhoto");
        expect(screen.getByRole("heading", { name: "Your discount is saved" })).toBeTruthy();
        expect(savedPartnerCode()).toBe("JanePhoto");
        expect(trackEvent).toHaveBeenCalledWith("partner_link_visit", { code: "JanePhoto" });
    });

    it("goes on to the collage builder from its button", async () => {
        open("/p/JanePhoto");
        fireEvent.click(screen.getByRole("button", { name: "Make my collage" }));
        expect(await screen.findByText("The wizard")).toBeTruthy();
    });

    it("keeps nothing and says so when the code does not look right", () => {
        open("/p/a%20b%20c");
        expect(screen.getByRole("heading", { name: "That link does not look right" })).toBeTruthy();
        expect(savedPartnerCode()).toBeNull();
        expect(trackEvent).not.toHaveBeenCalled();
    });

    it("is kept out of search results", async () => {
        open("/p/JanePhoto");
        await waitFor(() => expect(document.head.querySelector('meta[name="robots"]')?.getAttribute("content")).toContain("noindex"));
        expect(robots).toContain("Disallow: /p/");
    });
});

describe("the photographers page", () => {
    it("explains how it works and where it fits, and promises no commission figure", () => {
        open("/photographers");
        expect(screen.getByRole("heading", { level: 1, name: "A collage from every client gallery" })).toBeTruthy();
        expect(screen.getByText("How it works")).toBeTruthy();
        expect(screen.getByText("Where it fits")).toBeTruthy();
        expect(document.body.textContent).not.toMatch(/\d+\s?%/);
    });

    it("sends an applicant to support from either button", async () => {
        open("/photographers");
        const buttons = screen.getAllByRole("button", { name: "Apply to join" });
        expect(buttons).toHaveLength(2);
        fireEvent.click(buttons[0]);
        expect(await screen.findByText("Support")).toBeTruthy();
    });

    it("has its own search title, description and address, and is in the sitemap", async () => {
        open("/photographers");
        await waitFor(() => expect(document.title).toBe(PHOTOGRAPHERS.title));
        expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("https://collagecreations.org/photographers/");
        expect(PHOTOGRAPHERS.title.length).toBeLessThanOrEqual(70);
        expect(PHOTOGRAPHERS.description.length).toBeLessThanOrEqual(170);
        expect(PUBLIC_ROUTES.some((route) => route.path === PHOTOGRAPHERS.path)).toBe(true);
        expect(buildSitemap()).toContain("/photographers/");
    });
});
