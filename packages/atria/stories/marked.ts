import type { PublicTour } from '../src/types';

/** The direction of the red square and of the arrow that must sit on it. */
export const MARK = { yaw: 30, pitch: -10 };

/** A grey sphere with one red square, as an equirectangular data URL. */
function markedPhoto(): string {
	const canvas = document.createElement('canvas');
	canvas.width = 1440;
	canvas.height = 720;
	const draw = canvas.getContext('2d') as CanvasRenderingContext2D;
	draw.fillStyle = '#808080';
	draw.fillRect(0, 0, 1440, 720);
	draw.fillStyle = '#ff0000';
	// Four pixels a degree; yaw 0 and pitch 0 are the middle.
	draw.fillRect(720 + MARK.yaw * 4 - 8, 360 - MARK.pitch * 4 - 8, 16, 16);
	return canvas.toDataURL('image/png');
}

export function marked(): PublicTour {
	const place = (id: string, name: string, to: string, url: string) => ({
		id,
		names: [{ language: 'fr', label: name }],
		photo: {
			kind: 'sphere' as const,
			hfov: 360,
			vfov: 180,
			centerPitch: 0,
			variants: [{ width: 1440, height: 720, url }],
		},
		start: { yaw: 0, pitch: 0 },
		links: [{ id: `to-${to}`, to, at: MARK }],
		infos: [],
	});
	const url = markedPhoto();
	return {
		firstPlaceId: 'a',
		places: [place('a', 'Repère', 'b', url), place('b', 'Ailleurs', 'a', url)],
	};
}
