import { describe, expect, it, vi } from "vitest";
import { analyticsScript, applyAnalyticsSwitch, installAnalytics, trackEvent } from "./analytics";

describe("analyticsScript", () => {
    it("is off without a provider and site id", () => {
        expect(analyticsScript({})).toBeNull();
        expect(analyticsScript({ provider: "umami" })).toBeNull();
        expect(analyticsScript({ siteId: "abc" })).toBeNull();
        expect(analyticsScript({ provider: "  ", siteId: "abc" })).toBeNull();
    });

    it("rejects an unknown provider", () => {
        expect(analyticsScript({ provider: "somewhere-else", siteId: "abc" })).toBeNull();
    });

    it("builds the Umami script with Do Not Track respected", () => {
        expect(analyticsScript({ provider: "Umami", siteId: " 1234-abcd " })).toEqual({
            src: "https://cloud.umami.is/script.js",
            attributes: { "data-website-id": "1234-abcd", "data-do-not-track": "true" },
        });
    });

    it("builds the Plausible script from the domain", () => {
        expect(analyticsScript({ provider: "plausible", siteId: "collagecreations.org" })).toEqual({
            src: "https://plausible.io/js/script.js",
            attributes: { "data-domain": "collagecreations.org" },
        });
    });

    it("accepts a self-hosted https address but never a plain http or relative one", () => {
        expect(analyticsScript({ provider: "umami", siteId: "x", src: "https://stats.example.com/s.js" })?.src).toBe("https://stats.example.com/s.js");
        expect(analyticsScript({ provider: "umami", siteId: "x", src: "http://stats.example.com/s.js" })).toBeNull();
        expect(analyticsScript({ provider: "umami", siteId: "x", src: "//stats.example.com/s.js" })).toBeNull();
    });
});

describe("installAnalytics", () => {
    it("adds one deferred script and does not add a second", () => {
        document.head.innerHTML = "";
        const config = { provider: "umami", siteId: "1234" };
        expect(installAnalytics(config)).toBe(true);
        expect(installAnalytics(config)).toBe(false);
        const scripts = document.head.querySelectorAll("script[data-analytics]");
        expect(scripts).toHaveLength(1);
        expect(scripts[0].getAttribute("src")).toBe("https://cloud.umami.is/script.js");
        expect(scripts[0].getAttribute("data-website-id")).toBe("1234");
        expect((scripts[0] as HTMLScriptElement).defer).toBe(true);
    });

    it("adds nothing when not configured", () => {
        document.head.innerHTML = "";
        expect(installAnalytics({})).toBe(false);
        expect(document.head.querySelectorAll("script")).toHaveLength(0);
    });
});

describe("trackEvent", () => {
    it("sends the event to Umami and Plausible when they are on the page", () => {
        const track = vi.fn();
        const plausible = vi.fn();
        trackEvent("payment_done", { quantity: 2 }, { umami: { track }, plausible });
        expect(track).toHaveBeenCalledWith("payment_done", { quantity: 2 });
        expect(plausible).toHaveBeenCalledWith("payment_done", { props: { quantity: 2 } });
    });

    it("does nothing when no counter is installed", () => {
        expect(() => trackEvent("collage_build_started", undefined, {})).not.toThrow();
    });

    it("never throws when the counter does", () => {
        const track = vi.fn(() => { throw new Error("blocked"); });
        expect(() => trackEvent("collage_build_failed", undefined, { umami: { track } })).not.toThrow();
    });
});

describe("applyAnalyticsSwitch", () => {
    const fakeStorage = () => {
        const items = new Map<string, string>();
        return { setItem: (k: string, v: string) => void items.set(k, v), removeItem: (k: string) => void items.delete(k), items };
    };

    it("?analytics=off stops this browser being counted, with the flag the counter's own script checks", () => {
        const storage = fakeStorage();
        expect(applyAnalyticsSwitch("?analytics=off", storage)).toBe("off");
        expect(storage.items.get("umami.disabled")).toBe("1");
    });

    it("?analytics=on counts this browser again", () => {
        const storage = fakeStorage();
        storage.setItem("umami.disabled", "1");
        expect(applyAnalyticsSwitch("?utm_source=x&analytics=on", storage)).toBe("on");
        expect(storage.items.has("umami.disabled")).toBe(false);
    });

    it("does nothing for any other address, or any other value", () => {
        const storage = fakeStorage();
        expect(applyAnalyticsSwitch("", storage)).toBeNull();
        expect(applyAnalyticsSwitch("?analytics=maybe", storage)).toBeNull();
        expect(applyAnalyticsSwitch("?utm_source=pinterest", storage)).toBeNull();
        expect(storage.items.size).toBe(0);
    });

    it("a browser that opens an admin page is left out of the numbers", () => {
        for (const path of ["/admin", "/admin/", "/admin/login", "/admin/admin-orders", "/admin/admin-order/12"]) {
            const storage = fakeStorage();
            expect(applyAnalyticsSwitch("", storage, path)).toBe("off");
            expect(storage.items.get("umami.disabled")).toBe("1");
        }
    });

    it("customer pages, partner pages and look-alike paths never opt a browser out", () => {
        for (const path of ["", "/", "/collage/1", "/partner/login", "/photographers/", "/administrator", "/adminx", "/p/CODE", "/collect/", "/blog/admin"]) {
            const storage = fakeStorage();
            expect(applyAnalyticsSwitch("", storage, path)).toBeNull();
            expect(storage.items.size).toBe(0);
        }
    });

    it("an explicit ?analytics=on or =off in the address wins over the admin rule", () => {
        const storage = fakeStorage();
        storage.setItem("umami.disabled", "1");
        expect(applyAnalyticsSwitch("?analytics=on", storage, "/admin/login")).toBe("on");
        expect(storage.items.has("umami.disabled")).toBe(false);
        expect(applyAnalyticsSwitch("?analytics=off", storage, "/collage/1")).toBe("off");
        expect(storage.items.get("umami.disabled")).toBe("1");
    });

    it("an unrecognised ?analytics value on an admin page still leaves staff out", () => {
        const storage = fakeStorage();
        expect(applyAnalyticsSwitch("?analytics=maybe", storage, "/admin/login")).toBe("off");
        expect(storage.items.get("umami.disabled")).toBe("1");
    });

    it("never throws when storage is missing or blocked", () => {
        expect(applyAnalyticsSwitch("?analytics=off", undefined)).toBe("off");
        expect(applyAnalyticsSwitch("", undefined, "/admin/login")).toBe("off");
        const blocked = { setItem: () => { throw new Error("blocked"); }, removeItem: () => { throw new Error("blocked"); } };
        expect(() => applyAnalyticsSwitch("?analytics=off", blocked)).not.toThrow();
        expect(() => applyAnalyticsSwitch("?analytics=on", blocked)).not.toThrow();
    });
});
