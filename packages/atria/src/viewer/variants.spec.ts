import { describe, expect, test } from 'bun:test';
import type { Photo } from '../types';
import { neededWidth, pickVariants } from './variants';

const photo: Photo = {
	kind: 'sphere',
	hfov: 360,
	vfov: 180,
	centerPitch: 0,
	variants: [2048, 4096, 8192].map((width) => ({
		width,
		height: width / 2,
		url: `${width}.webp`,
	})),
};
const phone = { width: 360, height: 640, ratio: 3, maxTextureSize: 16384 };
const desktop = { width: 1440, height: 800, ratio: 2, maxTextureSize: 16384 };

describe('pickVariants', () => {
	test('shows the lightest first', () => {
		expect(pickVariants(photo, desktop).first.width).toBe(2048);
	});

	test('takes the largest a sharp wide screen needs', () => {
		expect(pickVariants(photo, desktop).best.width).toBe(8192);
	});

	test('takes less on a smaller screen', () => {
		const low = { ...phone, ratio: 1 };
		const need = neededWidth(photo, low);
		const { best } = pickVariants(photo, low);
		expect(best.width).toBeGreaterThanOrEqual(Math.min(need, 8192));
		expect(best.width).toBeLessThan(8192);
	});

	test('never passes what the device can hold', () => {
		const small = { ...desktop, maxTextureSize: 4096 };
		expect(pickVariants(photo, small).best.width).toBe(4096);
	});

	test('keeps the lightest when none fits', () => {
		const tiny = { ...desktop, maxTextureSize: 512 };
		expect(pickVariants(photo, tiny).best.width).toBe(2048);
	});

	test('refuses a photo with no variant', () => {
		expect(() => pickVariants({ ...photo, variants: [] }, desktop)).toThrow(
			RangeError,
		);
	});
});
