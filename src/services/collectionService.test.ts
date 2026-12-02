import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    addPhotos, CollectionError, createCollection, deleteCollection, deletePhoto, forgetCollection, getCollection, getManagedCollection, joinLink,
    manageLink, photoUrl, rememberCollection, savedCollections, updateCollection,
} from "./collectionService";

const reply = (status: number, body?: unknown) =>
    ({ ok: status >= 200 && status < 300, status, json: async () => { if (body === undefined) throw new Error("no body"); return body; } }) as Response;

const fetchMock = vi.fn();
beforeEach(() => vi.stubGlobal("fetch", fetchMock.mockReset()));
afterEach(() => vi.unstubAllGlobals());

const lastCall = () => {
    const call = fetchMock.mock.calls[fetchMock.mock.calls.length - 1];
    return { url: String(call[0]), init: call[1] as RequestInit };
};

describe("starting a collection", () => {
    it("posts the details as JSON, with no sign-in header, and returns both links' tokens", async () => {
        fetchMock.mockResolvedValue(reply(201, { title: "Grandma", join_token: "J", manage_token: "M", photos: [] }));
        const created = await createCollection({ title: "Grandma", template: "gift", goal: 100 });
        const { url, init } = lastCall();
        expect(url).toMatch(/api\/collections\/$/);
        expect(init.method).toBe("POST");
        expect(JSON.parse(String(init.body))).toEqual({ title: "Grandma", template: "gift", goal: 100 });
        expect(new Headers(init.headers).has("Authorization")).toBe(false);
        expect(created.manage_token).toBe("M");
    });
});

describe("what the server says when it refuses", () => {
    it("is turned into an error with the server's words and its status", async () => {
        fetchMock.mockResolvedValue(reply(400, { error: "Please give it a title" }));
        const error = await createCollection({ title: "", template: "other" }).catch((e) => e);
        expect(error).toBeInstanceOf(CollectionError);
        expect([error.status, error.message]).toEqual([400, "Please give it a title"]);
    });

    it("keeps the status for a closed (409) or missing (404) collection so the page can tell them apart", async () => {
        fetchMock.mockResolvedValue(reply(409, { error: "This collection is closed." }));
        expect(await addPhotos("J", [new File(["x"], "a.jpg")]).catch((e) => e.status)).toBe(409);
        fetchMock.mockResolvedValue(reply(404, { error: "not found" }));
        expect(await getCollection("nope").catch((e) => e.status)).toBe(404);
    });

    it("says to wait when throttled, instead of showing the raw message", async () => {
        fetchMock.mockResolvedValue(reply(429, { detail: "Request was throttled. Expected available in 3000 seconds." }));
        const error = await getCollection("J").catch((e) => e);
        expect(error.status).toBe(429);
        expect(error.message).toMatch(/wait a few minutes/);
        expect(error.message).not.toMatch(/throttled/);
    });

    it("is a plain message when the network is down or the answer is not JSON", async () => {
        fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
        expect(await getCollection("J").catch((e) => [e.status, e.message])).toEqual([0, "Could not reach the server. Check your connection and try again."]);
        fetchMock.mockResolvedValue(reply(502));
        expect(await getCollection("J").catch((e) => e.message)).toMatch(/Something went wrong/);
    });
});

describe("adding photos", () => {
    it("sends every file under the name `photos`, with the contributor's name when there is one", async () => {
        fetchMock.mockResolvedValue(reply(201, { added: 2, skipped: [], photo_count: 2 }));
        await addPhotos("J1", [new File(["a"], "a.jpg"), new File(["b"], "b.jpg")], "  Mia ");
        const { url, init } = lastCall();
        expect(url).toMatch(/collections\/join\/J1\/photos\/$/);
        const form = init.body as FormData;
        expect(form.getAll("photos").map((f) => (f as File).name)).toEqual(["a.jpg", "b.jpg"]);
        expect(form.get("contributor_name")).toBe("Mia");
    });

    it("leaves the name out when it is blank", async () => {
        fetchMock.mockResolvedValue(reply(201, { added: 1, skipped: [], photo_count: 1 }));
        await addPhotos("J", [new File(["a"], "a.jpg")], "   ");
        expect((lastCall().init.body as FormData).has("contributor_name")).toBe(false);
    });
});

describe("the organizer's calls", () => {
    it("read, change and delete through the manage link; a delete's empty answer is fine", async () => {
        fetchMock.mockResolvedValue(reply(200, { title: "T", photos: [] }));
        await getManagedCollection("M/1");
        expect(lastCall().url).toMatch(/collections\/manage\/M%2F1\/$/);
        await updateCollection("M", { is_closed: true });
        expect([lastCall().init.method, JSON.parse(String(lastCall().init.body))]).toEqual(["PATCH", { is_closed: true }]);
        fetchMock.mockResolvedValue(reply(204));
        await expect(deletePhoto("M", 7)).resolves.toBeUndefined();
        expect([lastCall().url.endsWith("manage/M/photos/7/"), lastCall().init.method]).toEqual([true, "DELETE"]);
        await expect(deleteCollection("M")).resolves.toBeUndefined();
    });

    it("builds the address of a photo and the two links people open", () => {
        expect(photoUrl("M", 3)).toMatch(/api\/collections\/manage\/M\/photos\/3\/$/);
        expect(joinLink("J", "https://site.test")).toBe("https://site.test/collect/join/J");
        expect(manageLink("M", "https://site.test")).toBe("https://site.test/collect/manage/M");
    });
});

describe("remembering the collections this browser started", () => {
    const memory = () => {
        const data = new Map<string, string>();
        return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
    };

    it("keeps the newest first, one entry per collection, and no more than ten", () => {
        const storage = memory();
        for (let i = 0; i < 12; i++) rememberCollection({ manage_token: `M${i}`, title: `T${i}` }, storage);
        rememberCollection({ manage_token: "M5", title: "Renamed" }, storage);
        const saved = savedCollections(storage);
        expect(saved).toHaveLength(10);
        expect(saved[0]).toEqual({ manage_token: "M5", title: "Renamed" });
        expect(saved.filter((c) => c.manage_token === "M5")).toHaveLength(1);
    });

    it("forgets one, and survives corrupt or blocked storage", () => {
        const storage = memory();
        rememberCollection({ manage_token: "A", title: "a" }, storage);
        rememberCollection({ manage_token: "B", title: "b" }, storage);
        forgetCollection("A", storage);
        expect(savedCollections(storage).map((c) => c.manage_token)).toEqual(["B"]);
        expect(savedCollections({ getItem: () => "{not json" })).toEqual([]);
        expect(savedCollections({ getItem: () => JSON.stringify([{ nope: 1 }, { manage_token: "X", title: "x" }]) })).toEqual([{ manage_token: "X", title: "x" }]);
        const blocked = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
        expect(savedCollections(blocked)).toEqual([]);
        expect(() => rememberCollection({ manage_token: "A", title: "a" }, blocked)).not.toThrow();
    });
});
