import React, { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import NavBar from "../../../layout/navBars/navBar";
import Footer from "../../../layout/footer/footer";
import GeneralButton from "../../../components/generalButton/generalButton";
import { trackEvent } from "../../../utils/analytics";
import { addPhotos, CollectionError, getCollection, type CollectionInfo } from "../../../services/collectionService";
import { longDay } from "./collectMeta";
import { inBatches, looksLikePhoto, shrinkForUpload } from "../../../utils/collectionPhotos";

const NAME_KEY = "cc.contributor";

const rememberedName = () => {
    try {
        return window.localStorage.getItem(NAME_KEY) || "";
    } catch {
        return "";
    }
};

const rememberName = (name: string) => {
    try {
        window.localStorage.setItem(NAME_KEY, name);
    } catch {
        // storage blocked: the name is simply not remembered
    }
};

interface Outcome {
    added: number;
    problems: string[];
}

/** What a contributor sees: who is asking, how far along it is, and one big button. They never see anyone's photos. */
export function JoinCollectionPage(): React.ReactElement {
    const { token = "" } = useParams();
    const [collection, setCollection] = useState<CollectionInfo | null>(null);
    const [missing, setMissing] = useState(false);
    const [name, setName] = useState(rememberedName);
    const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
    const [outcome, setOutcome] = useState<Outcome | null>(null);
    const [count, setCount] = useState(0);
    const [closed, setClosed] = useState(false);
    const [failure, setFailure] = useState("");
    const picker = useRef<HTMLInputElement>(null);

    useEffect(() => {
        let alive = true;
        getCollection(token)
            .then((info) => {
                if (!alive) return;
                setCollection(info);
                setCount(info.photo_count);
                setClosed(!info.is_open);
            })
            .catch(() => alive && setMissing(true));
        return () => { alive = false; };
    }, [token]);

    const upload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const chosen = Array.from(event.target.files ?? []);
        event.target.value = "";
        if (chosen.length === 0) return;
        const problems: string[] = [];
        const photos = chosen.filter((file) => {
            if (looksLikePhoto(file)) return true;
            problems.push(`${file.name} is not a photo`);
            return false;
        });
        rememberName(name.trim());
        setOutcome(null);
        setFailure("");
        let added = 0;
        let done = 0;
        setProgress({ done: 0, total: photos.length });
        for (const batch of inBatches(photos)) {
            try {
                const ready: File[] = [];
                for (const file of batch) {
                    try {
                        ready.push(await shrinkForUpload(file));
                    } catch {
                        problems.push(`${file.name} could not be read`);
                    }
                }
                if (ready.length > 0) {
                    const result = await addPhotos(token, ready, name);
                    added += result.added;
                    setCount(result.photo_count);
                    result.skipped.forEach((s) => problems.push(`${s.name}: ${s.error}`));
                }
            } catch (error) {
                if (error instanceof CollectionError && error.status === 409) {
                    setClosed(true);
                    setFailure(error.message);
                    break;
                }
                // a batch the server refused (every photo in it unusable) is reported, and the rest still go
                if (error instanceof CollectionError && error.status === 400) problems.push(error.message);
                else {
                    setFailure(error instanceof CollectionError ? error.message : "Something went wrong. Please try again.");
                    break;
                }
            }
            done += batch.length;
            setProgress({ done, total: photos.length });
        }
        setProgress(null);
        setOutcome({ added, problems });
        if (added > 0) trackEvent("collection_photos_added", { photos: added });
    };

    if (missing) {
        return (
            <Shell>
                <h1 className="text-3xl font-bold">We could not find that collection</h1>
                <p className="mt-4 text-lg text-muted-foreground">It may have been deleted, or the link is not quite right. Ask the person who sent it for the link again.</p>
            </Shell>
        );
    }
    if (!collection) {
        return <Shell><p className="text-lg text-muted-foreground">Loading...</p></Shell>;
    }

    const percent = Math.min(100, Math.round((count / Math.max(collection.goal, 1)) * 100));
    const busy = progress !== null;
    const wedding = collection.template === "wedding";
    return (
        <Shell title={collection.title}>
            <h1 className="mx-auto max-w-2xl text-4xl font-bold">{wedding ? `Add your photos to ${collection.title}` : collection.title}</h1>
            {collection.event_date && <p className="mt-2 text-lg text-muted-foreground">{longDay(collection.event_date)}</p>}
            {collection.organizer_name && <p className="mt-2 text-muted-foreground">from {collection.organizer_name}</p>}
            {collection.message && <p className="mx-auto mt-4 max-w-xl text-lg">{collection.message}</p>}

            <div className="mx-auto mt-6 max-w-md" aria-label="Photos so far">
                <div className="h-3 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={count} aria-valuemin={0} aria-valuemax={collection.goal}>
                    <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{count} of {collection.goal} photos added</p>
            </div>

            {closed ? (
                <p className="mx-auto mt-8 max-w-xl rounded-md border border-border bg-muted/40 p-4">This collection is closed, so it is not taking any more photos. Thank you!</p>
            ) : (
                <div className="mx-auto mt-8 max-w-md space-y-4">
                    <label className="block text-left">
                        <span className="font-semibold">Your name (optional)</span>
                        <input className="mt-1 w-full rounded-md border border-border bg-background p-2" value={name} maxLength={40}
                               onChange={(e) => setName(e.target.value)} placeholder="So they know who added these" disabled={busy} />
                    </label>
                    <input ref={picker} type="file" accept="image/*,.heic,.heif" multiple hidden onChange={upload} aria-label="Choose photos" />
                    <div className="flex justify-center">
                        <GeneralButton text={busy ? "Adding photos..." : "Add photos"} variant="primary" size="lg" disabled={busy} onClick={() => picker.current?.click()} />
                    </div>
                    {busy && progress && <p role="status" className="text-muted-foreground">Added {progress.done} of {progress.total}. Please keep this page open.</p>}
                </div>
            )}

            {failure && <p role="alert" className="mx-auto mt-4 max-w-md rounded-md border border-red-300 bg-red-50 p-3 text-red-800">{failure}</p>}
            {outcome && (
                <div role="status" className="mx-auto mt-6 max-w-md rounded-md border border-border p-4 text-left">
                    {outcome.added > 0
                        ? <p className="font-semibold">Thank you! {outcome.added === 1 ? "Your photo was added." : `${outcome.added} photos were added.`}</p>
                        : <p className="font-semibold">No photos were added.</p>}
                    {outcome.problems.length > 0 && (
                        <ul className="mt-2 list-disc pl-5 text-sm text-muted-foreground">
                            {outcome.problems.slice(0, 6).map((problem) => <li key={problem}>{problem}</li>)}
                            {outcome.problems.length > 6 && <li>and {outcome.problems.length - 6} more</li>}
                        </ul>
                    )}
                </div>
            )}

            {(wedding || collection.wall_enabled) && (
                <p className="mx-auto mt-8 max-w-md rounded-md border border-border bg-muted/40 p-3 text-sm">
                    Photos you add may be shown on a screen at the event. Please only add photos you are happy for the other guests to see.
                </p>
            )}
            <p className="mx-auto mt-6 max-w-md text-sm text-muted-foreground">
                {wedding || collection.wall_enabled ? "Apart from the screen at the event, only the person who started this can see the photos." : "Only the person who started this can see the photos."} Nobody else who adds photos sees yours.
            </p>
            <p className="mt-4 text-sm text-muted-foreground">
                Want to make a collage like this for your own event? <Link to="/collect" className="underline">Start a collection</Link>.
            </p>
        </Shell>
    );
}

function Shell({ title, children }: { title?: string; children: React.ReactNode }) {
    return (
        <div>
            <Helmet>
                <title>{title ? `${title} | Add your photos` : "Add your photos | Collage Creations"}</title>
                <meta name="robots" content="noindex, nofollow" />
            </Helmet>
            <NavBar />
            <main className="px-4 py-8 text-center">{children}</main>
            <Footer />
        </div>
    );
}
