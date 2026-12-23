import { expect, test } from 'bun:test';
import { DEFAULT_LIMITS, resolveLimits } from './limits';

test('the defaults are those of the design', () => {
	expect(DEFAULT_LIMITS.maxPlaces).toBe(30);
	expect(DEFAULT_LIMITS.maxPhotoBytes).toBe(31_457_280);
});

test('an app overrides only what it passes', () => {
	expect(resolveLimits({ maxPlaces: 3 })).toEqual({
		...DEFAULT_LIMITS,
		maxPlaces: 3,
	});
	expect(Object.isFrozen(DEFAULT_LIMITS)).toBe(true);
});
