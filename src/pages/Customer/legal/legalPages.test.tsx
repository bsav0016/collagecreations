import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { describe, expect, it, vi } from "vitest";
import PrivacyPolicy from "./privacyPolicy";
import TermsOfService from "./termsOfService";

vi.mock("./legalPageLayout", () => ({ default: ({ title, lastUpdated, children }: { title: string; lastUpdated: string; children: React.ReactNode }) => <div data-title={title} data-updated={lastUpdated}>{children}</div> }));

const text = (page: React.ReactElement) => render(<HelmetProvider><MemoryRouter>{page}</MemoryRouter></HelmetProvider>).container.textContent?.replace(/\s+/g, " ") ?? "";

describe("the privacy policy", () => {
    it("covers shared collections and the live photo wall, and says what the pages and emails say about how long they are kept", () => {
        const policy = text(<PrivacyPolicy />);
        expect(policy).toContain("Shared Collections and the Live Photo Wall");
        expect(policy).toContain("shown on a screen");
        expect(policy).toContain("children");
        expect(policy).toContain("30 days after the last photo is added, and never more than 60 days");
        expect(policy).toContain("12 months after the last photo is added, and never more than 18 months");
    });

    it("numbers its sections one after another", () => {
        const { container } = render(<HelmetProvider><MemoryRouter><PrivacyPolicy /></MemoryRouter></HelmetProvider>);
        const numbers = [...container.querySelectorAll("h2")].map((h) => Number((h.textContent ?? "").split(".")[0]));
        expect(numbers).toEqual(numbers.map((_, i) => i + 1));
    });
});

describe("the terms of service", () => {
    it("covers shared collections and the wall, and points to the privacy policy at its real address", () => {
        const { container } = render(<HelmetProvider><MemoryRouter><TermsOfService /></MemoryRouter></HelmetProvider>);
        expect(container.textContent).toContain("Shared Collections and the Live Photo Wall");
        expect(container.querySelector('a[href="/privacy"]')).toBeTruthy();
        const numbers = [...container.querySelectorAll("h2")].map((h) => Number((h.textContent ?? "").split(".")[0]));
        expect(numbers).toEqual(numbers.map((_, i) => i + 1));
    });
});
