import { toDegrees, toRadians } from '../geometry/angles';
import type { Direction } from '../types';

/** Where the visitor looks, and how wide: degrees. */
export interface View {
	yaw: number;
	pitch: number;
	vfov: number;
}

export interface Size {
	width: number;
	height: number;
}

export interface Vector {
	x: number;
	y: number;
	z: number;
}

/** A direction as a unit vector: `-z` ahead, `+x` right, `+y` up. */
export function toVector({ yaw, pitch }: Direction): Vector {
	const y = toRadians(yaw);
	const p = toRadians(pitch);
	return {
		x: Math.sin(y) * Math.cos(p),
		y: Math.sin(p),
		z: -Math.cos(y) * Math.cos(p),
	};
}

export interface ScreenPoint {
	/** Pixels from the view's top left corner. */
	x: number;
	y: number;
	/** Whether the direction is in front of the camera and inside the view. */
	visible: boolean;
}

/** Where a direction falls on screen, as the WebGL camera of `scene.ts` draws it. */
export function project(
	view: View,
	direction: Direction,
	size: Size,
): ScreenPoint {
	const v = toVector(direction);
	const yaw = toRadians(view.yaw);
	const pitch = toRadians(view.pitch);
	// The inverse of the camera's turn: yaw about y, then pitch about x.
	const x = v.x * Math.cos(yaw) + v.z * Math.sin(yaw);
	const z = -v.x * Math.sin(yaw) + v.z * Math.cos(yaw);
	const up = v.y * Math.cos(pitch) + z * Math.sin(pitch);
	const depth = -(-v.y * Math.sin(pitch) + z * Math.cos(pitch));
	const focal = size.height / 2 / Math.tan(toRadians(view.vfov / 2));
	const forward = Math.max(depth, 1e-3);
	const point = {
		x: size.width / 2 + (x / forward) * focal,
		y: size.height / 2 - (up / forward) * focal,
	};
	return {
		...point,
		visible:
			depth > 0 &&
			point.x >= 0 &&
			point.x <= size.width &&
			point.y >= 0 &&
			point.y <= size.height,
	};
}

/** The direction under a point of the view: the inverse of `project`. */
export function unproject(
	view: View,
	point: { x: number; y: number },
	size: Size,
): Direction {
	const yaw = toRadians(view.yaw);
	const pitch = toRadians(view.pitch);
	const focal = size.height / 2 / Math.tan(toRadians(view.vfov / 2));
	const x = (point.x - size.width / 2) / focal;
	const up = (size.height / 2 - point.y) / focal;
	// The camera looks along -z: undo the pitch, then the yaw.
	const y = up * Math.cos(pitch) + Math.sin(pitch);
	const z = up * Math.sin(pitch) - Math.cos(pitch);
	const worldX = x * Math.cos(yaw) - z * Math.sin(yaw);
	const worldZ = x * Math.sin(yaw) + z * Math.cos(yaw);
	const length = Math.hypot(worldX, y, worldZ);
	return {
		yaw: toDegrees(Math.atan2(worldX, -worldZ)),
		pitch: toDegrees(Math.asin(y / length)),
	};
}
