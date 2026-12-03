import { describe, expect, it } from "vitest";
import { LIFETIME, longDate } from "./collectMeta";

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
