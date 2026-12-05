import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import NavBar from "../../../layout/navBars/navBar";
import Footer from "../../../layout/footer/footer";
import GeneralButton from "../../../components/generalButton/generalButton";
import { ZoomableImage } from "../../../components/zoomableImage/zoomableImage";
import { EXAMPLES } from "../../../components/exampleStrip/exampleStrip";
import featured from "../../../assets/examples/proud-large.webp";
import { CollageCreationStep } from "../collageCreationPage/enums/collageCreationStep";
import { IS_DESKTOP } from "../../../utils/constants/constants";
import { PUBLIC_ROUTES, SITE_URL } from "../../../utils/seo";
import { EXAMPLE_PRESETS, useStartFromPreset } from "../collageCreationPage/presets";

function ExamplesPage(): React.ReactElement {
    const navigate = useNavigate();
    const start = () => navigate(`/collage/${CollageCreationStep.SelectTypeStep}`);
    const startFromPreset = useStartFromPreset();
    const route = PUBLIC_ROUTES.find((r) => r.path === "examples")!;
    const url = `${SITE_URL}/examples/`;
    return (
        <div>
            <Helmet>
                <title>{route.title}</title>
                <meta name="description" content={route.description} />
                <link rel="canonical" href={url} />
                <meta property="og:title" content={route.title} />
                <meta property="og:description" content={route.description} />
                <meta property="og:url" content={url} />
                <meta property="og:type" content="website" />
            </Helmet>
            <NavBar />
            <main className="px-4 py-8 text-center">
                <h1 className="mx-auto max-w-3xl text-4xl font-bold">Photo collages made of hundreds of photos</h1>
                <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
                    A word, a name or a heart, filled with small pictures. Zoom in on the first one and every photo is still there.
                    These examples use sample photos; yours are made of your own.
                </p>

                <div className="mx-auto mt-8 max-w-3xl">
                    <ZoomableImage src={featured} alt="The word Proud made of hundreds of small photos, shown large" zoomScale={3} />
                    {IS_DESKTOP && <p className="mt-2 text-xs text-muted-foreground">Hover over the image to zoom in</p>}
                    <div className="mt-4 flex justify-center">
                        <GeneralButton text="Make this one with your photos" onClick={() => void startFromPreset(EXAMPLE_PRESETS.proud)} variant="primary" fullWidth={false} />
                    </div>
                </div>

                <h2 className="mt-12 text-2xl font-bold">More examples</h2>
                <ul className="mx-auto mt-4 grid max-w-5xl grid-cols-2 gap-4 md:grid-cols-3">
                    {EXAMPLES.map((example) => (
                        <li key={example.src} className="flex flex-col items-center">
                            {/* Every picture sits in the same-shaped frame, so the rows line up whether it is a wide word or a tall heart. */}
                            <div className="aspect-[4/3] w-full overflow-hidden rounded-md border border-border bg-muted/40">
                                <img src={example.src} alt={example.alt} loading="lazy" className="h-full w-full object-contain" />
                            </div>
                            <button
                                type="button"
                                onClick={() => void startFromPreset(EXAMPLE_PRESETS[example.key])}
                                aria-label={`Make one like this: ${example.alt}`}
                                className="mt-3 inline-flex min-h-11 items-center justify-center rounded-md border border-primary px-2 text-sm font-medium text-primary hover:bg-primary/10"
                            >
                                Make one like this
                            </button>
                        </li>
                    ))}
                </ul>

                <div className="mt-10 flex justify-center">
                    <GeneralButton text="Make your own" onClick={start} variant="primary" size="lg" fullWidth={false} />
                </div>
                <p className="mt-8 text-sm text-muted-foreground">
                    Looking for an idea? See <Link to="/gifts" className="underline">gift ideas by occasion</Link>.
                </p>
            </main>
            <Footer />
        </div>
    );
}

export default ExamplesPage;
