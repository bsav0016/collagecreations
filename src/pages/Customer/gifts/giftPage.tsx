import React from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import NavBar from "../../../layout/navBars/navBar";
import Footer from "../../../layout/footer/footer";
import GeneralButton from "../../../components/generalButton/generalButton";
import buddy from "../../../assets/examples/buddy.webp";
import forever from "../../../assets/examples/forever.webp";
import gift from "../../../assets/examples/gift.webp";
import heart from "../../../assets/examples/heart.webp";
import heartRed from "../../../assets/examples/heart-red.webp";
import joy from "../../../assets/examples/joy.webp";
import love from "../../../assets/examples/love.webp";
import merryChristmas from "../../../assets/examples/merry-christmas.webp";
import paw from "../../../assets/examples/paw.webp";
import proud from "../../../assets/examples/proud.webp";
import us from "../../../assets/examples/us.webp";
import whiskers from "../../../assets/examples/whiskers.webp";
import { EXAMPLE_PRESETS, useStartFromPreset } from "../collageCreationPage/presets";
import { SITE_URL } from "../../../utils/seo";
import { GIFTS_HUB, OCCASIONS, type ExampleName, type Occasion } from "./occasions";
import { PRINT_ORDER_BY, VALENTINES_PRINT_ORDER_BY } from "./deadline";

// The example collage each page shows (made with the real engine from sample photos) and what its alt text says.
export const EXAMPLE_IMAGES: Record<ExampleName, { src: string; alt: string }> = {
    "merry-christmas": { src: merryChristmas, alt: "Merry Christmas spelled out in hundreds of small photos" },
    "heart-red": { src: heartRed, alt: "A heart made of hundreds of small photos" },
    heart: { src: heart, alt: "A heart made of hundreds of small photos" },
    forever: { src: forever, alt: "The word Forever made of hundreds of small photos" },
    proud: { src: proud, alt: "The word Proud made of hundreds of small photos" },
    love: { src: love, alt: "The word Love made of hundreds of small photos" },
    gift: { src: gift, alt: "The word Gift made of hundreds of small photos" },
    joy: { src: joy, alt: "The word Joy made of hundreds of small photos" },
    us: { src: us, alt: "The word Us made of hundreds of small photos" },
    buddy: { src: buddy, alt: "The name Buddy made of hundreds of small photos of dogs and cats" },
    whiskers: { src: whiskers, alt: "The name Whiskers made of hundreds of small photos of cats and dogs" },
    paw: { src: paw, alt: "A paw print made of hundreds of small photos" },
};

// Occasions with a deadline note, and the last print day for each (null: promise nothing about printing).
const PRINT_BY = (path: string): string | null | undefined => ({
    "gifts/christmas": PRINT_ORDER_BY,
    "gifts/valentines": VALENTINES_PRINT_ORDER_BY,
} as Record<string, string | null>)[path];

const STEPS = [
    "Choose a shape: a photo, a word or a symbol.",
    "Upload your photos. We arrange them for you.",
    "Look at the preview, then choose a print or an instant download.",
];

function Head({ path, title, description }: { path: string; title: string; description: string }) {
    const url = `${SITE_URL}/${path}/`;
    return (
        <Helmet>
            <title>{title}</title>
            <meta name="description" content={description} />
            <link rel="canonical" href={url} />
            <meta property="og:title" content={title} />
            <meta property="og:description" content={description} />
            <meta property="og:url" content={url} />
            <meta property="og:type" content="website" />
        </Helmet>
    );
}

function Steps() {
    return (
        <ol className="mx-auto mt-4 max-w-xl list-decimal space-y-2 pl-6 text-left text-lg">
            {STEPS.map((step) => (
                <li key={step}>{step}</li>
            ))}
        </ol>
    );
}

/** Shown on the Christmas page: a download is the one thing that always arrives in time. */
function DeliveryNote({ printBy }: { printBy: string | null }) {
    return (
        <p className="mx-auto mt-6 max-w-xl rounded-md border border-border bg-muted/40 p-4 text-left">
            <strong>Running out of time?</strong> A download is ready as soon as you pay, so you can print it locally or send it by email.
            {printBy && <> For a printed collage, order by <strong>{printBy}</strong>.</>}
        </p>
    );
}

