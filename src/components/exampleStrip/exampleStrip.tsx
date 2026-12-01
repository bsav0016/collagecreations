import { Link } from "react-router-dom";
import beMine from "../../assets/examples/be-mine.webp";
import forever from "../../assets/examples/forever.webp";
import gift from "../../assets/examples/gift.webp";
import heart from "../../assets/examples/heart.webp";
import heartRed from "../../assets/examples/heart-red.webp";
import joy from "../../assets/examples/joy.webp";
import love from "../../assets/examples/love.webp";
import merryChristmas from "../../assets/examples/merry-christmas.webp";
import proud from "../../assets/examples/proud.webp";
import us from "../../assets/examples/us.webp";

// Example collages made with the real engine from sample photos. `alt` says what the picture shows.
export const EXAMPLES: { src: string; alt: string; width: number }[] = [
  { src: merryChristmas, alt: "Merry Christmas spelled out in hundreds of small photos", width: 630 },
  { src: heartRed, alt: "A heart made of hundreds of small photos", width: 420 },
  { src: beMine, alt: "Be Mine spelled out in hundreds of small photos", width: 630 },
  { src: joy, alt: "The word Joy made of hundreds of small photos", width: 420 },
  { src: proud, alt: "The word Proud made of hundreds of small photos", width: 630 },
  { src: us, alt: "The word Us made of hundreds of small photos", width: 420 },
  { src: heart, alt: "A dark heart made of hundreds of small photos", width: 420 },
  { src: forever, alt: "The word Forever made of hundreds of small photos", width: 630 },
  { src: gift, alt: "The word Gift made of hundreds of small photos", width: 420 },
  { src: love, alt: "The word Love made of hundreds of small photos", width: 420 },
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

function Row({ hidden }: { hidden?: boolean }) {
  return (
    <ul className="flex shrink-0" aria-hidden={hidden || undefined}>
      {EXAMPLES.map((example) => (
        <li key={example.src} className="shrink-0 pr-4">
          <img
            src={example.src}
            alt={hidden ? "" : example.alt}
            width={example.width}
            height={420}
            loading="lazy"
            decoding="async"
            className="h-44 w-auto rounded-md border border-border md:h-56"
          />
        </li>
      ))}
    </ul>
  );
}

export function ExampleStrip() {
  return (
    <section className="px-0 py-12 text-center" aria-label="Example collages">
      <style>{CSS}</style>
      <h2 className="px-4 text-2xl font-bold text-foreground">Every picture is made of hundreds of photos</h2>
      <p className="mx-auto mb-6 mt-1 max-w-xl px-4 text-muted-foreground">
        These examples use sample photos. Yours will be made of your own.{" "}
        <Link to="/examples" className="underline">See them larger</Link>.
      </p>
      <div className="example-strip" tabIndex={0}>
        <div className="example-strip-track">
          <Row />
          <Row hidden />
        </div>
      </div>
    </section>
  );
}
