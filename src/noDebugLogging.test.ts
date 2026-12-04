import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Success messages like "Variable saved to IndexedDB" were printed 28 times on every page load. Real problems use console.error.
function sourceFiles(dir: string): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return sourceFiles(full);
        return /\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith(".d.ts") ? [full] : [];
    });
}

describe("the shipped code", () => {
    it("prints nothing with console.log (problems go to console.error, and success is silent)", () => {
        const offenders = sourceFiles(path.join(process.cwd(), "src")).filter((file) => /console\.log\(/.test(fs.readFileSync(file, "utf8")));
        expect(offenders.map((file) => path.relative(process.cwd(), file))).toEqual([]);
    });

    it("still reports a failure to save", () => {
        const text = fs.readFileSync(path.join(process.cwd(), "src", "context", "databaseContext.tsx"), "utf8");
        expect(text).toContain('console.error("Error saving variable to IndexedDB")');
    });
});
