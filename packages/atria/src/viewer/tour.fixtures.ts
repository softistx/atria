import type { PublicTour } from '../types';

export const tour: PublicTour = {
	firstPlaceId: 'hall',
	places: [
		{
			id: 'hall',
			names: [{ language: 'en', label: 'Hall' }],
			photo: {
				kind: 'sphere',
				hfov: 360,
				vfov: 180,
				centerPitch: 0,
				variants: [{ width: 900, height: 450, url: '/hall.webp' }],
			},
			start: { yaw: 0, pitch: 0 },
			links: [],
			infos: [],
		},
	],
};
