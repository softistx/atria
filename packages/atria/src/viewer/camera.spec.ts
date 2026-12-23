import { describe, expect, test } from 'bun:test';
import { directionToPhoto, photoToDirection } from '../geometry/projection';
import type { PhotoGeometry } from '../types';
import { project, toVector, unproject } from './camera';
import { photoMesh, surfacePoint } from './mesh';

const size = { width: 800, height: 400 };
const photos: PhotoGeometry[] = [
	{ kind: 'sphere', hfov: 360, vfov: 180, centerPitch: 0 },
	{ kind: 'panorama', hfov: 208.8, vfov: 93.6, centerPitch: 7.2 },
	{ kind: 'flat', hfov: 115.2, vfov: 73.8, centerPitch: 8.1 },
];

describe('project', () => {
	test('puts the direction looked at in the middle', () => {
		for (const view of [
			{ yaw: 0, pitch: 0, vfov: 75 },
			{ yaw: 140, pitch: -35, vfov: 40 },
		]) {
			const at = project(view, view, size);
			expect(at.x).toBeCloseTo(400, 6);
			expect(at.y).toBeCloseTo(200, 6);
			expect(at.visible).toBe(true);
		}
	});

	test('puts the edge of the vertical field on the edge of the view', () => {
		const view = { yaw: 0, pitch: 0, vfov: 60 };
		expect(project(view, { yaw: 0, pitch: 30 }, size).y).toBeCloseTo(0, 6);
		expect(project(view, { yaw: 10, pitch: 0 }, size).x).toBeGreaterThan(400);
	});

	test('hides what is behind', () => {
		const view = { yaw: 0, pitch: 0, vfov: 75 };
		expect(project(view, { yaw: 180, pitch: 0 }, size).visible).toBe(false);
	});
});

describe('the surface a photo is drawn on', () => {
	test('shows each pixel of the photo in the direction the geometry says', () => {
		for (const photo of photos)
			for (const u of [0.1, 0.37, 0.5, 0.82])
				for (const v of [0.2, 0.5, 0.9]) {
					const direction = photoToDirection(photo, { u, v });
					const unit = toVector(direction);
					const point = surfacePoint(photo, u, v);
					const length = Math.hypot(point.x, point.y, point.z);
					expect(point.x / length).toBeCloseTo(unit.x, 6);
					expect(point.y / length).toBeCloseTo(unit.y, 6);
					expect(point.z / length).toBeCloseTo(unit.z, 6);
					const back = directionToPhoto(photo, direction);
					expect(back?.u).toBeCloseTo(u, 6);
					expect(back?.v).toBeCloseTo(v, 6);
				}
	});

	test('keeps a flat photo on one plane, a panorama on a cylinder', () => {
		const plane = photoMesh(photos[2] as PhotoGeometry).positions;
		for (let i = 2; i < plane.length; i += 3)
			expect(plane[i]).toBeCloseTo(-10, 4);
		const round = photoMesh(photos[1] as PhotoGeometry).positions;
		for (let i = 0; i < round.length; i += 3)
			expect(Math.hypot(round[i] ?? 0, round[i + 2] ?? 0)).toBeCloseTo(10, 4);
	});

	test('indexes only vertices it has', () => {
		for (const photo of photos) {
			const mesh = photoMesh(photo);
			expect(mesh.uvs.length / 2).toBe(mesh.positions.length / 3);
			expect(Math.max(...mesh.indices)).toBe(mesh.positions.length / 3 - 1);
		}
	});
});

describe('unproject', () => {
	test('finds the direction a point of the view was drawn from', () => {
		const view = { yaw: 140, pitch: -35, vfov: 60 };
		for (const direction of [
			{ yaw: 140, pitch: -35 },
			{ yaw: 165, pitch: -20 },
			{ yaw: 118, pitch: -52 },
		]) {
			const found = unproject(view, project(view, direction, size), size);
			expect(found.yaw).toBeCloseTo(direction.yaw, 6);
			expect(found.pitch).toBeCloseTo(direction.pitch, 6);
		}
	});
});
