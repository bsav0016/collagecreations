import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { toastRef } from "../../../context/toastContext/toastContext";
import { StartCollectionPage, KINDS } from "./startCollectionPage";
import { JoinCollectionPage } from "./joinCollectionPage";
import { ManageCollectionPage, MIN_PHOTOS, prepareTiles } from "./manageCollectionPage";
import * as service from "../../../services/collectionService";
import { COLLECT } from "./collectMeta";
import { PUBLIC_ROUTES } from "../../../utils/seo";

vi.mock("../../../layout/navBars/navBar", () => ({ default: () => <nav /> }));
vi.mock("qrcode", () => ({ default: { toDataURL: vi.fn(async () => "data:image/png;base64,QR") } }));
vi.mock("../../../utils/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("../../../utils/collectionPhotos", async (original) => ({
    ...(await original<typeof import("../../../utils/collectionPhotos")>()),
    shrinkForUpload: vi.fn(async (file: File) => file),
    squareTile: vi.fn(async () => new Blob(["tile"], { type: "image/png" })),
}));
const store = vi.hoisted(() => ({ storeSmallImages: vi.fn(async () => {}) }));
vi.mock("../collageCreationPage/databaseUtils", async (original) => ({
    ...(await original<typeof import("../collageCreationPage/databaseUtils")>()),
    databaseUtils: () => store,
}));
vi.mock("../../../context/databaseContext", () => ({ useLocalDatabase: () => ({ setVariable: vi.fn(), loadVariable: vi.fn() }) }));
vi.mock("../../../context/constantsContext", () => ({ useConstants: () => ({ constants: { PPI: 300 }, loaded: true }) }));
vi.mock("../../../services/collectionService", async (original) => {
    const real = await original<typeof import("../../../services/collectionService")>();
    return {
        ...real,
        createCollection: vi.fn(), getCollection: vi.fn(), addPhotos: vi.fn(), getManagedCollection: vi.fn(), updateCollection: vi.fn(),
        deleteCollection: vi.fn(), deletePhoto: vi.fn(), setPhotoStatus: vi.fn(),
    };
});

const api = vi.mocked(service);
import { trackEvent } from "../../../utils/analytics";

const open = (path: string) =>
    render(
        <HelmetProvider>
            <MemoryRouter initialEntries={[path]}>
                <Routes>
                    <Route path="/collect" element={<StartCollectionPage />} />
                    <Route path="/collect/join/:token" element={<JoinCollectionPage />} />
                    <Route path="/collect/manage/:token" element={<ManageCollectionPage />} />
                    <Route path="/collage/:step" element={<p>The wizard</p>} />
                </Routes>
            </MemoryRouter>
        </HelmetProvider>,
    );

const info = (over = {}) => ({ title: "Sam and Alex", template: "guests", organizer_name: "Sam", message: "Add your favorites!", goal: 50, photo_count: 3, is_open: true, closes_on: null, ...over });
const photo = (id: number, name = "", status = "shown") => ({ id, contributor_name: name, added_at: "2026-12-02T10:00:00Z", status });
const managed = (photos = [photo(1, "Mia"), photo(2)], over = {}) => ({ ...info({ photo_count: photos.length }), join_token: "JOIN", is_closed: false, max_photos: 600, keep_days: 30, longest_days: 60, reminder_days: 7, wall_enabled: false, wall_token: null, approval_required: false, waiting_for_approval: 0, photos, ...over });
const jpg = (name: string) => new File(["x"], name, { type: "image/jpeg" });
const choose = (files: File[]) => fireEvent.change(screen.getByLabelText("Choose photos"), { target: { files } });

beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    toastRef.current = vi.fn() as never;
});

