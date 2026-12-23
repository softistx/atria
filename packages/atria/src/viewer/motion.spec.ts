import { describe, expect, test } from 'bun:test';
import type { PhotoGeometry } from '../types';
import { createMotion } from './motion';

const sphere: PhotoGeometry = {
	kind: 'sphere',
	hfov: 360,
	vfov: 180,
	centerPitch: 0,
};
const flat: PhotoGeometry = {
	kind: 'flat',
	hfov: 115.2,
	vfov: 73.8,
	centerPitch: 8.1,
};
const size = { width: 800, height: 400 };

const open = (calm: boolean, photo = sphere) => {
	const motion = createMotion(() => calm);
	motion.open(photo, { yaw: 0, pitch: 0 });
	motion.resize(size);
	return motion;
};
const settle = (motion: ReturnType<typeof createMotion>) => {
	let frames = 0;
	while (motion.frame() && frames < 1000) frames++;
	return frames;
};

describe('createMotion', () => {
	test('turns by steps, and at once when less motion is asked', () => {
		const smooth = open(false);
		smooth.turn(20, 0);
		expect(smooth.view.yaw).toBe(0);
		expect(settle(smooth)).toBeGreaterThan(5);
		expect(smooth.view.yaw).toBeCloseTo(20, 3);

		const calm = open(true);
		calm.turn(20, 0);
		expect(calm.view.yaw).toBeCloseTo(20, 6);
		expect(calm.frame()).toBe(false);
	});

	test('carries on after a swipe, unless less motion is asked', () => {
		const smooth = open(false);
		smooth.release(-40, 0);
		settle(smooth);
		expect(smooth.view.yaw).toBeGreaterThan(20);

		const calm = open(true);
		calm.release(-40, 0);
		expect(calm.frame()).toBe(false);
		expect(calm.view.yaw).toBe(0);
	});

	test('turns the short way to a direction', () => {
		const motion = open(true);
		motion.turn(170, 0);
		motion.lookAt({ yaw: -170, pitch: 0 });
		expect(motion.view.yaw).toBeCloseTo(190, 6);
	});

	test('never leaves a narrow photo', () => {
		const motion = open(true, flat);
		motion.turn(500, 500);
		expect(motion.view.yaw).toBeLessThan(flat.hfov / 2);
		expect(motion.view.pitch).toBeLessThan(flat.centerPitch + flat.vfov / 2);
	});

	test('holds the first view from the real size', () => {
		const motion = createMotion(() => true);
		motion.open(flat, { yaw: 25, pitch: 0 });
		motion.resize({ width: 300, height: 600 });
		expect(motion.view.yaw).toBe(25);
	});

	test('gives back the zoom a narrow view had to take', () => {
		const motion = open(true, flat);
		motion.resize({ width: 1600, height: 400 });
		const narrowed = motion.view.vfov;
		motion.resize(size);
		expect(motion.view.vfov).toBeGreaterThan(narrowed);
	});
});

test('looks at a mark low on a sphere, past 30 degrees', () => {
	const motion = open(true);
	motion.lookAt({ yaw: 0, pitch: -80 });
	expect(motion.view.pitch).toBeLessThan(-40);
});
