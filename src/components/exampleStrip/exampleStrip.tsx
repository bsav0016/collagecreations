import { Link } from "react-router-dom";
import { EXAMPLE_PRESETS, useStartFromPreset, type PresetKey } from "../../pages/Customer/collageCreationPage/presets";
import beMine from "../../assets/examples/be-mine.webp";
import buddy from "../../assets/examples/buddy.webp";
import forever from "../../assets/examples/forever.webp";
import gift from "../../assets/examples/gift.webp";
import heart from "../../assets/examples/heart.webp";
import heartRed from "../../assets/examples/heart-red.webp";
import joy from "../../assets/examples/joy.webp";
import love from "../../assets/examples/love.webp";
import merryChristmas from "../../assets/examples/merry-christmas.webp";
import paw from "../../assets/examples/paw.webp";
import proud from "../../assets/examples/proud.webp";
import us from "../../assets/examples/us.webp";
import whiskers from "../../assets/examples/whiskers.webp";

// Example collages made with the real engine from sample photos. `alt` says what the picture shows.
export const EXAMPLES: { key: PresetKey; src: string; alt: string; width: number }[] = [
  { key: "merry-christmas", src: merryChristmas, alt: "Merry Christmas spelled out in hundreds of small photos", width: 630 },
  { key: "heart-red", src: heartRed, alt: "A heart made of hundreds of small photos", width: 420 },
  { key: "be-mine", src: beMine, alt: "Be Mine spelled out in hundreds of small photos", width: 630 },
  { key: "joy", src: joy, alt: "The word Joy made of hundreds of small photos", width: 420 },
  { key: "proud", src: proud, alt: "The word Proud made of hundreds of small photos", width: 630 },
  { key: "us", src: us, alt: "The word Us made of hundreds of small photos", width: 420 },
  { key: "heart", src: heart, alt: "A dark heart made of hundreds of small photos", width: 420 },
  { key: "forever", src: forever, alt: "The word Forever made of hundreds of small photos", width: 630 },
  { key: "gift", src: gift, alt: "The word Gift made of hundreds of small photos", width: 420 },
  { key: "buddy", src: buddy, alt: "The name Buddy made of hundreds of small photos of dogs and cats", width: 630 },
  { key: "paw", src: paw, alt: "A paw print made of hundreds of small photos", width: 420 },
  { key: "whiskers", src: whiskers, alt: "The name Whiskers made of hundreds of small photos of cats and dogs", width: 630 },
  { key: "love", src: love, alt: "The word Love made of hundreds of small photos", width: 420 },
];

// The row is shown twice and slid left by half its width, so the loop has no jump.
// It stops on hover or keyboard focus, and for people who ask their system for less motion it does not move at all
// (the row can then be scrolled by hand).
const CSS = `
.example-strip { overflow: hidden; }
.example-strip-track { display: flex; width: max-content; animation: example-strip-roll 70s linear infinite; }
.example-strip:hover .example-strip-track, .example-strip:focus-within .example-strip-track { animation-play-state: paused; }
@keyframes example-strip-roll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
@media (prefers-reduced-motion: reduce) {
  .example-strip { overflow-x: auto; }
  .example-strip-track { animation: none; }
}
`;

function Row({ hidden, start }: { hidden?: boolean; start: (key: PresetKey) => void }) {
  return (
    <ul className="flex shrink-0" aria-hidden={hidden || undefined}>
      {EXAMPLES.map((example) => (
        <li key={example.src} className="shrink-0 pr-4">
          {/* Tapping an example starts the builder with its word or heart already chosen. */}
          <button
            type="button"
            onClick={() => start(example.key)}
            tabIndex={hidden ? -1 : undefined}
            aria-label={hidden ? undefined : `Make a collage like this: ${example.alt}`}
            className="block rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <img
              src={example.src}
              alt={hidden ? "" : example.alt}
              width={example.width}
              height={420}
              loading="lazy"
              decoding="async"
              className="h-44 w-auto cursor-pointer rounded-md border border-border transition-transform hover:scale-[1.02] md:h-56"
            />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function ExampleStrip() {
  const startFromPreset = useStartFromPreset();
  const start = (key: PresetKey) => void startFromPreset(EXAMPLE_PRESETS[key]);
  return (
    <section className="px-0 py-12 text-center" aria-label="Example collages">
      <style>{CSS}</style>
      <h2 className="px-4 text-2xl font-bold text-foreground">Every picture is made of hundreds of photos</h2>
      <p className="mx-auto mb-6 mt-1 max-w-xl px-4 text-muted-foreground">
        Tap one to start a collage like it with your own photos.{" "}
        <Link to="/examples" className="underline">See them larger</Link>.
      </p>
      <div className="example-strip">
        <div className="example-strip-track">
          <Row start={start} />
          <Row hidden start={start} />
        </div>
      </div>
    </section>
  );
}