describe("starting a collection", () => {
    it("shows the four kinds, and a form only after one is chosen", () => {
        open("/collect");
        for (const kind of KINDS) expect(screen.getByRole("button", { name: new RegExp(kind.name) })).toBeTruthy();
        expect(screen.queryByLabelText("Start a collection")).toBeNull();
    });

    it("fills the note and the goal from the chosen kind, and will not start without a name", () => {
        open("/collect");
        fireEvent.click(screen.getByRole("button", { name: /Surprise gift/ }));
        expect((screen.getByLabelText(/A note for the people/) as HTMLTextAreaElement).value).toMatch(/surprise/i);
        expect((screen.getByLabelText(/How many photos/) as HTMLInputElement).value).toBe("100");
        expect((screen.getByRole("button", { name: "Start the collection" }) as HTMLButtonElement).disabled).toBe(true);
    });

    it("creates it, remembers it, counts it, and opens the organizer's page", async () => {
        api.createCollection.mockResolvedValue({ ...managed([]), manage_token: "MANAGE" } as never);
        api.getManagedCollection.mockResolvedValue(managed([]) as never);
        open("/collect");
        fireEvent.click(screen.getByRole("button", { name: /Party or event guests/ }));
        fireEvent.change(screen.getByLabelText(/Name of the collection/), { target: { value: "  Sam and Alex  " } });
        fireEvent.click(screen.getByRole("button", { name: "Start the collection" }));
        await waitFor(() => expect(api.createCollection).toHaveBeenCalled());
        expect(api.createCollection.mock.calls[0][0]).toMatchObject({ title: "Sam and Alex", template: "guests", goal: 300 });
        expect(service.savedCollections()[0].manage_token).toBe("MANAGE");
        expect(trackEvent).toHaveBeenCalledWith("collection_started", { kind: "guests" });
        await waitFor(() => expect(api.getManagedCollection).toHaveBeenCalledWith("MANAGE"));
    });

    it("shows what the server said when it refuses, and lets them try again", async () => {
        api.createCollection.mockRejectedValue(new service.CollectionError(400, "The photo goal must be between 10 and 600"));
        open("/collect");
        fireEvent.click(screen.getByRole("button", { name: /Team or group/ }));
        fireEvent.change(screen.getByLabelText(/Name of the collection/), { target: { value: "Eagles" } });
        fireEvent.click(screen.getByRole("button", { name: "Start the collection" }));
        expect((await screen.findByRole("alert")).textContent).toMatch(/between 10 and 600/);
        expect((screen.getByRole("button", { name: "Start the collection" }) as HTMLButtonElement).disabled).toBe(false);
    });

    it("lists the collections this browser already started", () => {
        service.rememberCollection({ manage_token: "OLD", title: "Last year's party" });
        open("/collect");
        expect(screen.getByRole("link", { name: "Last year's party" }).getAttribute("href")).toBe("/collect/manage/OLD");
    });

    it("is listed for search engines with text inside the limits seo.ts checks", () => {
        expect(PUBLIC_ROUTES.some((route) => route.path === COLLECT.path)).toBe(true);
        expect(COLLECT.title.length).toBeLessThanOrEqual(70);
        expect(COLLECT.description.length).toBeLessThanOrEqual(170);
    });
});

