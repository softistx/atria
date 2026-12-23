import { expect, test } from 'bun:test';
import { flingOf } from './fling';

test('a finger that rests before lifting does not fling', () => {
	const last = { dx: -20, dy: 4, at: 1000 };
	expect(flingOf(last, 1016)).toEqual({ dx: -20, dy: 4 });
	expect(flingOf(last, 1400)).toEqual({ dx: 0, dy: 0 });
});
