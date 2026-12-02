import { describe, expect, it, vi } from "vitest";
import { EXAMPLE_PRESETS, applyPreset } from "./presets";
import { CollageCreationType } from "./enums/collageCreationType";
import { STORAGE_KEYS } from "./databaseUtils";

const fakeDb = () => {
    const data = new Map<string, unknown>();
    return {
        data,
        setVariable: vi.fn(async (key: string, value: unknown) => void data.set(key, value)),
        deleteVariable: vi.fn(async (key: string) => void data.delete(key)),
    };
};

describe("starting from an example", () => {
    it("saves the word and the text type, and clears a symbol chosen earlier", async () => {
        const db = fakeDb();
        db.data.set(STORAGE_KEYS.outputSymbol, { text: "Heart" });
        await applyPreset(EXAMPLE_PRESETS["merry-christmas"], db);
        expect(db.data.get(STORAGE_KEYS.type)).toBe(CollageCreationType.Text);
        expect(db.data.get(STORAGE_KEYS.outputText)).toBe("Merry Christmas");
        expect(db.data.has(STORAGE_KEYS.outputSymbol)).toBe(false);
    });

    it("saves the heart and the symbol type, and clears a word chosen earlier", async () => {
        const db = fakeDb();
        db.data.set(STORAGE_KEYS.outputText, "Joy");
        await applyPreset(EXAMPLE_PRESETS.heart, db);
        expect(db.data.get(STORAGE_KEYS.type)).toBe(CollageCreationType.Symbol);
        expect((db.data.get(STORAGE_KEYS.outputSymbol) as { text: string }).text).toBe("Heart");
        expect(db.data.has(STORAGE_KEYS.outputText)).toBe(false);
    });

    it("throws away the old light/dark grid and main image, which belong to the old word", async () => {
        const db = fakeDb();
        db.data.set(STORAGE_KEYS.lightDarkArray, [[true]]);
        db.data.set(STORAGE_KEYS.mainImage, "blob:old");
        await applyPreset(EXAMPLE_PRESETS.love, db);
        expect(db.data.has(STORAGE_KEYS.lightDarkArray)).toBe(false);
        expect(db.data.has(STORAGE_KEYS.mainImage)).toBe(false);
    });

    it("leaves the photos the visitor already added, and their size choice, alone", async () => {
        const db = fakeDb();
        db.data.set(STORAGE_KEYS.smallImages, ["a", "b"]);
        db.data.set(STORAGE_KEYS.outputSize, 3);
        await applyPreset(EXAMPLE_PRESETS.proud, db);
        expect(db.data.get(STORAGE_KEYS.smallImages)).toEqual(["a", "b"]);
        expect(db.data.get(STORAGE_KEYS.outputSize)).toBe(3);
    });

    it("saves the paw print and its own picture, and clears a word chosen earlier", async () => {
        const db = fakeDb();
        db.data.set(STORAGE_KEYS.outputText, "Joy");
        await applyPreset(EXAMPLE_PRESETS.paw, db);
        const saved = db.data.get(STORAGE_KEYS.outputSymbol) as { text: string; image: string };
        expect(saved.text).toBe("Paw");
        expect(saved.image).toContain("Paw");   // not the heart picture
        expect(db.data.get(STORAGE_KEYS.type)).toBe(CollageCreationType.Symbol);
        expect(db.data.has(STORAGE_KEYS.outputText)).toBe(false);
    });

    it("has a preset for every example picture, each with a word, the heart or the paw print", () => {
        for (const [name, preset] of Object.entries(EXAMPLE_PRESETS)) {
            const hasWord = preset.type === CollageCreationType.Text && Boolean(preset.text?.trim());
            const hasSymbol = preset.type === CollageCreationType.Symbol && (preset.symbol === "Heart" || preset.symbol === "Paw");
            expect(hasWord || hasSymbol, name).toBe(true);
        }
    });
});
