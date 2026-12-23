import { Icon } from '@softistx/material/components';
import { useState } from 'react';
import type { PublicPhoto } from '../types';

interface ThumbnailProps {
	photo: PublicPhoto;
	alt: string;
}

/**
 * A place's small picture. A file that cannot be loaded gives way to the
 * photo's placeholder, then to an icon, never to a broken image.
 */
export function Thumbnail(props: ThumbnailProps) {
	const { variants, placeholder } = props.photo;
	// Another photo starts again from its first file.
	return <Picture key={`${variants[0]?.url}|${placeholder}`} {...props} />;
}

function Picture({ photo, alt }: ThumbnailProps) {
	const sources = [photo.variants[0]?.url, photo.placeholder].filter(
		(source): source is string => Boolean(source),
	);
	const [failures, setFailures] = useState(0);
	const source = sources[failures];
	if (source)
		return (
			<img
				className="atria-thumbnail"
				// The view asks this URL with CORS (`loadImage`); a copy cached
				// without it would be refused to WebGL.
				crossOrigin={/^https?:/.test(source) ? 'anonymous' : undefined}
				src={source}
				alt={alt}
				loading="lazy"
				onError={() => setFailures((count) => count + 1)}
			/>
		);
	return (
		<span
			className="atria-thumbnail atria-thumbnail-none"
			{...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })}
		>
			<Icon name="image" aria-hidden />
		</span>
	);
}
