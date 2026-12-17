import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import QRCode from "qrcode";
import { joinLink, wallPhotoUrl } from "../../../../services/collectionService";
import { longDay } from "../collectMeta";
import { trackEvent } from "../../../../utils/analytics";
import { useWall } from "./useWall";
import { dwellMs, newestForGrid, pickNext, unseenCount, type WallMeta, type WallPhoto } from "./wallState";

type Mode = "slideshow" | "grid";
const IDLE_MS = 4000;

/** The code guests scan to add their own photos. White behind it, because a code on a dark screen does not scan. */
function JoinCode({ joinToken, size }: { joinToken: string; size: number }): React.ReactElement | null {
    const [src, setSrc] = useState("");
    useEffect(() => {
        let alive = true;
        QRCode.toDataURL(joinLink(joinToken), { margin: 1, width: size * 2 })
            .then((url) => alive && setSrc(url))
            .catch(() => alive && setSrc(""));
        return () => {
            alive = false;
        };
    }, [joinToken, size]);
    if (!src) return null;
    return (
        <div className="rounded-xl bg-white p-3 text-center text-black shadow-lg">
            <img src={src} alt="Code to scan to add your photos" width={size} height={size} />
            <p className="mt-1 text-sm font-semibold">Scan to add your photos</p>
        </div>
    );
}

