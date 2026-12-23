import { Icon } from '@softistx/material/components';
import { useState } from 'react';
import type { PublicPhoto } from '../types';

/**
 * A place's small picture. A file that cannot be loaded gives way to the
 * photo's placeholder, then to an icon, never to a broken image.
 */
export function Thumbnail({ photo, alt }: { photo: PublicPhoto; alt: string }) {
	const sources = [photo.variants[0]?.url, photo.placeholder].filter(
		(source): source is string => Boolean(source),
	);
	const [failures, setFailures] = useState(0);
	const source = sources[failures];
	if (source)
		return (
			<img
				className="atria-thumbnail"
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
