import { AtriaError } from '../errors';

/** The widths published when none are given. */
export const DEFAULT_WIDTHS: readonly number[] = Object.freeze([
	1024, 2048, 4096, 6144,
]);

/** The longest side a WebP file holds. */
const MAX_WEBP_SIDE = 16_383;

/**
 * The widths to publish for a photo, smallest first: never wider than the
 * photo, and never so wide that a side passes what WebP holds.
 */
export function variantWidths(
	photo: { width: number; height: number },
	widths: readonly number[] = DEFAULT_WIDTHS,
): number[] {
	if (
		widths.length === 0 ||
		!widths.every((width) => Number.isSafeInteger(width) && width > 0)
	) {
		throw new AtriaError(
			'invalid-photo-options',
			'Invalid photo options: widths must be a non-empty list of whole numbers above 0',
		);
	}
	const widest = Math.min(
		photo.width,
		MAX_WEBP_SIDE,
		Math.max(1, Math.floor((MAX_WEBP_SIDE * photo.width) / photo.height)),
	);
	const kept = widths.map((width) => Math.min(width, widest));
	return [...new Set(kept)].sort((a, b) => a - b);
}
