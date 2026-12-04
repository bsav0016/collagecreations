import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// The pictures every visitor downloads: small enough for a phone, and still the same pictures (transparent corners kept).
const assets = path.join(process.cwd(), "src", "assets");
const read = (name: string) => fs.readFileSync(path.join(assets, name));

/** Width, height and whether it carries transparency, read from a WebP file's header. */
function webpInfo(buffer: Buffer) {
    expect(buffer.toString("ascii", 0, 4)).toBe("RIFF");
    expect(buffer.toString("ascii", 8, 12)).toBe("WEBP");
    expect(buffer.toString("ascii", 12, 16)).toBe("VP8X");                      // the extended header, which is where size and transparency live
    const flags = buffer[20];
    const width = 1 + buffer.readUIntLE(24, 3);
    const height = 1 + buffer.readUIntLE(27, 3);
    return { width, height, alpha: (flags & 0x10) !== 0 };
}

const HEROES = ["exampleTextCollage", "exampleSymbolCollage", "exampleImageCollage"];

describe("the example pictures", () => {
    it.each(HEROES)("%s has a half-size WebP copy that is 1000 pixels wide, keeps its transparent corner and is under 300 KB", (name) => {
        const file = read(`${name}-1000.webp`);
        const info = webpInfo(file);
        expect(info.width).toBe(1000);
        expect(info.alpha).toBe(true);
        expect(file.length).toBeLessThan(300 * 1024);
    });

    it.each(HEROES)("%s keeps its full-size original for the zoom on the home page", (name) => {
        const full = read(`${name}.png`);
        expect(full.readUInt32BE(16)).toBeGreaterThanOrEqual(2000);              // a PNG's width sits at byte 16
    });

    it.each(HEROES)("the half-size copy of %s has the same shape as the original", (name) => {
        const small = webpInfo(read(`${name}-1000.webp`));
        const full = read(`${name}.png`);
        const ratio = (w: number, h: number) => Math.round((w / h) * 100) / 100;
        expect(ratio(small.width, small.height)).toBeCloseTo(ratio(full.readUInt32BE(16), full.readUInt32BE(20)), 1);
    });

    it("each half-size copy is lighter than its original, and the three together are under 40% of the three originals", () => {
        let small = 0, full = 0;
        for (const name of HEROES) {
            const s = read(`${name}-1000.webp`).length, f = read(`${name}.png`).length;
            expect(s, name).toBeLessThan(f * 0.6);
            small += s;
            full += f;
        }
        expect(small).toBeLessThan(full * 0.4);
    });
});

describe("the logo", () => {
    it("is a small WebP with its transparent background, under 30 KB (it was a 251 KB PNG on every page)", () => {
        const file = read("medium-logo.webp");
        const info = webpInfo(file);
        expect(info.alpha).toBe(true);
        expect(info.width).toBeGreaterThanOrEqual(300);
        expect(info.width).toBeLessThanOrEqual(600);
        expect(file.length).toBeLessThan(30 * 1024);
    });

    it("is the logo every page uses, and the old heavy PNG is gone", () => {
        const sources = [["layout", "navBars", "navBar.tsx"], ["pages", "Admin", "login.tsx"], ["pages", "NotFound", "notFound.tsx"], ["pages", "Partner", "partnerLogin.tsx"]];
        for (const parts of sources) {
            const text = fs.readFileSync(path.join(process.cwd(), "src", ...parts), "utf8");
            expect(text, parts.join("/")).toContain("medium-logo.webp");
            expect(text, parts.join("/")).not.toContain("medium-logo.png");
        }
        expect(fs.existsSync(path.join(assets, "medium-logo.png"))).toBe(false);
    });
});

describe("where the pictures are used", () => {
    const source = (...parts: string[]) => fs.readFileSync(path.join(process.cwd(), "src", ...parts), "utf8");

    it("the small cards (the type step, the home page choices, the tips page) use the half-size copies", () => {
        expect(source("pages", "Customer", "collageCreationPage", "steps", "selectTypeStep", "selectTypeStep.tsx")).toMatch(/src=\{option\.imageSmall\}/);
        expect(source("pages", "Customer", "home", "home.tsx")).toContain("image={option.imageSmall}");
        const tips = source("pages", "Customer", "tips", "tips.tsx");
        for (const name of HEROES) expect(tips).toContain(`${name}-1000.webp`);
    });
});
