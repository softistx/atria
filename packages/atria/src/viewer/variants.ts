import type { Photo, PhotoVariant } from '../types';

export interface Screen {
	/** The view's size in CSS pixels. */
	width: number;
	height: number;
	/** `devicePixelRatio`. */
	ratio: number;
	/** `MAX_TEXTURE_SIZE`. */
	maxTextureSize: number;
}

export interface VariantPlan {
	/** Shown first: the lightest. */
	first: PhotoVariant;
	/** Shown after, when it differs from `first`. */
	best: PhotoVariant;
}

/** The vertical field a view starts with, in degrees. */
export const START_VFOV = 75;

/** The photo width that gives one texel per screen pixel at the start zoom. */
export function neededWidth(
	photo: Pick<Photo, 'hfov'>,
	screen: Screen,
): number {
	const tall = Math.tan((START_VFOV * Math.PI) / 360);
	const across =
		(2 * Math.atan((tall * screen.width) / screen.height) * 180) / Math.PI;
	const ratio = Math.min(screen.ratio, 2);
	return (photo.hfov / across) * screen.width * ratio;
}

export function pickVariants(
	photo: Pick<Photo, 'hfov' | 'variants'>,
	screen: Screen,
): VariantPlan {
	const [first] = photo.variants;
	if (!first) throw new RangeError('A photo has at least one variant.');
	const usable = photo.variants.filter(
		(v) => Math.max(v.width, v.height) <= screen.maxTextureSize,
	);
	const needed = neededWidth(photo, screen);
	const best = usable.find((v) => v.width >= needed) ?? usable.at(-1) ?? first;
	return { first, best };
}
