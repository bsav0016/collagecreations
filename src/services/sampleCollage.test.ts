import { beforeEach, describe, expect, it, vi } from "vitest";
import NetworkRequest from "../lib/networkClient";
import { RequestRefusedError } from "../lib/requestRefused";
import { CollageCreationType } from "../pages/Customer/collageCreationPage/enums/collageCreationType";
import { SmallImageSize } from "../pages/Customer/collageCreationPage/enums/SmallImageSize";
import { pollTaskResult } from "./createCollage";
import { canShowSample, createSampleCollage, type SampleChoice } from "./sampleCollage";

vi.mock("../lib/networkClient", () => ({ default: vi.fn() }));
vi.mock("./createCollage", () => ({ pollTaskResult: vi.fn() }));

const word: SampleChoice = { type: CollageCreationType.Text, outputText: " Joy ", outputSymbol: null, smallImageSize: SmallImageSize.Medium, color: true };
const heart: SampleChoice = { type: CollageCreationType.Symbol, outputText: "", outputSymbol: { text: "Heart", image: "h.jpg" }, smallImageSize: SmallImageSize.Small, color: false };

beforeEach(() => {
    vi.mocked(NetworkRequest).mockReset().mockResolvedValue({ status: 202, data: { task_id: "task-1" } } as never);
    vi.mocked(pollTaskResult).mockReset().mockResolvedValue({ watermark_collage: "QUJD", is_sample: true } as never);
});

describe("when a sample can be shown", () => {
    it("is for a word, or one of the four built-in symbols", () => {
        expect(canShowSample(word)).toBe(true);
        expect(canShowSample(heart)).toBe(true);
        for (const symbol of ["Paw", "Rings", "Flower"]) expect(canShowSample({ ...heart, outputSymbol: { text: symbol, image: "x" } })).toBe(true);
    });

    it("is not for an empty word, a custom symbol, nothing chosen, or a photo collage (it needs the visitor's own photo)", () => {
        expect(canShowSample({ ...word, outputText: "   " })).toBe(false);
        expect(canShowSample({ ...heart, outputSymbol: { text: "Choose your own", image: null } })).toBe(false);
        expect(canShowSample({ ...heart, outputSymbol: null })).toBe(false);
        expect(canShowSample({ ...word, type: CollageCreationType.Image })).toBe(false);
    });
});

describe("asking for a sample", () => {
    const sentForm = () => (vi.mocked(NetworkRequest).mock.calls[0][0].body as FormData);

    it("sends the word, the tile size in the form the server expects, and the color, then returns the picture", async () => {
        const progress = vi.fn();
        const picture = await createSampleCollage(word, progress);

        const call = vi.mocked(NetworkRequest).mock.calls[0][0];
        expect(call.urlExtension).toBe("api/sample-collage/");
        expect(call.method).toBe("POST");
        expect(Object.fromEntries(sentForm().entries())).toEqual({ type: "text", text: "Joy", small_image_size: "medium", color: "true" });
        expect(picture).toBe("data:image/jpeg;base64,QUJD");
        expect(progress).toHaveBeenLastCalledWith(100);
    });

    it("sends a symbol by name, and never the visitor's choice of print size or photos", async () => {
        await createSampleCollage(heart);
        expect(Object.fromEntries(sentForm().entries())).toEqual({ type: "symbol", symbol: "Heart", small_image_size: "small", color: "false" });
    });

    it("polls the build it started, passing the customer along if signed in", async () => {
        await createSampleCollage(word, undefined, "cust-token");
        expect(vi.mocked(pollTaskResult)).toHaveBeenCalledWith("task-1", null, undefined, "cust-token");
        expect(JSON.stringify(vi.mocked(NetworkRequest).mock.calls[0][0].headers)).toContain("cust-token");
    });

    it("refuses at once when no sample can be made, without calling the server", async () => {
        await expect(createSampleCollage({ ...word, type: CollageCreationType.Image })).rejects.toThrow();
        expect(NetworkRequest).not.toHaveBeenCalled();
    });

    it("passes on a refusal for now (the 3 an hour used up) so the page can say how long to wait", async () => {
        vi.mocked(NetworkRequest).mockRejectedValue(new RequestRefusedError(429, 2400));
        await expect(createSampleCollage(word)).rejects.toMatchObject({ status: 429, retryAfterSeconds: 2400 });
        expect(pollTaskResult).not.toHaveBeenCalled();
    });

    it("treats anything but 'accepted' as a failure", async () => {
        vi.mocked(NetworkRequest).mockResolvedValue({ status: 200, data: {} } as never);
        await expect(createSampleCollage(word)).rejects.toThrow();
    });
});
