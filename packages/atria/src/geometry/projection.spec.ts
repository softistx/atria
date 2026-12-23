import { describe, expect, test } from 'bun:test';
import type { PhotoGeometry } from '../types';
import { directionToPhoto, photoToDirection } from './projection';

const photos: PhotoGeometry[] = [
	{ kind: 'sphere', hfov: 360, vfov: 180, centerPitch: 0 },
	{ kind: 'panorama', hfov: 360, vfov: 55, centerPitch: 0 },
	{ kind: 'panorama', hfov: 200, vfov: 60, centerPitch: 15 },
	{ kind: 'flat', hfov: 75, vfov: 55, centerPitch: 0 },
	{ kind: 'flat', hfov: 100, vfov: 70, centerPitch: -20 },
];

describe('directionToPhoto and photoToDirection', () => {
	test('are inverses all over each photo', () => {
		for (const photo of photos) {
			for (let u = 0; u <= 1.0001; u += 0.05) {
				for (let v = 0.01; v < 1; v += 0.07) {
					const point = { u: Math.min(u, 1), v };
					const back = directionToPhoto(photo, photoToDirection(photo, point));
					expect(back?.u).toBeCloseTo(point.u, 8);
					expect(back?.v).toBeCloseTo(point.v, 8);
				}
			}
		}
	});

	test('put the middle of the photo ahead', () => {
		const [sphere] = photos as [PhotoGeometry];
		expect(directionToPhoto(sphere, { yaw: 0, pitch: 0 })).toEqual({
			u: 0.5,
			v: 0.5,
		});
		expect(directionToPhoto(sphere, { yaw: 90, pitch: 45 })).toEqual({
			u: 0.75,
			v: 0.25,
		});
	});

	test('follow tan(pitch) on a cylinder', () => {
		const photo = photos[1] as PhotoGeometry;
		const point = directionToPhoto(photo, { yaw: 0, pitch: 13.75 });
		const rad = Math.PI / 180;
		expect(point?.v).toBeCloseTo(
			0.5 - Math.tan(13.75 * rad) / (2 * Math.tan(27.5 * rad)),
			10,
		);
	});

	test('answer null off the photo', () => {
		const flat = photos[3] as PhotoGeometry;
		expect(directionToPhoto(flat, { yaw: 40, pitch: 0 })).toBeNull();
		expect(directionToPhoto(flat, { yaw: 180, pitch: 0 })).toBeNull();
		expect(directionToPhoto(flat, { yaw: 0, pitch: 90 })).toBeNull();
		expect(
			directionToPhoto(photos[2] as PhotoGeometry, { yaw: 120, pitch: 15 }),
		).toBeNull();
	});
});
