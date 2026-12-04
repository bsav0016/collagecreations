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

describe("the word step tells the customer what to type", () => {
    it("has a box with a name for screen readers and a hint that says what goes in it", () => {
        render(<SelectOutputStep {...props()} type={CollageCreationType.Text} />);
        const box = screen.getByRole("textbox", { name: "The word or name for your collage" }) as HTMLInputElement;
        expect(box.placeholder).toBe("Type a word or a name");
        expect(box.getAttribute("aria-label")).toBe("The word or name for your collage");
    });

    it("uses the whole width it is given (on a phone a half-width box cut the hint off)", () => {
        render(<SelectOutputStep {...props()} type={CollageCreationType.Text} />);
        const box = screen.getByRole("textbox", { name: "The word or name for your collage" }) as HTMLInputElement;
        expect(box.style.maxWidth).toBe("100%");
        expect(box.parentElement?.className).toMatch(/\bw-full\b/);
    });
});

describe("the word and symbol step, started from an example", () => {
    it("shows the saved word in the box, and carries on with it", () => {
        const p = props();
        render(<SelectOutputStep {...p} type={CollageCreationType.Text} outputText="Merry Christmas" />);
        const box = screen.getByRole("textbox", { name: "The word or name for your collage" }) as HTMLInputElement;
        expect(box.value).toBe("Merry Christmas");
        fireEvent.click(screen.getByRole("button", { name: "Next Step" }));
        expect(p.setOutputText).toHaveBeenCalledWith("Merry Christmas");
    });

    it("fills the word in when the saved choices arrive a moment after the step appears", () => {
        const p = props();
        const { rerender } = render(<SelectOutputStep {...p} type={CollageCreationType.Text} outputText="" />);
        expect((screen.getByRole("textbox", { name: "The word or name for your collage" }) as HTMLInputElement).value).toBe("");
        rerender(<SelectOutputStep {...p} type={CollageCreationType.Text} outputText="Joy" />);
        expect((screen.getByRole("textbox", { name: "The word or name for your collage" }) as HTMLInputElement).value).toBe("Joy");
    });

    it("never overwrites what the visitor has already typed", () => {
        const p = props();
        const { rerender } = render(<SelectOutputStep {...p} type={CollageCreationType.Text} outputText="" />);
        fireEvent.change(screen.getByRole("textbox", { name: "The word or name for your collage" }), { target: { value: "Grandma" } });
        rerender(<SelectOutputStep {...p} type={CollageCreationType.Text} outputText="Joy" />);
        expect((screen.getByRole("textbox", { name: "The word or name for your collage" }) as HTMLInputElement).value).toBe("Grandma");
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
