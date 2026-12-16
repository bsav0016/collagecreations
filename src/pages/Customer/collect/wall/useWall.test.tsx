import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CollectionError, type CollectionWall } from "../../../../services/collectionService";
import { POLL_MS, useWall } from "./useWall";

const answer = (over: Partial<CollectionWall> = {}): CollectionWall => ({
    title: "Sam and Alex", organizer_name: "", message: "", event_date: null, is_open: true, join_token: "JOIN", photo_count: 0, revision: 0, has_more: false, photos: [], ...over,
});
const photo = (id: number) => ({ id, order: id, contributor_name: "", added_at: "2026-12-12T20:00:00Z" });
const run = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("useWall", () => {
    it("asks straight away, then every few seconds, for news after the last photo it has", async () => {
        const fetcher = vi.fn()
            .mockResolvedValueOnce(answer({ photos: [photo(1)], revision: 2 }))
            .mockResolvedValue(answer({ revision: 2 }));
        const { result } = renderHook(() => useWall("TOKEN", fetcher));
        await run(0);
        expect(fetcher).toHaveBeenNthCalledWith(1, "TOKEN", 0, null);
        expect(result.current.status).toBe("live");
        expect(result.current.wall.photos).toHaveLength(1);
        await run(POLL_MS);
        expect(fetcher).toHaveBeenNthCalledWith(2, "TOKEN", 1, 2);
        expect(fetcher).toHaveBeenCalledTimes(2);
    });

    it("asks again at once while there is more waiting", async () => {
        const fetcher = vi.fn()
            .mockResolvedValueOnce(answer({ photos: [photo(1)], has_more: true }))
            .mockResolvedValue(answer({ photos: [photo(2)] }));
        const { result } = renderHook(() => useWall("TOKEN", fetcher));
        await run(0);
        expect(fetcher).toHaveBeenCalledTimes(1);
        await run(200);
        expect(fetcher).toHaveBeenCalledTimes(2);
        expect(result.current.wall.photos.map((p) => p.id)).toEqual([1, 2]);
    });

    it("says the wall is gone, and stops asking, when there is no such wall", async () => {
        const fetcher = vi.fn().mockRejectedValue(new CollectionError(404, "That wall was not found."));
        const { result } = renderHook(() => useWall("TOKEN", fetcher));
        await run(0);
        expect(result.current.status).toBe("gone");
        await run(60000);
        expect(fetcher).toHaveBeenCalledTimes(1);
    });

    it("shows a paused wall, keeps asking, and comes back by itself", async () => {
        const fetcher = vi.fn()
            .mockRejectedValueOnce(new CollectionError(409, "The wall is not on right now."))
            .mockResolvedValue(answer({ photos: [photo(1)] }));
        const { result } = renderHook(() => useWall("TOKEN", fetcher));
        await run(0);
        expect(result.current.status).toBe("paused");
        await run(10000);
        expect(result.current.status).toBe("live");
        expect(result.current.wall.photos).toHaveLength(1);
    });

    it("keeps what it is showing when the connection drops, says so after a second failure, and never gives up", async () => {
        const fetcher = vi.fn()
            .mockResolvedValueOnce(answer({ photos: [photo(1)] }))
            .mockRejectedValueOnce(new CollectionError(0, "Could not reach the server."))
            .mockRejectedValueOnce(new CollectionError(0, "Could not reach the server."))
            .mockResolvedValue(answer({ photos: [photo(2)] }));
        const { result } = renderHook(() => useWall("TOKEN", fetcher));
        await run(0);
        await run(POLL_MS);                    // the first failure
        expect(result.current.offline).toBe(false);
        expect(result.current.wall.photos).toHaveLength(1);
        await run(POLL_MS * 2);                // the second
        expect(result.current.offline).toBe(true);
        expect(result.current.wall.photos).toHaveLength(1);   // still showing what it had
        await run(POLL_MS * 4);                // back
        expect(result.current.offline).toBe(false);
        expect(result.current.wall.photos.map((p) => p.id)).toEqual([1, 2]);
    });

    it("waits a long time when it is told it is asking too often", async () => {
        const fetcher = vi.fn().mockRejectedValueOnce(new CollectionError(429, "Too many requests")).mockResolvedValue(answer());
        renderHook(() => useWall("TOKEN", fetcher));
        await run(0);
        await run(20000);
        expect(fetcher).toHaveBeenCalledTimes(1);
        await run(10000);
        expect(fetcher).toHaveBeenCalledTimes(2);
    });

    it("stops asking when the screen is closed", async () => {
        const fetcher = vi.fn().mockResolvedValue(answer());
        const { unmount } = renderHook(() => useWall("TOKEN", fetcher));
        await run(0);
        unmount();
        await run(POLL_MS * 5);
        expect(fetcher).toHaveBeenCalledTimes(1);
    });
});
