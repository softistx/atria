import { blurKeyOf } from './publish/blur-key';
import type { BlurArea, Photo, Place, Tour } from './types';

export const sphere = (): Photo => ({
	kind: 'sphere',
	hfov: 360,
	vfov: 180,
	centerPitch: 0,
	variants: [{ width: 2000, height: 1000, url: '/photos/a.webp' }],
});

export const blur = (over: Partial<BlurArea> = {}): BlurArea => ({
	id: 'b1',
	at: { yaw: 0, pitch: 0 },
	width: 10,
	height: 10,
	...over,
});

export const place = (id: string, over: Partial<Place> = {}): Place => ({
	id,
	names: [{ language: 'en', label: `Place ${id}` }],
	photo: sphere(),
	start: { yaw: 0, pitch: 0 },
	links: [],
	infos: [],
	blurs: [],
	...over,
});

const link = (id: string, to: string) => ({
	id,
	to,
	at: { yaw: 10, pitch: -10 },
});

/** Two places that lead to each other, one blur burnt into the first. */
export function tour(): Tour {
	const blurs = [blur()];
	return {
		firstPlaceId: 'hall',
		plan: { url: 'https://example.org/plan.webp', width: 800, height: 600 },
		places: [
			place('hall', {
				blurs,
				photo: { ...sphere(), blurKey: blurKeyOf(blurs, sphere()) },
				links: [link('l1', 'yard')],
			}),
			place('yard', { links: [link('l2', 'hall')] }),
		],
	};
}
