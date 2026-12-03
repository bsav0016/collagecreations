import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import NavBar from "../../../layout/navBars/navBar";
import Footer from "../../../layout/footer/footer";
import GeneralButton from "../../../components/generalButton/generalButton";
import { trackEvent } from "../../../utils/analytics";
import { isPartnerCode, rememberPartnerCode } from "../../../utils/partnerCode";

/** Where a partner's link (for example a photographer's) lands: it keeps the code for checkout, then sends the visitor on to make a collage. */
export function PartnerLinkPage(): React.ReactElement {
    const { code = "" } = useParams();
    const navigate = useNavigate();
    const [valid] = useState(() => isPartnerCode(code));

    useEffect(() => {
        if (valid && rememberPartnerCode(code)) trackEvent("partner_link_visit", { code });
    }, [valid, code]);

    return (
        <div>
            <Helmet>
                <title>Your discount | Collage Creations</title>
                <meta name="robots" content="noindex, nofollow" />
            </Helmet>
            <NavBar />
            <main className="px-4 py-8 text-center">
                {valid ? (
                    <>
                        <h1 className="mx-auto max-w-2xl text-4xl font-bold">Your discount is saved</h1>
                        <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
                            Make a collage from your photos, and your photographer's discount is applied for you at checkout. There is nothing to type.
                        </p>
                        <div className="mt-6 flex flex-wrap justify-center gap-2">
                            <GeneralButton text="Make my collage" variant="primary" size="lg" onClick={() => navigate("/collage/type")} />
                            <GeneralButton text="See examples" variant="ghost" size="lg" onClick={() => navigate("/examples")} />
                        </div>
                        <p className="mt-6 text-sm text-muted-foreground">Several people with photos? <Link to="/collect" className="underline">Start a group collage</Link> where everyone adds theirs.</p>
                    </>
                ) : (
                    <>
                        <h1 className="mx-auto max-w-2xl text-4xl font-bold">That link does not look right</h1>
                        <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">Ask your photographer to send it again. You can still <Link to="/collage/type" className="underline">make a collage</Link>.</p>
                    </>
                )}
            </main>
            <Footer />
        </div>
    );
}
