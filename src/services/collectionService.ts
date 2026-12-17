import { BACKEND_URL } from "../utils/constants/constants";
import type { Schema } from "../api/types";

// Shared collections (backend api/requests/collections.py): an organizer starts one and shares a link; everyone adds photos with no sign-in;
// only the organizer's own (manage) link shows, removes and downloads them. These calls need no account, so they do not use NetworkRequest
// (which sends the sign-in headers, and cannot read an empty answer like the 204 of a delete).

export type CollectionInfo = Schema<"Collection">;
export type ManagedCollection = Schema<"ManagedCollection">;
export type CreatedCollection = Schema<"CreatedCollection">;
export type AddedPhotos = Schema<"AddedPhotos">;
export type CollectionWall = Schema<"CollectionWall">;
export type CollectionTemplate = "wedding" | "guests" | "gift" | "memorial" | "team" | "other";

export interface NewCollection {
    title: string;
    template: CollectionTemplate;
    organizer_name?: string;
    message?: string;
    goal?: number;
    closes_on?: string;
    /** The day of the event (YYYY-MM-DD). */
    event_date?: string;
    /** Optional: the private link is emailed here. */
    email?: string;
}

/** Something the server refused: `message` is fit to show; `status` lets the page tell "closed" (409) and "gone" (404) from the rest. */
export class CollectionError extends Error {
    constructor(public status: number, message: string) {
        super(message);
        this.name = "CollectionError";
    }
}

const BASE = "api/collections/";

async function send<T>(path: string, init: RequestInit = {}): Promise<T> {
    let response: Response;
    try {
        response = await fetch(`${BACKEND_URL}${BASE}${path}`, init);
    } catch {
        throw new CollectionError(0, "Could not reach the server. Check your connection and try again.");
    }
    if (response.status === 204) return undefined as T;
    let body: Record<string, unknown> = {};
    try {
        body = await response.json();
    } catch {
        // an answer with no JSON: fall through to the generic message
    }
    if (!response.ok) {
        const text = typeof body.error === "string" ? body.error : typeof body.detail === "string" ? body.detail : "";
        // A throttle answers 429 with no `error` of its own, so it gets our wording; a 429 that does carry one (an email asked for twice in a row) keeps it.
        const message = response.status === 429 && !body.error
            ? "That is too many requests for now. Please wait a few minutes and try again."
            : text || "Something went wrong. Please try again.";
        throw new CollectionError(response.status, message);
    }
    return body as T;
}

const json = (method: string, body: unknown): RequestInit => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const createCollection = (input: NewCollection) => send<CreatedCollection>("", json("POST", input));

export const getCollection = (joinToken: string) => send<CollectionInfo>(`join/${encodeURIComponent(joinToken)}/`);

export function addPhotos(joinToken: string, files: Blob[], contributorName = ""): Promise<AddedPhotos> {
    const form = new FormData();
    files.forEach((file, index) => form.append("photos", file, (file as File).name || `photo-${index}.jpg`));
    if (contributorName.trim()) form.append("contributor_name", contributorName.trim());
    return send<AddedPhotos>(`join/${encodeURIComponent(joinToken)}/photos/`, { method: "POST", body: form });
}

export const getManagedCollection = (manageToken: string) => send<ManagedCollection>(`manage/${encodeURIComponent(manageToken)}/`);

export const updateCollection = (manageToken: string, changes: Partial<NewCollection> & { is_closed?: boolean; event_date?: string | null; wall_enabled?: boolean; approval_required?: boolean }) =>
    send<ManagedCollection>(`manage/${encodeURIComponent(manageToken)}/`, json("PATCH", changes));

/** Emails the organizer their private link and the link to share. Throws CollectionError (429 when asked again too soon). */
export const emailCollectionLink = (manageToken: string, email: string) =>
    send<{ message: string }>(`manage/${encodeURIComponent(manageToken)}/email/`, json("POST", { email }));

/** For an organizer who lost their link: emails the private links of the collections saved under this address. The answer is the same whether or not the address is known. */
export const recoverCollections = (email: string) => send<{ message: string }>("recover/", json("POST", { email }));

