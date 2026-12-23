import type { PublicPlace } from '../types';

/** What makes the view open a photo again: the place, its shape and its files. */
export function photoSignature({ id, photo }: PublicPlace): string {
	const { kind, hfov, vfov, centerPitch, variants, placeholder } = photo;
	return JSON.stringify([
		id,
		kind,
		hfov,
		vfov,
		centerPitch,
		variants.map((variant) => variant.url),
		placeholder,
	]);
}
