import type { BlurArea, PhotoGeometry } from '../types';

/** The `blurKey` of files that match no place: written when the geometry changes. */
export const STALE_KEY = 'stale';

/**
 * Names the blurs burnt into a photo and the geometry they were drawn on, to
 * tell whether its files carry them: the same for the same positions and sizes
 * in any order, whatever their ids, and another as soon as one moves or changes
 * size, or the photo's kind, field of view or centre pitch changes. `'none'`
 * for an empty list.
 *
 * It is the values themselves, not a hash, so two sets never share a key.
 */
export function blurKeyOf(
	blurs: readonly BlurArea[],
	geometry: PhotoGeometry,
): string {
	if (blurs.length === 0) return 'none';
	const { kind, hfov, vfov, centerPitch } = geometry;
	const areas = blurs.map(({ at, width, height }) =>
		[at.yaw, at.pitch, width, height].join(','),
	);
	return `v2:${[kind, hfov, vfov, centerPitch].join(',')}|${areas.sort().join(';')}`;
}
