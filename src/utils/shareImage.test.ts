import { describe, expect, it, vi } from "vitest";
import { SHARE_URL, captionHeight, shareOrDownload } from "./shareImage";

const blob = new Blob(["x"], { type: "image/jpeg" });

describe("the share link", () => {
    it("goes to the site's home page and is marked as coming from a share, so the visitor counter can tell", () => {
        const url = new URL(SHARE_URL);
        expect(url.origin).toBe("https://collagecreations.org");
        expect(url.searchParams.get("utm_source")).toBe("share");
        expect(url.searchParams.get("utm_medium")).toBe("collage");
    });
});

describe("the caption bar", () => {
    it("scales with the picture but never gets too small to read", () => {
        expect(captionHeight(1600)).toBe(96);
        expect(captionHeight(300)).toBe(48);
    });
});

describe("shareOrDownload", () => {
    it("opens the share sheet with the picture when the browser can share files", async () => {
        const share = vi.fn().mockResolvedValue(undefined);
        const result = await shareOrDownload(blob, { canShare: () => true, share });
        expect(result).toBe("shared");
        const arg = share.mock.calls[0][0];
        expect(arg.files[0].name).toBe("my-collage.jpg");
        expect(arg.url).toBe(SHARE_URL);
    });

    it("treats a closed share sheet as 'cancelled', not an error, and does not download", async () => {
        const share = vi.fn().mockRejectedValue(Object.assign(new Error("closed"), { name: "AbortError" }));
        const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
        expect(await shareOrDownload(blob, { canShare: () => true, share })).toBe("cancelled");
        expect(click).not.toHaveBeenCalled();
        click.mockRestore();
    });

    it("saves the picture when the browser cannot share files", async () => {
        URL.createObjectURL = vi.fn(() => "blob:x");
        URL.revokeObjectURL = vi.fn();
        const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
        expect(await shareOrDownload(blob, { canShare: () => false, share: vi.fn() })).toBe("downloaded");
        expect(await shareOrDownload(blob, {})).toBe("downloaded");
        expect(click).toHaveBeenCalledTimes(2);
        click.mockRestore();
    });

    it("saves the picture when sharing fails for another reason", async () => {
        URL.createObjectURL = vi.fn(() => "blob:x");
        URL.revokeObjectURL = vi.fn();
        const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
        const share = vi.fn().mockRejectedValue(new Error("boom"));
        expect(await shareOrDownload(blob, { canShare: () => true, share })).toBe("downloaded");
        click.mockRestore();
    });
});
