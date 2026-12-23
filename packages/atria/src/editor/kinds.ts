/* The fields of view a photo gets when its kind is corrected. */

import { clamp } from '../geometry/angles';
import type { Photo, PhotoGeometry, PhotoKind } from '../types';

/** Panorama and flat fields stop short of the poles. */
const POLE = 89;

export const FIELD_LIMITS = {
	panorama: { hfov: [30, 360], vfov: [10, 140] },
	flat: { hfov: [10, 170], vfov: [10, 160] },
} as const;

function ratioOf(photo: Photo): number {
	const [first] = photo.variants;
	return first && first.height > 0 ? first.width / first.height : 4 / 3;
}

const degrees = (value: number) => Math.round(value * 10) / 10;

/** The usual geometry of a kind for this photo's shape. */
export function geometryOfKind(photo: Photo, kind: PhotoKind): PhotoGeometry {
	if (kind === 'sphere') return { kind, hfov: 360, vfov: 180, centerPitch: 0 };
	const ratio = ratioOf(photo);
	if (kind === 'panorama') {
		const hfov = degrees(Math.min(340, 55 * ratio));
		return { kind, hfov, vfov: 55, centerPitch: 0 };
	}
	const half = Math.tan((75 * Math.PI) / 360) / ratio;
	const vfov = degrees((2 * Math.atan(half) * 180) / Math.PI);
	return { kind, hfov: 75, vfov, centerPitch: 0 };
}

/** A typed field of view or horizon, held where the tour stays valid. */
export function holdGeometry(geometry: PhotoGeometry): PhotoGeometry {
	const { kind } = geometry;
	if (kind === 'sphere') return { kind, hfov: 360, vfov: 180, centerPitch: 0 };
	const { hfov, vfov } = FIELD_LIMITS[kind];
	const tall = clamp(geometry.vfov, vfov[0], vfov[1]);
	const reach = POLE - tall / 2;
	return {
		kind,
		hfov: clamp(geometry.hfov, hfov[0], hfov[1]),
		vfov: tall,
		centerPitch: clamp(geometry.centerPitch, -reach, reach),
	};
}
