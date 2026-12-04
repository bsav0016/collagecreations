import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StartCollectionPage, KINDS } from "./startCollectionPage";

vi.mock("../../../layout/navBars/navBar", () => ({ default: () => <nav /> }));
vi.mock("../../../layout/footer/footer", () => ({ default: () => <footer /> }));
vi.mock("../../../utils/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("../../../services/collectionService", async (original) => ({ ...(await original<typeof import("../../../services/collectionService")>()), createCollection: vi.fn(), recoverCollections: vi.fn() }));

const open = (path = "/collect") => render(
    <HelmetProvider><MemoryRouter initialEntries={[path]}><Routes><Route path="/collect" element={<StartCollectionPage />} /></Routes></MemoryRouter></HelmetProvider>,
);
const card = (name: RegExp) => screen.getByRole("button", { name });

beforeEach(() => { window.localStorage.clear(); });

describe("the group collage page: choosing what it is for", () => {
    it("each card ends in an arrow, so it looks like something to tap", () => {
        open();
        for (const kind of KINDS) expect(card(new RegExp(kind.name)).textContent).toContain("\u2192");
    });

    it("the chosen card shows a tick instead, and the others keep their arrow", () => {
        open();
        fireEvent.click(card(/Surprise gift/));
        expect(card(/Surprise gift/).textContent).toContain("\u2713");
        expect(card(/Surprise gift/).textContent).not.toContain("\u2192");
        expect(card(/Memorial/).textContent).toContain("\u2192");
    });

    it("choosing a card brings the form into view and puts the cursor in its first box (on a phone the form is below all four cards)", () => {
        const scroll = vi.fn();
        Element.prototype.scrollIntoView = scroll;
        open();
        fireEvent.click(card(/Memorial/));
        expect(scroll).toHaveBeenCalledTimes(1);
        expect(document.activeElement).toBe(screen.getByLabelText("Name of the collection"));
    });

    it("choosing another card does not scroll again for the same card, and arriving with a kind already chosen goes straight to the form", () => {
        const scroll = vi.fn();
        Element.prototype.scrollIntoView = scroll;
        open("/collect?kind=guests");
        expect(scroll).toHaveBeenCalledTimes(1);
        expect(screen.getByLabelText("Name of the collection")).toBeTruthy();
        fireEvent.click(card(/Wedding or party guests/));
        expect(scroll).toHaveBeenCalledTimes(1);
    });

    it("does not break where the browser has no scrollIntoView", () => {
        (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView = undefined;
        open();
        expect(() => fireEvent.click(card(/Team or group/))).not.toThrow();
        expect(screen.getByLabelText("Name of the collection")).toBeTruthy();
    });
});

describe("the group collage page: the lost-link box", () => {
    it("sits below 'How it works', out of the way, as a toggle that starts closed", () => {
        open();
        const lost = document.querySelector('details[aria-label="Lost your link?"]') as HTMLDetailsElement;
        expect(lost).toBeTruthy();
        expect(lost.open).toBe(false);
        expect(lost.querySelector("summary")?.textContent).toBe("Lost your private link?");
        const how = screen.getByRole("heading", { name: "How it works" });
        expect(how.compareDocumentPosition(lost) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("still holds the email box and the button that send the links again", () => {
        open();
        expect(screen.getByLabelText("Email you gave")).toBeTruthy();
        expect(screen.getByRole("button", { name: "Email me my links" })).toBeTruthy();
    });

    it("its toggle is a full-size tap target", () => {
        open();
        expect(document.querySelector('details[aria-label="Lost your link?"] summary')?.className).toMatch(/\bpy-3\b/);
    });
});
