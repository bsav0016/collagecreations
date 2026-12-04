import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SelectOutputSizeStep } from "./selectOutputSize";
import { CollageCreationType } from "../../enums/collageCreationType";
import { CollageCreationStep } from "../../enums/collageCreationStep";
import { OutputSize } from "../../enums/OutputSize";

// The prices the server sends (cents); the size cards show them.
const constants = vi.hoisted(() => ({ current: null as Record<string, unknown> | null }));
vi.mock("../../../../../context/constantsContext", () => ({ useConstants: () => ({ constants: constants.current, loaded: true }) }));
const PRICES = { AMOUNT_12_12_COLLAGE: 2099, AMOUNT_12_18_COLLAGE: 2999, AMOUNT_24_24_COLLAGE: 4599, AMOUNT_24_36_COLLAGE: 5599, AMOUNT_DOWNLOAD: 999 };
beforeEach(() => { constants.current = { ...PRICES }; });

const setup = (type: CollageCreationType, defaultOutputSize = OutputSize.x24x24) => {
    const props = {
        setCurrentStep: vi.fn(),
        setOutputSize: vi.fn(),
        dbUtils: { storeOutputSize: vi.fn() },
        type,
        defaultOutputSize,
    };
    render(<SelectOutputSizeStep {...props} />);
    return props;
};

// each size button reads "<width> x <height>"<price>, so the tests look at the size part
const sizeButtons = () => screen.getAllByRole("button").map((b) => (b.textContent ?? "").replace(/\$.*$/, ""));

describe("SelectOutputSizeStep prices", () => {
    const cardText = (size: string) => screen.getByText(size).closest("button")?.textContent;

    it("shows what each size costs, the long way round costing the same", () => {
        setup(CollageCreationType.Text);

        expect(cardText('12 x 12"')).toBe('12 x 12"$20.99');
        expect(cardText('12 x 18"')).toBe('12 x 18"$29.99');
        expect(cardText('18 x 12"')).toBe('18 x 12"$29.99');
        expect(cardText('24 x 24"')).toBe('24 x 24"$45.99');
        expect(cardText('24 x 36"')).toBe('24 x 36"$55.99');
        expect(cardText('36 x 24"')).toBe('36 x 24"$55.99');
    });

    it("says the prices are before tax and shipping and mentions the digital download", () => {
        setup(CollageCreationType.Text);

        expect(screen.getByText(/before tax and shipping/)).toBeTruthy();
        expect(screen.getByText(/A digital download is \$9\.99/)).toBeTruthy();
    });

    it("shows only the prices of the sizes on offer", () => {
        setup(CollageCreationType.Symbol);

        expect(cardText('12 x 12"')).toBe('12 x 12"$20.99');
        expect(cardText('24 x 24"')).toBe('24 x 24"$45.99');
        expect(screen.queryByText("$29.99")).toBeNull();
    });

    it("shows no price, and no price note, when the server has none (rather than $0.00)", () => {
        constants.current = {};
        setup(CollageCreationType.Text);

        expect(cardText('24 x 24"')).toBe('24 x 24"');
        expect(screen.queryByText(/before tax and shipping/)).toBeNull();
        expect(document.body.textContent).not.toMatch(/\$0\.00|NaN|undefined/);
    });

    it("shows no price while the prices have not loaded", () => {
        constants.current = null;
        setup(CollageCreationType.Text);

        expect(cardText('12 x 12"')).toBe('12 x 12"');
        expect(screen.queryByText(/before tax and shipping/)).toBeNull();
    });

    it("leaves the download out of the note when it has no price", () => {
        constants.current = { ...PRICES, AMOUNT_DOWNLOAD: 0 };
        setup(CollageCreationType.Text);

        expect(screen.getByText(/before tax and shipping/)).toBeTruthy();
        expect(screen.queryByText(/digital download/)).toBeNull();
    });

    it("still lets the customer pick by tapping anywhere on the card, price included", () => {
        const props = setup(CollageCreationType.Text);

        fireEvent.click(screen.getByText("$45.99"));
        fireEvent.click(screen.getByText("Continue"));

        expect(props.setOutputSize).toHaveBeenCalledWith(OutputSize.x24x24);
    });
});

describe("SelectOutputSizeStep", () => {
    it("offers only large sizes for photo collages", () => {
        setup(CollageCreationType.Image);

        expect(sizeButtons()).toEqual(['24 x 24"', '24 x 36"', '36 x 24"']);
    });

    it("offers every size for text collages", () => {
        setup(CollageCreationType.Text);

        expect(sizeButtons()).toHaveLength(6);
    });

    it("offers only the two square sizes for symbol collages", () => {
        setup(CollageCreationType.Symbol);

        expect(sizeButtons()).toEqual(['12 x 12"', '24 x 24"']);
    });

    it("shows no Continue button until a size is chosen", () => {
        setup(CollageCreationType.Image);

        expect(screen.queryByText("Continue")).toBeNull();
    });

    it("continues to the next step with the chosen size", () => {
        const props = setup(CollageCreationType.Image);

        fireEvent.click(screen.getByText('24 x 36"'));
        expect(screen.getByText('24 x 36"').closest("button")?.getAttribute("aria-pressed")).toBe("true");
        fireEvent.click(screen.getByText("Continue"));

        expect(props.setOutputSize).toHaveBeenCalledWith(OutputSize.x24x36);
        expect(props.setCurrentStep).toHaveBeenCalledWith(CollageCreationStep.SelectOutputStep);
    });

    it("remembers the size when it is the default one", () => {
        const defaultPick = setup(CollageCreationType.Image, OutputSize.x24x24);
        fireEvent.click(screen.getByText('24 x 24"'));
        fireEvent.click(screen.getByText("Continue"));
        expect(defaultPick.dbUtils.storeOutputSize).toHaveBeenCalledWith(OutputSize.x24x24);
    });

    it("does not store a non-default size", () => {
        const props = setup(CollageCreationType.Image, OutputSize.x24x24);
        fireEvent.click(screen.getByText('36 x 24"'));
        fireEvent.click(screen.getByText("Continue"));
        expect(props.dbUtils.storeOutputSize).not.toHaveBeenCalled();
    });
});
