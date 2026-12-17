import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import NavBar from "../../../layout/navBars/navBar";
import Footer from "../../../layout/footer/footer";
import GeneralButton from "../../../components/generalButton/generalButton";
import { SITE_URL } from "../../../utils/seo";
import { EXAMPLE_IMAGES } from "../gifts/giftPage";
import type { CollectLanding } from "./landings";
import { LIFETIME, WEDDING_LIFETIME } from "./collectMeta";

/** A search landing page for one kind of group collage: what it is for, ideas, how it works, and a button that opens /collect with that kind chosen. */
export function CollectLandingPage({ landing }: { landing: CollectLanding }): React.ReactElement {
    const navigate = useNavigate();
    const url = `${SITE_URL}/${landing.path}/`;
    const start = () => navigate(`/collect?kind=${landing.kind}`);
    const picture = EXAMPLE_IMAGES[landing.example];
    return (
        <div>
            <Helmet>
                <title>{landing.title}</title>
                <meta name="description" content={landing.description} />
                <link rel="canonical" href={url} />
                <meta property="og:title" content={landing.title} />
                <meta property="og:description" content={landing.description} />
                <meta property="og:url" content={url} />
                <meta property="og:type" content="website" />
            </Helmet>
            <NavBar />
            <main className="px-4 py-8 text-center">
                <h1 className="mx-auto max-w-3xl text-4xl font-bold">{landing.heading}</h1>
                <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">{landing.intro}</p>
                <div className="mt-6 flex justify-center">
                    <GeneralButton text={landing.button} onClick={start} variant="primary" size="lg" fullWidth={false} />
                </div>
                <p className="mt-2 text-sm text-muted-foreground">Free to start. Guests need no account and no app.</p>
                <img src={picture.src} alt={picture.alt} className="mx-auto mt-8 w-full max-w-md rounded-md" />

                <h2 className="mt-10 text-2xl font-bold">Ideas</h2>
                <ul className="mx-auto mt-4 grid max-w-4xl gap-4 text-left md:grid-cols-2">
                    {landing.ideas.map((idea) => (
                        <li key={idea.title} className="rounded-md border border-border p-4">
                            <h3 className="font-semibold">{idea.title}</h3>
                            <p className="mt-1 text-muted-foreground">{idea.text}</p>
                        </li>
                    ))}
                </ul>

                <h2 className="mt-10 text-2xl font-bold">How it works</h2>
                <ol className="mx-auto mt-4 max-w-xl list-decimal space-y-2 pl-6 text-left text-lg">
                    {landing.steps.map((step) => <li key={step}>{step}</li>)}
                </ol>
                <p className="mx-auto mt-6 max-w-xl text-muted-foreground">{landing.tip}</p>
                <p className="mx-auto mt-4 max-w-xl text-sm text-muted-foreground">
                    {landing.kind === "wedding" ? WEDDING_LIFETIME : LIFETIME} You can delete it any time.
                </p>

                <div className="mt-8 flex justify-center">
                    <GeneralButton text={landing.button} onClick={start} variant="primary" size="lg" fullWidth={false} />
                </div>
                <p className="mt-8 text-sm text-muted-foreground">
                    More: <Link to="/collect" className="underline">all kinds of group collages</Link> or <Link to="/gifts" className="underline">gift ideas</Link>.
                </p>
            </main>
            <Footer />
        </div>
    );
}
