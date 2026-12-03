import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emailCollectionLink, recoverCollections } from "./collectionService";

const reply = (status: number, body: unknown) => ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

const fetchMock = vi.fn();
beforeEach(() => vi.stubGlobal("fetch", fetchMock.mockReset()));
afterEach(() => vi.unstubAllGlobals());

const lastCall = () => {
    const call = fetchMock.mock.calls[fetchMock.mock.calls.length - 1];
    return { url: String(call[0]), init: call[1] as RequestInit };
};

describe("emailing the private link", () => {
    it("posts the address to the collection's email address", async () => {
        fetchMock.mockResolvedValue(reply(200, { message: "Sent. Check your inbox." }));
        const answer = await emailCollectionLink("M/1", "sam@example.com");
        expect(answer.message).toBe("Sent. Check your inbox.");
        expect(lastCall().url).toMatch(/collections\/manage\/M%2F1\/email\/$/);
        expect([lastCall().init.method, JSON.parse(String(lastCall().init.body))]).toEqual(["POST", { email: "sam@example.com" }]);
    });

    it("posts to the recovery address when the link is lost", async () => {
        fetchMock.mockResolvedValue(reply(200, { message: "If that address is on a collection, an email is on its way." }));
        await recoverCollections("sam@example.com");
        expect(lastCall().url).toMatch(/collections\/recover\/$/);
        expect(JSON.parse(String(lastCall().init.body))).toEqual({ email: "sam@example.com" });
    });

    it("keeps the server's own words when asked again too soon", async () => {
        fetchMock.mockResolvedValue(reply(429, { error: "An email was just sent. Please wait a couple of minutes before asking for another." }));
        const error = await emailCollectionLink("M", "a@example.com").catch((e) => e);
        expect(error.status).toBe(429);
        expect(error.message).toMatch(/wait a couple of minutes/);
    });

    it("says to wait, in its own words, when the throttle refuses (no error text from the server)", async () => {
        fetchMock.mockResolvedValue(reply(429, { detail: "Request was throttled." }));
        const error = await recoverCollections("a@example.com").catch((e) => e);
        expect(error.message).toMatch(/wait a few minutes/);
    });
});
