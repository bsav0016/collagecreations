import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import NavBar from "../../../layout/navBars/navBar";
import Footer from "../../../layout/footer/footer";
import GeneralButton from "../../../components/generalButton/generalButton";
import { SITE_URL } from "../../../utils/seo";
import { COLLECT, LIFETIME, WEDDING_LIFETIME } from "./collectMeta";
import { COLLECT_LANDINGS } from "./landings";
import { trackEvent } from "../../../utils/analytics";
import {
    createCollection, CollectionError, recoverCollections, rememberCollection, savedCollections, type CollectionTemplate,
} from "../../../services/collectionService";

export interface CollectionKind {
    template: CollectionTemplate;
    name: string;
    blurb: string;
    titleHint: string;
    message: string;
    goal: number;
}

// What each kind starts with. The organizer can change every word.
export const KINDS: CollectionKind[] = [
    { template: "wedding", name: "Wedding", blurb: "Guests add photos from their phones and you can show them live on a screen at the reception. Put the link on a table card.",
      titleHint: "Sam and Alex's wedding", message: "Add your favorite photos from the day. They may be shown on a screen at the reception!", goal: 300 },
    { template: "guests", name: "Party or event guests", blurb: "Guests add photos from their phones. Put the link on a table card.",
      titleHint: "Sam and Alex's wedding", message: "Add your favorite photos from the day, and from over the years!", goal: 300 },
    { template: "gift", name: "Surprise gift", blurb: "Everyone adds a photo for someone special. They never see the link.",
      titleHint: "Grandma's 80th birthday", message: "Add a photo of you and Grandma, or one that makes you think of her. It is a surprise, so please keep it quiet!", goal: 100 },
    { template: "memorial", name: "Memorial", blurb: "Family and friends share their memories of a loved one.",
      titleHint: "In memory of Dad", message: "Add a photo that reminds you of him. Big or small, every one belongs in this.", goal: 150 },
    { template: "team", name: "Team or group", blurb: "A season, a class, a club or a retirement send-off.",
      titleHint: "Eagles 2027 season", message: "Add your favorite photo from this season.", goal: 200 },
];

const STEPS = [
    "Start a collection and share its link, or print a QR card for the table.",
    "Everyone adds photos from their phone. Nobody needs an account, and nobody else sees their photos.",
    "You review the photos, remove any you do not want, and turn them into one collage.",
];

function Head() {
    const { title, description } = COLLECT;
    return (
        <Helmet>
            <title>{title}</title>
            <meta name="description" content={description} />
            <link rel="canonical" href={`${SITE_URL}/collect/`} />
            <meta property="og:title" content={title} />
            <meta property="og:description" content={description} />
            <meta property="og:url" content={`${SITE_URL}/collect/`} />
            <meta property="og:type" content="website" />
        </Helmet>
    );
}

/** "Sam and Alex's wedding" from the two first names. */
export const weddingTitle = (one: string, two: string): string => `${one.trim()} and ${two.trim()}'s wedding`;

const input = "mt-1 w-full rounded-md border border-border bg-background p-2";

