import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CollectLandingPage } from "./collectLandingPage";
import { StartCollectionPage, KINDS } from "./startCollectionPage";
import { COLLECT_LANDINGS } from "./landings";
import { COLLECT, LIFETIME, WEDDING_LIFETIME } from "./collectMeta";
import { buildSitemap, PUBLIC_ROUTES } from "../../../utils/seo";
import { EXAMPLE_IMAGES } from "../gifts/giftPage";

vi.mock("../../../layout/navBars/navBar", () => ({ default: () => <nav /> }));
vi.mock("../../../services/collectionService", async (original) => ({
    ...(await original<typeof import("../../../services/collectionService")>()),
    savedCollections: () => [],
}));

const wedding = COLLECT_LANDINGS.find((l) => l.kind === "wedding")!;
const gift = COLLECT_LANDINGS.find((l) => l.kind === "gift")!;

const open = (path: string) =>
    render(
        <HelmetProvider>
            <MemoryRouter initialEntries={[path]}>
                <Routes>
                    <Route path="/collect" element={<StartCollectionPage />} />
                    {COLLECT_LANDINGS.map((landing) => <Route key={landing.path} path={`/${landing.path}`} element={<CollectLandingPage landing={landing} />} />)}
                </Routes>
            </MemoryRouter>
        </HelmetProvider>,
    );

describe("the group-collage landing pages", () => {
    it("have their own paths under collect/, kinds the start page knows, and search text within the limits seo.ts checks", () => {
        expect(new Set(COLLECT_LANDINGS.map((l) => l.path)).size).toBe(COLLECT_LANDINGS.length);
        for (const landing of COLLECT_LANDINGS) {
            expect(landing.path.startsWith("collect/")).toBe(true);
            expect(KINDS.some((k) => k.template === landing.kind)).toBe(true);
            expect(landing.title.length).toBeLessThanOrEqual(70);
            expect(landing.description.length).toBeLessThanOrEqual(170);
            expect(landing.ideas.length).toBeGreaterThanOrEqual(3);
            expect(EXAMPLE_IMAGES[landing.example]).toBeTruthy();
        }
        expect(new Set(COLLECT_LANDINGS.map((l) => l.title)).size).toBe(COLLECT_LANDINGS.length);
        expect(COLLECT_LANDINGS.every((l) => l.title !== COLLECT.title && l.description !== COLLECT.description)).toBe(true);
    });

    it("are in the sitemap, so people can find them by searching", () => {
        const sitemap = buildSitemap();
        for (const landing of COLLECT_LANDINGS) {
            expect(PUBLIC_ROUTES.some((route) => route.path === landing.path)).toBe(true);
            expect(sitemap).toContain(`/${landing.path}/`);
        }
    });

    it("show the heading, the ideas and how it works", () => {
        open(`/${wedding.path}`);
        expect(screen.getByRole("heading", { level: 1, name: wedding.heading })).toBeTruthy();
        for (const idea of wedding.ideas) expect(screen.getByText(idea.title)).toBeTruthy();
        for (const step of wedding.steps) expect(screen.getByText(step)).toBeTruthy();
    });

    it("tell search engines their own address and title, so two landing pages are never mistaken for one", async () => {
        for (const landing of COLLECT_LANDINGS) {
            document.head.innerHTML = "";
            const { unmount } = open(`/${landing.path}`);
            await waitFor(() => expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(`https://collagecreations.org/${landing.path}/`));
            expect(document.title).toBe(landing.title);
            expect(document.head.querySelector('meta[name="description"]')?.getAttribute("content")).toBe(landing.description);
            unmount();
        }
    });

    it("say how long a collection is kept, in the same words as the start page", () => {
        for (const landing of COLLECT_LANDINGS) {
            document.body.innerHTML = "";
            open(`/${landing.path}`);
            const words = landing.kind === "wedding" ? WEDDING_LIFETIME : LIFETIME;
            expect(screen.getByText(new RegExp(words.slice(0, 60)))).toBeTruthy();
        }
    });

    it("open the start page with the kind already chosen and its note and goal filled in", () => {
        open(`/${gift.path}`);
        fireEvent.click(screen.getAllByRole("button", { name: gift.button })[0]);
        expect(screen.getByLabelText("Start a collection")).toBeTruthy();
        const surprise = KINDS.find((k) => k.template === "gift")!;
        expect((screen.getByLabelText(/A note for the people/) as HTMLTextAreaElement).value).toBe(surprise.message);
        expect((screen.getByLabelText(/How many photos/) as HTMLInputElement).value).toBe(String(surprise.goal));
        expect(screen.getByRole("button", { name: /Surprise gift/ }).getAttribute("aria-pressed")).toBe("true");
    });

    it("send the wedding page to the wedding kind, not the gift kind", () => {
        open(`/${wedding.path}`);
        fireEvent.click(screen.getAllByRole("button", { name: wedding.button })[0]);
        expect(screen.getByRole("button", { name: /^Wedding/ }).getAttribute("aria-pressed")).toBe("true");
        expect(screen.getByRole("button", { name: /Surprise gift/ }).getAttribute("aria-pressed")).toBe("false");
    });
});

describe("the start page", () => {
    it("shows no form until a kind is chosen, and ignores a kind it does not know", () => {
        open("/collect");
        expect(screen.queryByLabelText("Start a collection")).toBeNull();
        document.body.innerHTML = "";
        open("/collect?kind=nonsense");
        expect(screen.queryByLabelText("Start a collection")).toBeNull();
    });

    it("opens with the kind from the address when there is one", () => {
        open("/collect?kind=memorial");
        expect(screen.getByRole("button", { name: /Memorial/ }).getAttribute("aria-pressed")).toBe("true");
        expect(screen.getByLabelText("Start a collection")).toBeTruthy();
    });

    it("say a wedding is kept 12 months on every wedding page, and 30 days on the others", () => {
        const { unmount } = open(`/${wedding.path}`);
        expect(screen.getByText(/kept 12 months after the last photo/)).toBeTruthy();
        unmount();
        open(`/${gift.path}`);
        expect(screen.getByText(/kept 30 days after the last photo/)).toBeTruthy();
        expect(screen.queryByText(/12 months/)).toBeNull();
    });

    it("lists its landing pages as a sentence, with the links separated", () => {
        open("/collect");
        const sentence = screen.getByText(/^Ideas:/).textContent;
        expect(sentence).toBe("Ideas: wedding collection or wedding photo wall or group gift.");
    });

    it("links to each landing page", () => {
        open("/collect");
        for (const landing of COLLECT_LANDINGS) {
            const text = landing.button.replace(/^Start an? /, "");
            expect(screen.getByRole("link", { name: text }).getAttribute("href")).toBe(`/${landing.path}`);
        }
    });
});
