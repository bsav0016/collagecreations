import imageCompression from "browser-image-compression";

// Getting photos ready for a shared collection: a phone photo is 3 to 10 MB and the server keeps only 640 pixels of it, so each photo is
// shrunk here first (a party guest on mobile data should not upload 40 MB), and sent a few at a time so one bad photo or one dropped
// connection loses little.

export const BATCH_SIZE = 5;
/** What each photo is shrunk to before upload (the server shrinks it again to its own size). */
const UPLOAD_SIDE = 1000;

export function inBatches<T>(items: T[], size = BATCH_SIZE): T[][] {
    const batches: T[][] = [];
    for (let i = 0; i < items.length; i += size) batches.push(items.slice(i, i + size));
    return batches;
}

const isHeic = (file: File) => file.type === "image/heic" || file.type === "image/heif" || (file.type === "" && /\.hei[cf]$/i.test(file.name));

/** Whether this looks like a photo we can use (the server makes the final decision). */
export const looksLikePhoto = (file: File) => file.type.startsWith("image/") || isHeic(file);

/** The photo as a smaller JPEG with the same name. An iPhone's HEIC file is converted first. Throws if the file cannot be read. */
export async function shrinkForUpload(file: File): Promise<File> {
    let source: File = file;
    if (isHeic(file)) {
        const { default: heic2any } = await import("heic2any");   // loaded only when an iPhone photo needs it
        const converted = (await heic2any({ blob: file, toType: "image/jpeg", quality: 0.85 })) as Blob | Blob[];
        const blob = Array.isArray(converted) ? converted[0] : converted;
        source = new File([blob], file.name.replace(/\.hei[cf]$/i, ".jpg"), { type: "image/jpeg" });
    }
    return imageCompression(source, { maxSizeMB: 1, maxWidthOrHeight: UPLOAD_SIDE, useWebWorker: true, fileType: "image/jpeg" });
}

/** The largest centered square of a picture: where to cut so a tall or wide photo becomes a square tile. */
export function centerSquare(width: number, height: number): { x: number; y: number; size: number } {
    const size = Math.min(width, height);
    return { x: Math.floor((width - size) / 2), y: Math.floor((height - size) / 2), size };
}

/** A photo as a square PNG of `pixels` x `pixels`, cut from the middle: the tile the collage builder expects for each photo. */
export async function squareTile(photo: Blob, pixels: number): Promise<Blob> {
    const bitmap = await createImageBitmap(photo);
    try {
        const { x, y, size } = centerSquare(bitmap.width, bitmap.height);
        const canvas = document.createElement("canvas");
        canvas.width = pixels;
        canvas.height = pixels;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("This browser cannot prepare the photos");
        context.drawImage(bitmap, x, y, size, size, 0, 0, pixels, pixels);
        return await new Promise<Blob>((resolve, reject) =>
            canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not prepare a photo"))), "image/png"),
        );
    } finally {
        bitmap.close();
    }
}
