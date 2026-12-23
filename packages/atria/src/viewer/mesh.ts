import { photoToDirection } from '../geometry/projection';
import type { PhotoGeometry } from '../types';
import { toVector, type Vector } from './camera';

export interface Mesh {
	positions: Float32Array;
	uvs: Float32Array;
	indices: number[];
}

const RADIUS = 10;
const STEP = 3;

/**
 * Where a point of a photo stands in space: on a sphere, a cylinder section or
 * a plane, according to the photo's kind, along the direction it is seen in.
 */
export function surfacePoint(
	photo: PhotoGeometry,
	u: number,
	v: number,
): Vector {
	const direction = toVector(photoToDirection(photo, { u, v }));
	let scale = RADIUS;
	if (photo.kind === 'panorama')
		scale = RADIUS / Math.hypot(direction.x, direction.z);
	if (photo.kind === 'flat') scale = RADIUS / -direction.z;
	return {
		x: direction.x * scale,
		y: direction.y * scale,
		z: direction.z * scale,
	};
}

/** The textured surface a photo is shown on, seen from its centre. */
export function photoMesh(photo: PhotoGeometry): Mesh {
	const across = Math.max(2, Math.ceil(photo.hfov / STEP));
	const down = Math.max(2, Math.ceil(photo.vfov / STEP));
	const count = (across + 1) * (down + 1);
	const positions = new Float32Array(count * 3);
	const uvs = new Float32Array(count * 2);
	const indices: number[] = [];
	for (let row = 0; row <= down; row += 1) {
		for (let column = 0; column <= across; column += 1) {
			const at = row * (across + 1) + column;
			const u = column / across;
			const v = row / down;
			// A cylinder or a sphere has no point straight up or down to divide by.
			const point = surfacePoint(photo, u, Math.min(Math.max(v, 1e-4), 0.9999));
			positions.set([point.x, point.y, point.z], at * 3);
			// Textures are flipped: v grows upwards there.
			uvs.set([u, 1 - v], at * 2);
			if (row === down || column === across) continue;
			const below = at + across + 1;
			indices.push(at, below, at + 1, below, below + 1, at + 1);
		}
	}
	return { positions, uvs, indices };
}
