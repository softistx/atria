import { expect, test } from 'bun:test';
import { coneTurn } from './plan';

test('the cone turns by the view, taken from the yaw of the plan top', () => {
	expect(coneTurn(90, 90)).toBe(0);
	expect(coneTurn(0, 90)).toBe(-90);
	expect(coneTurn(30, undefined)).toBe(30);
});
