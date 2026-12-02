import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SelectOutputStep } from "./selectOutputStep";
import { CollageCreationType } from "../../enums/collageCreationType";
import { OutputSize } from "../../enums/OutputSize";

vi.mock("../../../../../context/constantsContext", () => ({ useConstants: () => ({ constants: { PPI: 100 } }) }));

const props = () => ({
    setCurrentStep: vi.fn(),
    outputSize: OutputSize.x24x24,
    setMainImage: vi.fn(),
    setOutputText: vi.fn(),
    setOutputSymbol: vi.fn(),
});

describe("the word and symbol step, started from an example", () => {
    it("shows the saved word in the box, and carries on with it", () => {
        const p = props();
        render(<SelectOutputStep {...p} type={CollageCreationType.Text} outputText="Merry Christmas" />);
        const box = screen.getByPlaceholderText("Enter text") as HTMLInputElement;
        expect(box.value).toBe("Merry Christmas");
        fireEvent.click(screen.getByRole("button", { name: "Next Step" }));
        expect(p.setOutputText).toHaveBeenCalledWith("Merry Christmas");
    });

    it("fills the word in when the saved choices arrive a moment after the step appears", () => {
        const p = props();
        const { rerender } = render(<SelectOutputStep {...p} type={CollageCreationType.Text} outputText="" />);
        expect((screen.getByPlaceholderText("Enter text") as HTMLInputElement).value).toBe("");
        rerender(<SelectOutputStep {...p} type={CollageCreationType.Text} outputText="Joy" />);
        expect((screen.getByPlaceholderText("Enter text") as HTMLInputElement).value).toBe("Joy");
    });

    it("never overwrites what the visitor has already typed", () => {
        const p = props();
        const { rerender } = render(<SelectOutputStep {...p} type={CollageCreationType.Text} outputText="" />);
        fireEvent.change(screen.getByPlaceholderText("Enter text"), { target: { value: "Grandma" } });
        rerender(<SelectOutputStep {...p} type={CollageCreationType.Text} outputText="Joy" />);
        expect((screen.getByPlaceholderText("Enter text") as HTMLInputElement).value).toBe("Grandma");
    });

    it("shows the saved heart as chosen and asks to confirm it", () => {
        const p = props();
        render(<SelectOutputStep {...p} type={CollageCreationType.Symbol} outputSymbol={{ text: "Heart", image: "heart.jpg" }} />);
        expect((document.getElementById("symbolSelect") as HTMLSelectElement).value).toBe("Heart");
        expect(screen.getByText("Confirm symbol?")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Yes" }));
        expect(p.setOutputSymbol).toHaveBeenCalledWith(expect.objectContaining({ text: "Heart" }));
    });

    it("starts empty when nothing was saved", () => {
        const p = props();
        render(<SelectOutputStep {...p} type={CollageCreationType.Symbol} />);
        expect((document.getElementById("symbolSelect") as HTMLSelectElement).value).toBe("");
        expect(screen.queryByText("Confirm symbol?")).toBeNull();
    });
});
