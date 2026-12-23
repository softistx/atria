import { clamp, wrapYaw } from '../geometry/angles';
import { viewLimits } from '../geometry/view-limits';
import type { Direction, PhotoGeometry } from '../types';
import type { Size, View } from './camera';
import { START_VFOV } from './variants';

/** The view and where it is heading; `frame` moves one step towards it. */
export interface Motion {
	readonly view: View;
	/** A new photo: looks at `start` at once. */
	open(photo: PhotoGeometry, start: Direction): void;
	resize(size: Size): void;
	/** Follows a finger: immediate. */
	drag(dx: number, dy: number): void;
	/** Lets go: the view carries on a little. */
	release(dx: number, dy: number): void;
	turn(yaw: number, pitch: number): void;
	zoom(factor: number): void;
	lookAt(direction: Direction): void;
	/** `true` while it still moves. */
	frame(): boolean;
}

const EASE = 0.18;
const FRICTION = 0.9;
const STILL = 0.05;

export function createMotion(calm: () => boolean): Motion {
	let photo: PhotoGeometry | null = null;
	let size: Size = { width: 1, height: 1 };
	const view: View = { yaw: 0, pitch: 0, vfov: START_VFOV };
	let goal: View = { ...view };
	let speed = { x: 0, y: 0 };
	let wanted = START_VFOV;
	// The first view, until the visitor moves: a new size is held from it, not
	// from what a smaller size had made of it.
	let first: Direction | null = null;

	const hold = (next: View): View => {
		if (!photo) return next;
		const limits = viewLimits(photo, {
			vfov: next.vfov,
			aspect: size.width / size.height,
		});
		return {
			vfov: limits.vfov,
			yaw: limits.yaw
				? clamp(wrapYaw(next.yaw), limits.yaw.min, limits.yaw.max)
				: next.yaw,
			pitch: clamp(next.pitch, limits.pitch.min, limits.pitch.max),
		};
	};
	const jump = (next: View): void => {
		goal = hold(next);
		Object.assign(view, goal);
	};
	const aim = (next: View): void => {
		first = null;
		if (calm()) jump(next);
		else goal = hold(next);
	};
	// The pixels a finger moves turn the view so the photo follows it.
	const dragged = (dx: number, dy: number): void => {
		const scale = view.vfov / size.height;
		jump({
			vfov: view.vfov,
			yaw: view.yaw - dx * scale,
			pitch: view.pitch + dy * scale,
		});
	};

	return {
		view,
		open(next, start) {
			photo = next;
			speed = { x: 0, y: 0 };
			wanted = START_VFOV;
			first = start;
			jump({ yaw: start.yaw, pitch: start.pitch, vfov: wanted });
		},
		resize(next) {
			size = next;
			jump({ ...goal, ...first, vfov: wanted });
		},
		drag(dx, dy) {
			if (dx !== 0 || dy !== 0) first = null;
			speed = { x: 0, y: 0 };
			dragged(dx, dy);
		},
		release(dx, dy) {
			speed = calm() ? { x: 0, y: 0 } : { x: dx, y: dy };
		},
		turn(yaw, pitch) {
			speed = { x: 0, y: 0 };
			aim({ ...goal, yaw: goal.yaw + yaw, pitch: goal.pitch + pitch });
		},
		zoom(factor) {
			aim({ ...goal, vfov: goal.vfov * factor });
			wanted = goal.vfov;
		},
		lookAt(direction) {
			speed = { x: 0, y: 0 };
			const yaw = view.yaw + wrapYaw(direction.yaw - view.yaw);
			aim({ vfov: goal.vfov, yaw, pitch: clamp(direction.pitch, -30, 30) });
		},
		frame() {
			if (Math.hypot(speed.x, speed.y) > 0.5) {
				dragged(speed.x, speed.y);
				speed = { x: speed.x * FRICTION, y: speed.y * FRICTION };
				return true;
			}
			const left = Math.max(
				Math.abs(goal.yaw - view.yaw),
				Math.abs(goal.pitch - view.pitch),
				Math.abs(goal.vfov - view.vfov),
			);
			if (left < STILL) {
				Object.assign(view, goal);
				return false;
			}
			view.yaw += (goal.yaw - view.yaw) * EASE;
			view.pitch += (goal.pitch - view.pitch) * EASE;
			view.vfov += (goal.vfov - view.vfov) * EASE;
			return true;
		},
	};
}
