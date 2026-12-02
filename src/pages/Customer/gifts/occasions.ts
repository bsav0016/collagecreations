// What each gift page says. One file so the pages, the search listings (src/utils/seo.ts) and the tests all read the same
// list. Keep the claims to what the product really does: a collage is made of the customer's own photos and can take the
// shape of a photo (black and white), a word (colour or black and white) or a symbol; it comes as a download or a print.

/** Which example picture a page shows (src/assets/examples/<name>.webp, chosen in giftPage.tsx; kept as a name so this file never imports an image). */
export type ExampleName = 'merry-christmas' | 'heart-red' | 'heart' | 'forever' | 'proud' | 'love' | 'gift' | 'joy' | 'us' | 'buddy' | 'whiskers' | 'paw';

export interface Occasion {
    /** The path without slashes: "gifts/christmas". */
    path: string;
    /** Short name used in links and headings: "Christmas". */
    name: string;
    /** Search title, 70 characters at most. */
    title: string;
    /** Search description, 170 characters at most. */
    description: string;
    example: ExampleName;
    heading: string;
    intro: string;
    ideas: { title: string; text: string }[];
    /** One paragraph of practical advice for this occasion. */
    tip: string;
}

export const OCCASIONS: Occasion[] = [
    {
        path: 'gifts/christmas',
        example: 'merry-christmas',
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
        example: 'heart-red',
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
        example: 'forever',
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
        example: 'heart',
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
        example: 'proud',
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
        example: 'heart',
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
    {
        path: 'gifts/for-grandma',
        example: 'love',
        name: 'For Grandma',
        title: 'Photo Collage Gift for Grandma, Made of Family Photos',
        description:
            'A gift for grandma made of the family photos she loves: Grandma, Nana or a heart built from hundreds of pictures of the grandchildren. Print or instant download.',
        heading: 'A gift for Grandma, made of everyone she loves',
        intro:
            'Grandmothers keep every school picture and holiday snapshot. Turn the whole family into one collage she can hang where she sees it every day.',
        ideas: [
            { title: 'Her name', text: 'Grandma, Nana, Oma or Mimi, spelled out in photos of every grandchild.' },
            { title: 'A heart of grandchildren', text: 'Each cousin sends a few favorite pictures, and they fill one heart together.' },
            { title: 'Four generations', text: 'Old family photos and new ones side by side, in one picture.' },
            { title: 'A flower', text: 'A flower made of photos from the garden, the kitchen table and the holidays.' },
        ],
        tip: 'Ask the cousins and aunts for photos, and look for old prints to scan. A mix of old and new is what she will study the longest.',
    },
    {
        path: 'gifts/for-grandpa',
        example: 'proud',
        name: 'For Grandpa',
        title: 'Photo Collage Gift for Grandpa, Made of Family Photos',
        description:
            'A photo gift for grandpa: Grandpa, Papa or Pop-Pop spelled out in hundreds of pictures of the grandkids, the fishing trips and the family. Print or download.',
        heading: 'A gift for Grandpa that is more than another sweater',
        intro:
            'Grandpa has everything he needs. What he does not have is a picture made of every grandchild. Pick his name and fill it with the family.',
        ideas: [
            { title: 'His name', text: 'Grandpa, Papa, Pop or Granddad, made of photos of the grandchildren with him.' },
            { title: 'A word he says', text: 'A phrase or nickname the kids use for him, built from family photos.' },
            { title: 'His years', text: 'The year he was born or retired, filled with photos from every decade.' },
        ],
        tip: 'Pick photos that include him, then add the ones he took or loves. Prints on the wall suit a grandpa who does not use his phone for pictures.',
    },
    {
        path: 'gifts/for-mom',
        example: 'love',
        name: 'For Mom',
        title: 'Photo Collage Gift for Mom, Made of Your Photos',
        description:
            'A gift for mom made of your own photos: Mom or Mama built from hundreds of pictures of the kids, trips and ordinary days. Order a print or an instant download.',
        heading: 'A gift for Mom that is made of her own life',
        intro:
            'She has seen every one of these moments. Put them together as one picture: her name, a word or a heart, made of the photos of the family she raised.',
        ideas: [
            { title: 'Mom, in photos', text: 'The word Mom or Mama, filled with pictures from every year you have had her.' },
            { title: 'A gift from all the kids', text: 'Each sibling adds favorite photos, and one collage goes to her.' },
            { title: 'A heart', text: 'A heart made of birthdays, holidays and the plain days between them.' },
            { title: 'A flower', text: 'A flower of photos for a mom who loves her garden.' },
        ],
        tip: 'Look for photos she is in, not just photos she took. Moms are often behind the camera, and those pictures are the ones that mean the most.',
    },
    {
        path: 'gifts/for-dad',
        example: 'proud',
        name: 'For Dad',
        title: 'Photo Collage Gift for Dad, Made of Your Photos',
        description:
            'A gift for dad made of your own photos: Dad, Papa or a word he uses, built from hundreds of pictures of the family. Order a print or an instant download.',
        heading: 'A gift for the dad who says he does not want anything',
        intro:
            'Skip the tie. Choose his name or a word that fits him, and fill it with photos of the family, the trips and the projects he has been part of.',
        ideas: [
            { title: 'Dad, in photos', text: 'The word Dad, Papa or Pops, built from pictures of the kids growing up.' },
            { title: 'His nickname', text: 'The nickname only the family uses, made of the pictures behind it.' },
            { title: 'A hobby', text: 'A word like Fishing, Golf or Garage, filled with photos of him doing it.' },
        ],
        tip: 'Include the candid shots: him asleep on the couch, him at the grill. They are usually the pictures he laughs at first.',
    },
    {
        path: 'gifts/for-best-friend',
        example: 'us',
        name: 'For a best friend',
        title: 'Photo Collage Gift for a Best Friend, Made of Photos',
        description:
            'A gift for your best friend made of the photos you share: a word, your names or a heart built from hundreds of pictures from every adventure. Print or download.',
        heading: 'A gift for the friend who is in all of your photos',
        intro:
            'Years of group photos, road trips and bad haircuts, turned into one picture. Pick a word or a name and fill it with the history.',
        ideas: [
            { title: 'Your names', text: 'Both names, made of photos of the two of you.' },
            { title: 'An inside joke', text: 'The word only you two understand, built from the pictures behind it.' },
            { title: 'A group gift', text: 'Everyone in the friend group adds photos, and one collage goes to the friend who is moving or getting married.' },
        ],
        tip: 'Go back as far as your photos go. The embarrassing early ones are the ones that make a friend laugh.',
    },
    {
        path: 'gifts/retirement',
        example: 'forever',
        name: 'Retirement',
        title: 'Retirement Gift: A Collage Made of Photos From Their Career',
        description:
            'A retirement gift made of photos from a whole career: their name or the word Retired, built from hundreds of pictures of the people they worked with.',
        heading: 'A retirement gift made of the people they worked with',
        intro:
            'Years of colleagues, events and milestones become one picture they can keep. Everyone on the team adds a photo, and the finished collage is the card everyone signs.',
        ideas: [
            { title: 'Their name', text: 'Their name, made of photos of the team through the years.' },
            { title: 'The word Retired', text: 'One word, filled with colleagues, events and the first day on the job.' },
            { title: 'A team gift', text: 'Everyone sends a photo, and one collage goes to the person leaving.' },
            { title: 'Family and work together', text: 'Photos from the office next to photos from home, in one picture.' },
        ],
        tip: 'Start collecting photos weeks ahead. Ask the team to send one picture each, and a download is ready the moment you pay if the party is close.',
    },
    {
        path: 'gifts/new-baby',
        example: 'joy',
        name: 'New baby',
        title: 'New Baby Gift: A Name Collage Made of Photos',
        description:
            'A new baby gift made of photos: the baby\'s name, a heart or a word, built from hundreds of pictures of the parents, the family and the first months. Print or download.',
        heading: 'A new baby gift made of the family that is waiting for them',
        intro:
            'Spell the baby\'s name in pictures of the people who love them, or build a nursery picture from the first weeks. Everyone adds a photo and the collage grows.',
        ideas: [
            { title: 'The baby\'s name', text: 'The name, made of photos of the parents, grandparents and the pregnancy.' },
            { title: 'A heart for the nursery', text: 'A heart of the first weeks, ready for the wall.' },
            { title: 'A gift from the family', text: 'Each relative sends a photo of themselves, so the baby can see who is who.' },
        ],
        tip: 'Ask for photos before the baby arrives, then add the first pictures after. A download makes it easy to print once you have all of them.',
    },
    {
        path: 'gifts/pets',
        example: 'buddy',
        name: 'Pets',
        title: 'Photo Collage Gift for Pet Lovers, Made of Pet Photos',
        description:
            'A collage of your dog or cat: their name, a paw print or a heart built from hundreds of your pet photos. A gift for pet lovers, as a print or an instant download.',
        heading: 'A gift for people who love their pets',
        intro:
            'Your phone is full of them: the zoomies, the sleeping in strange places, the first day home. Turn those pictures into one collage of their name or a paw print.',
        ideas: [
            { title: 'Their name', text: 'Buddy, Whiskers, Luna or Max, spelled out in hundreds of photos of them.' },
            { title: 'A paw print', text: 'A paw print filled with every walk, nap and birthday treat.' },
            { title: 'A heart for the whole pack', text: 'Dogs, cats and the people who feed them, in one heart.' },
            { title: 'A gift for a pet owner', text: 'Ask friends and family for their favorite photos of the pet and give one collage with all of them.' },
        ],
        tip: 'Scroll back through your phone for the silly ones. A mix of close-ups and wide shots makes the finished collage richer, and every extra photo helps.',
    },
    {
        path: 'gifts/pet-memorial',
        example: 'heart',
        name: 'Pet memorial',
        title: 'Pet Memorial Photo Collage: A Paw Print of Their Photos',
        description:
            'Remember a pet with a collage of their photos: their name or a paw print built from hundreds of pictures from every year they were with you. Print or download.',
        heading: 'Remember a pet with every picture you took',
        intro:
            'You have hundreds of photos of them, and every one is a good day. Turn them into a paw print or their name, as a keepsake for the whole family.',
        ideas: [
            { title: 'A paw print', text: 'A paw print filled with photos from puppy or kitten days to the last walk.' },
            { title: 'Their name', text: 'The name you called across the yard, made of all the places they went.' },
            { title: 'A family keepsake', text: 'Everyone who loved them adds their photos, and a collage goes to each home.' },
        ],
        tip: 'Go through old phones and cloud backups. The photos taken years ago are the ones people forget they have.',
    },
    {
        path: 'gifts/teacher',
        example: 'gift',
        name: 'Teacher',
        title: 'Teacher Gift: A Collage Made of the Whole Class',
        description:
            'A teacher gift made of photos of the whole class: Thank you, their name or a heart built from pictures from the school year. A keepsake as a print or download.',
        heading: 'A teacher gift made of the class that loved them',
        intro:
            'A card gets thrown out. A picture of the whole class, spelling their name or "Thank you", goes on the wall. Parents each send a photo and the collage does the rest.',
        ideas: [
            { title: 'Thank you', text: 'Two words, made of photos of every child in the class.' },
            { title: 'Their name', text: 'The teacher\'s name, made of class pictures from across the year.' },
            { title: 'A class gift', text: 'The room parent collects one photo from each family, and the class gives one gift.' },
        ],
        tip: 'Ask for photos through the class group chat. A download is ready the moment you pay, which helps with an end-of-year deadline.',
    },
    {
        path: 'gifts/birthday',
        example: 'joy',
        name: 'Birthday',
        title: 'Birthday Photo Collage Gift, Made of Their Photos',
        description:
            'A birthday gift made of your own photos: their name or age, or a heart, built from hundreds of pictures from every year. Order a print or an instant download.',
        heading: 'A birthday gift made of every year so far',
        intro:
            'Fill a name, a number or a word with pictures from the years you have known them. It works for a milestone birthday or an ordinary one.',
        ideas: [
            { title: 'Their age', text: 'The number they are turning, filled with photos from each of those years.' },
            { title: 'Their name', text: 'Their name, made of the people and places in their life.' },
            { title: 'A surprise from friends', text: 'Everyone at the party adds a photo, and one collage goes to the birthday person.' },
        ],
        tip: 'A download is ready as soon as you pay, so you can order the day before and still hand them something that is clearly made for them.',
    },
];

export const occasionByPath = (path: string): Occasion | undefined => OCCASIONS.find((occasion) => occasion.path === path);

/** The page that lists all of them. */
export const GIFTS_HUB = {
    path: 'gifts',
    title: 'Photo Collage Gift Ideas for Every Occasion | Collage Creations',
    description:
        "Gift ideas made from your own photos for holidays, family, friends, weddings, babies and more. Turn hundreds of pictures into one collage of a word or symbol.",
};
