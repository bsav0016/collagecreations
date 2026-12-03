import { useEffect, useRef, useState } from "react";
import applyDiscountService from "../services/ApplyDiscountService";
import { savedPartnerCode } from "../utils/partnerCode";
import { trackEvent } from "../utils/analytics";
import type { OrderType } from "../api/types";

export type PartnerDiscountStatus = "none" | "applied" | "failed";

interface Options {
    orderType: OrderType;
    /** The collage being paid for; nothing is tried until there is one. */
    temporaryImageId: string | null | undefined;
    /** Called with the discount (0.10 = 10%) and the code once the server accepted it. */
    onApplied: (discount: number, code: string) => void;
    /** Called when the server refused the code from the link, so the page can show it in the code box for the customer to see or change. */
    onFailed?: (code: string) => void;
    apply?: typeof applyDiscountService;
}

/**
 * Applies the discount code from a partner's link (see utils/partnerCode.ts) once, as soon as a collage is being paid for, so the customer does not
 * have to type it. Does nothing when there is no saved code. Tried once per collage: a customer who then types a different code is not overruled.
 */
export function usePartnerDiscount({ orderType, temporaryImageId, onApplied, onFailed, apply = applyDiscountService }: Options): { status: PartnerDiscountStatus; code: string | null } {
    const [status, setStatus] = useState<PartnerDiscountStatus>("none");
    const [code, setCode] = useState<string | null>(null);
    const tried = useRef<string | null>(null);
    const latest = useRef({ onApplied, onFailed });
    latest.current = { onApplied, onFailed };
    // "Still on the page", set in its own effect so React's development double-run (mount, unmount, mount) does not throw the answer away.
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    useEffect(() => {
        if (!temporaryImageId || tried.current === temporaryImageId) return;
        const saved = savedPartnerCode();
        if (!saved) return;
        tried.current = temporaryImageId;
        setCode(saved);
        apply(saved, temporaryImageId, orderType)
            .then((discount) => {
                if (!mounted.current) return;
                setStatus("applied");
                trackEvent("partner_discount_applied", { code: saved });
                latest.current.onApplied(discount, saved);
            })
            .catch(() => {
                if (!mounted.current) return;
                setStatus("failed");
                trackEvent("partner_discount_failed", { code: saved });
                latest.current.onFailed?.(saved);
            });
    }, [temporaryImageId, orderType, apply]);

    return { status, code };
}
