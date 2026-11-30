import React from "react";
import { Link } from "react-router-dom";
import { PRINT_ORDER_BY, PRINT_ORDER_BY_DATE } from "../../pages/Customer/gifts/deadline";

/** Last day the banner shows (Christmas Day itself). */
export const BANNER_UNTIL_MONTH_DAY = { month: 12, day: 25 };

export type BannerKind = "print" | "download" | null;

/**
 * Which Christmas message to show on this day. Before the print deadline: order a print by then. After it, up to
 * Christmas: a download is the only thing that still arrives in time. Otherwise (no deadline set, the season over, or
 * the date in the file is from another year): nothing, so a stale banner can never promise something false.
 */
export function bannerKind(now: Date, lastPrintDay: string | null = PRINT_ORDER_BY_DATE): BannerKind {
    if (!lastPrintDay) return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(lastPrintDay);
    if (!match) return null;
    const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const endOfPrintDay = new Date(year, month - 1, day, 23, 59, 59, 999);
    const christmas = new Date(year, BANNER_UNTIL_MONTH_DAY.month - 1, BANNER_UNTIL_MONTH_DAY.day, 23, 59, 59, 999);
    if (now <= endOfPrintDay) return "print";
    if (now <= christmas) return "download";
    return null;
}

export function ChristmasBanner({ now = new Date() }: { now?: Date }): React.ReactElement | null {
    const kind = bannerKind(now);
    if (!kind) return null;
    return (
        <div role="region" aria-label="Christmas orders" className="bg-primary px-4 py-2 text-center text-sm text-primary-foreground">
            {kind === "print" ? (
                <>Christmas gift? Order a printed collage by <strong>{PRINT_ORDER_BY}</strong>.</>
            ) : (
                <>Last-minute Christmas gift? A download is ready as soon as you pay.</>
            )}{" "}
            <Link to="/gifts/christmas" className="font-semibold underline">See Christmas ideas</Link>
        </div>
    );
}
