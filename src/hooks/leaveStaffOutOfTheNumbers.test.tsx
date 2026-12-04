import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useLeaveStaffOutOfTheNumbers } from "./leaveStaffOutOfTheNumbers";
import fs from "node:fs";
import path from "node:path";

// Opening the admin area (also by clicking inside the site, with no fresh page load) leaves that browser out of the visitor numbers.
describe("the admin area and the visitor numbers", () => {
    beforeEach(() => window.localStorage.clear());
    afterEach(() => window.localStorage.clear());

    it("a browser that mounts the admin area stops being counted", () => {
        expect(window.localStorage.getItem("umami.disabled")).toBeNull();
        renderHook(() => useLeaveStaffOutOfTheNumbers());
        expect(window.localStorage.getItem("umami.disabled")).toBe("1");
    });

    it("works again if it is mounted twice, and does not throw when storage is blocked", () => {
        const { unmount } = renderHook(() => useLeaveStaffOutOfTheNumbers());
        unmount();
        renderHook(() => useLeaveStaffOutOfTheNumbers());
        expect(window.localStorage.getItem("umami.disabled")).toBe("1");
        const original = Object.getOwnPropertyDescriptor(window, "localStorage")!;
        Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); }, configurable: true });
        try {
            expect(() => renderHook(() => useLeaveStaffOutOfTheNumbers())).not.toThrow();
        } finally {
            Object.defineProperty(window, "localStorage", original);
        }
    });

    it("a fresh page load passes its own address to the switch, so opening /admin directly is left out from the very first visit", () => {
        const source = fs.readFileSync(path.join(process.cwd(), "src", "index.tsx"), "utf8");
        expect(source).toMatch(/applyAnalyticsSwitch\(window\.location\.search,.*window\.location\.pathname\)/);
        // and it runs before the counter's script is added
        expect(source.indexOf("applyAnalyticsSwitch(window")).toBeLessThan(source.indexOf("installAnalytics({"));
    });

    it("the admin area really uses it", () => {
        const source = fs.readFileSync(path.join(process.cwd(), "src", "routes", "adminRoutes.tsx"), "utf8");
        expect(source).toContain("useLeaveStaffOutOfTheNumbers()");
        expect(source).toContain("../hooks/leaveStaffOutOfTheNumbers");
    });
});
