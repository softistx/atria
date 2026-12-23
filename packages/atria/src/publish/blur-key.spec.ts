import { expect, test } from 'bun:test';
import { blur, sphere } from '../tour.fixtures';
import type { BlurArea, PhotoGeometry } from '../types';
import { blurKeyOf } from './blur-key';

const a = blur();
const b = blur({ id: 'b2', at: { yaw: 40, pitch: 5 } });

const key = (blurs: BlurArea[], photo: PhotoGeometry = sphere()) =>
	blurKeyOf(blurs, photo);

test('does not depend on the order or the ids', () => {
	expect(key([a, b])).toBe(key([{ ...b, id: 'x' }, a]));
	expect(key([])).toBe('none');
});

test('changes with a position, a size or the number', () => {
	const first = key([a]);
	for (const other of [
		{ ...a, at: { yaw: 0.001, pitch: 0 } },
		{ ...a, at: { yaw: 0, pitch: 0.001 } },
		{ ...a, width: 10.001 },
		{ ...a, height: 9 },
	]) {
		expect(key([other])).not.toBe(first);
	}
	expect(key([a, a])).not.toBe(first);
});

test('changes with the geometry the blurs were drawn on', () => {
	const photo: PhotoGeometry = {
		kind: 'panorama',
		hfov: 200,
		vfov: 50,
		centerPitch: 0,
	};
	for (const other of [
		{ ...photo, kind: 'flat' as const },
		{ ...photo, hfov: 120 },
		{ ...photo, vfov: 40 },
		{ ...photo, centerPitch: 15 },
	]) {
		expect(key([a], other)).not.toBe(key([a], photo));
	}
	expect(key([], photo)).toBe('none');
});
