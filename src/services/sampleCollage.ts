import NetworkRequest from "../lib/networkClient";
import { CUSTOMER_AUTHORIZATION_HEADER, POST } from "../lib/networkRequestConstants";
import { CollageCreationType } from "../pages/Customer/collageCreationPage/enums/collageCreationType";
import { SmallImageSize } from "../pages/Customer/collageCreationPage/enums/SmallImageSize";
import type { SymbolOption } from "../pages/Customer/collageCreationPage/interfaces/SymbolOption";
import type { Schema } from "../api/types";
import { pollTaskResult } from "./createCollage";

// "See it with sample photos": the server builds a small collage of the visitor's word or symbol from its own photos (backend
// POST /api/sample-collage/), so they can see the result before uploading anything. It is limited to 3 an hour for each visitor.

/** The symbols the server can build a sample of; a custom symbol the visitor uploaded is not one of them. */
export const SAMPLE_SYMBOLS = ["Heart", "Paw", "Rings", "Flower"];

export interface SampleChoice {
    type: CollageCreationType;
    outputText: string;
    outputSymbol: SymbolOption | null;
    smallImageSize: SmallImageSize;
    color: boolean;
}

/** Whether a sample can be shown for these choices: a word, or one of the built-in symbols. A photo collage needs the visitor's photo. */
export function canShowSample({ type, outputText, outputSymbol }: Pick<SampleChoice, "type" | "outputText" | "outputSymbol">): boolean {
    if (type === CollageCreationType.Text) return outputText.trim().length > 0;
    if (type === CollageCreationType.Symbol) return outputSymbol !== null && SAMPLE_SYMBOLS.includes(outputSymbol.text);
    return false;
}

/** Builds the sample and returns it as a picture address (a data: URL of the watermarked JPEG). Throws what NetworkRequest throws,
 *  including a RequestRefusedError (status 429 once the 3 an hour are used, 503 when the server is busy). */
export async function createSampleCollage(
    choice: SampleChoice,
    onProgress?: (percent: number) => void,
    customerToken?: string | null,
): Promise<string> {
    if (!canShowSample(choice)) throw new Error("A sample cannot be made for this choice.");
    const form = new FormData();
    form.append("type", choice.type === CollageCreationType.Text ? "text" : "symbol");
    if (choice.type === CollageCreationType.Text) form.append("text", choice.outputText.trim());
    else form.append("symbol", choice.outputSymbol!.text);
    form.append("small_image_size", choice.smallImageSize.toLowerCase());
    form.append("color", choice.color ? "true" : "false");

    const headers = customerToken ? { ...CUSTOMER_AUTHORIZATION_HEADER(customerToken) } : {};
    const started = await NetworkRequest<Schema<"CreateSampleResponse">>({ urlExtension: "api/sample-collage/", method: POST, headers, body: form });
    if (started.status !== 202) throw new Error("Unexpected response when starting the sample");

    const result = await pollTaskResult(started.data.task_id, null, onProgress, customerToken);
    onProgress?.(100);
    return `data:image/jpeg;base64,${result.watermark_collage}`;
}
