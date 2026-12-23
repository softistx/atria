import { AtriaError } from '../errors';
import { geometry } from '../parse/photo';
import type { PhotoGeometry, PhotoKind } from '../types';

/** Values over the ones read from the photo's size. */
export type GeometryChoice = {
	[Key in keyof PhotoGeometry]?: PhotoGeometry[Key] | undefined;
};

/** A width twice the height is a sphere, within this much. */
const SPHERE_TOLERANCE = 0.1;

const degrees = (radians: number): number => (radians * 180) / Math.PI;

function kindOfRatio(ratio: number): PhotoKind {
	if (Math.abs(ratio - 2) <= SPHERE_TOLERANCE) return 'sphere';
	return ratio > 2 ? 'panorama' : 'flat';
}

/**
 * The kind and fields of view of a photo of `width` × `height`, with what the
 * person corrected over them.
 */
export function photoGeometry(
	width: number,
	height: number,
	choice: GeometryChoice = {},
): PhotoGeometry {
	const ratio = width / height;
	const kind = choice.kind ?? kindOfRatio(ratio);
	const sphere = kind === 'sphere';
	const hfov =
		choice.hfov ??
		(sphere
			? 360
			: kind === 'flat'
				? 75
				: Math.max(1, Math.min(340, 55 * ratio)));
	// A flat photo's vertical field follows from its width and shape.
	const vfov =
		choice.vfov ??
		(sphere
			? 180
			: kind === 'panorama'
				? 55
				: Math.max(
						1,
						2 * degrees(Math.atan(Math.tan((hfov * Math.PI) / 360) / ratio)),
					));
	const centerPitch = choice.centerPitch ?? 0;
	try {
		return geometry({ kind, hfov, vfov, centerPitch }, 'photo');
	} catch (error) {
		if (!(error instanceof AtriaError)) throw error;
		throw new AtriaError(
			'invalid-photo-options',
			`Invalid photo options: ${error.message.replace('Invalid tour: ', '')}`,
			error.path === undefined ? {} : { path: error.path },
		);
	}
}
