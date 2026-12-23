import type { Photo, Place, Tour } from '../types';

export const sphere: Photo = {
	kind: 'sphere',
	hfov: 360,
	vfov: 180,
	centerPitch: 0,
	variants: [{ width: 900, height: 450, url: '/photo.webp' }],
};

export const place = (id: string, more: Partial<Place> = {}): Place => ({
	id,
	names: [{ language: 'en', label: id }],
	photo: sphere,
	start: { yaw: 0, pitch: 0 },
	links: [],
	infos: [],
	blurs: [],
	...more,
});

export const arrow = (id: string, to: string) => ({
	id,
	to,
	at: { yaw: 0, pitch: 0 },
});

export const draft: Tour = {
	firstPlaceId: 'hall',
	places: [
		place('hall', { links: [arrow('out', 'yard')] }),
		place('yard', { links: [arrow('back', 'hall')] }),
	],
};
