import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Tips from "./pages/Customer/tips/tips";
import Support from "./pages/Customer/support";
import ExamplesPage from "./pages/Customer/examples/examplesPage";
import { GiftsHubPage } from "./pages/Customer/gifts/giftPage";
import { SignInPanel } from "./components/signIn/signInPanel";
import NavBar from "./layout/navBars/navBar";

vi.mock("./layout/footer/footer", () => ({ default: () => <footer /> }));
vi.mock("./context/customerAuthContext", () => ({ useCustomerAuth: () => ({ customerToken: null, customerEmail: "", signOut: vi.fn() }) }));
vi.mock("./context/databaseContext", () => ({ useLocalDatabase: () => ({ setVariable: vi.fn(), loadVariable: vi.fn(), deleteVariable: vi.fn() }) }));
vi.mock("./utils/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("./services/customerAuthService", () => ({ requestEmailCode: vi.fn(), verifyEmailCode: vi.fn(), signInWithGoogle: vi.fn(), signInWithMicrosoft: vi.fn() }));
vi.mock("@azure/msal-browser", () => ({ PublicClientApplication: vi.fn().mockImplementation(function () { return { initialize: vi.fn() }; }) }));
vi.mock("./pages/Customer/collageCreationPage/presets", async (original) => ({ ...(await original<typeof import("./pages/Customer/collageCreationPage/presets")>()), useStartFromPreset: () => vi.fn() }));

const open = (ui: React.ReactElement) => render(<HelmetProvider><MemoryRouter>{ui}</MemoryRouter></HelmetProvider>);

describe("the navigation", () => {
    it("calls the plain print order 'Print a Photo', not 'Other Order'", () => {
        open(<NavBar />);
        expect(screen.getByText("Print a Photo")).toBeTruthy();
        expect(document.body.textContent).not.toContain("Other Order");
    });
});

describe("the tips page", () => {
    it("uses the builder's names, in the builder's order: words, a symbol, a photo", () => {
        open(<Tips />);
        expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Tips for words", "Tips for a symbol", "Tips for a photo"]);
    });

    it("gives each card its own button words", () => {
        open(<Tips />);
        for (const name of ["Start with words", "Start with a symbol", "Start with a photo"]) expect(screen.getByRole("button", { name })).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Get Started" })).toBeNull();
    });

    it("has no server talk, and keeps the facts (35 to 100 photos, choose the size first)", () => {
        open(<Tips />);
        const text = document.body.textContent ?? "";
        expect(text).not.toMatch(/server|output image|BEFORE/);
        expect(text).toContain("35 to 100");
        expect(text).toMatch(/Choose your size before you pick the main photo/);
    });

    it("has a heading between the page title and the card titles, so the outline has no gap", () => {
        open(<Tips />);
        expect(screen.getByRole("heading", { level: 2, name: "Tips for each kind of collage" })).toBeTruthy();
    });

    it("stretches the cards to one height, so the bottoms line up", () => {
        open(<Tips />);
        expect(document.querySelector("section")!.className).toMatch(/\bitems-stretch\b/);
        for (const article of Array.from(document.querySelectorAll("article"))) expect(article.className).toMatch(/\bflex\b/);
    });
});

describe("the support page", () => {
    it("says when to expect a reply and gives the email address", () => {
        open(<Support isCustomOrder={false} />);
        expect(screen.getByText(/We reply within 24 to 48 hours/)).toBeTruthy();
        expect(screen.getByRole("link", { name: "support@collagecreations.org" }).getAttribute("href")).toBe("mailto:support@collagecreations.org");
    });
});

describe("the examples page", () => {
    it("puts every picture in the same-shaped frame, and makes each 'Make one like this' a 44-pixel button", () => {
        open(<ExamplesPage />);
        const items = Array.from(document.querySelectorAll("ul li"));
        expect(items.length).toBeGreaterThan(5);
        for (const li of items) {
            expect(li.querySelector("div")!.className).toContain("aspect-[4/3]");
            expect(within(li as HTMLElement).getByRole("button").className).toMatch(/\bmin-h-11\b/);
        }
    });
});

describe("the gifts page", () => {
    it("fills each card to the height of its row", () => {
        open(<GiftsHubPage />);
        const cards = document.querySelectorAll("ul li a");
        expect(cards.length).toBeGreaterThan(10);
        for (const a of Array.from(cards)) expect(a.className).toMatch(/\bh-full\b/);
    });
});

describe("the sign-in panel", () => {
    it("tells the Google frame it is on a light background, so it has no white box in dark mode", () => {
        const { container } = render(<SignInPanel onSignedIn={vi.fn()} where="orders" />);
        const holder = Array.from(container.querySelectorAll("div")).find((d) => d.className.includes("min-h-[44px]")) as HTMLElement;
        expect(holder.style.colorScheme).toBe("light");
    });
});
