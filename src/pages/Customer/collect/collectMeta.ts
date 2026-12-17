// What search results and link previews say about the "start a collection" page (kept apart so seo.ts can list the page without loading it).
export const COLLECT = {
    path: "collect",
    title: "Group Photo Collage: Everyone Adds Photos | Collage Creations",
    description: "Start a shared photo collection for a wedding, party, memorial or surprise gift. Everyone adds photos from their phone, then you turn them into one collage.",
};

/** How long a collection is kept, in the words the pages and the backend's emails use (backend: COLLECTION_TTL_DAYS and COLLECTION_MAX_DAYS). */
export const LIFETIME = "A collection is kept 30 days after the last photo is added, and never longer than 60 days in all.";

/** A wedding is a keepsake, so it is kept much longer (backend: COLLECTION_WEDDING_TTL_DAYS and COLLECTION_WEDDING_MAX_DAYS). */
export const WEDDING_LIFETIME = "A wedding collection is kept 12 months after the last photo is added, and never longer than 18 months in all. We email you a month before it is deleted, if you gave your email.";

/** A number of days in the words people use: 365 is "12 months", 30 is "30 days". */
export const keepWords = (days: number): string => (days >= 300 ? `${Math.round(days / 30.4)} months` : `${days} days`);

/** The most photos one collage can use (backend: MAX_COLLAGE_TILES). A wall collection may hold more. */
export const COLLAGE_MAX_PHOTOS = 600;

/** At most `limit` items, spread evenly through the list (so a long night is still covered from the first photo to the last). */
export function spreadEvenly<T>(items: T[], limit: number): T[] {
    if (items.length <= limit) return items;
    return Array.from({ length: limit }, (_, i) => items[Math.floor((i * items.length) / limit)]);
}

/** A calendar day (YYYY-MM-DD) like "June 12, 2027". Read as that day itself, not as midnight UTC (which is the day before in the Americas). */
export const longDay = (day: string): string => {
    const [year, month, date] = day.split("-").map(Number);
    return new Date(year, month - 1, date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
};

/** A date like "January 5, 2027", in the visitor's own time zone. */
export const longDate = (iso: string): string =>
    new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