export function StartCollectionPage(): React.ReactElement {
    const navigate = useNavigate();
    // A landing page sends people here with the kind already chosen (/collect?kind=guests).
    const [params] = useSearchParams();
    const preset = KINDS.find((k) => k.template === params.get("kind")) ?? null;
    const [kind, setKind] = useState<CollectionKind | null>(preset);
    const [title, setTitle] = useState("");
    const [nameOne, setNameOne] = useState("");
    const [nameTwo, setNameTwo] = useState("");
    const [eventDate, setEventDate] = useState("");
    const [organizer, setOrganizer] = useState("");
    const [message, setMessage] = useState(preset?.message ?? "");
    const [goal, setGoal] = useState(String(preset?.goal ?? 200));
    const [closesOn, setClosesOn] = useState("");
    const [email, setEmail] = useState("");
    const [lostEmail, setLostEmail] = useState("");
    const [lostAnswer, setLostAnswer] = useState("");
    const [lostBusy, setLostBusy] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const mine = savedCollections();

    const choose = (next: CollectionKind) => {
        setKind(next);
        setMessage(next.message);
        setGoal(String(next.goal));
        setError("");
    };

    // On a phone the form opens below all four cards, out of sight: bring it into view and put the cursor in its first box.
    const formRef = useRef<HTMLFormElement>(null);
    useEffect(() => {
        if (!kind || !formRef.current) return;
        formRef.current.scrollIntoView?.({ behavior: "smooth", block: "start" });
        formRef.current.querySelector("input")?.focus({ preventScroll: true });
    }, [kind?.template]);

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!kind || busy) return;
        setBusy(true);
        setError("");
        try {
            const created = await createCollection({
                title: kind.template === "wedding" ? weddingTitle(nameOne, nameTwo) : title.trim(),
                event_date: kind.template === "wedding" ? eventDate || undefined : undefined,
                template: kind.template,
                organizer_name: organizer.trim() || undefined,
                message: message.trim() || undefined,
                goal: Number(goal),
                closes_on: closesOn || undefined,
                email: email.trim() || undefined,
            });
            rememberCollection({ manage_token: created.manage_token, title: created.title });
            trackEvent("collection_started", { kind: kind.template });
            navigate(`/collect/manage/${created.manage_token}`);
        } catch (failure) {
            setError(failure instanceof CollectionError ? failure.message : "Something went wrong. Please try again.");
            setBusy(false);
        }
    };

    const recover = async (event: React.FormEvent) => {
        event.preventDefault();
        if (lostBusy) return;
        setLostBusy(true);
        setLostAnswer("");
        try {
            setLostAnswer((await recoverCollections(lostEmail.trim())).message);
        } catch (failure) {
            setLostAnswer(failure instanceof CollectionError ? failure.message : "Something went wrong. Please try again.");
        } finally {
            setLostBusy(false);
        }
    };

    return (
        <div>
            <Head />
            <NavBar />
            <main className="px-4 py-8 text-center">
                <h1 className="mx-auto max-w-3xl text-4xl font-bold">One collage, made from everyone's photos</h1>
                <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
                    Start a collection and share the link. Friends and family add photos from their phones, then you turn them all into one collage.
                </p>

                <h2 className="mt-8 text-2xl font-bold">What is it for?</h2>
                <ul className="mx-auto mt-4 grid max-w-3xl gap-4 text-left md:grid-cols-2">
                    {KINDS.map((option) => (
                        <li key={option.template}>
                            <button
                                type="button"
                                onClick={() => choose(option)}
                                aria-pressed={kind?.template === option.template}
                                className={`block w-full rounded-md border p-4 text-left hover:border-primary/50 ${kind?.template === option.template ? "border-primary bg-muted/40" : "border-border"}`}
                            >
                                <span className="flex items-center justify-between gap-3">
                                    <span className="text-xl font-semibold">{option.name}</span>
                                    <span aria-hidden="true" className="text-xl text-primary">{kind?.template === option.template ? "\u2713" : "\u2192"}</span>
                                </span>
                                <span className="mt-1 block text-muted-foreground">{option.blurb}</span>
                            </button>
                        </li>
                    ))}
                </ul>

                {kind && (
                    <form ref={formRef} onSubmit={submit} className="mx-auto mt-8 max-w-xl scroll-mt-4 space-y-4 text-left" aria-label="Start a collection">
                        {kind.template === "wedding" ? (
                            <>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <label className="block">
                                        <span className="font-semibold">Your first name</span>
                                        <input className={input} value={nameOne} onChange={(e) => setNameOne(e.target.value)} maxLength={30} required placeholder="Sam" autoComplete="given-name" />
                                    </label>
                                    <label className="block">
                                        <span className="font-semibold">Your partner's first name</span>
                                        <input className={input} value={nameTwo} onChange={(e) => setNameTwo(e.target.value)} maxLength={30} required placeholder="Alex" />
                                    </label>
                                </div>
                                <label className="block">
                                    <span className="font-semibold">Wedding date (optional)</span>
                                    <input className={input} type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
                                </label>
                            </>
                        ) : (
                            <>
                                <label className="block">
                                    <span className="font-semibold">Name of the collection</span>
                                    <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} required placeholder={kind.titleHint} />
                                </label>
                                <label className="block">
                                    <span className="font-semibold">Your name (optional)</span>
                                    <input className={input} value={organizer} onChange={(e) => setOrganizer(e.target.value)} maxLength={40} placeholder="Shown to people who add photos" />
                                </label>
                            </>
                        )}
                        <label className="block">
                            <span className="font-semibold">A note for the people adding photos</span>
                            <textarea className={input} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={200} rows={3} />
                        </label>
                        <label className="block">
                            <span className="font-semibold">Your email (optional)</span>
                            <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} autoComplete="email" placeholder="So you never lose your private link" />
                            <span className="mt-1 block text-sm text-muted-foreground">We email you your private link once, and use your address for nothing else.</span>
                        </label>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <label className="block">
                                <span className="font-semibold">How many photos are you aiming for?</span>
                                <input className={input} type="number" min={10} max={600} value={goal} onChange={(e) => setGoal(e.target.value)} required />
                            </label>
                            <label className="block">
                                <span className="font-semibold">Stop taking photos on (optional)</span>
                                <input className={input} type="date" value={closesOn} onChange={(e) => setClosesOn(e.target.value)} />
                            </label>
                        </div>
                        {kind.template === "wedding" && <p className="text-sm text-muted-foreground">{WEDDING_LIFETIME}</p>}
                        {error && <p role="alert" className="rounded-md border border-red-300 bg-red-50 p-3 text-red-800">{error}</p>}
                        <div className="flex justify-center">
                            <GeneralButton type="submit" text={busy ? "Starting..." : "Start the collection"} variant="primary" size="lg" disabled={busy || (kind.template === "wedding" ? !nameOne.trim() || !nameTwo.trim() : !title.trim())} />
                        </div>
                    </form>
                )}

                {mine.length > 0 && (
                    <section className="mx-auto mt-10 max-w-xl text-left">
                        <h2 className="text-xl font-bold">Your collections on this device</h2>
                        <ul className="mt-2 space-y-1">
                            {mine.map((item) => (
                                <li key={item.manage_token}><Link className="underline" to={`/collect/manage/${item.manage_token}`}>{item.title}</Link></li>
                            ))}
                        </ul>
                    </section>
                )}


                <h2 className="mt-10 text-2xl font-bold">How it works</h2>
                <ol className="mx-auto mt-4 max-w-xl list-decimal space-y-2 pl-6 text-left text-lg">
                    {STEPS.map((step) => <li key={step}>{step}</li>)}
                </ol>
                <p className="mx-auto mt-6 max-w-xl text-muted-foreground">
                    Only you can see the photos that are added. {LIFETIME} You can delete it any time.
                </p>
                <p className="mt-8 text-sm text-muted-foreground">
                    Ideas: {COLLECT_LANDINGS.map((landing, index) => (
                        <React.Fragment key={landing.path}>{index > 0 && " or "}<Link to={`/${landing.path}`} className="underline">{landing.button.replace(/^Start an? /, "")}</Link></React.Fragment>
                    ))}.
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                    Have your own photos already? <Link to="/collage/type" className="underline">Start a regular collage</Link>.
                </p>
                <details className="mx-auto mt-10 max-w-xl text-left" aria-label="Lost your link?">
                    <summary className="cursor-pointer py-3 text-lg font-semibold">Lost your private link?</summary>
                    <p className="mt-1 text-muted-foreground">If you gave your email when you started, we will send it again.</p>
                    <form onSubmit={recover} className="mt-2 flex flex-wrap items-center gap-2">
                        <input className={`${input} max-w-xs`} type="email" required value={lostEmail} onChange={(e) => setLostEmail(e.target.value)} aria-label="Email you gave" placeholder="you@example.com" />
                        <GeneralButton type="submit" text={lostBusy ? "Sending..." : "Email me my links"} variant="ghost" disabled={lostBusy || !lostEmail.trim()} />
                    </form>
                    {lostAnswer && <p role="status" className="mt-2 text-muted-foreground">{lostAnswer}</p>}
                </details>
            </main>
            <Footer />
        </div>
    );
}
