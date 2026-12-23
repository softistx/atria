import type { BlurArea } from '../types';
import { clamp, toDegrees, toRadians, wrapYaw } from './angles';

/*
 * The area a blur draws is the rectangle facing the viewer, `width` by `height`
 * degrees, centred on `at`: the points `forward + x·right + y·up` with
 * `|x| <= tan(width / 2)` and `|y| <= tan(height / 2)`.
 */

/** The angles that hold a whole blur: `halfYaw` 180 means every yaw. */
export interface AngularBounds {
	yaw: number;
	halfYaw: number;
	minPitch: number;
	maxPitch: number;
}

const halfTangent = (size: number): number => Math.tan(toRadians(size) / 2);

/** The bounds of a blur's area, in yaw and pitch; never smaller than it. */
export function angularBounds(blur: BlurArea): AngularBounds {
	const yaw = wrapYaw(blur.at.yaw);
	const pitch = toRadians(blur.at.pitch);
	const sin = Math.sin(pitch);
	const cos = Math.cos(pitch);
	const halfX = halfTangent(blur.width);
	const halfY = halfTangent(blur.height);

	// The corner nearest a pole is the widest; past the pole, every yaw is in.
	const depth = cos - halfY * Math.abs(sin);
	let halfYaw = 180;
	if (depth > 1e-9) {
		const widened = blur.width / 2 / cos;
		halfYaw = Math.min(
			180,
			Math.max(toDegrees(Math.atan2(halfX, depth)), widened),
		);
	}

	const pitches: number[] = [];
	for (const x of [0, halfX]) {
		// Where the pitch turns round along a side, which happens near a pole.
		const turn = Math.abs(sin) > 1e-9 ? ((1 + x * x) * cos) / sin : 0;
		for (const y of [-halfY, halfY, clamp(turn, -halfY, halfY)]) {
			const flat = Math.hypot(x, cos - y * sin);
			pitches.push(toDegrees(Math.atan2(sin + y * cos, flat)));
		}
	}
	return {
		yaw,
		halfYaw,
		minPitch: Math.min(...pitches),
		maxPitch: Math.max(...pitches),
	};
}