export const deleteCollection = (manageToken: string) => send<void>(`manage/${encodeURIComponent(manageToken)}/`, { method: "DELETE" });

export const deletePhoto = (manageToken: string, photoId: number) =>
    send<void>(`manage/${encodeURIComponent(manageToken)}/photos/${photoId}/`, { method: "DELETE" });

/** Shows a photo on the wall (also approves it) or hides it from the wall. The photo stays in the collection either way. */
export const setPhotoStatus = (manageToken: string, photoId: number, status: "shown" | "hidden") =>
    send<void>(`manage/${encodeURIComponent(manageToken)}/photos/${photoId}/`, json("PATCH", { status }));

/** Every photo of the collection as one zip file (the organizer's link is the key). Opened as a link, so the browser saves it. */
export const downloadUrl = (manageToken: string) => `${BACKEND_URL}${BASE}manage/${encodeURIComponent(manageToken)}/download/`;

/** Where one photo can be shown or fetched from (the organizer's link is the key). */
export const photoUrl = (manageToken: string, photoId: number) => `${BACKEND_URL}${BASE}manage/${encodeURIComponent(manageToken)}/photos/${photoId}/`;

// The live photo wall (backend api/requests/collection_wall.py): a screen at an event shows the photos as guests add them. It has its own
// look-only link (the wall token), so it can show photos but cannot add, hide or delete anything.

/** What a wall screen gets: the photos after the last one it has, and (when the revision it last saw is out of date) the ids still on the wall. */
export const getWall = (wallToken: string, after = 0, revision?: number | null) => {
    const query = new URLSearchParams({ after: String(after) });
    if (revision != null) query.set("revision", String(revision));
    return send<CollectionWall>(`wall/${encodeURIComponent(wallToken)}/?${query.toString()}`);
};

/** Where one picture on the wall is loaded from (the wall link is the key; the picture never changes, so the browser keeps it). */
export const wallPhotoUrl = (wallToken: string, photoId: number) => `${BACKEND_URL}${BASE}wall/${encodeURIComponent(wallToken)}/photos/${photoId}/`;

/** The address of the wall screen, on this site. */
export const wallLink = (wallToken: string, origin = window.location.origin) => `${origin}/collect/wall/${encodeURIComponent(wallToken)}`;

/** The address contributors open, on this site. */
export const joinLink = (joinToken: string, origin = window.location.origin) => `${origin}/collect/join/${encodeURIComponent(joinToken)}`;
export const manageLink = (manageToken: string, origin = window.location.origin) => `${origin}/collect/manage/${encodeURIComponent(manageToken)}`;

// The collections this browser started, so the organizer can find them again on the start page. The manage link is the only way in,
// so it is kept here; the browser may refuse storage, in which case the organizer just keeps the link.
const SAVED_KEY = "cc.collections";
export interface SavedCollection { manage_token: string; title: string }

export function savedCollections(storage: Pick<Storage, "getItem"> = window.localStorage): SavedCollection[] {
    try {
        const list = JSON.parse(storage.getItem(SAVED_KEY) || "[]");
        return Array.isArray(list) ? list.filter((c) => typeof c?.manage_token === "string" && typeof c?.title === "string") : [];
    } catch {
        return [];
    }
}

export function rememberCollection(item: SavedCollection, storage: Pick<Storage, "getItem" | "setItem"> = window.localStorage): void {
    try {
        const others = savedCollections(storage).filter((c) => c.manage_token !== item.manage_token);
        storage.setItem(SAVED_KEY, JSON.stringify([item, ...others].slice(0, 10)));
    } catch {
        // storage blocked: nothing to remember
    }
}

export function forgetCollection(manageToken: string, storage: Pick<Storage, "getItem" | "setItem"> = window.localStorage): void {
    try {
        storage.setItem(SAVED_KEY, JSON.stringify(savedCollections(storage).filter((c) => c.manage_token !== manageToken)));
    } catch {
        // storage blocked
    }
}
