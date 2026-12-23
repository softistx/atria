import { expect, test } from 'bun:test';
import { retried } from './retried';

const failing = (times: number) => {
	let calls = 0;
	return () =>
		++calls > times ? Promise.resolve(calls) : Promise.reject(new Error('net'));
};

test('tries again after each wait, then gives up', async () => {
	expect(await retried(failing(2), [1, 1])).toBe(3);
	await expect(retried(failing(3), [1, 1])).rejects.toThrow('net');
});
