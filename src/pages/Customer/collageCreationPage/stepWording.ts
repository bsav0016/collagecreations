import { CollageCreationStep } from "./enums/collageCreationStep";
import { CollageCreationType } from "./enums/collageCreationType";

/** What each step of making a collage says to the customer: what to do here, in plain words (no "output" or "small image" jargon). */
export function stepTitle(step: CollageCreationStep, type: CollageCreationType): string | null {
    switch (step) {
        case CollageCreationStep.SelectTypeStep:
            return "What should your collage show?";
        case CollageCreationStep.SelectOutputSizeStep:
            return "How big should it be?";
        case CollageCreationStep.SelectOutputStep:
            return type === CollageCreationType.Text ? "What should it say?" : type === CollageCreationType.Symbol ? "Pick your symbol" : "Choose your main photo";
        case CollageCreationStep.SelectSmallSizeStep:
            return "How big should each little photo be?";
        case CollageCreationStep.PreviewStep:
            return "Light and dark areas";
        case CollageCreationStep.SelectImagesStep:
            return "Add your photos";
        case CollageCreationStep.CreateCollageStep:
            return "Making your collage";
        default:
            return null;
    }
}

export function stepSubtitle(step: CollageCreationStep, type: CollageCreationType): string | null {
    switch (step) {
        case CollageCreationStep.SelectTypeStep:
            return "You need just 5 of your own photos to start. More photos make it richer.";
        case CollageCreationStep.SelectOutputSizeStep:
            return "Choose the size of your printed collage, in inches (width by height).";
        case CollageCreationStep.SelectOutputStep:
            return type === CollageCreationType.Text
                ? "Type a word or a name. Short ones work best."
                : type === CollageCreationType.Symbol
                  ? "Your photos will fill this shape."
                  : "Your collage will be a mosaic copy of this picture, built from all your other photos.";
        case CollageCreationStep.SelectSmallSizeStep:
            return "Smaller photos give more detail in the finished collage; larger ones are easier to recognise up close. The coin shows the real size.";
        case CollageCreationStep.PreviewStep:
            return "This outline shows how your collage will look. Tap any square to switch it between light and dark.";
        case CollageCreationStep.SelectImagesStep:
            return "Pick at least 5 photos. The more you add, the more varied your collage looks.";
        case CollageCreationStep.CreateCollageStep:
            return "This can take up to 2 minutes. Please keep this page open.";
        default:
            return null;
    }
}
