import type { BlurArea, PhotoGeometry } from '../types';
import { toRadians, wrapYaw } from './angles';
import { verticalSpan } from './projection';

type Vector = readonly [x: number, y: number, z: number];

/** A part of a photo as fractions of its size. */
export interface Span {
	left: number;
	right: number;
	top: number;
	bottom: number;
}

/** Just in front of the camera's side plane. */
const NEAR = 1e-6;

/** The corners of a blur's rectangle, in order round it (y up, z forward). */
function corners(blur: BlurArea): Vector[] {
	const yaw = toRadians(wrapYaw(blur.at.yaw));
	const pitch = toRadians(blur.at.pitch);
	const [sy, cy] = [Math.sin(yaw), Math.cos(yaw)];
	const [sp, cp] = [Math.sin(pitch), Math.cos(pitch)];
	const halfX = Math.tan(toRadians(blur.width) / 2);
	const halfY = Math.tan(toRadians(blur.height) / 2);
	const signs = [
		[-1, -1],
		[1, -1],
		[1, 1],
		[-1, 1],
	] as const;
	return signs.map(([i, j]): Vector => {
		const x = i * halfX;
		const y = j * halfY;
		return [
			cp * sy + x * cy - y * sp * sy,
			sp + y * cp,
			cp * cy - x * sy - y * sp * cy,
		];
	});
}

/** The part of a polygon in front of the camera. */
function inFront(polygon: readonly Vector[]): Vector[] {
	return polygon.flatMap((from, index) => {
		const to = polygon[(index + 1) % polygon.length] as Vector;
		const kept: Vector[] = from[2] >= NEAR ? [from] : [];
		if (from[2] >= NEAR !== to[2] >= NEAR) {
			const t = (NEAR - from[2]) / (to[2] - from[2]);
			kept.push([
				from[0] + t * (to[0] - from[0]),
				from[1] + t * (to[1] - from[1]),
				NEAR,
			]);
		}
		return kept;
	});
}

/**
 * The part of a rectilinear photo a blur covers. A plane projection keeps
 * straight lines, so the box of the projected corners is exact.
 */
export function flatSpan(photo: PhotoGeometry, blur: BlurArea): Span | null {
	const points = inFront(corners(blur));
	if (points.length === 0) return null;
	const width = 2 * Math.tan(toRadians(photo.hfov) / 2);
	const { top, bottom } = verticalSpan(photo);
	const us = points.map(([x, , z]) => 0.5 + x / z / width);
	const vs = points.map(([, y, z]) => (top - y / z) / (top - bottom));
	return {
		left: Math.min(...us),
		right: Math.max(...us),
		top: Math.min(...vs),
		bottom: Math.max(...vs),
	};
}
