import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import QRCode from "qrcode";
import NavBar from "../../../layout/navBars/navBar";
import Footer from "../../../layout/footer/footer";
import GeneralButton from "../../../components/generalButton/generalButton";
import { toastRef } from "../../../context/toastContext/toastContext";
import { useConstants } from "../../../context/constantsContext";
import { useLocalDatabase } from "../../../context/databaseContext";
import { trackEvent } from "../../../utils/analytics";
import { looksLikePhoto, shrinkForUpload, squareTile } from "../../../utils/collectionPhotos";
import { COLLAGE_MAX_PHOTOS, keepWords, longDate, longDay, spreadEvenly } from "./collectMeta";
import { databaseUtils } from "../collageCreationPage/databaseUtils";
import { CollageCreationStep } from "../collageCreationPage/enums/collageCreationStep";
import {
    addPhotos, deleteCollection, downloadUrl, deletePhoto, emailCollectionLink, forgetCollection, getManagedCollection, joinLink, manageLink, photoUrl, rememberCollection,
    setPhotoStatus, updateCollection, wallLink, type ManagedCollection,
} from "../../../services/collectionService";

/** Fewest photos worth turning into a collage (the builder asks for at least this many). */
export const MIN_PHOTOS = 5;
const DEFAULT_PPI = 300;
const AT_A_TIME = 6;

/** Fetches every photo and cuts each into the square tile the builder wants, a few at a time. Exported for the test. */
export async function prepareTiles(urls: string[], pixels: number, onDone?: (done: number) => void, fetchPhoto: typeof fetch = fetch): Promise<string[]> {
    const tiles: string[] = new Array(urls.length);
    let next = 0;
    let done = 0;
    const worker = async () => {
        while (next < urls.length) {
            const index = next++;
            const response = await fetchPhoto(urls[index]);
            if (!response.ok) throw new Error("A photo could not be loaded");
            tiles[index] = URL.createObjectURL(await squareTile(await response.blob(), pixels));
            onDone?.(++done);
        }
    };
    await Promise.all(Array.from({ length: Math.min(AT_A_TIME, urls.length) }, worker));
    return tiles;
}

