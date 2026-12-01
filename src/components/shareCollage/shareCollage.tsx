import { useState } from 'react';
import GeneralButton from '../generalButton/generalButton';
import { trackEvent } from '../../utils/analytics';
import { SHARE_URL, makeShareImage, shareOrDownload } from '../../utils/shareImage';

/** Under the preview: share the collage as a picture, or copy the link to the site. `src` is the preview image's address. */
export function ShareCollage({ src }: { src: string }) {
    const [message, setMessage] = useState('');
    const [busy, setBusy] = useState(false);

    const shareImage = async () => {
        setBusy(true);
        setMessage('');
        try {
            const result = await shareOrDownload(await makeShareImage(src));
            if (result !== 'cancelled') trackEvent('share_image', { method: result });
            if (result === 'downloaded') setMessage('Saved to your device. Post it anywhere you like.');
        } catch {
            setMessage('Sorry, the picture could not be made. Try again.');
        } finally {
            setBusy(false);
        }
    };

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(SHARE_URL);
            trackEvent('share_link');
            setMessage('Link copied.');
        } catch {
            setMessage(`Copy this link: ${SHARE_URL}`);
        }
    };

    return (
        <div className="mt-4 text-center">
            <p className="mb-2 text-sm text-muted-foreground">Proud of it? Show someone.</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
                <GeneralButton text={busy ? 'Preparing...' : 'Share your collage'} onClick={shareImage} variant="ghost" fullWidth={false} disabled={busy} />
                <GeneralButton text="Copy link" onClick={copyLink} variant="ghost" fullWidth={false} />
            </div>
            <p role="status" className="mt-2 min-h-5 text-sm text-muted-foreground">{message}</p>
        </div>
    );
}
