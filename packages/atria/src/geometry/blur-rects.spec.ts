import { describe, expect, test } from 'bun:test';
import type { BlurArea, PhotoGeometry } from '../types';
import { toDegrees, toRadians } from './angles';
import { blurRects, type PixelRect } from './blur-rects';
import { directionToPhoto } from './projection';

const sphere: PhotoGeometry = {
	kind: 'sphere',
	hfov: 360,
	vfov: 180,
	centerPitch: 0,
};

const area = (
	yaw: number,
	pitch: number,
	width = 12,
	height = 14,
): BlurArea => ({
	id: 'b',
	at: { yaw, pitch },
	width,
	height,
});

/** The direction of a point of the rectangle drawn, `i` and `j` in -1..1. */
function drawn(blur: BlurArea, i: number, j: number) {
	const yaw = toRadians(blur.at.yaw);
	const pitch = toRadians(blur.at.pitch);
	const x = i * Math.tan(toRadians(blur.width) / 2);
	const y = j * Math.tan(toRadians(blur.height) / 2);
	const forward = Math.cos(pitch) - y * Math.sin(pitch);
	const dx = forward * Math.sin(yaw) + x * Math.cos(yaw);
	const dz = forward * Math.cos(yaw) - x * Math.sin(yaw);
	const dy = Math.sin(pitch) + y * Math.cos(pitch);
	return {
		yaw: toDegrees(Math.atan2(dx, dz)),
		pitch: toDegrees(Math.atan2(dy, Math.hypot(dx, dz))),
	};
}

const holds = (rects: PixelRect[], x: number, y: number): boolean =>
	rects.some(
		(r) =>
			x >= r.x - 1e-6 &&
			x <= r.x + r.width + 1e-6 &&
			y >= r.y - 1e-6 &&
			y <= r.y + r.height + 1e-6,
	);

describe('blurRects', () => {
	test('covers every point drawn that is on the photo, for each kind', () => {
		const photos: PhotoGeometry[] = [
			sphere,
			{ kind: 'panorama', hfov: 360, vfov: 90, centerPitch: 0 },
			{ kind: 'panorama', hfov: 220, vfov: 60, centerPitch: 10 },
			{ kind: 'flat', hfov: 90, vfov: 70, centerPitch: 0 },
			{ kind: 'flat', hfov: 150, vfov: 100, centerPitch: -15 },
		];
		let checked = 0;
		for (const photo of photos) {
			for (const yaw of [-180, -179, -110, -44, 0, 37, 74, 109, 178]) {
				for (const pitch of [-90, -84, -50, -20, 0, 25, 60, 88]) {
					for (const size of [2, 25, 110]) {
						const blur = area(yaw, pitch, size, size * 0.8);
						const rects = blurRects(photo, blur, 4000, 2000);
						for (let i = -1; i <= 1; i += 0.25) {
							for (let j = -1; j <= 1; j += 0.25) {
								const point = directionToPhoto(photo, drawn(blur, i, j));
								if (!point) continue;
								checked++;
								const [x, y] = [point.u * 4000, point.v * 2000];
								// Both edges of a full turn are the same column.
								const seam =
									photo.hfov === 360 &&
									(x < 1e-6 || x > 4000 - 1e-6) &&
									(holds(rects, 0, y) || holds(rects, 4000, y));
								expect(seam || holds(rects, x, y)).toBe(true);
							}
						}
					}
				}
			}
		}
		expect(checked).toBeGreaterThan(10_000);
	});

	test('gives whole pixels within the photo', () => {
		for (const r of blurRects(sphere, area(33.3, 12.7), 999, 501)) {
			expect([r.x, r.y, r.width, r.height].every(Number.isInteger)).toBe(true);
			expect(r.x + r.width).toBeLessThanOrEqual(999);
			expect(r.y + r.height).toBeLessThanOrEqual(501);
		}
	});

	test('widens by 1 / cos(pitch) on a sphere', () => {
		const level = blurRects(sphere, area(0, 0), 3600, 1800)[0] as PixelRect;
		const high = blurRects(sphere, area(0, 60), 3600, 1800)[0] as PixelRect;
		expect(level.width).toBeGreaterThanOrEqual(120);
		expect(level.width).toBeLessThanOrEqual(122);
		expect(high.width).toBeGreaterThanOrEqual(240);
	});

	test('takes the whole width over a pole', () => {
		expect(blurRects(sphere, area(20, 88), 3600, 1800)).toEqual([
			{ x: 0, y: 0, width: 3600, height: expect.any(Number) },
		]);
	});

	test('splits in two at the seam', () => {
		const rects = blurRects(sphere, area(179, 0), 3600, 1800);
		expect(rects).toHaveLength(2);
		expect(rects[0]?.x).toBe(0);
		expect((rects[1]?.x ?? 0) + (rects[1]?.width ?? 0)).toBe(3600);
	});

	test('takes the whole photo for values it cannot draw', () => {
		for (const blur of [area(0, 0, 200), area(Number.NaN, 0)]) {
			expect(blurRects(sphere, blur, 100, 50)).toEqual([
				{ x: 0, y: 0, width: 100, height: 50 },
			]);
		}
	});

	test('gives nothing for an area off the photo', () => {
		const flat: PhotoGeometry = {
			kind: 'flat',
			hfov: 60,
			vfov: 40,
			centerPitch: 0,
		};
		expect(blurRects(flat, area(150, 0), 100, 100)).toEqual([]);
		expect(blurRects(flat, area(50, 0), 100, 100)).toEqual([]);
	});
});
