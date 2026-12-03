import { describe, expect, it } from "vitest";
import { forgetPartnerCode, isPartnerCode, rememberPartnerCode, savedPartnerCode } from "./partnerCode";

const memory = () => {
    const data = new Map<string, string>();
    return {
        getItem: (k: string) => data.get(k) ?? null,
        setItem: (k: string, v: string) => void data.set(k, v),
        removeItem: (k: string) => void data.delete(k),
    };
};
const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_800_000_000_000;

describe("what a partner code in a link may look like", () => {
    it("is letters, digits, dash and underscore, 2 to 50 of them", () => {
        for (const ok of ["AB", "Jane-Photo", "jane_photo_2027", "A".repeat(50)]) expect(isPartnerCode(ok), ok).toBe(true);
        for (const bad of ["", "A", "A".repeat(51), "a b", "a/b", "../x", "<script>", "a%20b", "é1"]) expect(isPartnerCode(bad), bad).toBe(false);
    });
});

describe("remembering a partner's code", () => {
    it("keeps it exactly as given, capitals included, because the server matches codes exactly", () => {
        const store = memory();
        expect(rememberPartnerCode("JanePhoto", store, NOW)).toBe(true);
        expect(savedPartnerCode(store, NOW)).toBe("JanePhoto");
    });

    it("keeps it for 30 days and not a moment longer", () => {
        const store = memory();
        rememberPartnerCode("JanePhoto", store, NOW);
        expect(savedPartnerCode(store, NOW + 30 * DAY)).toBe("JanePhoto");
        expect(savedPartnerCode(store, NOW + 30 * DAY + 1)).toBeNull();
    });

    it("replaces an earlier code with the newest link's", () => {
        const store = memory();
        rememberPartnerCode("First", store, NOW);
        rememberPartnerCode("Second", store, NOW + DAY);
        expect(savedPartnerCode(store, NOW + DAY)).toBe("Second");
    });

    it("refuses a code that does not look right, and keeps nothing", () => {
        const store = memory();
        expect(rememberPartnerCode("a b", store, NOW)).toBe(false);
        expect(savedPartnerCode(store, NOW)).toBeNull();
    });

    it("can be forgotten", () => {
        const store = memory();
        rememberPartnerCode("JanePhoto", store, NOW);
        forgetPartnerCode(store);
        expect(savedPartnerCode(store, NOW)).toBeNull();
    });

    it("never throws, and finds nothing, when storage is blocked or holds rubbish", () => {
        const blocked = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); }, removeItem: () => { throw new Error("blocked"); } };
        expect(rememberPartnerCode("JanePhoto", blocked, NOW)).toBe(false);
        expect(savedPartnerCode(blocked, NOW)).toBeNull();
        expect(() => forgetPartnerCode(blocked)).not.toThrow();
        for (const rubbish of ["{not json", "42", JSON.stringify({ code: 5, at: NOW }), JSON.stringify({ code: "a b", at: NOW }), JSON.stringify({ code: "Fine" })]) {
            expect(savedPartnerCode({ getItem: () => rubbish, setItem: () => {}, removeItem: () => {} }, NOW), rubbish).toBeNull();
        }
    });
});
