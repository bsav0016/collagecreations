import NavBar from "../../../layout/navBars/navBar";
import { SeasonBanner } from "../../../components/seasonBanner/seasonBanner";
import { ExampleStrip } from "../../../components/exampleStrip/exampleStrip";
import Footer from "../../../layout/footer/footer";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { CollageCreationType } from "../collageCreationPage/enums/collageCreationType";
import { CollageCreationStep } from "../collageCreationPage/enums/collageCreationStep";
import { CollageTypeCard } from "../../../components/collageTypeCard/collageTypeCard";
import { COLLAGE_TYPE_OPTIONS } from "../collageCreationPage/steps/selectTypeStep/selectTypeStep";
import { ZoomableImage } from "../../../components/zoomableImage/zoomableImage";
import GeneralButton from "../../../components/generalButton/generalButton";
import { IS_DESKTOP } from "../../../utils/constants/constants";
import { cn } from "../../../lib/utils";

interface CollageOption {
  title: string;
  heroLabel: string;
  description: string;
  type: CollageCreationType;
  image: string;
  imageSmall: string;
  considerations: string[];
}

function Home() {
  const [logoClicked, setLogoClicked] = useState<number>(0);
  // Which example the hero image shows; defaults to Text since seeing "Family" resolve
  // into tiny photos on zoom is the clearest one-glance demo of what the product does.
  const [heroType, setHeroType] = useState<CollageCreationType>(CollageCreationType.Text);
  const navigate = useNavigate();

  // The same words as step 1 of the builder, so a visitor sees one set of choices, in the same order (Words first).
  const HERO_LABELS: Record<CollageCreationType, string> = {
    [CollageCreationType.Text]: "Words",
    [CollageCreationType.Symbol]: "Symbols",
    [CollageCreationType.Image]: "Photos",
  };
  const collageOptions: CollageOption[] = COLLAGE_TYPE_OPTIONS.map((option) => ({
    title: option.title,
    heroLabel: HERO_LABELS[option.type],
    description: option.summary,
    type: option.type,
    image: option.image,
    imageSmall: option.imageSmall,
    considerations: option.details,
  }));

  const heroOption = collageOptions.find((option) => option.type === heroType) ?? collageOptions[0];

  const updateClicked = () => {
    if (logoClicked >= 4) {
      navigate("/admin/login");
    }
    setLogoClicked((prev) => prev + 1);
  };

  const startCreating = () => {
    navigate(`/collage/${CollageCreationStep.SelectTypeStep}`);
  };

  return (
    <>
      <Helmet>
        <title>
          Collage Creations - Create Stunning Photo Collages | Collage Creations
        </title>
        <meta
          name="description"
          content="Create stunning photo collages using hundreds of your own pictures. Turn images, words, or symbols into high-resolution collages. Order custom prints today."
        />
        <meta
          name="keywords"
          content="photo mosaic, mosaic maker, photo collage, custom prints, mosaic art, photo wall art, image collage, text collage, symbol collage"
        />
        <meta
          property="og:title"
          content="Collage Creations - Create Stunning Photo Collages"
        />
        <meta
          property="og:description"
          content="Create stunning photo collages using hundreds of your own pictures. Turn images, words, or symbols into high-resolution mosaics."
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://collagecreations.org/" />
        <meta
          property="og:image"
          content="https://collagecreations.org/collage-preview.jpg"
        />
        <meta name="twitter:card" content="summary_large_image" />
        <meta
          name="twitter:title"
          content="Collage Creations - Create Stunning Photo Collages"
        />
        <meta
          name="twitter:description"
          content="Create stunning photo collages using hundreds of your own pictures. Turn images, words, or symbols into high-resolution collages."
        />
        <link rel="canonical" href="https://collagecreations.org/" />
      </Helmet>

      <div>
        <NavBar />
        <SeasonBanner />
        <main className="flex-col items-center justify-center">
          {/* Hero */}
          <section className="relative bg-muted/40 pt-8 pb-10 md:pt-16 md:pb-14">
            <div className="mx-auto max-w-6xl px-4">
              <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
                <div className="text-center lg:text-left">
                  <p
                    onClick={updateClicked}
                    className="text-sm font-semibold uppercase tracking-wide text-primary cursor-default select-none"
                  >
                    Collage Creations
                  </p>
                  <h1 className="mt-2 text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground">
                    Turn Hundreds of Photos Into One Stunning Collage
                  </h1>
                  <p className="mt-4 text-lg text-muted-foreground max-w-xl mx-auto lg:mx-0">
                    Spell a word, a name or a heart with your own pictures. Zoom in and
                    every picture is still there.
                  </p>
                  <div className="mt-8 flex justify-center lg:justify-start">
                    <GeneralButton
                      text="Start Creating"
                      onClick={startCreating}
                      variant="primary"
                      size="lg"
                      fullWidth={false}
                    />
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">
                    You need just 5 of your own photos to start.
                  </p>
                </div>

                <div>
                  <div className="flex justify-center gap-2 mb-3">
                    {collageOptions.map((option) => (
                      <button
                        type="button"
                        key={option.type}
                        onClick={() => setHeroType(option.type)}
                        aria-pressed={heroType === option.type}
                        className={cn(
                          "min-h-11 px-5 py-2 rounded-full text-sm font-medium border transition-colors",
                          heroType === option.type
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background text-muted-foreground border-border hover:border-primary/50",
                        )}
                      >
                        {option.heroLabel}
                      </button>
                    ))}
                  </div>
                  <ZoomableImage
                    src={heroOption.image}
                    // Phones and tablets get the half-size picture (they cannot hover to zoom); a mouse gets the full-size one the zoom needs.
                    srcSet={`${heroOption.imageSmall} 1000w, ${heroOption.image} 2067w`}
                    // "333px" is on purpose: a 3x phone screen would need ~1170 px of a 390 px-wide picture and skip the half-size copy; 333 x 3 fits it.
                    sizes="(hover: hover) 2067px, 333px"
                    alt={`${heroOption.title} collage example`}
                    className="max-w-xl mx-auto lg:max-w-none"
                  />
                  {IS_DESKTOP && (
                    <p className="text-center text-xs text-muted-foreground mt-2">
                      Hover over the image to zoom in
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Examples: tap one to start a collage like it */}
          <ExampleStrip />

          {/* Type picker */}
          <section className="relative z-10 text-center px-4 pb-4">
            <h2 className="text-2xl font-bold text-foreground">Choose Your Collage Type</h2>
            <p className="text-muted-foreground mt-1 mb-8">
              Every collage starts with one of these three building blocks.
            </p>
            <div className="flex flex-col md:flex-row flex-wrap gap-6 justify-center items-start">
              {collageOptions.map((option) => (
                <CollageTypeCard
                  key={option.type}
                  title={option.title}
                  description={option.description}
                  type={option.type}
                  image={option.imageSmall}
                  imageAlt={`Example of ${option.title.toLowerCase()}`}
                >
                  {option.considerations.length > 0 && (
                    <details className="text-left">
                      <summary className="cursor-pointer py-3 text-sm text-muted-foreground">Details</summary>
                      <ul className="mt-2 list-disc list-inside space-y-1 text-sm">
                        {option.considerations.map((consideration, index) => (
                          <li key={index}>
                            {consideration}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </CollageTypeCard>
              ))}
            </div>
          </section>
        </main>
        <Footer />
      </div>
    </>
  );
}

export default Home;
