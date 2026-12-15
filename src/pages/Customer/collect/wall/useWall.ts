import { useEffect, useState } from "react";
import { CollectionError, getWall, type CollectionWall } from "../../../../services/collectionService";
import { applyWall, emptyWall, type WallState } from "./wallState";

/** loading: nothing yet. live: showing the wall. paused: the organizer has the wall switched off (it keeps asking, and comes back by itself). gone: no such wall. */
export type WallStatus = "loading" | "live" | "paused" | "gone";

export interface WallView {
    wall: WallState;
    status: WallStatus;
    /** Two answers in a row have failed: the screen keeps showing what it has and says it is trying again. */
    offline: boolean;
}

export const POLL_MS = 4000;
const SOON_MS = 150;
const PAUSED_MS = 10000;
const THROTTLED_MS = 30000;
const BACKOFF_MAX_MS = 15000;

type Fetcher = (token: string, after: number, revision: number | null) => Promise<CollectionWall>;

/**
 * Keeps a wall up to date: asks for news every few seconds, straight away again while there is more waiting, and never gives up on a bad connection
 * (a venue's Wi-Fi comes and goes), backing off a little each time. It stops only when the wall does not exist.
 */
export function useWall(token: string, fetcher: Fetcher = getWall, pollMs: number = POLL_MS): WallView {
    const [wall, setWall] = useState<WallState>(emptyWall);
    const [status, setStatus] = useState<WallStatus>("loading");
    const [offline, setOffline] = useState(false);

    useEffect(() => {
        let alive = true;
        let timer: ReturnType<typeof setTimeout> | undefined;
        let held: WallState = emptyWall;
        let failures = 0;

        const later = (ms: number) => {
            timer = setTimeout(ask, ms);
        };

        async function ask() {
            try {
                const answer = await fetcher(token, held.after, held.revision);
                if (!alive) return;
                failures = 0;
                setOffline(false);
                setStatus("live");
                held = applyWall(held, answer);
                setWall(held);
                later(answer.has_more ? SOON_MS : pollMs);
            } catch (error) {
                if (!alive) return;
                const code = error instanceof CollectionError ? error.status : 0;
                if (code === 404) {
                    setStatus("gone");
                    return;
                }
                if (code === 409) {
                    failures = 0;
                    setOffline(false);
                    setStatus("paused");
                    later(PAUSED_MS);
                    return;
                }
                failures += 1;
                if (failures >= 2) setOffline(true);
                later(code === 429 ? THROTTLED_MS : Math.min(BACKOFF_MAX_MS, pollMs * 2 ** Math.min(failures, 3)));
            }
        }

        void ask();
        return () => {
            alive = false;
            if (timer) clearTimeout(timer);
        };
    }, [token, fetcher, pollMs]);

    return { wall, status, offline };
}
