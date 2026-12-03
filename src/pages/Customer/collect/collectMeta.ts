// What search results and link previews say about the "start a collection" page (kept apart so seo.ts can list the page without loading it).
export const COLLECT = {
    path: "collect",
    title: "Group Photo Collage: Everyone Adds Photos | Collage Creations",
    description: "Start a shared photo collection for a wedding, party, memorial or surprise gift. Everyone adds photos from their phone, then you turn them into one collage.",
};

/** How long a collection is kept, in the words the pages and the backend's emails use (backend: COLLECTION_TTL_DAYS and COLLECTION_MAX_DAYS). */
export const LIFETIME = "A collection is kept 30 days after the last photo is added, and never longer than 60 days in all.";

/** A date like "January 5, 2027", in the visitor's own time zone. */
export const longDate = (iso: string): string =>
    new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