/** Keeps the screen from going to sleep while the wall is up, where the browser allows it. */
function useAwake(): void {
    useEffect(() => {
        let lock: { release: () => Promise<void> } | null = null;
        let alive = true;
        const hold = async () => {
            try {
                const wakeLock = (navigator as unknown as { wakeLock?: { request: (kind: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock;
                if (!wakeLock || document.visibilityState !== "visible") return;
                const got = await wakeLock.request("screen");
                if (alive) lock = got;
                else void got.release();
            } catch {
                // refused (a low battery, an old browser): the screen may sleep, which the organizer can fix in the device's settings
            }
        };
        void hold();
        document.addEventListener("visibilitychange", hold);
        return () => {
            alive = false;
            document.removeEventListener("visibilitychange", hold);
            void lock?.release().catch(() => {});
        };
    }, []);
}

/** One picture, filling the screen: the whole photo, over a soft blur of itself, so a tall photo does not leave black bars on a wide screen. */
function Slide({ token, photo, onBroken }: { token: string; photo: WallPhoto; onBroken: (id: number) => void }): React.ReactElement {
    const [loaded, setLoaded] = useState(false);
    const src = wallPhotoUrl(token, photo.id);
    return (
        <div className="absolute inset-0">
            <img src={src} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl" />
            <img
                src={src}
                alt={photo.name ? `A photo from ${photo.name}` : "A photo from a guest"}
                onLoad={() => setLoaded(true)}
                onError={() => onBroken(photo.id)}
                className="absolute inset-0 h-full w-full object-contain transition-opacity duration-700 motion-reduce:transition-none"
                style={{ opacity: loaded ? 1 : 0 }}
            />
        </div>
    );
}

function Slideshow({ token, photos, meta }: { token: string; photos: WallPhoto[]; meta: WallMeta }): React.ReactElement {
    const [currentId, setCurrentId] = useState<number | null>(null);
    // The picture on screen, kept in step with `currentId` at the moment it is chosen (state only updates on the next render), so choosing is safe to
    // repeat: React runs an effect twice in development, and a second run must not move past a picture that was only just chosen.
    const shown = useRef<number | null>(null);
    const lap = useRef<Set<number>>(new Set());
    const broken = useRef<Set<number>>(new Set());
    const usable = photos.filter((photo) => !broken.current.has(photo.id));

    // The latest of everything the timers need, so a timer is not restarted each time the server answers with news (that is every few seconds,
    // and a picture stays up longer than that).
    const latest = useRef({ usable, currentId });
    latest.current = { usable, currentId };

    const advance = useCallback(() => {
        const chosen = pickNext(latest.current.usable, lap.current, shown.current);
        lap.current = chosen.lap;
        shown.current = chosen.id;
        setCurrentId(chosen.id);
    }, []);

    // The first picture, and a new one when the one on screen has left the wall.
    useEffect(() => {
        if (usable.length > 0 && (shown.current === null || !usable.some((photo) => photo.id === shown.current))) advance();
    });

    // Each picture stays up for a while; a crowd that has just added a pile of photos is caught up on faster.
    useEffect(() => {
        if (currentId === null) return;
        const timer = setTimeout(advance, dwellMs(unseenCount(latest.current.usable, lap.current)));
        return () => clearTimeout(timer);
    }, [currentId, advance]);

    // The next picture is fetched ahead so the change is smooth.
    useEffect(() => {
        const upcoming = pickNext(latest.current.usable, lap.current, currentId).id;
        if (upcoming !== null && upcoming !== currentId) new Image().src = wallPhotoUrl(token, upcoming);
    }, [token, currentId, photos.length]);

    const current = usable.find((photo) => photo.id === currentId) ?? null;
    if (!current) return <div className="absolute inset-0" />;
    return (
        <>
            <Slide
                key={current.id}
                token={token}
                photo={current}
                onBroken={(id) => {
                    broken.current.add(id);
                    shown.current = null;
                    setCurrentId(null);
                }}
            />
            {current.name && (
                <p className="absolute bottom-6 left-6 max-w-[60%] truncate rounded-full bg-black/55 px-5 py-2 text-2xl font-semibold text-white">{current.name}</p>
            )}
            {meta.isOpen && (
                <div className="absolute bottom-6 right-6 opacity-95">
                    <JoinCode joinToken={meta.joinToken} size={132} />
                </div>
            )}
        </>
    );
}

function Grid({ token, photos }: { token: string; photos: WallPhoto[] }): React.ReactElement {
    const shown = newestForGrid(photos);
    return (
        <div className="absolute inset-0 overflow-y-auto p-4 pt-16">
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3">
                {shown.map((photo) => (
                    <li key={photo.id} className="relative aspect-square overflow-hidden rounded-lg bg-white/10">
                        <img src={wallPhotoUrl(token, photo.id)} alt={photo.name ? `A photo from ${photo.name}` : "A photo from a guest"} loading="lazy" className="h-full w-full object-cover" />
                        {photo.name && <span className="absolute inset-x-0 bottom-0 truncate bg-black/55 px-2 py-1 text-sm text-white">{photo.name}</span>}
                    </li>
                ))}
            </ul>
            {photos.length > shown.length && <p className="py-4 text-center text-white/70">and {photos.length - shown.length} more in the slideshow</p>}
        </div>
    );
}

function Message({ title, children }: { title: string; children?: React.ReactNode }): React.ReactElement {
    return (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-8 text-center">
            <h1 className="text-4xl font-bold">{title}</h1>
            {children}
        </div>
    );
}

/**
 * The screen for an event: the photos guests add, as they arrive, over a dark background. Open it on a TV or laptop and press Full screen. It opens from the
 * wall link (never the join or manage link), can only look, and keeps asking the server for news, so it shows new photos by itself.
 */
export function WallPage(): React.ReactElement {
    const { token = "" } = useParams();
    const { wall, status, offline } = useWall(token);
    const [mode, setMode] = useState<Mode>("slideshow");
    const [showControls, setShowControls] = useState(true);
    const [fullscreen, setFullscreen] = useState(false);
    const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    useAwake();

    // Counted once per screen, the first time it has a wall to show (not on every poll, and not twice under StrictMode).
    const counted = useRef(false);
    useEffect(() => {
        if (status !== "live" || counted.current) return;
        counted.current = true;
        trackEvent("wall_opened");
    }, [status]);

    const wake = useCallback(() => {
        setShowControls(true);
        if (idle.current) clearTimeout(idle.current);
        idle.current = setTimeout(() => setShowControls(false), IDLE_MS);
    }, []);

    useEffect(() => {
        wake();
        const keys = (event: KeyboardEvent) => {
            wake();
            if (event.key === "g" || event.key === "G") setMode((current) => (current === "grid" ? "slideshow" : "grid"));
            if (event.key === "f" || event.key === "F") void toggleFullscreen();
        };
        const changed = () => setFullscreen(!!document.fullscreenElement);
        window.addEventListener("keydown", keys);
        document.addEventListener("fullscreenchange", changed);
        return () => {
            window.removeEventListener("keydown", keys);
            document.removeEventListener("fullscreenchange", changed);
            if (idle.current) clearTimeout(idle.current);
        };
    }, [wake]);

    async function toggleFullscreen() {
        try {
            if (document.fullscreenElement) await document.exitFullscreen();
            else await document.documentElement.requestFullscreen();
        } catch {
            // some browsers (an iPhone's) cannot: the wall works the same without it
        }
    }

    const meta = wall.meta;
    const canFullscreen = typeof document !== "undefined" && !!document.fullscreenEnabled;

    return (
        <main
            className={`fixed inset-0 overflow-hidden bg-black text-white ${showControls ? "" : "cursor-none"}`}
            onMouseMove={wake}
            onTouchStart={wake}
            aria-label="Live photo wall"
        >
            <Helmet>
                <title>Live photo wall | Collage Creations</title>
                <meta name="robots" content="noindex, nofollow" />
            </Helmet>

            {status === "loading" && <Message title="Loading the wall" />}
            {status === "gone" && (
                <Message title="This wall was not found">
                    <p className="max-w-xl text-xl text-white/80">Check the address, or ask the organizer for the wall link. The collection may have been deleted.</p>
                </Message>
            )}
            {status === "paused" && (
                <Message title="The wall is paused">
                    <p className="max-w-xl text-xl text-white/80">It will start again by itself when the organizer turns it back on.</p>
                </Message>
            )}
            {status === "live" && meta && wall.photos.length === 0 && (
                <Message title={meta.title}>
                    <p className="text-2xl text-white/80">The first photo will appear here.</p>
                    {meta.isOpen && <JoinCode joinToken={meta.joinToken} size={260} />}
                </Message>
            )}
            {status === "live" && meta && wall.photos.length > 0 && (mode === "grid" ? <Grid token={token} photos={wall.photos} /> : <Slideshow token={token} photos={wall.photos} meta={meta} />)}

            {status === "live" && meta && wall.photos.length > 0 && (
                <p className="pointer-events-none absolute left-6 top-5 max-w-[50%] truncate text-xl font-semibold text-white/80 drop-shadow">{meta.title}{meta.eventDate && <span className="font-normal text-white/60"> &middot; {longDay(meta.eventDate)}</span>}</p>
            )}

            {offline && <p role="status" className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-amber-500 px-4 py-1 text-sm font-semibold text-black">Reconnecting...</p>}

            {status === "live" && (
                <div className={`absolute right-4 top-4 flex gap-2 transition-opacity ${showControls ? "opacity-100" : "pointer-events-none opacity-0"}`}>
                    <button type="button" onClick={() => setMode((current) => (current === "grid" ? "slideshow" : "grid"))}
                        className="rounded-lg bg-white/20 px-4 py-2 text-sm font-semibold backdrop-blur hover:bg-white/30">
                        {mode === "grid" ? "Show slideshow" : "Show grid"}
                    </button>
                    {canFullscreen && (
                        <button type="button" onClick={() => void toggleFullscreen()} className="rounded-lg bg-white/20 px-4 py-2 text-sm font-semibold backdrop-blur hover:bg-white/30">
                            {fullscreen ? "Exit full screen" : "Full screen"}
                        </button>
                    )}
                </div>
            )}
        </main>
    );
}
