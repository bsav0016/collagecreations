import React, { useEffect, useRef, useState } from "react";
import { PublicClientApplication } from "@azure/msal-browser";
import { Loader2 } from "lucide-react";
import GeneralButton from "../generalButton/generalButton";
import { trackEvent } from "../../utils/analytics";
import TextInput from "../textInput/textInput";
import { GOOGLE_CLIENT_ID, MICROSOFT_CLIENT_ID } from "../../utils/constants/constants";
import {
    CustomerSession,
    requestEmailCode,
    signInWithGoogle,
    signInWithMicrosoft,
    verifyEmailCode,
} from "../../services/customerAuthService";

interface SignInPanelProps {
    onSignedIn: (session: CustomerSession) => void;
    /** Where the panel is shown ("preview", "orders", "saved", "page"); sent with the sign-in counts. */
    where?: string;
    /** True when the panel blocks something the visitor wanted (the preview): counts "wall shown". */
    gate?: boolean;
}

const GOOGLE_SCRIPT = "https://accounts.google.com/gsi/client";

let msalInstance: PublicClientApplication | null = null;
async function getMsal(): Promise<PublicClientApplication> {
    if (!msalInstance) {
        // "consumers" = personal Microsoft accounts only, which is all the backend accepts.
        msalInstance = new PublicClientApplication({
            auth: {
                clientId: MICROSOFT_CLIENT_ID,
                authority: "https://login.microsoftonline.com/consumers",
                redirectUri: window.location.origin,
            },
            cache: { cacheLocation: "sessionStorage" },
        });
        await msalInstance.initialize();
    }
    return msalInstance;
}

function loadGoogleScript(): Promise<void> {
    return new Promise((resolve, reject) => {
        if ((window as any).google?.accounts?.id) return resolve();
        const existing = document.querySelector(`script[src="${GOOGLE_SCRIPT}"]`);
        const script = (existing as HTMLScriptElement) ?? document.createElement("script");
        script.addEventListener("load", () => resolve());
        script.addEventListener("error", () => reject(new Error("Google sign-in could not load")));
        if (!existing) {
            script.src = GOOGLE_SCRIPT;
            script.async = true;
            document.head.appendChild(script);
        }
    });
}

function Working({ label }: { label: string }): React.ReactElement {
    return (
        <span className="inline-flex items-center">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            {label}
        </span>
    );
}

function errorText(error: unknown, fallback: string): string {
    return typeof error === "string" ? error : fallback;
}

type Method = "google" | "microsoft" | "email";

