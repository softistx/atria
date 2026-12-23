import { describe, expect, test } from 'bun:test';
import { viewLimits } from './view-limits';

describe('viewLimits', () => {
	test('lets a sphere turn all round, short of the poles', () => {
		expect(
			viewLimits(
				{ kind: 'sphere', hfov: 360, vfov: 180, centerPitch: 0 },
				{ vfov: 200, aspect: 2 },
			),
		).toEqual({ vfov: 90, yaw: null, pitch: { min: -80, max: 80 } });
	});

	test('keeps a narrow photo in view', () => {
		const limits = viewLimits(
			{ kind: 'flat', hfov: 75, vfov: 55, centerPitch: 0 },
			{ vfov: 75, aspect: 2 },
		);
		expect(limits.vfov).toBeLessThan(55);
		expect(limits.yaw?.max).toBeGreaterThanOrEqual(0);
		expect(limits.yaw?.max).toBeLessThan(75 / 2);
		expect(limits.pitch.min).toBeLessThanOrEqual(limits.pitch.max);
	});
});
