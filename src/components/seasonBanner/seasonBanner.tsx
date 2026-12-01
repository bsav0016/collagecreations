import React from "react";
import { Link } from "react-router-dom";
import {
    PRINT_ORDER_BY,
    PRINT_ORDER_BY_DATE,
    VALENTINES_PRINT_ORDER_BY,
    VALENTINES_PRINT_ORDER_BY_DATE,
} from "../../pages/Customer/gifts/deadline";

export type BannerKind = "print" | "download" | null;

export interface Season {
    id: string;
    /** The last day to order a print, YYYY-MM-DD (null: no deadline set, so the season shows nothing). */
    printDate: string | null;
    /** The same day as it reads on the page: "December 15". */
    printLabel: string | null;
    /** First moment the banner may show, from the year of the print date; null: any time before the print day. */
    start: ((printYear: number) => Date) | null;
    /** Last moment it shows (the day itself), from the year of the print date. */
    end: (printYear: number) => Date;
    path: string;
    linkText: string;
    /** Before the print deadline: "<ask> Order a printed collage by <date>." */
    ask: string;
    /** After it: "<lastMinute> A download is ready as soon as you pay." */
    lastMinute: string;
}

const endOfDay = (year: number, month: number, day: number) => new Date(year, month - 1, day, 23, 59, 59, 999);

/** In the order they follow each other through the year. Each one hides itself after its own end date. */
export const SEASONS: Season[] = [
    {
        id: "christmas",
        printDate: PRINT_ORDER_BY_DATE,
        printLabel: PRINT_ORDER_BY,
        start: null,
        end: (y) => endOfDay(y, 12, 25),
        path: "/gifts/christmas",
        linkText: "See Christmas ideas",
        ask: "Christmas gift?",
        lastMinute: "Last-minute Christmas gift?",
    },
    {
        id: "valentines",
        printDate: VALENTINES_PRINT_ORDER_BY_DATE,
        printLabel: VALENTINES_PRINT_ORDER_BY,
        // The morning after Christmas Day of the year before the print date.
        start: (y) => new Date(y - 1, 11, 26, 0, 0, 0, 0),
        end: (y) => endOfDay(y, 2, 14),
        path: "/gifts/valentines",
        linkText: "See Valentine's ideas",
        ask: "Valentine's gift?",
        lastMinute: "Last-minute Valentine's gift?",
    },
];

/**
 * Which message a season shows on this day. Before its print deadline: order a print by then. After it, up to the day
 * itself (Christmas Day, February 14): a download is the only thing that still arrives in time. Otherwise (no deadline
 * set, not yet started, over, or a date that is not a date): nothing, so a stale banner can never promise something false.
 */
export function bannerKind(now: Date, season: Season): BannerKind {
    if (!season.printDate || !season.printLabel) return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(season.printDate);
    if (!match) return null;
    const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
    if (season.start && now < season.start(year)) return null;
    if (now <= endOfDay(year, month, day)) return "print";
    if (now <= season.end(year)) return "download";
    return null;
}

/** The season to show now: the first one that has something to say. */
export function activeSeason(now: Date, seasons: Season[] = SEASONS): { season: Season; kind: "print" | "download" } | null {
    for (const season of seasons) {
        const kind = bannerKind(now, season);
        if (kind) return { season, kind };
    }
    return null;
}

export function SeasonBanner({ now = new Date() }: { now?: Date }): React.ReactElement | null {
    const active = activeSeason(now);
    if (!active) return null;
    const { season, kind } = active;
    return (
        <div role="region" aria-label="Seasonal orders" className="bg-primary px-4 py-2 text-center text-sm text-primary-foreground">
            {kind === "print" ? (
                <>{season.ask} Order a printed collage by <strong>{season.printLabel}</strong>.</>
            ) : (
                <>{season.lastMinute} A download is ready as soon as you pay.</>
            )}{" "}
            <Link to={season.path} className="font-semibold underline">{season.linkText}</Link>
        </div>
    );
}