export function SignInPanel({ onSignedIn, where = "page", gate = false }: SignInPanelProps): React.ReactElement {
    const googleButtonRef = useRef<HTMLDivElement>(null);
    const [email, setEmail] = useState("");
    const [code, setCode] = useState("");
    const [codeSent, setCodeSent] = useState(false);
    // Which step is in flight, so the matching button can say so; any value disables the others.
    const [working, setWorking] = useState<"google" | "microsoft" | "send" | "verify" | null>(null);
    const busy = working !== null;
    const [error, setError] = useState("");

    // Latest callback without re-initialising the Google button on every render.
    const onSignedInRef = useRef(onSignedIn);
    onSignedInRef.current = onSignedIn;

    // The sign-in counts: how many people meet the wall, start, and finish. Only these names and the place/method are sent.
    const whereRef = useRef(where);
    whereRef.current = where;
    const started = (method: Method) => trackEvent("signin_started", { where: whereRef.current, method });
    const finished = (method: Method, session: CustomerSession) => {
        trackEvent("signin_done", { where: whereRef.current, method });
        onSignedInRef.current(session);
    };
    useEffect(() => {
        if (gate) trackEvent("signin_wall_shown", { where: whereRef.current });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        let cancelled = false;
        loadGoogleScript()
            .then(() => {
                if (cancelled || !googleButtonRef.current) return;
                const google = (window as any).google;
                google.accounts.id.initialize({
                    client_id: GOOGLE_CLIENT_ID,
                    callback: async (response: { credential: string }) => {
                        setError("");
                        setWorking("google");
                        started("google");
                        try {
                            finished("google", await signInWithGoogle(response.credential));
                        } catch (err) {
                            setError(errorText(err, "Google sign-in failed. Please try again."));
                        } finally {
                            setWorking(null);
                        }
                    },
                });
                google.accounts.id.renderButton(googleButtonRef.current, {
                    theme: "outline",
                    size: "large",
                    text: "continue_with",
                    width: 280,
                });
            })
            .catch(() => {
                // Blocked or offline: the Microsoft and email options still work.
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const run = async (step: "microsoft" | "send" | "verify", action: () => Promise<void>, fallback: string) => {
        setError("");
        setWorking(step);
        try {
            await action();
        } catch (err) {
            setError(errorText(err, fallback));
        } finally {
            setWorking(null);
        }
    };

    const clickedMicrosoft = () =>
        run("microsoft", async () => {
            started("microsoft");
            const msal = await getMsal();
            const result = await msal.loginPopup({ scopes: ["openid", "email", "profile"] });
            finished("microsoft", await signInWithMicrosoft(result.idToken));
        }, "Microsoft sign-in failed. Please try again.");

    const clickedSendCode = () =>
        run("send", async () => {
            started("email");
            await requestEmailCode(email.trim());
            setCodeSent(true);
        }, "We couldn't send the code. Please check the address and try again.");

    const clickedVerify = () =>
        run("verify", async () => {
            finished("email", await verifyEmailCode(email.trim(), code.trim()));
        }, "That code is invalid or has expired.");

    return (
        <div className="flex flex-col items-center gap-3 w-full">
            {/* Google draws this button in a frame. Saying the frame is light keeps it from getting a white box behind it in dark mode. */}
            <div ref={googleButtonRef} className="min-h-[44px]" style={{ colorScheme: "light" }} />

            <GeneralButton
                onClick={clickedMicrosoft}
                text={working === "microsoft" ? <Working label="Opening Microsoft..." /> : "Continue with Microsoft"}
                variant="ghost"
                disabled={busy}
            />

            <div className="flex w-full max-w-xs items-center gap-3 text-xs text-muted-foreground">
                <div className="h-px flex-1 bg-border" />
                or use your email
                <div className="h-px flex-1 bg-border" />
            </div>

            {!codeSent ? (
                <form
                    className="flex w-full max-w-xs flex-col items-center gap-2"
                    onSubmit={(e) => {
                        e.preventDefault();
                        clickedSendCode();
                    }}
                >
                    <TextInput
                        type="email"
                        id="signin-email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        required
                    />
                    <GeneralButton
                        type="submit"
                        text={working === "send" ? <Working label="Sending code..." /> : "Email me a code"}
                        disabled={busy || !email.trim()} />
                </form>
            ) : (
                <form
                    className="flex w-full max-w-xs flex-col items-center gap-2"
                    onSubmit={(e) => {
                        e.preventDefault();
                        clickedVerify();
                    }}
                >
                    <p className="text-sm text-muted-foreground text-center">
                        We sent a 6-digit code to {email.trim()}. It expires in 10 minutes.
                    </p>
                    <TextInput
                        id="signin-code"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="123456"
                        maxLength={6}
                        required
                    />
                    <GeneralButton
                        type="submit"
                        text={working === "verify" ? <Working label="Verifying..." /> : "Verify code"}
                        disabled={busy || code.trim().length !== 6} />
                    <button
                        type="button"
                        className="text-xs text-muted-foreground underline"
                        onClick={() => {
                            setCodeSent(false);
                            setCode("");
                        }}
                    >
                        Use a different email
                    </button>
                </form>
            )}

            {working === "google" && (
                <p className="text-sm text-muted-foreground text-center" role="status">
                    <Working label="Signing you in..." />
                </p>
            )}
            {error && <p className="text-sm text-destructive text-center">{error}</p>}
        </div>
    );
}

export default SignInPanel;