/** What the button starts with, in words: "Merry Christmas" or a heart. */
export function presetLabel(example: ExampleName): string {
    const preset = EXAMPLE_PRESETS[example];
    return preset.text ? `“${preset.text}”` : preset.symbol === "Paw" ? "a paw print" : "a heart";
}

export function OccasionPage({ occasion }: { occasion: Occasion }): React.ReactElement {
    // The button starts the builder with this page's example already chosen (a word or a heart), so the visitor skips step 1 and the typing.
    const startFromPreset = useStartFromPreset();
    const start = () => void startFromPreset(EXAMPLE_PRESETS[occasion.example]);
    return (
        <div>
            <Head path={occasion.path} title={occasion.title} description={occasion.description} />
            <NavBar />
            <main className="px-4 py-8 text-center">
                <h1 className="mx-auto max-w-3xl text-4xl font-bold">{occasion.heading}</h1>
                <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">{occasion.intro}</p>
                <div className="mt-6 flex justify-center">
                    <GeneralButton text="Start your collage" onClick={start} variant="primary" size="lg" fullWidth={false} />
                </div>
                <p className="mt-2 text-sm text-muted-foreground">Starts with {presetLabel(occasion.example)}. You can change it in the next steps.</p>
                <img src={EXAMPLE_IMAGES[occasion.example].src} alt={EXAMPLE_IMAGES[occasion.example].alt} className="mx-auto mt-8 w-full max-w-md rounded-md" />

                <h2 className="mt-10 text-2xl font-bold">Ideas</h2>
                <ul className="mx-auto mt-4 grid max-w-4xl gap-4 text-left md:grid-cols-2">
                    {occasion.ideas.map((idea) => (
                        <li key={idea.title} className="rounded-md border border-border p-4">
                            <h3 className="font-semibold">{idea.title}</h3>
                            <p className="mt-1 text-muted-foreground">{idea.text}</p>
                        </li>
                    ))}
                </ul>

                {PRINT_BY(occasion.path) !== undefined && <DeliveryNote printBy={PRINT_BY(occasion.path) ?? null} />}

                <h2 className="mt-10 text-2xl font-bold">How it works</h2>
                <Steps />
                <p className="mx-auto mt-6 max-w-xl text-muted-foreground">{occasion.tip}</p>

                <div className="mt-8 flex justify-center">
                    <GeneralButton text="Start your collage" onClick={start} variant="primary" size="lg" fullWidth={false} />
                </div>
                <p className="mt-8 text-sm text-muted-foreground">
                    More ideas: <Link to="/gifts" className="underline">all gift ideas</Link> or <Link to="/tips" className="underline">tips for a better collage</Link>.
                </p>
            </main>
            <Footer />
        </div>
    );
}

export function GiftsHubPage(): React.ReactElement {
    return (
        <div>
            <Head path={GIFTS_HUB.path} title={GIFTS_HUB.title} description={GIFTS_HUB.description} />
            <NavBar />
            <main className="px-4 py-8 text-center">
                <h1 className="mx-auto max-w-3xl text-4xl font-bold">Gifts made from your own photos</h1>
                <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
                    A name, a word or a symbol, filled with hundreds of your pictures. Pick the occasion for ideas.
                </p>
                <ul className="mx-auto mt-8 grid max-w-3xl gap-4 text-left md:grid-cols-2">
                    {OCCASIONS.map((occasion) => (
                        <li key={occasion.path}>
                            <Link to={`/${occasion.path}`} className="block h-full rounded-md border border-border p-4 hover:border-primary/50">
                                <h2 className="text-xl font-semibold">{occasion.name}</h2>
                                <p className="mt-1 text-muted-foreground">{occasion.heading}</p>
                            </Link>
                        </li>
                    ))}
                </ul>
                <p className="mx-auto mt-8 max-w-xl rounded-md border border-border p-4">
                    Need photos from lots of people? <Link to="/collect" className="underline">Start a group collage</Link> and everyone adds theirs from their phone.
                </p>
                <h2 className="mt-10 text-2xl font-bold">How it works</h2>
                <Steps />
            </main>
            <Footer />
        </div>
    );
}