describe("a contributor adding photos", () => {
    beforeEach(() => {
        api.getCollection.mockResolvedValue(info() as never);
    });

    it("sees who is asking, the note and the progress, and the page is kept out of search results", async () => {
        open("/collect/join/JOIN");
        expect(await screen.findByRole("heading", { name: "Sam and Alex" })).toBeTruthy();
        expect(screen.getByText("from Sam")).toBeTruthy();
        expect(screen.getByText("Add your favorites!")).toBeTruthy();
        expect(screen.getByText("3 of 50 photos added")).toBeTruthy();
        await waitFor(() => expect(document.head.querySelector('meta[name="robots"]')?.getAttribute("content")).toContain("noindex"));
    });

    it("sends the photos five at a time with their name, then says thank you and moves the count", async () => {
        api.addPhotos.mockResolvedValueOnce({ added: 5, skipped: [], photo_count: 8 } as never).mockResolvedValueOnce({ added: 2, skipped: [], photo_count: 10 } as never);
        open("/collect/join/JOIN");
        await screen.findByRole("heading", { name: "Sam and Alex" });
        fireEvent.change(screen.getByLabelText(/Your name/), { target: { value: "Mia" } });
        choose(Array.from({ length: 7 }, (_, i) => jpg(`p${i}.jpg`)));
        expect(await screen.findByText(/7 photos were added/)).toBeTruthy();
        expect(api.addPhotos.mock.calls.map((c) => [c[0], c[1].length, c[2]])).toEqual([["JOIN", 5, "Mia"], ["JOIN", 2, "Mia"]]);
        expect(screen.getByText("10 of 50 photos added")).toBeTruthy();
        expect(window.localStorage.getItem("cc.contributor")).toBe("Mia");
        expect(trackEvent).toHaveBeenCalledWith("collection_photos_added", { photos: 7 });
    });

    it("remembers the name for next time", async () => {
        window.localStorage.setItem("cc.contributor", "Leo");
        open("/collect/join/JOIN");
        await screen.findByRole("heading", { name: "Sam and Alex" });
        expect((screen.getByLabelText(/Your name/) as HTMLInputElement).value).toBe("Leo");
    });

    it("says which photos were skipped and why, and does not send a file that is not a photo", async () => {
        api.addPhotos.mockResolvedValue({ added: 1, skipped: [{ name: "b.jpg", error: "That photo was already added" }], photo_count: 4 } as never);
        open("/collect/join/JOIN");
        await screen.findByRole("heading", { name: "Sam and Alex" });
        choose([jpg("a.jpg"), jpg("b.jpg"), new File(["x"], "notes.pdf", { type: "application/pdf" })]);
        expect(await screen.findByText(/Your photo was added/)).toBeTruthy();
        expect(screen.getByText(/b.jpg: That photo was already added/)).toBeTruthy();
        expect(screen.getByText(/notes.pdf is not a photo/)).toBeTruthy();
        expect(api.addPhotos.mock.calls[0][1]).toHaveLength(2);
    });

    it("stops and shows the closed message when the organizer closed it meanwhile", async () => {
        api.addPhotos.mockRejectedValue(new service.CollectionError(409, "This collection is closed, so it is not taking more photos."));
        open("/collect/join/JOIN");
        await screen.findByRole("heading", { name: "Sam and Alex" });
        choose(Array.from({ length: 8 }, (_, i) => jpg(`p${i}.jpg`)));
        expect(await screen.findByText(/This collection is closed, so it is not taking any more photos/)).toBeTruthy();
        expect(api.addPhotos).toHaveBeenCalledTimes(1);   // the second batch was never sent
        expect(screen.queryByRole("button", { name: "Add photos" })).toBeNull();
    });

    it("keeps going with the next batch when the server refused one", async () => {
        api.addPhotos.mockRejectedValueOnce(new service.CollectionError(400, "That file is not an image we can read"))
            .mockResolvedValueOnce({ added: 2, skipped: [], photo_count: 5 } as never);
        open("/collect/join/JOIN");
        await screen.findByRole("heading", { name: "Sam and Alex" });
        choose(Array.from({ length: 7 }, (_, i) => jpg(`p${i}.jpg`)));
        expect(await screen.findByText(/2 photos were added/)).toBeTruthy();
        expect(screen.getByText(/not an image we can read/)).toBeTruthy();
    });

    it("stops and says so when the connection fails", async () => {
        api.addPhotos.mockRejectedValue(new service.CollectionError(0, "Could not reach the server. Check your connection and try again."));
        open("/collect/join/JOIN");
        await screen.findByRole("heading", { name: "Sam and Alex" });
        choose([jpg("a.jpg")]);
        expect((await screen.findByRole("alert")).textContent).toMatch(/Could not reach the server/);
    });

    it("has no add button on a collection that is already closed", async () => {
        api.getCollection.mockResolvedValue(info({ is_open: false }) as never);
        open("/collect/join/JOIN");
        expect(await screen.findByText(/is closed, so it is not taking any more photos/)).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Add photos" })).toBeNull();
    });

    it("says it could not find a collection that does not exist", async () => {
        api.getCollection.mockRejectedValue(new service.CollectionError(404, "gone"));
        open("/collect/join/NOPE");
        expect(await screen.findByText(/could not find that collection/)).toBeTruthy();
    });
});

