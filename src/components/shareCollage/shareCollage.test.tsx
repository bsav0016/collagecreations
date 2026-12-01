import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ShareCollage } from "./shareCollage";
import { SHARE_URL } from "../../utils/shareImage";

const made = vi.hoisted(() => ({ result: "downloaded", fail: false }));
vi.mock("../../utils/shareImage", async (original) => ({
    ...(await original<typeof import("../../utils/shareImage")>()),
    makeShareImage: vi.fn(async () => {
        if (made.fail) throw new Error("no canvas");
        return new Blob(["x"]);
    }),
    shareOrDownload: vi.fn(async () => made.result),
}));
const track = vi.hoisted(() => vi.fn());
vi.mock("../../utils/analytics", () => ({ trackEvent: track }));

beforeEach(() => {
    made.result = "downloaded";
    made.fail = false;
    track.mockClear();
});

describe("share your collage", () => {
    it("saves the picture, says so, and counts one share", async () => {
        render(<ShareCollage src="blob:preview" />);
        fireEvent.click(screen.getByRole("button", { name: "Share your collage" }));
        expect(await screen.findByText(/Saved to your device/)).toBeTruthy();
        expect(track).toHaveBeenCalledWith("share_image", { method: "downloaded" });
    });

    it("does not count a share the person closed", async () => {
        made.result = "cancelled";
        render(<ShareCollage src="blob:preview" />);
        fireEvent.click(screen.getByRole("button", { name: "Share your collage" }));
        await waitFor(() => expect(screen.getByRole("button", { name: "Share your collage" })).toBeTruthy());
        expect(track).not.toHaveBeenCalled();
    });

    it("says so when the picture cannot be made, and counts nothing", async () => {
        made.fail = true;
        render(<ShareCollage src="blob:preview" />);
        fireEvent.click(screen.getByRole("button", { name: "Share your collage" }));
        expect(await screen.findByText(/could not be made/)).toBeTruthy();
        expect(track).not.toHaveBeenCalled();
    });
});

describe("copy link", () => {
    it("copies the tagged link and counts it", async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.assign(navigator, { clipboard: { writeText } });
        render(<ShareCollage src="blob:preview" />);
        fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
        expect(await screen.findByText("Link copied.")).toBeTruthy();
        expect(writeText).toHaveBeenCalledWith(SHARE_URL);
        expect(track).toHaveBeenCalledWith("share_link");
    });

    it("shows the link to copy by hand when the browser refuses", async () => {
        Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("no")) } });
        render(<ShareCollage src="blob:preview" />);
        fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
        expect(await screen.findByText(`Copy this link: ${SHARE_URL}`)).toBeTruthy();
        expect(track).not.toHaveBeenCalled();
    });
});
