import type { Direction, PhotoGeometry } from '../types';
import { clamp, toDegrees, toRadians, wrapYaw } from './angles';

/** A point of a photo, both from 0 to 1; `v` grows downwards. */
export interface PhotoPoint {
	u: number;
	v: number;
}

const EDGE = 1e-9;

const tanOf = (degrees: number): number => Math.tan(toRadians(degrees));

/**
 * The top and bottom of the photo in the unit its rows are linear in: degrees
 * of pitch for a sphere, the tangent of the pitch otherwise.
 */
export function verticalSpan(photo: PhotoGeometry): {
	top: number;
	bottom: number;
} {
	const top = photo.centerPitch + photo.vfov / 2;
	const bottom = photo.centerPitch - photo.vfov / 2;
	return photo.kind === 'sphere'
		? { top, bottom }
		: { top: tanOf(top), bottom: tanOf(bottom) };
}

/**
 * Where a direction falls on a photo, or `null` when it is off the photo.
 *
 * The projection follows the kind:
 * - `sphere`, equirectangular: `u` is linear in yaw and `v` in pitch;
 * - `panorama`, cylindrical: `u` is linear in yaw, `v` in `tan(pitch)`;
 * - `flat`, rectilinear: both on a plane, `x = tan(yaw)` and
 *   `y = tan(pitch) / cos(yaw)`.
 */
export function directionToPhoto(
	photo: PhotoGeometry,
	direction: Direction,
): PhotoPoint | null {
	const yaw = wrapYaw(direction.yaw);
	const { pitch } = direction;
	const flat = photo.kind === 'flat';
	// Behind a flat photo, or straight up on a cylinder, nothing is projected.
	if (flat && Math.abs(yaw) >= 90) return null;
	if (photo.kind !== 'sphere' && Math.abs(pitch) >= 90) return null;

	const u = flat
		? 0.5 + tanOf(yaw) / (2 * tanOf(photo.hfov / 2))
		: 0.5 + yaw / photo.hfov;
	const { top, bottom } = verticalSpan(photo);
	let y = pitch;
	if (photo.kind === 'panorama') y = tanOf(pitch);
	if (flat) y = tanOf(pitch) / Math.cos(toRadians(yaw));
	const v = (top - y) / (top - bottom);

	if (u < -EDGE || u > 1 + EDGE || v < -EDGE || v > 1 + EDGE) return null;
	return { u: clamp(u, 0, 1), v: clamp(v, 0, 1) };
}

/** The direction a point of a photo is seen in: `directionToPhoto` inverted. */
export function photoToDirection(
	photo: PhotoGeometry,
	point: PhotoPoint,
): Direction {
	const { top, bottom } = verticalSpan(photo);
	const y = top - point.v * (top - bottom);
	if (photo.kind === 'flat') {
		const x = (point.u - 0.5) * 2 * tanOf(photo.hfov / 2);
		const yaw = Math.atan(x);
		return {
			yaw: toDegrees(yaw),
			pitch: toDegrees(Math.atan(y * Math.cos(yaw))),
		};
	}
	return {
		yaw: (point.u - 0.5) * photo.hfov,
		pitch: photo.kind === 'sphere' ? y : toDegrees(Math.atan(y)),
	};
}
