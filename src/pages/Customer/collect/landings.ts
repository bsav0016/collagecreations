// What the group-collage landing pages say (one file so the pages, the search listings in src/utils/seo.ts and the tests read the same list).
// Keep to what the feature really does: guests add photos from a phone with no account; only the organizer sees them; the organizer turns
// them into one collage (a word, name, heart or photo made of them) and can print a QR card; a collection is kept 30 days after its last photo and never more than 60 days in all.

import type { CollectionTemplate } from "../../../services/collectionService";
import type { ExampleName } from "../gifts/occasions";

export interface CollectLanding {
    /** The path without slashes: "collect/wedding-guest-photos". */
    path: string;
    /** Which kind of collection the button starts (a template of /collect). */
    kind: CollectionTemplate;
    /** Search title, 70 characters at most. */
    title: string;
    /** Search description, 170 characters at most. */
    description: string;
    example: ExampleName;
    heading: string;
    intro: string;
    button: string;
    ideas: { title: string; text: string }[];
    steps: string[];
    tip: string;
}

export const COLLECT_LANDINGS: CollectLanding[] = [
    {
        path: "collect/wedding-guest-photos",
        kind: "wedding",
        title: "Wedding Guest Photo Collage: Guests Add Photos | Collage Creations",
        description:
            "Put a QR code on every table and let wedding guests add their photos from their phones. You turn them all into one custom collage. No app, no account.",
        example: "forever",
        heading: "Let every wedding guest add photos to your collage",
        intro:
            "Guests are taking the best pictures of your day. Start a collection, print a QR card for each table, and everyone adds their photos from their own phone. Afterward, you turn all of them into one collage.",
        button: "Start a wedding collection",
        ideas: [
            { title: "A QR card on every table", text: "Print the card from your collection page. Guests point their camera at it and add photos in a minute." },
            { title: "Photos from before the wedding too", text: "Share the link with family and friends ahead of time for engagement photos, old pictures and the story of the two of you." },
            { title: "One word or your names", text: "Forever, Mr and Mrs, or your names, filled with photos from the people who were there." },
            { title: "A thank-you gift", text: "Make the collage for your parents or the wedding party, built from photos from their own friends and family." },
        ],
        steps: [
            "Start a collection and name it. It takes a minute.",
            "Print the QR card, or send the link. Guests add photos from their phone, with no app and no account.",
            "You look through the photos, remove any you do not want, and choose a word, name or heart to fill with them.",
        ],
        tip: "Ask for photos, not only posed shots: the candid ones from the dance floor are the ones people love in a collage. Only you can see the photos guests add, unless you choose to show them on a screen.",
    },
    {
        path: "collect/wedding-photo-wall",
        kind: "wedding",
        title: "Wedding Photo Wall: Guest Photos Live on a Screen | Collage Creations",
        description:
            "Guests scan a QR code and their photos appear on the reception screen as they take them. Free, no app. Afterward, turn them all into one custom collage.",
        example: "forever",
        heading: "A live photo wall for your wedding reception",
        intro:
            "Put a screen at the reception and watch your guests' photos show up on it, one by one, with each guest's name. Guests add photos from their own phones by scanning a code. After the night, the same photos become one collage you can keep.",
        button: "Start a wedding photo wall",
        ideas: [
            { title: "Photos on the screen as they are taken", text: "Open the wall page on a TV, projector or laptop. New photos jump to the front, then it cycles through the older ones." },
            { title: "You approve first", text: "New photos wait for you by default, so nothing surprising goes on a big screen. You can approve, hide or remove any photo from your phone." },
            { title: "A code on every table", text: "Print the table card. Guests point their camera at it and add photos in a minute, with no app and no account." },
            { title: "Then keep them", text: "At the end of the night, download every photo, or turn them into one collage as a word, your names or a heart. We keep your wedding collection for 12 months." },
        ],
        steps: [
            "Start a wedding collection with your names and the date. Turn on the live photo wall and open its link on the screen.",
            "Print the table card. Guests scan the code and add photos from their phones. You approve them as they come.",
            "When the night is over, download the photos or turn them into a collage.",
        ],
        tip: "Open the wall on the screen before the event and send a test photo from your collection page, so you know it works on the venue's internet and screen.",
    },
    {
        path: "collect/group-gift-collage",
        kind: "gift",
        title: "Group Gift Collage: Everyone Adds a Photo | Collage Creations",
        description:
            "Make one surprise gift from everybody: friends and family each add a photo from their phone, and you turn them into one collage for a birthday, retirement or thank-you.",
        example: "gift",
        heading: "A surprise gift with a photo from everyone",
        intro:
            "Skip the group card that one person signs for everybody. Start a collection, send the link to everyone who should be in the gift, and each person adds a photo. You turn them all into one collage.",
        button: "Start a group gift",
        ideas: [
            { title: "A milestone birthday", text: "Everybody adds a photo with them or a favorite memory, and the collage says their name or a heart." },
            { title: "A retirement send-off", text: "Coworkers, past and present, each add a photo, and you give one collage of everyone who worked beside them." },
            { title: "A thank-you for a teacher or coach", text: "Every student or player adds a photo, and the whole class or team ends up in one picture." },
            { title: "An anniversary from the whole family", text: "Children, grandchildren and friends each add their favorite photo of the couple." },
        ],
        steps: [
            "Start a collection, add a note for the people adding photos, and send the link. You choose a closing day.",
            "Everyone adds a photo from their phone. Nobody else sees them, and the person you are giving it to never has to know.",
            "You look through the photos and turn them into one collage as a word, a name or a heart.",
        ],
        tip: "Send the link a few weeks early and set a closing day, so there is time to make and print the collage before the date.",
    },
];
