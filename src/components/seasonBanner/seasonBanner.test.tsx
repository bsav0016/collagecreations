import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SEASONS, SeasonBanner, activeSeason, bannerKind, type Season } from "./seasonBanner";

const christmas = SEASONS.find((s) => s.id === "christmas")!;
const valentines = SEASONS.find((s) => s.id === "valentines")!;
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h);
const withDate = (season: Season, printDate: string | null): Season => ({ ...season, printDate });

describe("Christmas", () => {
    const c = withDate(christmas, "2026-12-15");

    it("asks for a print order until the end of the last print day", () => {
        expect(bannerKind(at(2026, 11, 30), c)).toBe("print");
        expect(bannerKind(at(2026, 12, 15, 23), c)).toBe("print");
    });

    it("switches to the download message the next day and keeps it to Christmas Day", () => {
        expect(bannerKind(at(2026, 12, 16, 0), c)).toBe("download");
        expect(bannerKind(at(2026, 12, 25, 23), c)).toBe("download");
    });

    it("is over after Christmas Day", () => {
        expect(bannerKind(at(2026, 12, 26, 0), c)).toBeNull();
    });
});

describe("Valentine's Day", () => {
    const v = withDate(valentines, "2027-01-29");

    it("does not show before the morning after Christmas", () => {
        expect(bannerKind(at(2026, 12, 25, 23), v)).toBeNull();
        expect(bannerKind(at(2026, 12, 26, 0), v)).toBe("print");
    });

    it("asks for a print order until the end of January 29, then offers the download until February 14", () => {
        expect(bannerKind(at(2027, 1, 29, 23), v)).toBe("print");
        expect(bannerKind(at(2027, 1, 30, 0), v)).toBe("download");
        expect(bannerKind(at(2027, 2, 14, 23), v)).toBe("download");
    });

    it("is over after February 14", () => {
        expect(bannerKind(at(2027, 2, 15, 0), v)).toBeNull();
    });
});

describe("the two seasons together", () => {
    const seasons = [withDate(christmas, "2026-12-15"), withDate(valentines, "2027-01-29")];

    it("hands over from Christmas to Valentine's with no gap and no overlap", () => {
        expect(activeSeason(at(2026, 12, 25, 23), seasons)?.season.id).toBe("christmas");
        expect(activeSeason(at(2026, 12, 26, 0), seasons)?.season.id).toBe("valentines");
        expect(activeSeason(at(2026, 12, 26, 0), seasons)?.kind).toBe("print");
    });

    it("shows nothing after Valentine's, or when Christmas has no date and it is still before Valentine's starts", () => {
        expect(activeSeason(at(2027, 2, 15), seasons)).toBeNull();
        expect(activeSeason(at(2026, 11, 20), [withDate(christmas, null), seasons[1]])).toBeNull();
    });

    it("shows nothing when a season's date is not a date", () => {
        expect(bannerKind(at(2026, 12, 1), withDate(christmas, "December 15"))).toBeNull();
    });
});

describe("SeasonBanner", () => {
    const show = (now: Date) => render(<MemoryRouter><SeasonBanner now={now} /></MemoryRouter>);

    it("gives Christmas its date and links to the Christmas page", () => {
        show(at(2026, 12, 1));
        expect(screen.getByText(/Order a printed collage by/)).toBeTruthy();
        expect(screen.getByText("December 15")).toBeTruthy();
        expect(screen.getByRole("link", { name: "See Christmas ideas" }).getAttribute("href")).toBe("/gifts/christmas");
    });

    it("after Christmas Day shows Valentine's with its own date and link", () => {
        show(at(2026, 12, 27));
        expect(screen.getByText("January 29")).toBeTruthy();
        expect(screen.queryByText("December 15")).toBeNull();
        expect(screen.getByRole("link", { name: "See Valentine's ideas" }).getAttribute("href")).toBe("/gifts/valentines");
    });

    it("after the Valentine's print day promises only the download", () => {
        show(at(2027, 2, 5));
        expect(screen.getByText(/download is ready as soon as you pay/)).toBeTruthy();
        expect(screen.queryByText(/Order a printed collage/)).toBeNull();
    });

    it("renders nothing out of season", () => {
        const { container } = show(at(2027, 6, 1));
        expect(container.textContent).toBe("");
    });
});
