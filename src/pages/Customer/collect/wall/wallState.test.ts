import { describe, expect, it } from "vitest";
import type { CollectionWall } from "../../../../services/collectionService";
import { applyWall, dwellMs, emptyWall, GRID_LIMIT, newestForGrid, pickNext, unseenCount, type WallPhoto } from "./wallState";

const answer = (over: Partial<CollectionWall> = {}): CollectionWall => ({
    title: "Sam and Alex", organizer_name: "Sam", message: "Add yours!", event_date: null, is_open: true, join_token: "JOIN", photo_count: 0, revision: 0, has_more: false,
    photos: [], ...over,
});
const p = (id: number, order = id, name = "") => ({ id, order, contributor_name: name, added_at: "2026-12-12T20:00:00Z" });
const held = (...ids: number[]): WallPhoto[] => ids.map((id) => ({ id, order: id, name: "", addedAt: "" }));

describe("applyWall", () => {
    it("takes the details of the event and the photos, oldest first", () => {
        const state = applyWall(emptyWall, answer({ photos: [p(2, 2, "Joe"), p(1, 1, "Aunt May")], revision: 3 }));
        expect(state.photos.map((photo) => [photo.id, photo.name])).toEqual([[1, "Aunt May"], [2, "Joe"]]);
        expect(state.after).toBe(2);
        expect(state.revision).toBe(3);
        expect(state.meta).toEqual({ title: "Sam and Alex", organizerName: "Sam", message: "Add yours!", eventDate: null, isOpen: true, joinToken: "JOIN" });
    });

    it("adds later photos to what it holds and asks for news after the highest number", () => {
        const first = applyWall(emptyWall, answer({ photos: [p(1)] }));
        const second = applyWall(first, answer({ photos: [p(2), p(3)] }));
        expect(second.photos.map((photo) => photo.id)).toEqual([1, 2, 3]);
        expect(second.after).toBe(3);
    });

    it("never moves the number back when an answer has no new photos", () => {
        const first = applyWall(emptyWall, answer({ photos: [p(1), p(2)] }));
        expect(applyWall(first, answer({ photos: [] })).after).toBe(2);
    });

    it("replaces a photo that was hidden and shown again with its new number", () => {
        const first = applyWall(emptyWall, answer({ photos: [p(1, 1, "a"), p(2, 2, "b")] }));
        const again = applyWall(first, answer({ photos: [p(1, 3, "a")] }));
        expect(again.photos.map((photo) => [photo.id, photo.order])).toEqual([[2, 2], [1, 3]]);
        expect(again.after).toBe(3);
    });

    it("drops the photos that have left the wall when the server lists the ones still on it", () => {
        const first = applyWall(emptyWall, answer({ photos: [p(1), p(2), p(3)] }));
        const after = applyWall(first, answer({ revision: 1, shown_ids: [1, 3] }));
        expect(after.photos.map((photo) => photo.id)).toEqual([1, 3]);
        expect(after.revision).toBe(1);
    });

    it("keeps the photos it has not received yet in mind: a list with more ids than it holds removes nothing", () => {
        const first = applyWall(emptyWall, answer({ photos: [p(1)] }));
        const after = applyWall(first, answer({ shown_ids: [1, 2, 3] }));
        expect(after.photos.map((photo) => photo.id)).toEqual([1]);
    });

    it("sends back the revision it last saw, so the next answer lists the photos only when it has changed", () => {
        const state = applyWall(emptyWall, answer({ revision: 7 }));
        expect(state.revision).toBe(7);
    });
});

describe("pickNext", () => {
    it("shows nothing when there is nothing", () => {
        expect(pickNext([], new Set(), null).id).toBeNull();
    });

    it("goes from the newest picture to the oldest, then starts over", () => {
        const photos = held(1, 2, 3);
        let lap: ReadonlySet<number> = new Set();
        let current: number | null = null;
        const seen: number[] = [];
        for (let i = 0; i < 6; i++) {
            const next = pickNext(photos, lap, current);
            seen.push(next.id as number);
            lap = next.lap;
            current = next.id;
        }
        expect(seen).toEqual([3, 2, 1, 3, 2, 1]);
    });

    it("puts a photo that has just arrived at the front", () => {
        let lap: ReadonlySet<number> = new Set();
        let next = pickNext(held(1, 2, 3), lap, null);   // 3
        lap = next.lap;
        next = pickNext(held(1, 2, 3, 4), lap, next.id);
        expect(next.id).toBe(4);
    });

    it("does not start a new lap on the picture that is already up", () => {
        const photos = held(1, 2);
        const next = pickNext(photos, new Set([1, 2]), 2);   // a new lap would begin with 2, the one on screen
        expect(next.id).toBe(1);
    });

    it("stays on the only picture there is", () => {
        const next = pickNext(held(1), new Set([1]), 1);
        expect(next.id).toBe(1);
    });

    it("does not change the lap it was given", () => {
        const lap = new Set([1]);
        pickNext(held(1, 2), lap, 1);
        expect([...lap]).toEqual([1]);
    });
});

describe("pacing and the grid", () => {
    it("counts the pictures not yet shown in this lap", () => {
        expect(unseenCount(held(1, 2, 3), new Set([3]))).toBe(2);
    });

    it("moves faster when a crowd has just added a pile of photos", () => {
        expect(dwellMs(0)).toBe(6500);
        expect(dwellMs(3)).toBe(6500);
        expect(dwellMs(4)).toBe(4000);
        expect(dwellMs(11)).toBe(2500);
    });

    it("shows the newest photos in the grid, and no more than the limit", () => {
        const many = held(...Array.from({ length: GRID_LIMIT + 5 }, (_, i) => i + 1));
        const grid = newestForGrid(many);
        expect(grid).toHaveLength(GRID_LIMIT);
        expect(grid[0].id).toBe(GRID_LIMIT + 5);
    });
});
