import { describe, expect, it } from "vitest";
import { keepWords, LIFETIME, longDate, longDay, spreadEvenly } from "./collectMeta";

describe("how long a collection is kept", () => {
    it("says what the backend does: 30 days after the last photo, and never more than 60 days in all", () => {
        expect(LIFETIME).toBe("A collection is kept 30 days after the last photo is added, and never longer than 60 days in all.");
    });
});

describe("showing an end date", () => {
    it("is the month in words, the day and the year", () => {
        expect(longDate("2027-01-05T12:00:00Z")).toBe("January 5, 2027");
        expect(longDate("2027-12-25T12:00:00Z")).toBe("December 25, 2027");
    });
});

describe("showing an event day", () => {
    it("shows the day itself, not the day before it in time zones behind UTC", () => {
        expect(longDay("2027-06-12")).toBe("June 12, 2027");
        expect(longDay("2027-01-01")).toBe("January 1, 2027");
    });
});

describe("spreading photos evenly and naming lengths", () => {
    it("keeps a short list as it is and thins a long one evenly from first to last", () => {
        expect(spreadEvenly([1, 2, 3], 5)).toEqual([1, 2, 3]);
        const thinned = spreadEvenly(Array.from({ length: 900 }, (_, i) => i), 600);
        expect(thinned).toHaveLength(600);
        expect(thinned[0]).toBe(0);
        expect(thinned[599]).toBeGreaterThan(895);
        expect(new Set(thinned).size).toBe(600);
    });

    it("says months for a year and days for a month", () => {
        expect(keepWords(365)).toBe("12 months");
        expect(keepWords(540)).toBe("18 months");
        expect(keepWords(30)).toBe("30 days");
        expect(keepWords(7)).toBe("7 days");
    });
});