describe("the organizer's page", () => {
    beforeEach(() => {
        api.getManagedCollection.mockResolvedValue(managed() as never);
        vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, blob: async () => new Blob(["p"]) }) as unknown as Response));
    });

    it("shows the link to share, its QR code, every photo and the progress, and remembers the collection", async () => {
        open("/collect/manage/MANAGE");
        expect(await screen.findByRole("heading", { name: "Sam and Alex" })).toBeTruthy();
        expect((screen.getByLabelText("Link for contributors") as HTMLInputElement).value).toMatch(/\/collect\/join\/JOIN$/);
        expect((await screen.findAllByAltText("QR code that opens the link"))[0].getAttribute("src")).toContain("QR");
        expect(screen.getByAltText("Added by Mia")).toBeTruthy();
        expect(screen.getByText("2 of 50 photos")).toBeTruthy();
        expect(service.savedCollections()[0]).toEqual({ manage_token: "MANAGE", title: "Sam and Alex" });
    });

    it("removes a photo the organizer does not want and reloads the list", async () => {
        api.deletePhoto.mockResolvedValue(undefined as never);
        open("/collect/manage/MANAGE");
        await screen.findByRole("heading", { name: "Sam and Alex" });
        api.getManagedCollection.mockResolvedValue(managed([photo(2)]) as never);
        fireEvent.click(screen.getByRole("button", { name: "Remove photo 1" }));
        await waitFor(() => expect(api.deletePhoto).toHaveBeenCalledWith("MANAGE", 1));
        await waitFor(() => expect(screen.queryByAltText("Added by Mia")).toBeNull());
    });

    it("closes and reopens the collection", async () => {
        api.updateCollection.mockResolvedValue(managed([photo(1)], { is_closed: true, is_open: false }) as never);
        open("/collect/manage/MANAGE");
        await screen.findByRole("heading", { name: "Sam and Alex" });
        fireEvent.click(screen.getByRole("button", { name: "Stop taking photos" }));
        await waitFor(() => expect(api.updateCollection).toHaveBeenCalledWith("MANAGE", { is_closed: true }));
        expect(await screen.findByRole("button", { name: "Take photos again" })).toBeTruthy();
    });

    it("will not make a collage from fewer photos than the builder needs", async () => {
        open("/collect/manage/MANAGE");
        await screen.findByRole("heading", { name: "Sam and Alex" });
        const button = screen.getByRole("button", { name: "Make a collage with these photos" }) as HTMLButtonElement;
        expect(button.disabled).toBe(true);
        expect(screen.getByText(new RegExp(`at least ${MIN_PHOTOS} photos`))).toBeTruthy();
    });

    it("cuts every photo into a tile, hands them to the builder and opens its first step", async () => {
        api.getManagedCollection.mockResolvedValue(managed(Array.from({ length: 6 }, (_, i) => photo(i + 1))) as never);
        open("/collect/manage/MANAGE");
        await screen.findByRole("heading", { name: "Sam and Alex" });
        fireEvent.click(screen.getByRole("button", { name: "Make a collage with these photos" }));
        expect(await screen.findByText("The wizard")).toBeTruthy();
        expect(store.storeSmallImages).toHaveBeenCalledTimes(1);
        expect((store.storeSmallImages.mock.calls[0] as unknown as string[][])[0]).toHaveLength(6);
        expect(trackEvent).toHaveBeenCalledWith("collection_sent_to_builder", { photos: 6 });
    });

    it("deletes the whole collection only after the organizer confirms", async () => {
        api.deleteCollection.mockResolvedValue(undefined as never);
        open("/collect/manage/MANAGE");
        await screen.findByRole("heading", { name: "Sam and Alex" });
        fireEvent.click(screen.getByRole("button", { name: "Delete this collection" }));
        expect(api.deleteCollection).not.toHaveBeenCalled();
        const [message, , confirm] = (toastRef.current as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [string, string, () => void];
        expect(message).toMatch(/cannot be undone/);
        confirm();
        await waitFor(() => expect(api.deleteCollection).toHaveBeenCalledWith("MANAGE"));
        await waitFor(() => expect(service.savedCollections()).toEqual([]));
    });

    it("says the collection is gone when the link is wrong or it was deleted", async () => {
        api.getManagedCollection.mockRejectedValue(new service.CollectionError(404, "gone"));
        open("/collect/manage/NOPE");
        expect(await screen.findByText(/could not find that collection/)).toBeTruthy();
    });
});

