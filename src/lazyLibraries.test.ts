import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// heic2any is 1.3 MB (58% of the whole site's script). It is only needed for an iPhone-format photo, so it must be fetched on demand: one
// static import anywhere puts it back into the first download of every visitor.
function sourceFiles(dir: string): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return sourceFiles(full);
        return /[.](ts|tsx)$/.test(entry.name) && !/[.]test[.](ts|tsx)$/.test(entry.name) ? [full] : [];
    });
}

describe("heavy libraries", () => {
    const files = sourceFiles(path.join(process.cwd(), "src"));

    it("heic2any is never imported at the top of a file, only when needed", () => {
        const staticImports = files.filter((file) => /^import[^;]*from\s+["']heic2any["']/m.test(fs.readFileSync(file, "utf8")));
        expect(staticImports.map((f) => path.relative(process.cwd(), f))).toEqual([]);
    });

    it("the two places that convert an iPhone photo both fetch it on demand", () => {
        const using = files.filter((file) => fs.readFileSync(file, "utf8").includes("heic2any"));
        expect(using.map((f) => path.basename(f)).sort()).toEqual(["collectionPhotos.ts", "selectImagesStep.tsx"]);
        for (const file of using) expect(fs.readFileSync(file, "utf8"), path.basename(file)).toMatch(/await import\(["']heic2any["']\)/);
    });
});
