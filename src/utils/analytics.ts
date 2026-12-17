// Privacy-friendly visitor counting. Off unless a provider and site id are set at build time, and only in production builds,
// so local runs and tests never report. Both supported providers are cookieless and keep no personal profile; they count
// page views (the single-page app's route changes included) and read utm_source / utm_medium / utm_campaign from the address.

export type AnalyticsProvider = 'umami' | 'plausible';

export interface AnalyticsConfig {
    provider?: string;
    siteId?: string;
    /** Optional override of the script address, for a self-hosted instance. */
    src?: string;
}

export interface AnalyticsScript {
    src: string;
    attributes: Record<string, string>;
}

const DEFAULT_SRC: Record<AnalyticsProvider, string> = {
    umami: 'https://cloud.umami.is/script.js',
    plausible: 'https://plausible.io/js/script.js',
};

const SITE_ID_ATTRIBUTE: Record<AnalyticsProvider, string> = {
    umami: 'data-website-id',
    plausible: 'data-domain',
};

/** The script tag to add, or null when analytics is not (fully) configured. */
export function analyticsScript(config: AnalyticsConfig): AnalyticsScript | null {
    const provider = config.provider?.trim().toLowerCase();
    const siteId = config.siteId?.trim();
    if (!siteId || (provider !== 'umami' && provider !== 'plausible')) return null;
    const src = config.src?.trim() || DEFAULT_SRC[provider];
    if (!/^https:\/\//.test(src)) return null;
    const attributes: Record<string, string> = { [SITE_ID_ATTRIBUTE[provider]]: siteId };
    // Skip visitors whose browser says Do Not Track.
    if (provider === 'umami') attributes['data-do-not-track'] = 'true';
    return { src, attributes };
}

/** The admin area of the site. */
export const STAFF_PATH = /^\/admin(\/|$)/;

/**
 * Lets the owner leave their own visits out of the numbers: open the site once with ?analytics=off in a browser and that browser
 * stops being counted (this sets Umami's own opt-out flag, which the script checks); ?analytics=on turns counting back on.
 * Returns what it did, or null when the address has no such switch. Storage can be blocked, so this never throws.
 */
export function applyAnalyticsSwitch(search: string, storage?: Pick<Storage, 'setItem' | 'removeItem'>, pathname = ''): 'off' | 'on' | null {
    const asked = new URLSearchParams(search).get('analytics');
    // Opening any admin page leaves that browser out of the numbers too: only the owner and staff ever open those, never a customer.
    // An explicit ?analytics=on or =off in the address still wins over that.
    const value = asked === 'on' || asked === 'off' ? asked : STAFF_PATH.test(pathname) ? 'off' : null;
    if (!value) return null;
    try {
        if (value === 'off') storage?.setItem('umami.disabled', '1');
        else storage?.removeItem('umami.disabled');
    } catch {
        // private mode or blocked storage: nothing to do
    }
    return value;
}

/** Adds the script to the page once. Returns whether it did. */
export function installAnalytics(config: AnalyticsConfig, doc: Document = document): boolean {
    const script = analyticsScript(config);
    if (!script || doc.querySelector('script[data-analytics]')) return false;
    const element = doc.createElement('script');
    element.defer = true;
    element.src = script.src;
    element.setAttribute('data-analytics', '');
    for (const [name, value] of Object.entries(script.attributes)) element.setAttribute(name, value);
    doc.head.appendChild(element);
    return true;
}

/** The few funnel steps we count. Only these names are ever sent; no personal details go with them. */
export type AnalyticsEvent =
    | 'collage_build_started'
    | 'collage_build_done'
    | 'collage_build_failed'
    | 'payment_started'
    | 'payment_done'
    | 'payment_failed'
    | 'share_image'
    | 'share_link'
    | 'signin_wall_shown'
    | 'signin_started'
    | 'signin_done'
    | 'sample_started'
    | 'sample_done'
    | 'sample_failed'
    | 'sample_limited'
    | 'collection_started'
    | 'collection_photos_added'
    | 'collection_sent_to_builder'
    | 'wall_turned_on'
    | 'wall_opened'
    | 'collection_night_ended'
    | 'partner_link_visit'
    | 'partner_discount_applied'
    | 'partner_discount_failed';

type EventWindow = {
    umami?: { track?: (name: string, data?: Record<string, string | number | boolean>) => void };
    plausible?: (name: string, options?: { props?: Record<string, string | number | boolean> }) => void;
};

/** Counts one funnel step. Does nothing when analytics is not installed (local runs, tests, ad blockers) and never throws. */
export function trackEvent(name: AnalyticsEvent, data?: Record<string, string | number | boolean>, win: EventWindow = window as unknown as EventWindow): void {
    try {
        win.umami?.track?.(name, data);
        win.plausible?.(name, data ? { props: data } : undefined);
    } catch {
        // counting must never break the site
    }
}
