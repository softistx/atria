import { describe, expect, test } from 'bun:test';
import { geometryOfKind, holdGeometry } from './kinds';
import { sphere } from './tour.fixtures';

const wide = {
	...sphere,
	variants: [{ width: 4000, height: 1000, url: '/w.webp' }],
};

describe('geometry', () => {
	test('gives each kind its usual fields of view', () => {
		expect(geometryOfKind(wide, 'sphere')).toMatchObject({ hfov: 360 });
		expect(geometryOfKind(wide, 'panorama')).toMatchObject({
			hfov: 220,
			vfov: 55,
		});
		const flat = geometryOfKind(wide, 'flat');
		expect(flat.hfov).toBe(75);
		expect(flat.vfov).toBeLessThan(75);
	});

	test('holds typed values where the tour stays valid', () => {
		expect(
			holdGeometry({ kind: 'flat', hfov: 900, vfov: 1, centerPitch: 90 }),
		).toEqual({ kind: 'flat', hfov: 170, vfov: 10, centerPitch: 84 });
	});
});
