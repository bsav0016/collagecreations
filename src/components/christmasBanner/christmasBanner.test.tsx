import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChristmasBanner, bannerKind } from "./christmasBanner";

const LAST = "2026-12-15";
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h);

describe("bannerKind", () => {
    it("asks for a print order until the end of the last print day", () => {
        expect(bannerKind(at(2026, 11, 30), LAST)).toBe("print");
        expect(bannerKind(at(2026, 12, 15, 23), LAST)).toBe("print");
    });

    it("switches to the download message the next day and keeps it to Christmas Day", () => {
        expect(bannerKind(at(2026, 12, 16, 0), LAST)).toBe("download");
        expect(bannerKind(at(2026, 12, 25, 23), LAST)).toBe("download");
    });

    it("disappears after Christmas, so it never promises something past", () => {
        expect(bannerKind(at(2026, 12, 26, 0), LAST)).toBeNull();
        expect(bannerKind(at(2027, 3, 1), LAST)).toBeNull();
    });

    it("shows nothing when no day is set or the value is not a date", () => {
        expect(bannerKind(at(2026, 12, 1), null)).toBeNull();
        expect(bannerKind(at(2026, 12, 1), "December 15")).toBeNull();
    });
});

describe("ChristmasBanner", () => {
    const show = (now: Date) => render(<MemoryRouter><ChristmasBanner now={now} /></MemoryRouter>);

    it("gives the print date and links to the Christmas page", () => {
        show(at(2026, 12, 1));
        expect(screen.getByText(/Order a printed collage by/)).toBeTruthy();
        expect(screen.getByText("December 15")).toBeTruthy();
        expect(screen.getByRole("link", { name: "See Christmas ideas" }).getAttribute("href")).toBe("/gifts/christmas");
    });

    it("after the deadline promises only the download, not a print date", () => {
        show(at(2026, 12, 20));
        expect(screen.getByText(/download is ready as soon as you pay/)).toBeTruthy();
        expect(screen.queryByText(/Order a printed collage/)).toBeNull();
    });

    it("renders nothing out of season", () => {
        const { container } = show(at(2027, 2, 1));
        expect(container.textContent).toBe("");
    });
});
