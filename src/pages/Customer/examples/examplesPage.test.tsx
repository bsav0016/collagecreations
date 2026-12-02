import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ExamplesPage from "./examplesPage";
import { EXAMPLES } from "../../../components/exampleStrip/exampleStrip";
import { EXAMPLE_PRESETS } from "../collageCreationPage/presets";

const startMock = vi.hoisted(() => vi.fn());
vi.mock("../collageCreationPage/presets", async (original) => ({ ...(await original<typeof import("../collageCreationPage/presets")>()), useStartFromPreset: () => startMock }));

beforeEach(() => startMock.mockClear());

vi.mock("../../../layout/navBars/navBar", () => ({ default: () => <nav /> }));

const open = () =>
    render(
        <HelmetProvider>
            <MemoryRouter initialEntries={["/examples"]}>
                <Routes>
                    <Route path="/examples" element={<ExamplesPage />} />
                    <Route path="/collage/:step" element={<p>The wizard</p>} />
                    <Route path="/gifts" element={<p>The hub</p>} />
                </Routes>
            </MemoryRouter>
        </HelmetProvider>,
    );

describe("the examples page", () => {
    it("shows the large example and every example with a description", () => {
        open();
        expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/hundreds of photos/);
        expect(screen.getByAltText(/shown large/)).toBeTruthy();
        for (const example of EXAMPLES) expect(screen.getByAltText(example.alt)).toBeTruthy();
    });

    it("starts a collage like the large example, or like any of the others", () => {
        open();
        fireEvent.click(screen.getByRole("button", { name: "Make this one with your photos" }));
        expect(startMock).toHaveBeenLastCalledWith(EXAMPLE_PRESETS.proud);
        fireEvent.click(screen.getByRole("button", { name: /Make one like this: The word Joy/ }));
        expect(startMock).toHaveBeenLastCalledWith(EXAMPLE_PRESETS.joy);
        expect(screen.getAllByRole("button", { name: /Make one like this/ })).toHaveLength(EXAMPLES.length);
    });

    it("says the examples use sample photos", () => {
        open();
        expect(screen.getByText(/use sample photos/)).toBeTruthy();
    });

    it("starts the wizard from the button and links to the gift ideas", async () => {
        open();
        fireEvent.click(screen.getByRole("link", { name: "gift ideas by occasion" }));
        expect(await screen.findByText("The hub")).toBeTruthy();
    });

    it("opens the wizard from Make your own", async () => {
        open();
        fireEvent.click(screen.getByRole("button", { name: "Make your own" }));
        expect(await screen.findByText("The wizard")).toBeTruthy();
    });
});
