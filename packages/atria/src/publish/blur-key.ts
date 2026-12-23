import type { BlurArea } from '../types';

/**
 * Names a set of blurs, to tell whether a photo carries them: the same for the
 * same positions and sizes in any order, whatever their ids, and another as
 * soon as one moves or changes size. `'none'` for an empty list.
 *
 * It is the values themselves, not a hash, so two sets never share a key.
 */
export function blurKeyOf(blurs: readonly BlurArea[]): string {
	if (blurs.length === 0) return 'none';
	const areas = blurs.map(({ at, width, height }) =>
		[at.yaw, at.pitch, width, height].join(','),
	);
	return `v1:${areas.sort().join(';')}`;
}
