import { expect, test } from 'bun:test';
import { blur } from '../tour.fixtures';
import { blurKeyOf } from './blur-key';

const a = blur();
const b = blur({ id: 'b2', at: { yaw: 40, pitch: 5 } });

test('does not depend on the order or the ids', () => {
	expect(blurKeyOf([a, b])).toBe(blurKeyOf([{ ...b, id: 'x' }, a]));
	expect(blurKeyOf([])).toBe('none');
});

test('changes with a position, a size or the number', () => {
	const key = blurKeyOf([a]);
	for (const other of [
		{ ...a, at: { yaw: 0.001, pitch: 0 } },
		{ ...a, at: { yaw: 0, pitch: 0.001 } },
		{ ...a, width: 10.001 },
		{ ...a, height: 9 },
	]) {
		expect(blurKeyOf([other])).not.toBe(key);
	}
	expect(blurKeyOf([a, a])).not.toBe(key);
});
