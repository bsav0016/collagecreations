import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SamplePreview, sampleErrorMessage } from "./samplePreview";
import { CollageCreationType } from "../../pages/Customer/collageCreationPage/enums/collageCreationType";
import { SmallImageSize } from "../../pages/Customer/collageCreationPage/enums/SmallImageSize";
import { RequestRefusedError } from "../../lib/requestRefused";
import { trackEvent } from "../../utils/analytics";
import { createSampleCollage, type SampleChoice } from "../../services/sampleCollage";

vi.mock("../../utils/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("../../context/customerAuthContext", () => ({ useCustomerAuth: () => ({ customerToken: "cust-token" }) }));
vi.mock("../../services/sampleCollage", async (original) => ({ ...(await original<typeof import("../../services/sampleCollage")>()), createSampleCollage: vi.fn() }));

const word: SampleChoice = { type: CollageCreationType.Text, outputText: "Joy", outputSymbol: null, smallImageSize: SmallImageSize.Small, color: true };
const create = vi.mocked(createSampleCollage);
const track = vi.mocked(trackEvent);

beforeEach(() => {
    create.mockReset().mockResolvedValue("data:image/jpeg;base64,QUJD");
    track.mockClear();
});

const ask = async (onContinue = vi.fn()) => {
    render(<SamplePreview choice={word} onContinue={onContinue} />);
    fireEvent.click(screen.getByRole("button", { name: "See it with sample photos" }));
    return onContinue;
};

describe("See it with sample photos", () => {
    it("shows no button when a sample cannot be made (a photo collage, a custom symbol)", () => {
        render(<SamplePreview choice={{ ...word, type: CollageCreationType.Image }} onContinue={vi.fn()} />);
        expect(screen.queryByRole("button", { name: "See it with sample photos" })).toBeNull();
    });

    it("says it is building, then shows the sample with a plain explanation that it is made of our photos", async () => {
        await ask();
        expect(screen.getByText(/Building a sample with our photos/)).toBeTruthy();
        const picture = (await screen.findByAltText("A sample of your collage, built from our photos")) as HTMLImageElement;
        expect(picture.src).toBe("data:image/jpeg;base64,QUJD");
        expect(screen.getByText(/Yours will be made of your own photos/)).toBeTruthy();
        expect(create).toHaveBeenCalledWith(word, expect.any(Function), "cust-token");
    });

    it("counts the start and the finish, with only the kind and size, never the word", async () => {
        await ask();
        await screen.findByAltText(/sample of your collage/);
        expect(track).toHaveBeenCalledWith("sample_started", { type: "text", size: "small" });
        expect(track).toHaveBeenCalledWith("sample_done", { type: "text" });
        expect(JSON.stringify(track.mock.calls)).not.toContain("Joy");
    });

    it("'Looks good: add my photos' closes the dialog and goes on to the next step", async () => {
        const onContinue = await ask();
        fireEvent.click(await screen.findByRole("button", { name: "Looks good: add my photos" }));
        expect(onContinue).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole("dialog")).toBeNull();
    });

    it("Close and Escape both close it without going on", async () => {
        const onContinue = await ask();
        await screen.findByAltText(/sample of your collage/);
        fireEvent.click(screen.getByRole("button", { name: "Close" }));
        expect(screen.queryByRole("dialog")).toBeNull();
        fireEvent.click(screen.getByRole("button", { name: "See it with sample photos" }));
        await screen.findByRole("dialog");
        fireEvent.keyDown(window, { key: "Escape" });
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        expect(onContinue).not.toHaveBeenCalled();
    });

    it("when the 3 an hour are used up it says how long to wait and counts it as limited, not failed", async () => {
        create.mockRejectedValue(new RequestRefusedError(429, 2400));
        await ask();
        expect((await screen.findByRole("alert")).textContent).toMatch(/used your 3 sample previews.*about 40 minutes/);
        expect(track).toHaveBeenCalledWith("sample_limited", { type: "text" });
        expect(screen.queryByRole("button", { name: "Looks good: add my photos" })).toBeNull();
    });

    it("says so when the server is busy, and when anything else goes wrong, and never blocks carrying on", async () => {
        create.mockRejectedValueOnce(new RequestRefusedError(503, 120));
        await ask();
        expect((await screen.findByRole("alert")).textContent).toMatch(/very busy.*about 2 minutes/);
        fireEvent.click(screen.getByRole("button", { name: "Close" }));
        create.mockRejectedValueOnce(new Error("network down"));
        fireEvent.click(screen.getByRole("button", { name: "See it with sample photos" }));
        expect((await screen.findByRole("alert")).textContent).toMatch(/could not be made/);
        expect(track).toHaveBeenCalledWith("sample_failed", { type: "text" });
    });

    it("ignores an answer that arrives after the visitor cancelled", async () => {
        let finish: (picture: string) => void = () => {};
        create.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
        await ask();
        fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
        await act(async () => { finish("data:image/jpeg;base64,LATE"); });
        expect(screen.queryByRole("dialog")).toBeNull();
        expect(track).not.toHaveBeenCalledWith("sample_done", expect.anything());
    });
});

describe("sampleErrorMessage", () => {
    it("never shows technical text", () => {
        expect(sampleErrorMessage(new Error("TypeError: x is undefined"))).toBe("Sorry, the sample could not be made. You can carry on and add your own photos.");
    });
});
