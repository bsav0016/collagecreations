import imageCollage from "../../../../../assets/exampleImageCollage.png";
import textCollage from "../../../../../assets/exampleTextCollage.png";
import symbolCollage from "../../../../../assets/exampleSymbolCollage.png";
// Half-size copies for the small cards (a card is at most 384 pixels wide): about a quarter of the weight, the same look. The full-size pictures stay for the zoom on the home page.
import imageCollageSmall from "../../../../../assets/exampleImageCollage-1000.webp";
import textCollageSmall from "../../../../../assets/exampleTextCollage-1000.webp";
import symbolCollageSmall from "../../../../../assets/exampleSymbolCollage-1000.webp";
import { CollageCreationType } from "../../enums/collageCreationType";
import { CollageCreationStep } from "../../enums/collageCreationStep";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../../../../../components/ui/card";
import { Button } from "../../../../../components/ui/button";

interface SelectTypeStepProps {
  setCurrentStep: (newStep: CollageCreationStep) => void;
  setType: (newType: CollageCreationType) => void;
  dbUtils: any;
  defaultType: CollageCreationType;
}

interface CollageTypeOption {
  title: string;
  /** What this kind of collage is, in one friendly sentence. */
  summary: string;
  button: string;
  type: CollageCreationType;
  /** The limits and options, shown under "Details" so they do not crowd the choice. */
  details: string[];
  image: any;
  /** A half-size copy of `image` for small cards. */
  imageSmall: string;
  popular?: boolean;
}

// Words first: it is what most visitors come for (a name or word made of photos), and the pins and posts that bring people here show words.
export const COLLAGE_TYPE_OPTIONS: CollageTypeOption[] = [
  {
    title: "Words",
    summary: "Spell a word or a name with your photos, like Family, Joy or Mom.",
    button: "Choose words",
    type: CollageCreationType.Text,
    details: [
      "In color or black and white",
      "Small, medium or large photos, your choice in the next steps",
      'Prints start at 12" x 12"',
    ],
    image: textCollage,
    imageSmall: textCollageSmall,
    popular: true,
  },
  {
    title: "A symbol",
    summary: "A heart, flower, paw print or pair of rings, made of your photos.",
    button: "Choose a symbol",
    type: CollageCreationType.Symbol,
    details: [
      "Works like the Words collage: color or black and white, small, medium or large photos",
      "Four symbols to pick from, and you can ask us for a custom one",
    ],
    image: symbolCollage,
    imageSmall: symbolCollageSmall,
  },
  {
    title: "A photo",
    summary: "Turn one favorite picture into a mosaic made of all your others.",
    button: "Choose a photo",
    type: CollageCreationType.Image,
    details: [
      "Black and white only",
      'Prints start at 24" x 24"',
      'The smallest photo size (0.3" x 0.3") is not available for this one',
      "The most unique of the three",
    ],
    image: imageCollage,
    imageSmall: imageCollageSmall,
  },
];

export function SelectTypeStep({
  setCurrentStep,
  setType,
  dbUtils,
  defaultType,
}: SelectTypeStepProps) {
  const clickedSelect = (type: CollageCreationType) => {
    setType(type);
    if (type === defaultType) {
      dbUtils.storeType(type);
    }
    setCurrentStep(CollageCreationStep.SelectOutputSizeStep);
  };

  return (
    <div className="flex flex-col md:flex-row flex-wrap items-center md:items-stretch gap-6 justify-center mt-8 px-4">
      {COLLAGE_TYPE_OPTIONS.map((option) => (
        <Card className="w-full max-w-sm md:w-85" key={option.title}>
          <CardHeader>
            {option.popular && (
              <p className="mx-auto mb-1 w-fit rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">
                Most popular
              </p>
            )}
            <CardTitle>{option.title}</CardTitle>
            <p className="text-sm text-muted-foreground">{option.summary}</p>
          </CardHeader>
          <CardContent>
            <img
              src={option.imageSmall}
              alt={`${option.title} collage example`}
              className="w-full rounded-md mb-4"
              decoding="async"
            />
            <Button
              variant="default"
              size="sm"
              className="w-full"
              onClick={() => clickedSelect(option.type)}
            >
              {option.button}
            </Button>
            <details className="mt-3 text-left">
              <summary className="cursor-pointer py-3 text-sm text-muted-foreground">Details</summary>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {option.details.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
            </details>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
