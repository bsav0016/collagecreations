import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import NavBar from "../../../layout/navBars/navBar";
import Footer from "../../../layout/footer/footer";
import GeneralButton from "../../../components/generalButton/generalButton";
import { SITE_URL } from "../../../utils/seo";
import { EXAMPLE_IMAGES } from "../gifts/giftPage";
import { PHOTOGRAPHERS } from "./photographersMeta";

// Keep to what the program really does (docs/OUTREACH.md in the backend): a partner gets a link and a discount code; the client's discount
// applies at checkout from the link; the partner earns a commission on every order, paid through Stripe after the refund window, and can
// sign in to see their orders. The exact terms are sent to each photographer who applies, so this page promises none.

const STEPS = [
    "Tell us about your work through Support, and say you are a photographer. We send you your own link and discount code.",
    "Share the link with clients, or put it in your gallery delivery email. Their discount is applied for them at checkout, with no code to type.",
    "Clients turn their gallery photos into one collage, as a download or a print. You earn a commission on every order, and can sign in to see your orders.",
];

const IDEAS = [
    { title: "A thank-you gift", text: "A collage of a wedding, a newborn session or a family day, made from the photos you delivered, is a gift a client keeps on the wall." },
    { title: "Weddings", text: "Guests add their own photos from their phones with a QR card, and the couple turns all of them into one collage. Your link goes on the card." },
    { title: "Seniors and graduations", text: "A word or a name, filled with a senior's favorite photos from the year." },
    { title: "Teams and groups", text: "Every player or student adds a photo, and the whole team ends up in one picture." },
];

export function PhotographersPage(): React.ReactElement {
    const navigate = useNavigate();
    const url = `${SITE_URL}/${PHOTOGRAPHERS.path}/`;
    const apply = () => navigate("/support");
    const picture = EXAMPLE_IMAGES.forever;
    return (
        <div>
            <Helmet>
                <title>{PHOTOGRAPHERS.title}</title>
                <meta name="description" content={PHOTOGRAPHERS.description} />
                <link rel="canonical" href={url} />
                <meta property="og:title" content={PHOTOGRAPHERS.title} />
                <meta property="og:description" content={PHOTOGRAPHERS.description} />
                <meta property="og:url" content={url} />
                <meta property="og:type" content="website" />
            </Helmet>
            <NavBar />
            <main className="px-4 py-8 text-center">
                <h1 className="mx-auto max-w-3xl text-4xl font-bold">A collage from every client gallery</h1>
                <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
                    Your clients already have hundreds of your photos. Give them a way to turn them into one collage, with a discount through your link,
                    and earn a commission on every order. Free to join, with nothing to print or ship yourself.
                </p>
                <div className="mt-6 flex justify-center">
                    <GeneralButton text="Apply to join" onClick={apply} variant="primary" size="lg" fullWidth={false} />
                </div>
                <p className="mt-2 text-sm text-muted-foreground">We reply with your link, your code and the terms.</p>
                <img src={picture.src} alt={picture.alt} className="mx-auto mt-8 w-full max-w-md rounded-md" />

                <h2 className="mt-10 text-2xl font-bold">How it works</h2>
                <ol className="mx-auto mt-4 max-w-xl list-decimal space-y-2 pl-6 text-left text-lg">
                    {STEPS.map((step) => <li key={step}>{step}</li>)}
                </ol>

                <h2 className="mt-10 text-2xl font-bold">Where it fits</h2>
                <ul className="mx-auto mt-4 grid max-w-4xl gap-4 text-left md:grid-cols-2">
                    {IDEAS.map((idea) => (
                        <li key={idea.title} className="rounded-md border border-border p-4">
                            <h3 className="font-semibold">{idea.title}</h3>
                            <p className="mt-1 text-muted-foreground">{idea.text}</p>
                        </li>
                    ))}
                </ul>
                <p className="mx-auto mt-6 max-w-xl text-muted-foreground">
                    Every photo in a collage is a real photo from the client's own gallery: zoom in and each one is still there.
                </p>

                <div className="mt-8 flex justify-center">
                    <GeneralButton text="Apply to join" onClick={apply} variant="primary" size="lg" fullWidth={false} />
                </div>
                <p className="mt-8 text-sm text-muted-foreground">
                    Already a partner? <Link to="/partner/login" className="underline">Sign in</Link> to see your orders. Or see <Link to="/examples" className="underline">examples</Link> and <Link to="/collect" className="underline">group collages</Link>.
                </p>
            </main>
            <Footer />
        </div>
    );
}
