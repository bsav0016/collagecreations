// What each gift page says. One file so the pages, the search listings (src/utils/seo.ts) and the tests all read the same
// list. Keep the claims to what the product really does: a collage is made of the customer's own photos and can take the
// shape of a photo (black and white), a word (colour or black and white) or a symbol; it comes as a download or a print.

export interface Occasion {
    /** The path without slashes: "gifts/christmas". */
    path: string;
    /** Short name used in links and headings: "Christmas". */
    name: string;
    /** Search title, 70 characters at most. */
    title: string;
    /** Search description, 170 characters at most. */
    description: string;
    heading: string;
    intro: string;
    ideas: { title: string; text: string }[];
    /** One paragraph of practical advice for this occasion. */
    tip: string;
}

export const OCCASIONS: Occasion[] = [
    {
        path: 'gifts/christmas',
        name: 'Christmas',
        title: 'Custom Photo Collage Christmas Gift | Collage Creations',
        description:
            'Turn hundreds of family photos into one custom collage for Christmas: a name, a word or a symbol made of your own pictures. Order a print or an instant download.',
        heading: 'A Christmas gift made of your favorite photos',
        intro:
            'Skip the gift card. Pick a word, a name or a shape, add the pictures that matter, and we arrange them into one high-resolution collage. Zoom in and every photo is still there.',
        ideas: [
            { title: 'The family name', text: 'Spell the family name or "Home" in color, built from a year of photos of everyone.' },
            { title: 'A word they will understand', text: '"Grandma", "Dad", "Us": a single word, filled with the pictures behind it.' },
            { title: 'A heart for a partner', text: 'Fill a heart with photos from your first date to this December.' },
            { title: 'A gift for the whole family', text: 'Ask everyone for a favorite photo, and give one collage that has all of them in it.' },
        ],
        tip: 'Gather the photos first. A mix of close-ups and group shots looks best, and every photo you add makes the finished collage richer.',
    },
    {
        path: 'gifts/valentines',
        name: "Valentine's Day",
        title: "Valentine's Day Photo Collage Gift, Made of Your Photos",
        description:
            "A Valentine's Day gift made of your own photos: a heart, a word like Love or Mine, or your names, built from hundreds of pictures of the two of you. Print or download.",
        heading: "A Valentine's gift made of the two of you",
        intro:
            "Skip the generic card. Pick a heart or a word, add the photos of your time together, and we arrange them into one high-resolution collage. Zoom in and every photo is still there.",
        ideas: [
            { title: 'A heart', text: 'A heart filled with photos from your first date to this February.' },
            { title: 'One word', text: 'Love, Mine, Us or a pet name: one word made of hundreds of pictures.' },
            { title: 'Your names', text: 'Both names in one picture, built from your photos together.' },
            { title: 'Photos from both of you', text: 'Each of you adds your favorite photos of the other, and the collage holds both sides.' },
        ],
        tip: 'Pick photos from across your time together, not only the best ones. The silly, ordinary pictures are the ones they will look for.',
    },
    {
        path: 'gifts/anniversary',
        name: 'Anniversary',
        title: 'Anniversary Photo Collage Gift, Made of Your Photos',
        description:
            'Make an anniversary gift from your own photos: a heart, your initials or the year you met, built from hundreds of pictures of the two of you. Print or download.',
        heading: 'An anniversary gift that holds every memory',
        intro:
            'Years of photos become one picture. Choose a shape or a word, and the photos from your life together fill it in.',
        ideas: [
            { title: 'Your initials or a date', text: 'The year you met or married, spelled out in photos of the years since.' },
            { title: 'A heart or rings', text: 'A heart or a pair of rings, made of trips, birthdays and ordinary days.' },
            { title: 'One word', text: '"Forever", "Together", or a pet name only the two of you use.' },
        ],
        tip: 'Pick photos from across the years, not only the best ones. The small, ordinary pictures are what people find themselves looking for.',
    },
    {
        path: 'gifts/wedding',
        name: 'Wedding',
        title: 'Wedding Photo Collage Gift and Guest Book Art',
        description:
            'A wedding photo collage made of your own pictures: the couple\'s names or a heart filled with photos from the day, the family and the years before. Print or download.',
        heading: 'A wedding collage made from the people who were there',
        intro:
            'Make the couple\'s names, a date, rings or a heart out of photos of the day, the family and the story before it, as a gift or as art for your own wall.',
        ideas: [
            { title: 'The couple\'s names', text: 'Both names in one picture, built from engagement and wedding photos.' },
            { title: 'A guest photo wall', text: 'Collect pictures from guests and turn them into one keepsake.' },
            { title: 'A gift from the family', text: 'Parents and siblings add their photos of the couple growing up.' },
        ],
        tip: 'Ask guests to send their photos from the day. Phone pictures work well, and the more you have the better the finished collage looks.',
    },
    {
        path: 'gifts/graduation',
        name: 'Graduation',
        title: 'Graduation Gift: A Collage Made of Their Photos',
        description:
            'A graduation gift made of photos from every school year: the graduate\'s name, the school initials or the class year, built from their own pictures. Print or download.',
        heading: 'A graduation gift that shows how far they have come',
        intro:
            'Photos from kindergarten to cap and gown, arranged into one picture: their name, the class year or the school\'s initials.',
        ideas: [
            { title: 'Their name', text: 'The graduate\'s name, filled with photos from every school year.' },
            { title: 'The class year', text: 'The year they graduate, in photos of friends, teams and trips.' },
            { title: 'A word', text: '"Proud", "Onward", or the school mascot\'s name.' },
        ],
        tip: 'Ask relatives to share their old photos. Photos from the early years are the ones that surprise the graduate.',
    },
    {
        path: 'gifts/memorial',
        name: 'In memory',
        title: 'Memorial Photo Collage: Remember a Loved One in Photos',
        description:
            'A memorial photo collage made from pictures of someone you love: their name or a symbol filled with the moments you shared. A keepsake as a print or a download.',
        heading: 'Remember someone you love in their own photos',
        intro:
            'A name or a symbol made of the pictures of a life, as a keepsake for the family. It works for a pet too.',
        ideas: [
            { title: 'Their name', text: 'Their name, spelled out in photos from across their life.' },
            { title: 'A symbol', text: 'A heart or a flower, or a paw print for a pet, filled with the moments they shared.' },
            { title: 'A shared keepsake', text: 'Family members each contribute pictures, and one collage goes to everyone.' },
        ],
        tip: 'Take your time choosing the photos. If there is a deadline such as a service, order a download so you have it straight away.',
    },
];

export const occasionByPath = (path: string): Occasion | undefined => OCCASIONS.find((occasion) => occasion.path === path);

/** The page that lists all of them. */
export const GIFTS_HUB = {
    path: 'gifts',
    title: 'Photo Collage Gift Ideas for Every Occasion | Collage Creations',
    description:
        "Gift ideas made from your own photos: Christmas, Valentine's Day, anniversaries, weddings and graduations. Turn hundreds of pictures into one collage of a word or symbol.",
};
