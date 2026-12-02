import { describe, expect, it } from "vitest";
import { BATCH_SIZE, centerSquare, inBatches, looksLikePhoto } from "./collectionPhotos";

describe("sending photos a few at a time", () => {
    it("splits a list into batches of at most five, in order, keeping every item", () => {
        const items = Array.from({ length: 12 }, (_, i) => i);
        const batches = inBatches(items);
        expect(batches.map((b) => b.length)).toEqual([5, 5, 2]);
        expect(batches.flat()).toEqual(items);
        expect(BATCH_SIZE).toBe(5);
    });

    it("has no batches for nothing, and one for a few", () => {
        expect(inBatches([])).toEqual([]);
        expect(inBatches(["a", "b"])).toEqual([["a", "b"]]);
    });
});

describe("cutting a photo into a square tile", () => {
    it("takes the middle of a wide photo", () => {
        expect(centerSquare(400, 200)).toEqual({ x: 100, y: 0, size: 200 });
    });
    it("takes the middle of a tall photo", () => {
        expect(centerSquare(300, 900)).toEqual({ x: 0, y: 300, size: 300 });
    });
    it("takes all of a square one", () => {
        expect(centerSquare(250, 250)).toEqual({ x: 0, y: 0, size: 250 });
    });
});

describe("what counts as a photo to try", () => {
    it("accepts images, and an iPhone's HEIC files even when the browser gives them no type", () => {
        expect(looksLikePhoto(new File(["x"], "a.jpg", { type: "image/jpeg" }))).toBe(true);
        expect(looksLikePhoto(new File(["x"], "a.webp", { type: "image/webp" }))).toBe(true);
        expect(looksLikePhoto(new File(["x"], "IMG_1.HEIC", { type: "" }))).toBe(true);
        expect(looksLikePhoto(new File(["x"], "a.heif", { type: "image/heif" }))).toBe(true);
    });
    it("refuses everything else", () => {
        expect(looksLikePhoto(new File(["x"], "a.pdf", { type: "application/pdf" }))).toBe(false);
        expect(looksLikePhoto(new File(["x"], "notes.txt", { type: "" }))).toBe(false);
    });
});
