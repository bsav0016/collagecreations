/** What a collage costs to print at each size, taken from the prices the server already sends (AMOUNT_<short side>_<long side>_COLLAGE, in cents). */

type Constants = { [key: string]: unknown } | null | undefined;

/** "12x18" and "18x12" are the same print, so the key always names the short side first. */
function priceKey(size: string): string | null {
    const match = /^(\d+)x(\d+)$/.exec(size);
    if (!match) return null;
    const [short, long] = [Number(match[1]), Number(match[2])].sort((a, b) => a - b);
    return `AMOUNT_${short}_${long}_COLLAGE`;
}

/** The printed collage's price in cents for a size such as "24x36" or "36x24", or null when the server has no price for it yet. */
export function collagePriceCents(constants: Constants, size: string): number | null {
    const key = priceKey(size);
    const value = key && constants ? constants[key] : null;
    return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}

/** 2099 -> "$20.99" */
export function formatDollars(cents: number): string {
    return `$${(cents / 100).toFixed(2)}`;
}

/** The digital download's price in cents, or null when it is not known. */
export function downloadPriceCents(constants: Constants): number | null {
    const value = constants ? constants.AMOUNT_DOWNLOAD : null;
    return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}
