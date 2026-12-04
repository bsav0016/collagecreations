import { describe, expect, it } from "vitest";
import { collagePriceCents, downloadPriceCents, formatDollars } from "./sizePrice";

const constants = { AMOUNT_12_12_COLLAGE: 2099, AMOUNT_12_18_COLLAGE: 2999, AMOUNT_24_24_COLLAGE: 4599, AMOUNT_24_36_COLLAGE: 5599, AMOUNT_DOWNLOAD: 999 };

describe("collagePriceCents", () => {
    it("finds the price of each size", () => {
        expect(collagePriceCents(constants, "12x12")).toBe(2099);
        expect(collagePriceCents(constants, "12x18")).toBe(2999);
        expect(collagePriceCents(constants, "24x24")).toBe(4599);
        expect(collagePriceCents(constants, "24x36")).toBe(5599);
    });

    it("prices a size turned on its side the same", () => {
        expect(collagePriceCents(constants, "18x12")).toBe(2999);
        expect(collagePriceCents(constants, "36x24")).toBe(5599);
    });

    it("is null for anything it cannot price", () => {
        expect(collagePriceCents(constants, "10x10")).toBeNull();
        expect(collagePriceCents(constants, "")).toBeNull();
        expect(collagePriceCents(constants, "big")).toBeNull();
        expect(collagePriceCents(constants, "12x")).toBeNull();
        expect(collagePriceCents(null, "12x12")).toBeNull();
        expect(collagePriceCents(undefined, "12x12")).toBeNull();
        expect(collagePriceCents({}, "12x12")).toBeNull();
    });

    it("never turns a missing, zero, negative or odd price into a price", () => {
        for (const bad of [0, -5, NaN, Infinity, "2099", null, undefined, {}]) {
            expect(collagePriceCents({ AMOUNT_12_12_COLLAGE: bad }, "12x12")).toBeNull();
        }
    });

    it("uses the collage price, not the plain print price", () => {
        expect(collagePriceCents({ AMOUNT_12_12_REGULAR: 1399 }, "12x12")).toBeNull();
    });
});

describe("downloadPriceCents", () => {
    it("is the download price, or null when unknown", () => {
        expect(downloadPriceCents(constants)).toBe(999);
        expect(downloadPriceCents({ AMOUNT_DOWNLOAD: 0 })).toBeNull();
        expect(downloadPriceCents({})).toBeNull();
        expect(downloadPriceCents(null)).toBeNull();
        expect(downloadPriceCents({ AMOUNT_DOWNLOAD: "999" })).toBeNull();
    });
});

describe("formatDollars", () => {
    it("writes cents as dollars with two decimals", () => {
        expect(formatDollars(2099)).toBe("$20.99");
        expect(formatDollars(999)).toBe("$9.99");
        expect(formatDollars(5000)).toBe("$50.00");
        expect(formatDollars(5)).toBe("$0.05");
    });
});