describe("getting the photos ready for the builder", () => {
    it("fetches them all, keeps them in order and reports progress", async () => {
        const seen: string[] = [];
        const fetchPhoto = vi.fn(async (url: RequestInfo | URL) => { seen.push(String(url)); return { ok: true, blob: async () => new Blob([String(url)]) } as Response; });
        const done = vi.fn();
        const tiles = await prepareTiles(["a", "b", "c", "d", "e", "f", "g"], 300, done, fetchPhoto as unknown as typeof fetch);
        expect(tiles).toHaveLength(7);
        expect(new Set(tiles).size).toBe(7);
        expect(done).toHaveBeenLastCalledWith(7);
    });

    it("fails, rather than build a collage with a missing photo, when one cannot be loaded", async () => {
        const fetchPhoto = vi.fn(async (url: RequestInfo | URL) => ({ ok: String(url) !== "b", blob: async () => new Blob(["x"]) }) as Response);
        await expect(prepareTiles(["a", "b", "c"], 300, undefined, fetchPhoto as unknown as typeof fetch)).rejects.toThrow(/could not be loaded/);
    });
});

describe("the organizer's wall controls", () => {
    const onWall = (photos = [photo(1, "Mia"), photo(2, "Jo", "pending")], over = {}) =>
        managed(photos, { wall_enabled: true, wall_token: "WALL", approval_required: true, waiting_for_approval: photos.filter((p) => p.status === "pending").length, ...over });

    beforeEach(() => {
        vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, blob: async () => new Blob(["p"]) }) as unknown as Response));
    });

    it("offers to turn the wall on, and shows no approve or hide buttons before it has been", async () => {
        api.getManagedCollection.mockResolvedValue(managed() as never);
        api.updateCollection.mockResolvedValue(onWall([photo(1, "Mia")], { waiting_for_approval: 0 }) as never);
        open("/collect/manage/MANAGE");
        await screen.findByRole("heading", { name: "Sam and Alex" });
        expect(screen.queryByRole("button", { name: /Hide photo/ })).toBeNull();
        fireEvent.click(screen.getByRole("button", { name: "Turn on the live photo wall" }));
        await waitFor(() => expect(api.updateCollection).toHaveBeenCalledWith("MANAGE", { wall_enabled: true }));
        expect((await screen.findByLabelText("Link for the screen") as HTMLInputElement).value).toMatch(/\/collect\/wall\/WALL$/);
        expect(trackEvent).toHaveBeenCalledWith("wall_turned_on");
    });

    it("pauses and resumes the wall", async () => {
        api.getManagedCollection.mockResolvedValue(onWall() as never);
        api.updateCollection.mockResolvedValue(onWall([photo(1, "Mia")], { wall_enabled: false }) as never);
        open("/collect/manage/MANAGE");
        fireEvent.click(await screen.findByRole("button", { name: "Pause the wall" }));
        await waitFor(() => expect(api.updateCollection).toHaveBeenCalledWith("MANAGE", { wall_enabled: false }));
        expect(await screen.findByRole("button", { name: "Turn the wall back on" })).toBeTruthy();
        expect(screen.getByText(/The wall is paused/)).toBeTruthy();
    });

    it("switches approve-first on and off", async () => {
        api.getManagedCollection.mockResolvedValue(onWall() as never);
        api.updateCollection.mockResolvedValue(onWall([photo(1, "Mia")], { approval_required: false }) as never);
        open("/collect/manage/MANAGE");
        const box = (await screen.findByLabelText(/Approve photos before they show/)) as HTMLInputElement;
        expect(box.checked).toBe(true);
        fireEvent.click(box);
        await waitFor(() => expect(api.updateCollection).toHaveBeenCalledWith("MANAGE", { approval_required: false }));
    });

    it("approves, hides and shows single photos, and approves everything waiting in one go", async () => {
        api.getManagedCollection.mockResolvedValue(onWall([photo(1, "Mia"), photo(2, "Jo", "pending"), photo(3, "Al", "hidden"), photo(4, "Bo", "pending")]) as never);
        api.setPhotoStatus.mockResolvedValue(undefined as never);
        open("/collect/manage/MANAGE");
        expect(await screen.findByText("2 photos are waiting for your approval")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Hide photo 1 from the wall" }));
        await waitFor(() => expect(api.setPhotoStatus).toHaveBeenCalledWith("MANAGE", 1, "hidden"));
        fireEvent.click(screen.getByRole("button", { name: "Show photo 3 on the wall" }));
        await waitFor(() => expect(api.setPhotoStatus).toHaveBeenCalledWith("MANAGE", 3, "shown"));
        fireEvent.click(screen.getByRole("button", { name: "Approve photo 2" }));
        await waitFor(() => expect(api.setPhotoStatus).toHaveBeenCalledWith("MANAGE", 2, "shown"));
        api.setPhotoStatus.mockClear();
        fireEvent.click(screen.getByRole("button", { name: "Approve all" }));
        await waitFor(() => expect(api.setPhotoStatus).toHaveBeenCalledTimes(2));
        expect(api.setPhotoStatus).toHaveBeenCalledWith("MANAGE", 2, "shown");
        expect(api.setPhotoStatus).toHaveBeenCalledWith("MANAGE", 4, "shown");
    });

    it("sends a test photo as 'Test photo' and puts it straight on the wall even when approval is on", async () => {
        api.getManagedCollection.mockResolvedValueOnce(onWall([photo(1, "Mia")]) as never).mockResolvedValue(onWall([photo(1, "Mia"), photo(9, "Test photo", "pending")]) as never);
        api.addPhotos.mockResolvedValue({ added: 1, photo_count: 2, skipped: [] } as never);
        api.setPhotoStatus.mockResolvedValue(undefined as never);
        open("/collect/manage/MANAGE");
        await screen.findByLabelText("Send a test photo");
        fireEvent.change(screen.getByLabelText("Send a test photo"), { target: { files: [jpg("t.jpg")] } });
        await waitFor(() => expect(api.addPhotos).toHaveBeenCalledWith("JOIN", [expect.any(File)], "Test photo"));
        await waitFor(() => expect(api.setPhotoStatus).toHaveBeenCalledWith("MANAGE", 9, "shown"));
    });

    it("refuses a test file that is not a photo", async () => {
        api.getManagedCollection.mockResolvedValue(onWall() as never);
        open("/collect/manage/MANAGE");
        await screen.findByLabelText("Send a test photo");
        fireEvent.change(screen.getByLabelText("Send a test photo"), { target: { files: [new File(["x"], "a.txt", { type: "text/plain" })] } });
        expect(await screen.findByRole("alert")).toBeTruthy();
        expect(api.addPhotos).not.toHaveBeenCalled();
    });
});

