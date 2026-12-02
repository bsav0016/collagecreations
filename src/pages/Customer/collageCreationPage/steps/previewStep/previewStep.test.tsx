import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PreviewStep } from "./previewStep";
import { CollageCreationStep } from "../../enums/collageCreationStep";
import { CollageCreationType } from "../../enums/collageCreationType";
import { SmallImageSize } from "../../enums/SmallImageSize";
import type { SampleChoice } from "../../../../../services/sampleCollage";

vi.mock("../../../../../context/customerAuthContext", () => ({ useCustomerAuth: () => ({ customerToken: null }) }));

const grid = [[true, false], [false, true]];
const word: SampleChoice = { type: CollageCreationType.Text, outputText: "Joy", outputSymbol: null, smallImageSize: SmallImageSize.Small, color: true };

const open = (choice: SampleChoice) => {
    const setCurrentStep = vi.fn();
    render(<PreviewStep setCurrentStep={setCurrentStep} lightDarkArray={grid} setLightDarkArray={vi.fn()} choice={choice} />);
    return setCurrentStep;
};

describe("the light/dark preview step", () => {
    it("offers a sample built from our photos for a word", () => {
        open(word);
        expect(screen.getByRole("button", { name: "See it with sample photos" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Confirm Preview" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Invert" })).toBeTruthy();
    });

    it("offers it for a built-in symbol too", () => {
        open({ ...word, type: CollageCreationType.Symbol, outputText: "", outputSymbol: { text: "Heart", image: "h.jpg" } });
        expect(screen.getByRole("button", { name: "See it with sample photos" })).toBeTruthy();
    });

    it("does not offer it for a symbol the visitor uploaded, which the server cannot sample", () => {
        open({ ...word, type: CollageCreationType.Symbol, outputText: "", outputSymbol: { text: "Choose your own", image: null } });
        expect(screen.queryByRole("button", { name: "See it with sample photos" })).toBeNull();
        expect(screen.getByRole("button", { name: "Confirm Preview" })).toBeTruthy();
    });

    it("Confirm Preview still goes on to choosing photos", () => {
        const setCurrentStep = open(word);
        fireEvent.click(screen.getByRole("button", { name: "Confirm Preview" }));
        expect(setCurrentStep).toHaveBeenCalledWith(CollageCreationStep.SelectImagesStep);
    });
});
