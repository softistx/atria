/** The sizes a tour must stay within. */
export interface Limits {
	maxPlaces: number;
	/** Bytes of one uploaded photo, checked before it is decoded. */
	maxPhotoBytes: number;
	/** Width × height of one photo, checked before it is decoded. */
	maxPhotoPixels: number;
	maxInfosPerPlace: number;
	/** Arrows per place. */
	maxLinksPerPlace: number;
	maxBlursPerPlace: number;
}

export const DEFAULT_LIMITS: Readonly<Limits> = Object.freeze({
	maxPlaces: 30,
	maxPhotoBytes: 30 * 1024 * 1024,
	maxPhotoPixels: 100_000_000,
	maxInfosPerPlace: 40,
	maxLinksPerPlace: 12,
	maxBlursPerPlace: 20,
});

/** The default limits with an app's own values over them. */
export function resolveLimits(limits?: Partial<Limits>): Limits {
	return { ...DEFAULT_LIMITS, ...limits };
}
