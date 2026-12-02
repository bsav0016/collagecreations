import { useEffect, useRef, useState } from "react";
import GeneralButton from "../generalButton/generalButton";
import { useCustomerAuth } from "../../context/customerAuthContext";
import { trackEvent } from "../../utils/analytics";
import { createSampleCollage, canShowSample, type SampleChoice } from "../../services/sampleCollage";
import { CollageCreationType } from "../../pages/Customer/collageCreationPage/enums/collageCreationType";
import { RequestRefusedError, SERVICE_BUSY, TOO_MANY_REQUESTS, waitPhrase } from "../../lib/requestRefused";

type Phase = "idle" | "working" | "done" | "failed";

interface SamplePreviewProps {
    choice: SampleChoice;
    /** Called by "Looks good: add my photos": the wizard's next step. */
    onContinue: () => void;
}

/** What to tell the visitor when the sample could not be made. */
export function sampleErrorMessage(error: unknown): string {
    if (error instanceof RequestRefusedError) {
        if (error.status === TOO_MANY_REQUESTS) {
            return `You've used your 3 sample previews for now. You can try again in ${waitPhrase(error.retryAfterSeconds)}, or carry on and add your own photos.`;
        }
        if (error.status === SERVICE_BUSY) {
            return `We're very busy right now. Please try again in ${waitPhrase(error.retryAfterSeconds)}, or carry on and add your own photos.`;
        }
    }
    return "Sorry, the sample could not be made. You can carry on and add your own photos.";
}

/**
 * "See it with sample photos": shows how the visitor's word or symbol looks built from our own photos, before they upload anything.
 * Nothing here can be ordered; it is the regular watermarked preview of a collage the server builds from bundled photos.
 */
export function SamplePreview({ choice, onContinue }: SamplePreviewProps) {
    const { customerToken } = useCustomerAuth();
    const [phase, setPhase] = useState<Phase>("idle");
    const [percent, setPercent] = useState(0);
    const [image, setImage] = useState<string | null>(null);
    const [message, setMessage] = useState("");
    const closeButton = useRef<HTMLButtonElement>(null);
    // Which request the dialog is waiting for: closing (or asking again) makes an answer that arrives late be ignored.
    const latest = useRef(0);
    const open = phase !== "idle";
    const kind = choice.type === CollageCreationType.Text ? "text" : "symbol";

    const close = () => {
        latest.current += 1;
        setPhase("idle");
    };

    useEffect(() => {
        if (!open) return;
        const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
        window.addEventListener("keydown", onKey);
        closeButton.current?.focus();
        return () => window.removeEventListener("keydown", onKey);
    }, [open]);

    if (!canShowSample(choice)) return null;

    const start = async () => {
        const mine = ++latest.current;
        setPhase("working");
        setPercent(0);
        setImage(null);
        setMessage("");
        trackEvent("sample_started", { type: kind, size: choice.smallImageSize.toLowerCase() });
        try {
            const picture = await createSampleCollage(choice, (value) => { if (mine === latest.current) setPercent(value); }, customerToken);
            if (mine !== latest.current) return;
            setImage(picture);
            setPhase("done");
            trackEvent("sample_done", { type: kind });
        } catch (error) {
            if (mine !== latest.current) return;
            setMessage(sampleErrorMessage(error));
            setPhase("failed");
            trackEvent(error instanceof RequestRefusedError && error.status === TOO_MANY_REQUESTS ? "sample_limited" : "sample_failed", { type: kind });
        }
    };

    return (
        <>
            <GeneralButton text="See it with sample photos" onClick={start} variant="ghost" fullWidth={false} disabled={phase === "working"} />
            {open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="presentation" onClick={close}>
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Sample preview"
                        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-card p-5 text-center shadow-xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        {phase === "working" && (
                            <div role="status" className="py-10">
                                <p className="text-lg font-semibold">Building a sample with our photos...</p>
                                <p className="mt-1 text-sm text-muted-foreground">This takes about 10 seconds{percent > 0 ? ` (${percent}%)` : ""}.</p>
                            </div>
                        )}
                        {phase === "done" && image && (
                            <>
                                <img src={image} alt="A sample of your collage, built from our photos" className="mx-auto max-h-[60vh] w-auto max-w-full rounded-md border border-border" />
                                <p className="mt-3 text-sm text-muted-foreground">
                                    This is a sample made with our photos, so you can see the shape. Yours will be made of your own photos, so it will look different.
                                </p>
                            </>
                        )}
                        {phase === "failed" && <p role="alert" className="py-8 text-base">{message}</p>}
                        <div className="mt-4 flex flex-wrap justify-center gap-3">
                            {phase === "done" && <GeneralButton text="Looks good: add my photos" onClick={() => { close(); onContinue(); }} variant="primary" fullWidth={false} />}
                            <button ref={closeButton} type="button" onClick={close} className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-muted">
                                {phase === "working" ? "Cancel" : "Close"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
