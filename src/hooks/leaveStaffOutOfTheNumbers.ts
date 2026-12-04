import { useEffect } from "react";
import { applyAnalyticsSwitch } from "../utils/analytics";

/** A browser that opens the admin area is staff, not a customer: leave it out of the visitor numbers (also when it got there by clicking inside the site). */
export function useLeaveStaffOutOfTheNumbers(): void {
    useEffect(() => {
        applyAnalyticsSwitch("", (() => { try { return window.localStorage; } catch { return undefined; } })(), "/admin");
    }, []);
}
