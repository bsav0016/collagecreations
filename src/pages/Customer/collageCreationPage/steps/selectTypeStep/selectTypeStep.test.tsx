import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { COLLAGE_TYPE_OPTIONS, SelectTypeStep } from "./selectTypeStep";
import { CollageCreationType } from "../../enums/collageCreationType";
import { CollageCreationStep } from "../../enums/collageCreationStep";

const setup = () => {
    const p = { setCurrentStep: vi.fn(), setType: vi.fn(), dbUtils: { storeType: vi.fn() }, defaultType: CollageCreationType.Image };
    render(<SelectTypeStep {...p} />);
    return p;
};

describe("the first step of the builder", () => {
    it("offers words first and marks them most popular, then symbols, then a photo", () => {
        setup();
        const titles = screen.getAllByText(/^(Words|A symbol|A photo)$/).map((el) => el.textContent);
        expect(titles).toEqual(["Words", "A symbol", "A photo"]);
        expect(screen.getAllByText("Most popular")).toHaveLength(1);
        expect(COLLAGE_TYPE_OPTIONS[0].popular).toBe(true);
    });

    it("says in one friendly line what each one is, with no jargon up front", () => {
        setup();
        for (const option of COLLAGE_TYPE_OPTIONS) expect(screen.getByText(option.summary)).toBeTruthy();
        const text = document.body.textContent ?? "";
        for (const old of ["Considerations", "Output image must", "Similar considerations"]) expect(text).not.toContain(old);
    });

    it("keeps the limits (sizes, black and white) under Details, closed until asked", () => {
        setup();
        const details = Array.from(document.querySelectorAll("details"));
        expect(details).toHaveLength(3);
        for (const d of details) expect(d.open).toBe(false);
        expect(details[2].textContent).toContain("Black and white only");
        expect(details[0].textContent).toContain('Prints start at 12" x 12"');
    });

    it("choosing words picks the text type and goes on to the print size", () => {
        const p = setup();
        fireEvent.click(screen.getByRole("button", { name: "Choose words" }));
        expect(p.setType).toHaveBeenCalledWith(CollageCreationType.Text);
        expect(p.setCurrentStep).toHaveBeenCalledWith(CollageCreationStep.SelectOutputSizeStep);
    });

    it("each button picks its own type, and the default type is saved at once", () => {
        const p = setup();
        fireEvent.click(screen.getByRole("button", { name: "Choose a symbol" }));
        expect(p.setType).toHaveBeenLastCalledWith(CollageCreationType.Symbol);
        expect(p.dbUtils.storeType).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole("button", { name: "Choose a photo" }));
        expect(p.setType).toHaveBeenLastCalledWith(CollageCreationType.Image);
        expect(p.dbUtils.storeType).toHaveBeenCalledWith(CollageCreationType.Image); // the default type is not saved by the wizard itself
    });

    it("the three choices are real headings a screen reader can jump between", () => {
        setup();
        const headings = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
        expect(headings).toEqual(["Words", "A symbol", "A photo"]);
    });

    it("each Details toggle is a full-size tap target", () => {
        setup();
        for (const summary of Array.from(document.querySelectorAll("summary"))) expect(summary.className).toMatch(/\bpy-3\b/);
    });

    it("the pictures on the three cards are the half-size copies (a card is at most 384 pixels wide)", () => {
        setup();
        for (const img of screen.getAllByRole("img")) expect(img.getAttribute("src")).toMatch(/-1000.*\.webp/);
    });
});