export function ManageCollectionPage(): React.ReactElement {
    const { token = "" } = useParams();
    const navigate = useNavigate();
    const { constants } = useConstants();
    const { setVariable, loadVariable } = useLocalDatabase();
    const [collection, setCollection] = useState<ManagedCollection | null>(null);
    const [missing, setMissing] = useState(false);
    const [qr, setQr] = useState("");
    const [preparing, setPreparing] = useState<{ done: number; total: number } | null>(null);
    const [error, setError] = useState("");
    const [address, setAddress] = useState("");
    const [emailing, setEmailing] = useState(false);

    useEffect(() => {
        let alive = true;
        getManagedCollection(token)
            .then((found) => {
                if (!alive) return;
                setCollection(found);
                rememberCollection({ manage_token: token, title: found.title });
                return QRCode.toDataURL(joinLink(found.join_token), { margin: 1, width: 320 }).then((url) => alive && setQr(url));
            })
            .catch(() => alive && setMissing(true));
        return () => { alive = false; };
    }, [token]);

    const refresh = useCallback(async () => {
        try {
            setCollection(await getManagedCollection(token));
        } catch {
            // keep what is shown
        }
    }, [token]);

    const run = async (action: () => Promise<unknown>) => {
        setError("");
        try {
            await action();
        } catch (failure) {
            setError(failure instanceof Error ? failure.message : "Something went wrong. Please try again.");
        }
    };

    const copy = (text: string) => run(async () => {
        await navigator.clipboard.writeText(text);
        toastRef.current?.("Link copied", "success");
    });

    const share = (link: string, title: string) => run(async () => {
        if (navigator.share) await navigator.share({ title, text: `Add your photos to ${title}`, url: link });
        else await copy(link);
    });

    const emailLink = async (event: React.FormEvent) => {
        event.preventDefault();
        if (emailing) return;
        setEmailing(true);
        await run(async () => {
            const result = await emailCollectionLink(token, address.trim());
            toastRef.current?.(result.message, "success");
            setAddress("");
            await refresh();
        });
        setEmailing(false);
    };

    const remove = (id: number) => run(async () => {
        await deletePhoto(token, id);
        await refresh();
    });

    const toggleClosed = () => run(async () => {
        if (collection) setCollection(await updateCollection(token, { is_closed: !collection.is_closed }));
    });

    /** Switches the wall on or off (off is "pause": the screen shows a message and carries on by itself when it is back). */
    const setWall = (on: boolean) => run(async () => {
        setCollection(await updateCollection(token, { wall_enabled: on }));
        if (on) trackEvent("wall_turned_on");
    });

    const setApproval = (required: boolean) => run(async () => {
        setCollection(await updateCollection(token, { approval_required: required }));
    });

    const setStatus = (id: number, status: "shown" | "hidden") => run(async () => {
        await setPhotoStatus(token, id, status);
        await refresh();
    });

    const approveAll = () => run(async () => {
        const waiting = collection?.photos.filter((p) => p.status === "pending") ?? [];
        for (const photo of waiting) await setPhotoStatus(token, photo.id, "shown");
        await refresh();
    });

    /** Adds a picture as "Test photo" and puts it straight on the wall, so the organizer can check the screen before guests arrive. */
    const sendTestPhoto = (file: File | undefined) => run(async () => {
        if (!file || !collection) return;
        if (!looksLikePhoto(file)) throw new Error("That file is not a photo.");
        const before = new Set(collection.photos.map((p) => p.id));
        await addPhotos(collection.join_token, [await shrinkForUpload(file)], "Test photo");
        const latest = await getManagedCollection(token);
        for (const added of latest.photos.filter((p) => !before.has(p.id) && p.status === "pending")) await setPhotoStatus(token, added.id, "shown");
        await refresh();
        toastRef.current?.("Test photo sent. It should appear on the wall within a few seconds. Remove it from the list below when you are done.", "success");
    });

    const confirmDelete = () => {
        toastRef.current?.("Delete this collection and every photo in it? This cannot be undone.", "info", () => {
            void run(async () => {
                await deleteCollection(token);
                forgetCollection(token);
                navigate("/collect");
            });
        });
    };

    /** Closes the night: the wall stops and no more photos are taken (they can be turned back on). */
    const endTheNight = () => run(async () => {
        setCollection(await updateCollection(token, { wall_enabled: false, is_closed: true }));
        trackEvent("collection_night_ended");
    });

    const makeCollage = () => run(async () => {
        if (!collection) return;
        const pixels = Number(constants?.PPI) || DEFAULT_PPI;
        // Photos hidden from the wall were left out on purpose; a long night is spread evenly so the collage covers all of it.
        const chosen = spreadEvenly(collection.photos.filter((p) => p.status !== "hidden"), COLLAGE_MAX_PHOTOS);
        setPreparing({ done: 0, total: chosen.length });
        try {
            const tiles = await prepareTiles(chosen.map((p) => photoUrl(token, p.id)), pixels, (done) => setPreparing({ done, total: chosen.length }));
            await databaseUtils(setVariable, loadVariable).storeSmallImages(tiles);
        } finally {
            setPreparing(null);
        }
        trackEvent("collection_sent_to_builder", { photos: chosen.length });
        navigate(`/collage/${CollageCreationStep.SelectTypeStep}`);
    });

    if (missing) {
        return (
            <Page>
                <h1 className="text-3xl font-bold">We could not find that collection</h1>
                <p className="mt-4 text-lg text-muted-foreground">It may have been deleted, or it reached the end of its time. <Link to="/collect" className="underline">Start a new one</Link>.</p>
            </Page>
        );
    }
    if (!collection) return <Page><p className="text-lg text-muted-foreground">Loading...</p></Page>;

    const link = joinLink(collection.join_token);
    const count = collection.photos.length;
    const usable = collection.photos.filter((p) => p.status !== "hidden").length;
    const nightOn = collection.template === "wedding" || collection.wall_token !== null;
    const percent = Math.min(100, Math.round((count / Math.max(collection.goal, 1)) * 100));
    return (
        <Page>
            <div className="print:hidden">
                <h1 className="mx-auto max-w-2xl text-4xl font-bold">{collection.title}</h1>
                <p className="mt-2 text-muted-foreground">{collection.is_open ? "Taking photos" : "Closed: not taking more photos"}</p>

                <section className="mx-auto mt-8 max-w-xl rounded-md border border-border p-4 text-left" aria-label="Share">
                    <h2 className="text-xl font-bold">1. Share this link</h2>
                    <p className="mt-1 text-muted-foreground">Send it in a message, or print the QR card. Anyone with the link can add photos, but only you can see them.</p>
                    <input readOnly value={link} aria-label="Link for contributors" className="mt-3 w-full rounded-md border border-border bg-muted/40 p-2" onFocus={(e) => e.currentTarget.select()} />
                    <div className="mt-2 flex flex-wrap gap-1">
                        <GeneralButton text="Copy link" variant="ghost" onClick={() => void copy(link)} />
                        <GeneralButton text="Share" variant="ghost" onClick={() => void share(link, collection.title)} />
                        <GeneralButton text="Print table card (or save as PDF)" variant="ghost" onClick={() => window.print()} />
                    </div>
                    {qr && <img src={qr} alt="QR code that opens the link" className="mx-auto mt-3 h-40 w-40" />}
                    <details className="mt-3 text-sm">
                        <summary className="cursor-pointer font-semibold">Your private link: save this</summary>
                        <p className="mt-1 text-muted-foreground">This page is the only way to see, remove and use the photos. Bookmark it or send it to yourself:</p>
                        <input readOnly value={manageLink(token)} aria-label="Your private link" className="mt-1 w-full rounded-md border border-border bg-muted/40 p-2" onFocus={(e) => e.currentTarget.select()} />
                        <GeneralButton text="Copy my private link" variant="ghost" onClick={() => void copy(manageLink(token))} />
                    </details>
                    {collection.has_email ? (
                        <p className="mt-3 text-sm text-muted-foreground">We emailed your private link to you. Search your inbox for "Your private link".</p>
                    ) : (
                        <form onSubmit={emailLink} className="mt-3 flex flex-wrap items-center gap-2" aria-label="Email me my private link">
                            <input type="email" required value={address} onChange={(e) => setAddress(e.target.value)} aria-label="Your email" placeholder="you@example.com" className="rounded-md border border-border bg-background p-2" />
                            <GeneralButton type="submit" text={emailing ? "Sending..." : "Email me this link"} variant="ghost" disabled={emailing || !address.trim()} />
                        </form>
                    )}
                    <p className="mt-3 text-sm text-muted-foreground">
                        This collection and its photos are deleted on <strong>{longDate(collection.expires_at)}</strong>: {keepWords(collection.keep_days)} after the last photo is added, and never more than {keepWords(collection.longest_days)} after it was started.
                        {collection.has_email ? ` We will email you ${keepWords(collection.reminder_days)} before.` : ` Give your email and we will warn you ${keepWords(collection.reminder_days)} before.`} You can also delete it any time.
                    </p>
                </section>

                <section className="mx-auto mt-6 max-w-xl rounded-md border border-border p-4 text-left" aria-label="Live photo wall">
                    <h2 className="text-xl font-bold">Live photo wall <span className="text-sm font-normal text-muted-foreground">(optional)</span></h2>
                    <p className="mt-1 text-muted-foreground">Show the photos on a TV or projector as guests add them, with each guest's first name.</p>
                    {!collection.wall_token ? (
                        <div className="mt-3">
                            <GeneralButton text="Turn on the live photo wall" variant="primary" onClick={() => void setWall(true)} />
                        </div>
                    ) : (
                        <>
                            <p className="mt-2 font-semibold">{collection.wall_enabled ? "The wall is on" : "The wall is paused: screens show a message and carry on by themselves when you turn it back on"}</p>
                            <input readOnly value={wallLink(collection.wall_token)} aria-label="Link for the screen" className="mt-2 w-full rounded-md border border-border bg-muted/40 p-2" onFocus={(e) => e.currentTarget.select()} />
                            <p className="mt-1 text-sm text-muted-foreground">Open this link in a browser on the screen. Anyone who has it can watch the wall (but not add or remove anything), so share it only with whoever runs the screen.</p>
                            <div className="mt-2 flex flex-wrap gap-1">
                                <GeneralButton text="Copy screen link" variant="ghost" onClick={() => void copy(wallLink(collection.wall_token!))} />
                                <a href={wallLink(collection.wall_token)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-md px-3 py-2 underline">Open the wall</a>
                                <GeneralButton text={collection.wall_enabled ? "Pause the wall" : "Turn the wall back on"} variant="ghost" onClick={() => void setWall(!collection.wall_enabled)} />
                            </div>
                            <label className="mt-3 flex items-start gap-2">
                                <input type="checkbox" checked={collection.approval_required} onChange={(e) => void setApproval(e.target.checked)} className="mt-1" />
                                <span>
                                    <strong>Approve photos before they show</strong>
                                    <span className="block text-sm text-muted-foreground">New photos wait for you. Turning this off shows everything waiting right away.</span>
                                </span>
                            </label>
                            <label className="mt-3 block">
                                <span className="font-semibold">Check the screen</span>
                                <span className="block text-sm text-muted-foreground">Pick any photo to send it to the wall as "Test photo", then remove it from the list below.</span>
                                <input type="file" accept="image/*" aria-label="Send a test photo" onChange={(e) => { void sendTestPhoto(e.target.files?.[0]); e.target.value = ""; }} className="mt-1" />
                            </label>
                        </>
                    )}
                </section>

                <section className="mx-auto mt-6 max-w-3xl" aria-label="Photos">
                    <h2 className="text-xl font-bold">2. Photos so far</h2>
                    <div className="mx-auto mt-2 max-w-md">
                        <div className="h-3 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={count} aria-valuemin={0} aria-valuemax={collection.goal}>
                            <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">{count} of {collection.goal} photos</p>
                    </div>
                    <div className="mt-2 flex justify-center gap-1">
                        <GeneralButton text="Refresh" variant="ghost" onClick={() => void refresh()} />
                        <GeneralButton text={collection.is_closed ? "Take photos again" : "Stop taking photos"} variant="ghost" onClick={() => void toggleClosed()} />
                    </div>
                    {collection.wall_token && collection.waiting_for_approval > 0 && (
                        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 rounded-md bg-muted/60 p-2" role="status">
                            <span>{collection.waiting_for_approval} {collection.waiting_for_approval === 1 ? "photo is" : "photos are"} waiting for your approval</span>
                            <GeneralButton text="Approve all" variant="ghost" onClick={() => void approveAll()} />
                        </div>
                    )}
                    {count === 0 ? (
                        <p className="mt-4 text-muted-foreground">No photos yet. Share the link above and they will show up here.</p>
                    ) : (
                        <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                            {collection.photos.map((photo) => (
                                <li key={photo.id} className="relative">
                                    <img src={photoUrl(token, photo.id)} alt={photo.contributor_name ? `Added by ${photo.contributor_name}` : "A photo someone added"} loading="lazy" className="aspect-square w-full rounded-md object-cover" />
                                    <button type="button" aria-label={`Remove photo ${photo.id}`} onClick={() => void remove(photo.id)} className="absolute right-1 top-1 rounded-full bg-black/70 px-2 text-white">x</button>
                                    {photo.contributor_name && <span className="block truncate text-xs text-muted-foreground">{photo.contributor_name}</span>}
                                    {collection.wall_token && (
                                        <span className="mt-1 flex flex-wrap items-center justify-center gap-1 text-xs">
                                            {photo.status === "pending" && <><span className="font-semibold">Waiting</span><button type="button" className="underline" aria-label={`Approve photo ${photo.id}`} onClick={() => void setStatus(photo.id, "shown")}>Approve</button></>}
                                            {photo.status === "shown" && <button type="button" className="underline" aria-label={`Hide photo ${photo.id} from the wall`} onClick={() => void setStatus(photo.id, "hidden")}>Hide</button>}
                                            {photo.status === "hidden" && <><span className="font-semibold">Hidden</span><button type="button" className="underline" aria-label={`Show photo ${photo.id} on the wall`} onClick={() => void setStatus(photo.id, "shown")}>Show</button></>}
                                        </span>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className="mx-auto mt-8 max-w-xl" aria-label="Make the collage">
                    <h2 className="text-xl font-bold">{nightOn ? "3. When the night is over" : "3. Make the collage"}</h2>
                    <p className="mt-1 text-muted-foreground">
                        {usable >= MIN_PHOTOS ? "Choose a word, name, heart or photo to fill with these photos. You can come back for more photos first." : `Add at least ${MIN_PHOTOS} photos to get started.`}
                    </p>
                    {usable > COLLAGE_MAX_PHOTOS && (
                        <p className="mt-1 text-sm text-muted-foreground">A collage can use {COLLAGE_MAX_PHOTOS} photos, so we will pick {COLLAGE_MAX_PHOTOS} spread evenly through the night. Hide or remove photos above to choose which ones.</p>
                    )}
                    {collection.photos.length > usable && <p className="mt-1 text-sm text-muted-foreground">Photos you hid from the wall are left out of the collage.</p>}
                    <div className="mt-3 flex justify-center">
                        <GeneralButton text={preparing ? `Getting photos ready: ${preparing.done} of ${preparing.total}` : "Make a collage with these photos"} variant="primary" size="lg" disabled={usable < MIN_PHOTOS || preparing !== null} onClick={() => void makeCollage()} />
                    </div>
                    {nightOn && count > 0 && (
                        <div className="mt-4 flex flex-wrap justify-center gap-1">
                            <a href={downloadUrl(token)} download className="inline-flex items-center rounded-md border border-border px-3 py-2 underline">Download all {count} photos (zip)</a>
                            {(collection.wall_enabled || collection.is_open) && <GeneralButton text="End the night: close the wall and stop taking photos" variant="ghost" onClick={() => void endTheNight()} />}
                        </div>
                    )}
                </section>

                {error && <p role="alert" className="mx-auto mt-4 max-w-xl rounded-md border border-red-300 bg-red-50 p-3 text-red-800">{error}</p>}
                <p className="mt-10"><button type="button" className="text-sm text-muted-foreground underline" onClick={confirmDelete}>Delete this collection</button></p>
            </div>

            {/* Only on paper: a card to stand on a table. */}
            <div className="hidden print:block" aria-hidden="true">
                {collection.template === "wedding" ? (
                    <>
                        <p className="text-3xl">Add your photos to</p>
                        <h1 className="mt-2 text-6xl font-bold">{collection.title}</h1>
                        {collection.event_date && <p className="mt-3 text-2xl">{longDay(collection.event_date)}</p>}
                        {qr && <img src={qr} alt="" className="mx-auto mt-10 h-96 w-96" />}
                        <p className="mt-8 text-3xl">Point your phone's camera at the code.</p>
                        <p className="mt-2 text-xl">No app and no sign-in needed. Your photos may appear on the screen tonight.</p>
                    </>
                ) : (
                    <>
                        <h1 className="text-5xl font-bold">{collection.title}</h1>
                        <p className="mt-4 text-2xl">{collection.message || "Add your photos to our collage"}</p>
                        {qr && <img src={qr} alt="" className="mx-auto mt-8 h-96 w-96" />}
                        <p className="mt-6 text-2xl">Point your phone's camera at the code to add your photos.</p>
                    </>
                )}
            </div>
        </Page>
    );
}

function Page({ children }: { children: React.ReactNode }) {
    return (
        <div>
            <Helmet>
                <title>Your collection | Collage Creations</title>
                <meta name="robots" content="noindex, nofollow" />
            </Helmet>
            <div className="print:hidden"><NavBar /></div>
            <main className="px-4 py-8 text-center">{children}</main>
            <div className="print:hidden"><Footer /></div>
        </div>
    );
}
