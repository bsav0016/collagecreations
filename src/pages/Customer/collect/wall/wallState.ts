// The live photo wall's brains, with no screen in them so they can be tested: what a screen holds, how each answer from the server is folded into
// it, and which picture comes next. The server side is backend api/requests/collection_wall.py; its comment explains the numbers and the revision.
import type { CollectionWall } from "../../../../services/collectionService";

export interface WallPhoto {
    id: number;
    /** The number the server gave it when it went on the wall; only ever goes up. */
    order: number;
    name: string;
    addedAt: string;
}

export interface WallMeta {
    title: string;
    organizerName: string;
    message: string;
    /** The day of the event (YYYY-MM-DD), if the organizer gave one. */
    eventDate: string | null;
    /** Still taking photos, so the screen shows the "add yours" code. */
    isOpen: boolean;
    joinToken: string;
}

export interface WallState {
    /** Everything on the wall, oldest first. */
    photos: WallPhoto[];
    /** The highest wall number received: what to ask for the next news after. */
    after: number;
    /** The revision of the wall the screen last saw, sent back so the server says when a photo has left it. */
    revision: number | null;
    meta: WallMeta | null;
}

export const emptyWall: WallState = { photos: [], after: 0, revision: null, meta: null };

/** Folds one answer from the server into what the screen holds. */
export function applyWall(state: WallState, answer: CollectionWall): WallState {
    const byId = new Map(state.photos.map((photo) => [photo.id, photo]));
    for (const incoming of answer.photos) {
        // A photo hidden and shown again has the same id and a new number: the new one replaces the old.
        byId.set(incoming.id, { id: incoming.id, order: incoming.order, name: incoming.contributor_name, addedAt: incoming.added_at });
    }
    // The server lists the photos still on the wall whenever the revision the screen has is out of date, so anything it holds that is not in the list has left.
    if (answer.shown_ids) {
        const still = new Set(answer.shown_ids);
        for (const id of [...byId.keys()]) if (!still.has(id)) byId.delete(id);
    }
    const photos = [...byId.values()].sort((a, b) => a.order - b.order);
    return {
        photos,
        after: Math.max(state.after, ...answer.photos.map((photo) => photo.order)),
        revision: answer.revision,
        meta: {
            title: answer.title,
            organizerName: answer.organizer_name,
            message: answer.message,
            eventDate: answer.event_date ?? null,
            isOpen: answer.is_open,
            joinToken: answer.join_token,
        },
    };
}

/**
 * The next picture for the slideshow: the newest one that has not been shown in this lap, so a photo that has just arrived goes to the front and the rest
 * follow from newest to oldest. When the lap is done a new one starts. `lap` is the ids shown so far; the returned lap includes the one chosen.
 */
export function pickNext(photos: WallPhoto[], lap: ReadonlySet<number>, currentId: number | null): { id: number | null; lap: Set<number> } {
    if (photos.length === 0) return { id: null, lap: new Set() };
    const newestFirst = [...photos].sort((a, b) => b.order - a.order);
    let fresh = newestFirst.filter((photo) => !lap.has(photo.id));
    let next = new Set(lap);
    if (fresh.length === 0) {
        next = new Set();
        fresh = newestFirst;
    }
    // Starting a new lap on the picture that is already up would look like nothing changed.
    const choice = fresh.length > 1 && fresh[0].id === currentId ? fresh[1] : fresh[0];
    next.add(choice.id);
    return { id: choice.id, lap: next };
}

/** How many pictures have not been shown yet in this lap. */
export const unseenCount = (photos: WallPhoto[], lap: ReadonlySet<number>): number => photos.filter((photo) => !lap.has(photo.id)).length;

/** How long a picture stays up. A crowd that has just added a pile of photos is caught up on faster than a quiet room. */
export function dwellMs(unseen: number): number {
    if (unseen > 10) return 2500;
    if (unseen > 3) return 4000;
    return 6500;
}

/** The newest few, for the grid: many hundreds of full-size pictures would overwhelm a TV's browser. */
export const GRID_LIMIT = 48;
export const newestForGrid = (photos: WallPhoto[], limit = GRID_LIMIT): WallPhoto[] => [...photos].sort((a, b) => b.order - a.order).slice(0, limit);
