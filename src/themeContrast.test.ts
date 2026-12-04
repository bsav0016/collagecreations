import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Text must be readable in both themes: at least 4.5:1 against what it sits on (WCAG AA for normal text).
const css = fs.readFileSync(path.join(process.cwd(), "src", "index.css"), "utf8");

/** The "--name: h s% l%" values inside one theme block, as [h, s, l]. */
function tokens(selector: string) {
    const start = css.indexOf(selector);
    expect(start, selector).toBeGreaterThan(-1);
    const block = css.slice(start, css.indexOf("}", start));
    const out: Record<string, [number, number, number]> = {};
    for (const m of block.matchAll(/--([\w-]+):\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%;/g)) out[m[1]] = [+m[2], +m[3], +m[4]];
    return out;
}

function luminance([h, s, l]: [number, number, number]) {
    const sat = s / 100, lig = l / 100;
    const a = sat * Math.min(lig, 1 - lig);
    const f = (n: number) => {
        const k = (n + h / 30) % 12;
        return lig - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    };
    const lin = (v: number) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    return 0.2126 * lin(f(0)) + 0.7152 * lin(f(8)) + 0.0722 * lin(f(4));
}

function contrast(a: [number, number, number], b: [number, number, number]) {
    const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
}

describe.each([[":root {", "light"], [".dark {", "dark"]])("the %s theme (%s)", (selector) => {
    const t = tokens(selector);

    it("has the colours this test reads", () => {
        for (const name of ["background", "foreground", "primary", "primary-foreground", "muted-foreground", "card"]) expect(t[name], name).toBeDefined();
    });

    it("text on the main button colour is at least 4.5:1", () => {
        expect(contrast(t["primary-foreground"], t["primary"])).toBeGreaterThanOrEqual(4.5);
    });

    it("the main colour used as text on the page and on cards is at least 4.5:1", () => {
        expect(contrast(t["primary"], t["background"])).toBeGreaterThanOrEqual(4.5);
        expect(contrast(t["primary"], t["card"])).toBeGreaterThanOrEqual(4.5);
    });

    it("body text and soft text on the page are at least 4.5:1", () => {
        expect(contrast(t["foreground"], t["background"])).toBeGreaterThanOrEqual(4.5);
        expect(contrast(t["muted-foreground"], t["background"])).toBeGreaterThanOrEqual(4.5);
    });
});
