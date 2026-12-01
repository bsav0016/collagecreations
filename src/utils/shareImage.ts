import { SITE_URL } from './seo';

// Sharing a finished collage: a picture with a small "made with" line under it, handed to the phone's share sheet when it
// can take files and saved as a download everywhere else. Everything happens in the browser; nothing is uploaded.

/** The link people get when they copy it or share the picture. utm_* shows up as a source in the visitor counter. */
export const SHARE_URL = `${SITE_URL}/?utm_source=share&utm_medium=collage`;
const FILE_NAME = 'my-collage.jpg';
const MAX_WIDTH = 1600;

function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('The collage could not be loaded.'));
        image.src = src;
    });
}

/** The caption bar height for a picture of this width. */
export function captionHeight(width: number): number {
    return Math.max(48, Math.round(width * 0.06));
}

/** The collage with a dark caption bar under it, as a JPEG. */
export async function makeShareImage(src: string, doc: Document = document): Promise<Blob> {
    const image = await loadImage(src);
    const width = Math.min(image.naturalWidth, MAX_WIDTH);
    const height = Math.round((image.naturalHeight * width) / image.naturalWidth);
    const bar = captionHeight(width);
    const canvas = doc.createElement('canvas');
    canvas.width = width;
    canvas.height = height + bar;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser cannot make the picture.');
    context.drawImage(image, 0, 0, width, height);
    context.fillStyle = '#111827';
    context.fillRect(0, height, width, bar);
    context.fillStyle = '#ffffff';
    context.font = `600 ${Math.round(bar * 0.42)}px system-ui, sans-serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('Made with Collage Creations  ·  collagecreations.org', width / 2, height + bar / 2);
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be saved.'))), 'image/jpeg', 0.9);
    });
}

export type ShareResult = 'shared' | 'downloaded' | 'cancelled';

type ShareNavigator = Pick<Navigator, 'canShare' | 'share'>;

/** Opens the share sheet if the browser can share files, otherwise saves the picture. A closed share sheet is not an error. */
export async function shareOrDownload(blob: Blob, nav: Partial<ShareNavigator> = navigator, doc: Document = document): Promise<ShareResult> {
    const file = new File([blob], FILE_NAME, { type: 'image/jpeg' });
    if (nav.share && nav.canShare?.({ files: [file] })) {
        try {
            await nav.share({ files: [file], title: 'My photo collage', text: 'Made of hundreds of my own photos.', url: SHARE_URL });
            return 'shared';
        } catch (error) {
            if ((error as { name?: string })?.name === 'AbortError') return 'cancelled';
            // any other failure: fall through to the download
        }
    }
    const link = doc.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = FILE_NAME;
    doc.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return 'downloaded';
}
