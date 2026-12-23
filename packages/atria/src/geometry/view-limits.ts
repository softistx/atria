import type { PhotoGeometry } from '../types';
import { clamp, toDegrees, toRadians } from './angles';

/** The narrowest and widest vertical field a view zooms to, in degrees. */
export const MIN_VIEW_VFOV = 30;
export const MAX_VIEW_VFOV = 90;

export interface Range {
	min: number;
	max: number;
}

export interface ViewRequest {
	/** The vertical field of view wanted, in degrees. */
	vfov: number;
	/** The view's width ÷ height. */
	aspect: number;
}

export interface ViewLimits {
	/** The field of view to use: the wanted one, held within the photo. */
	vfov: number;
	/** Where the view's centre may turn; `null` when it turns all round. */
	yaw: Range | null;
	/** Where the view's centre may tilt. */
	pitch: Range;
}

const range = (min: number, max: number): Range => {
	const middle = (min + max) / 2;
	return min <= max ? { min, max } : { min: middle, max: middle };
};

/** How far a view of this photo may zoom, turn and tilt without leaving it. */
export function viewLimits(
	photo: PhotoGeometry,
	view: ViewRequest,
): ViewLimits {
	const turns = photo.hfov >= 360;
	let widest = photo.vfov * 0.94;
	if (!turns) {
		const across = toRadians(Math.min(photo.hfov * 0.86, 150) / 2);
		widest = Math.min(
			widest,
			toDegrees(2 * Math.atan(Math.tan(across) / view.aspect)),
		);
	}
	const vfov = Math.min(clamp(view.vfov, MIN_VIEW_VFOV, MAX_VIEW_VFOV), widest);
	const tall = vfov / 2;
	const wide = toDegrees(Math.atan(Math.tan(toRadians(tall)) * view.aspect));
	const half = photo.hfov / 2;
	return {
		vfov,
		yaw: turns ? null : range(-half + wide * 1.04, half - wide * 1.04),
		pitch:
			photo.vfov >= 180
				? { min: -80, max: 80 }
				: range(
						photo.centerPitch - photo.vfov / 2 + tall * 1.02,
						photo.centerPitch + photo.vfov / 2 - tall * 1.02,
					),
	};
}
