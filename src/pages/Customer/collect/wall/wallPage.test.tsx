import { StrictMode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { trackEvent } from "../../../../utils/analytics";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as service from "../../../../services/collectionService";
import { WallPage } from "./wallPage";

vi.mock("qrcode", () => ({ default: { toDataURL: vi.fn(async () => "data:image/png;base64,QR") } }));
vi.mock("../../../../services/collectionService", async (original) => ({ ...(await original<typeof import("../../../../services/collectionService")>()), getWall: vi.fn() }));

vi.mock("../../../../utils/analytics", () => ({ trackEvent: vi.fn() }));
const api = vi.mocked(service);
const answer = (over: Partial<service.CollectionWall> = {}): service.CollectionWall => ({
    title: "Sam and Alex", organizer_name: "Sam", message: "", event_date: null, is_open: true, join_token: "JOIN", photo_count: 0, revision: 0, has_more: false, photos: [], ...over,
});
const photo = (id: number, name = "") => ({ id, order: id, contributor_name: name, added_at: "2026-12-12T20:00:00Z" });
const run = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

const open = () =>
    render(
        <HelmetProvider>
            <MemoryRouter initialEntries={["/collect/wall/WALL"]}>
                <Routes>
                    <Route path="/collect/wall/:token" element={<WallPage />} />
                </Routes>
            </MemoryRouter>
        </HelmetProvider>,
    );

const shownSrc = () => (screen.queryAllByRole("img").map((img) => img.getAttribute("src")).find((src) => src?.includes("/photos/")) ?? "");

beforeEach(() => {
    vi.useFakeTimers();
    api.getWall.mockReset();
});
afterEach(() => {
    vi.useRealTimers();
    delete (navigator as unknown as { wakeLock?: unknown }).wakeLock;
});

describe("the wall screen", () => {
    it("waits for the first photo and shows the code to scan", async () => {
        api.getWall.mockResolvedValue(answer());
        open();
        await run(0);
        expect(screen.getByRole("heading", { name: "Sam and Alex" })).toBeTruthy();
        expect(screen.getByText("The first photo will appear here.")).toBeTruthy();
        expect(screen.getByAltText("Code to scan to add your photos")).toBeTruthy();
        expect(screen.getByText("Scan to add your photos")).toBeTruthy();
    });

    it("shows no code once the collection has stopped taking photos", async () => {
        api.getWall.mockResolvedValue(answer({ is_open: false }));
        open();
        await run(0);
        expect(screen.queryByAltText("Code to scan to add your photos")).toBeNull();
    });

    it("shows the newest photo first, with the guest's name, loaded from the wall link", async () => {
        api.getWall.mockResolvedValue(answer({ photos: [photo(1, "Aunt May"), photo(2, "Joe")], photo_count: 2 }));
        open();
        await run(0);
        expect(shownSrc()).toContain("/api/collections/wall/WALL/photos/2/");
        expect(screen.getByText("Joe")).toBeTruthy();
        expect(screen.queryByText("Aunt May")).toBeNull();
        expect(screen.getByAltText("A photo from Joe")).toBeTruthy();
    });

    it("starts on the newest photo even where React runs each effect twice (development)", async () => {
        api.getWall.mockResolvedValue(answer({ photos: [photo(1, "Aunt May"), photo(2, "Joe"), photo(3, "Priya")] }));
        render(
            <StrictMode>
                <HelmetProvider>
                    <MemoryRouter initialEntries={["/collect/wall/WALL"]}>
                        <Routes>
                            <Route path="/collect/wall/:token" element={<WallPage />} />
                        </Routes>
                    </MemoryRouter>
                </HelmetProvider>
            </StrictMode>,
        );
        await run(0);
        expect(screen.getByText("Priya")).toBeTruthy();
    });

    it("moves on to the older photo after a few seconds, even though the screen asks for news in between", async () => {
        api.getWall.mockResolvedValue(answer({ photos: [photo(1, "Aunt May"), photo(2, "Joe")] }));
        open();
        await run(0);
        expect(screen.getByText("Joe")).toBeTruthy();
        await run(4000);                       // a poll answers here and must not restart the picture's time
        expect(screen.getByText("Joe")).toBeTruthy();
        expect(api.getWall.mock.calls.length).toBeGreaterThan(1);
        await run(3000);                       // 7 s in: past the 6.5 s a picture stays up
        expect(screen.getByText("Aunt May")).toBeTruthy();
    });

    it("shows a photo that arrives while it is running as the next one", async () => {
        api.getWall
            .mockResolvedValueOnce(answer({ photos: [photo(1, "Aunt May"), photo(2, "Joe")] }))
            .mockResolvedValue(answer({ photos: [photo(3, "New guest")] }));
        open();
        await run(0);
        expect(screen.getByText("Joe")).toBeTruthy();
        await run(4000);                       // the news arrives (in steps, as it does in a browser: React shows each answer before the next timer runs)
        await run(3000);
        expect(screen.getByText("New guest")).toBeTruthy();
    });

    it("switches to a grid of the newest photos and back, with the g key as well as the button", async () => {
        api.getWall.mockResolvedValue(answer({ photos: [photo(1, "Aunt May"), photo(2, "Joe")] }));
        open();
        await run(0);
        fireEvent.click(screen.getByRole("button", { name: "Show grid" }));
        expect(screen.getAllByRole("listitem")).toHaveLength(2);
        expect(screen.getAllByRole("listitem")[0].textContent).toContain("Joe");   // newest first
        fireEvent.keyDown(window, { key: "g" });
        expect(screen.queryAllByRole("listitem")).toHaveLength(0);
        expect(screen.getByRole("button", { name: "Show grid" })).toBeTruthy();
    });

    it("says how many more photos there are than the grid shows", async () => {
        const many = Array.from({ length: 60 }, (_, i) => photo(i + 1));
        api.getWall.mockResolvedValue(answer({ photos: many }));
        open();
        await run(0);
        fireEvent.click(screen.getByRole("button", { name: "Show grid" }));
        expect(screen.getAllByRole("listitem")).toHaveLength(48);
        expect(screen.getByText("and 12 more in the slideshow")).toBeTruthy();
    });

    it("says so when the organizer has paused the wall, and shows photos again when it is back", async () => {
        api.getWall
            .mockRejectedValueOnce(new service.CollectionError(409, "The wall is not on right now."))
            .mockResolvedValue(answer({ photos: [photo(1, "Joe")] }));
        open();
        await run(0);
        expect(screen.getByRole("heading", { name: "The wall is paused" })).toBeTruthy();
        await run(10000);
        expect(screen.getByText("Joe")).toBeTruthy();
    });

    it("says so when there is no such wall", async () => {
        api.getWall.mockRejectedValue(new service.CollectionError(404, "That wall was not found."));
        open();
        await run(0);
        expect(screen.getByRole("heading", { name: "This wall was not found" })).toBeTruthy();
    });

    it("keeps the photos up and says it is reconnecting when the connection drops", async () => {
        api.getWall
            .mockResolvedValueOnce(answer({ photos: [photo(1, "Joe")] }))
            .mockRejectedValue(new service.CollectionError(0, "Could not reach the server."));
        open();
        await run(0);
        await run(4000 + 8000);
        expect(screen.getByText("Joe")).toBeTruthy();
        expect(screen.getByRole("status").textContent).toContain("Reconnecting");
    });

    it("is kept out of search results", async () => {
        vi.useRealTimers();   // the page's title and meta tags are written on animation frames, which fake timers hold back
        api.getWall.mockResolvedValue(answer());
        open();
        await waitFor(() => expect(document.head.querySelector('meta[name="robots"]')?.getAttribute("content")).toContain("noindex"));
    });

    it("asks the browser to keep the screen awake", async () => {
        const release = vi.fn(async () => {});
        const request = vi.fn(async () => ({ release }));
        Object.defineProperty(navigator, "wakeLock", { value: { request }, configurable: true });
        api.getWall.mockResolvedValue(answer());
        const view = open();
        await run(0);
        expect(request).toHaveBeenCalledWith("screen");
        view.unmount();
        expect(release).toHaveBeenCalled();
    });

    it("offers full screen only where the browser has it", async () => {
        api.getWall.mockResolvedValue(answer({ photos: [photo(1)] }));
        const view = open();
        await run(0);
        expect(screen.queryByRole("button", { name: "Full screen" })).toBeNull();
        view.unmount();
        Object.defineProperty(document, "fullscreenEnabled", { value: true, configurable: true });
        open();
        await run(0);
        expect(screen.getByRole("button", { name: "Full screen" })).toBeTruthy();
        Object.defineProperty(document, "fullscreenEnabled", { value: undefined, configurable: true });
    });
});

describe("counting screens", () => {
    it("counts a screen once when it first has a wall to show, however many times it asks for news", async () => {
        vi.mocked(trackEvent).mockClear();
        api.getWall.mockResolvedValue(answer({ photos: [photo(1, "Mia")], photo_count: 1 }));
        open();
        await run(0);
        await run(9000);
        expect(vi.mocked(trackEvent).mock.calls.filter(([name]) => name === "wall_opened")).toHaveLength(1);
    });

    it("does not count a wall that was not found", async () => {
        vi.mocked(trackEvent).mockClear();
        api.getWall.mockRejectedValue(new service.CollectionError(404, "gone"));
        open();
        await run(0);
        expect(vi.mocked(trackEvent)).not.toHaveBeenCalledWith("wall_opened");
    });
});
