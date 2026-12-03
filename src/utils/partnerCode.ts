// A partner's link (/p/<code>, for example a photographer's) remembers the partner's discount code in the visitor's browser, so the discount
// is applied at checkout without anyone typing it. The server matches codes exactly, capitals included, so the code is kept as it was given.

const KEY = "cc.partner";
const KEEP_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
/** What a code in a link may look like (letters, digits, dash, underscore); anything else is not a link we made. */
const SHAPE = /^[A-Za-z0-9_-]{2,50}$/;

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const isPartnerCode = (code: string): boolean => SHAPE.test(code);

/** Keeps the code for 30 days. Returns whether it was kept (it is not when the code looks wrong or the browser refuses storage). */
export function rememberPartnerCode(code: string, storage: Store = window.localStorage, now: number = Date.now()): boolean {
    if (!isPartnerCode(code)) return false;
    try {
        storage.setItem(KEY, JSON.stringify({ code, at: now }));
        return true;
    } catch {
        return false;
    }
}

/** The code from the last partner link, or null when there is none, it is over 30 days old, or storage is blocked. */
export function savedPartnerCode(storage: Store = window.localStorage, now: number = Date.now()): string | null {
    try {
        const saved = JSON.parse(storage.getItem(KEY) || "null");
        if (typeof saved?.code !== "string" || typeof saved?.at !== "number" || !isPartnerCode(saved.code)) return null;
        return now - saved.at <= KEEP_DAYS * DAY_MS ? saved.code : null;
    } catch {
        return null;
    }
}

export function forgetPartnerCode(storage: Store = window.localStorage): void {
    try {
        storage.removeItem(KEY);
    } catch {
        // storage blocked: nothing to forget
    }
}
