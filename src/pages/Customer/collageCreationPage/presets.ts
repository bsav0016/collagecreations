import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import heart from "../../../assets/symbols/Heart.jpg";
import paw from "../../../assets/symbols/Paw.jpg";
import { useLocalDatabase } from "../../../context/databaseContext";
import { CollageCreationType } from "./enums/collageCreationType";
import { CollageCreationStep } from "./enums/collageCreationStep";
import { STORAGE_KEYS, databaseUtils } from "./databaseUtils";

// "Make one like this": a visitor who clicks an example starts the builder with the type and the word (or the heart) already chosen,
// so they skip step 1 and the typing. They still pick the size and add their own photos.

export interface Preset {
    type: CollageCreationType.Text | CollageCreationType.Symbol;
    /** The word or words for a text collage. */
    text?: string;
    /** The symbol for a symbol collage (examples offer the heart and the paw print). */
    symbol?: "Heart" | "Paw";
}

const words = (text: string): Preset => ({ type: CollageCreationType.Text, text });
const HEART: Preset = { type: CollageCreationType.Symbol, symbol: "Heart" };
const PAW: Preset = { type: CollageCreationType.Symbol, symbol: "Paw" };
const SYMBOL_PICTURES = { Heart: heart, Paw: paw };

/** Every example picture's preset; the keys are the picture names under src/assets/examples. */
export const EXAMPLE_PRESETS = {
    "merry-christmas": words("Merry Christmas"),
    "be-mine": words("Be Mine"),
    joy: words("Joy"),
    proud: words("Proud"),
    us: words("Us"),
    forever: words("Forever"),
    gift: words("Gift"),
    love: words("Love"),
    buddy: words("Buddy"),
    whiskers: words("Whiskers"),
    heart: HEART,
    "heart-red": HEART,
    paw: PAW,
} satisfies Record<string, Preset>;

export type PresetKey = keyof typeof EXAMPLE_PRESETS;

type Db = {
    setVariable: (key: string, value: unknown) => Promise<void>;
    deleteVariable: (key: string) => Promise<void>;
};

/** Writes the preset where the builder looks for it, and clears what belonged to an earlier collage of another shape. */
export async function applyPreset(preset: Preset, db: Db): Promise<void> {
    const store = databaseUtils(db.setVariable, async () => null);
    await store.storeType(preset.type);
    if (preset.type === CollageCreationType.Text && preset.text) {
        await store.storeOutputText(preset.text);
        await db.deleteVariable(STORAGE_KEYS.outputSymbol);
    } else if (preset.symbol) {
        await store.storeOutputSymbol({ text: preset.symbol, image: SYMBOL_PICTURES[preset.symbol] });
        await db.deleteVariable(STORAGE_KEYS.outputText);
    }
    // the light/dark grid and the main image belong to the old word or shape
    await db.deleteVariable(STORAGE_KEYS.lightDarkArray);
    await db.deleteVariable(STORAGE_KEYS.mainImage);
}

/** Returns a function that starts the builder from a preset: it saves the choices, then opens step 2 (the print size). */
export function useStartFromPreset(): (preset: Preset) => Promise<void> {
    const navigate = useNavigate();
    const { setVariable, deleteVariable } = useLocalDatabase();
    return useCallback(
        async (preset: Preset) => {
            try {
                await applyPreset(preset, { setVariable, deleteVariable });
            } catch {
                // if the browser's storage is blocked the builder still opens, just without the preset
            }
            navigate(`/collage/${CollageCreationStep.SelectOutputSizeStep}`);
        },
        [navigate, setVariable, deleteVariable],
    );
}