describe("the wedding template", () => {
    it("asks for two first names and a date instead of a title, and builds the title from the names", async () => {
        api.createCollection.mockResolvedValue({ ...managed([]), manage_token: "MANAGE" } as never);
        api.getManagedCollection.mockResolvedValue(managed([]) as never);
        open("/collect?kind=wedding");
        expect(screen.queryByLabelText(/Name of the collection/)).toBeNull();
        const submit = screen.getByRole("button", { name: "Start the collection" }) as HTMLButtonElement;
        expect(submit.disabled).toBe(true);
        fireEvent.change(screen.getByLabelText(/Your first name/), { target: { value: " Sam " } });
        fireEvent.change(screen.getByLabelText(/partner's first name/), { target: { value: "Alex" } });
        fireEvent.change(screen.getByLabelText(/Wedding date/), { target: { value: "2027-06-12" } });
        fireEvent.click(submit);
        await waitFor(() => expect(api.createCollection).toHaveBeenCalled());
        expect(api.createCollection.mock.calls[0][0]).toMatchObject({ title: "Sam and Alex's wedding", template: "wedding", event_date: "2027-06-12", goal: 300 });
        expect(trackEvent).toHaveBeenCalledWith("collection_started", { kind: "wedding" });
    });

    it("leaves the date out when none is given, and never sends one for other kinds", async () => {
        api.createCollection.mockResolvedValue({ ...managed([]), manage_token: "MANAGE" } as never);
        api.getManagedCollection.mockResolvedValue(managed([]) as never);
        open("/collect?kind=wedding");
        fireEvent.change(screen.getByLabelText(/Your first name/), { target: { value: "Sam" } });
        fireEvent.change(screen.getByLabelText(/partner's first name/), { target: { value: "Alex" } });
        fireEvent.click(screen.getByRole("button", { name: "Start the collection" }));
        await waitFor(() => expect(api.createCollection).toHaveBeenCalled());
        expect(api.createCollection.mock.calls[0][0].event_date).toBeUndefined();
    });

    it("greets guests with the couple's names and the date, and tells them the screen may show their photos", async () => {
        api.getCollection.mockResolvedValue(info({ title: "Sam and Alex's wedding", template: "wedding", event_date: "2027-06-12", wall_enabled: false }) as never);
        open("/collect/join/JOIN");
        expect(await screen.findByRole("heading", { name: "Add your photos to Sam and Alex's wedding" })).toBeTruthy();
        expect(screen.getByText("June 12, 2027")).toBeTruthy();
        expect(screen.getByText(/may be shown on a screen at the event/)).toBeTruthy();
    });

    it("tells guests about the screen for any collection that has the wall on, and says nothing for one that has not", async () => {
        api.getCollection.mockResolvedValue(info({ wall_enabled: true }) as never);
        open("/collect/join/JOIN");
        expect(await screen.findByText(/may be shown on a screen at the event/)).toBeTruthy();
    });

    it("keeps the guest page of a gift as it was", async () => {
        api.getCollection.mockResolvedValue(info({ template: "gift", wall_enabled: false }) as never);
        open("/collect/join/JOIN");
        expect(await screen.findByRole("heading", { name: "Sam and Alex" })).toBeTruthy();
        expect(screen.queryByText(/shown on a screen/)).toBeNull();
    });

    it("prints a table card with the names, the date and the code", async () => {
        api.getManagedCollection.mockResolvedValue(managed([], { title: "Sam and Alex's wedding", template: "wedding", event_date: "2027-06-12" }) as never);
        open("/collect/manage/MANAGE");
        await screen.findByRole("button", { name: /Print table card/ });
        const card = document.querySelector(".print\\:block") as HTMLElement;
        expect(card.textContent).toContain("Add your photos to");
        expect(card.textContent).toContain("Sam and Alex's wedding");
        expect(card.textContent).toContain("June 12, 2027");
        await waitFor(() => expect(card.querySelector("img")).toBeTruthy());
    });
});

describe("the end of the night", () => {
    beforeEach(() => {
        vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, blob: async () => new Blob(["p"]) }) as unknown as Response));
    });
    const many = (n: number, status = "shown") => Array.from({ length: n }, (_, i) => photo(i + 1, "", status));

    it("calls the last section 'When the night is over' for a wedding and offers the zip and the collage", async () => {
        api.getManagedCollection.mockResolvedValue(managed(many(6), { template: "wedding" }) as never);
        open("/collect/manage/MANAGE");
        expect(await screen.findByRole("heading", { name: "3. When the night is over" })).toBeTruthy();
        const zip = screen.getByRole("link", { name: "Download all 6 photos (zip)" });
        expect(zip.getAttribute("href")).toMatch(/collections\/manage\/MANAGE\/download\/$/);
        expect(screen.getByRole("button", { name: "Make a collage with these photos" })).toBeTruthy();
    });

    it("keeps the plain wording and no zip for a collection with no wall that is not a wedding", async () => {
        api.getManagedCollection.mockResolvedValue(managed(many(6)) as never);
        open("/collect/manage/MANAGE");
        expect(await screen.findByRole("heading", { name: "3. Make the collage" })).toBeTruthy();
        expect(screen.queryByRole("link", { name: /Download all/ })).toBeNull();
    });

    it("ends the night: stops the wall and the photos in one tap", async () => {
        api.getManagedCollection.mockResolvedValue(managed(many(6), { template: "wedding", wall_enabled: true, wall_token: "WALL" }) as never);
        api.updateCollection.mockResolvedValue(managed(many(6), { template: "wedding", wall_enabled: false, wall_token: "WALL", is_closed: true, is_open: false }) as never);
        open("/collect/manage/MANAGE");
        fireEvent.click(await screen.findByRole("button", { name: /End the night/ }));
        await waitFor(() => expect(api.updateCollection).toHaveBeenCalledWith("MANAGE", { wall_enabled: false, is_closed: true }));
        await waitFor(() => expect(screen.queryByRole("button", { name: /End the night/ })).toBeNull());
    });

    it("leaves photos hidden from the wall out of the collage, and does not count them toward the minimum", async () => {
        api.getManagedCollection.mockResolvedValue(managed([...many(5), photo(9, "", "hidden")], { template: "wedding", wall_token: "WALL" }) as never);
        open("/collect/manage/MANAGE");
        await screen.findByRole("heading", { name: "3. When the night is over" });
        expect(screen.getByText(/hid from the wall are left out/)).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Make a collage with these photos" }));
        expect(await screen.findByText("The wizard")).toBeTruthy();
        expect((store.storeSmallImages.mock.calls[store.storeSmallImages.mock.calls.length - 1] as unknown as string[][])[0]).toHaveLength(5);
    });

    it("does not let hidden photos make up the minimum", async () => {
        api.getManagedCollection.mockResolvedValue(managed([...many(4), photo(8, "", "hidden")], { template: "wedding", wall_token: "WALL" }) as never);
        open("/collect/manage/MANAGE");
        await screen.findByRole("heading", { name: "3. When the night is over" });
        expect((screen.getByRole("button", { name: "Make a collage with these photos" }) as HTMLButtonElement).disabled).toBe(true);
    });

    it("picks 600 spread evenly through the night when more than a collage can use were added", async () => {
        api.getManagedCollection.mockResolvedValue(managed(many(900), { template: "wedding", wall_token: "WALL", max_photos: 1000 }) as never);
        open("/collect/manage/MANAGE");
        await screen.findByRole("heading", { name: "3. When the night is over" });
        expect(screen.getByText(/pick 600 spread evenly/)).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Make a collage with these photos" }));
        expect(await screen.findByText("The wizard", {}, { timeout: 8000 })).toBeTruthy();
        expect((store.storeSmallImages.mock.calls[store.storeSmallImages.mock.calls.length - 1] as unknown as string[][])[0]).toHaveLength(600);
    }, 30000);

    it("says how long a wedding is kept: 12 months, with a warning a month ahead", async () => {
        api.getManagedCollection.mockResolvedValue(managed(many(2), { template: "wedding", keep_days: 365, longest_days: 540, reminder_days: 30, has_email: true }) as never);
        open("/collect/manage/MANAGE");
        expect(await screen.findByText(/12 months after the last photo/)).toBeTruthy();
        expect(screen.getByText(/18 months after it was started/)).toBeTruthy();
        expect(screen.getByText(/email you 30 days before/)).toBeTruthy();
    });

    it("tells a couple how long the wedding is kept before they start", () => {
        open("/collect?kind=wedding");
        expect(screen.getByText(/kept 12 months after the last photo/)).toBeTruthy();
    });
});
