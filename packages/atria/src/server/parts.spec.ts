import { describe, expect, test } from 'bun:test';
import { cellsOf, MAX_CELLS } from './burn';
import { loadCanvas } from './canvas';
import { serialQueue } from './queue';

describe('cellsOf', () => {
	test('counts at most 8 cells each way, over both halves at the seam', () => {
		const cells = cellsOf([
			{ x: 0, y: 0, width: 300, height: 200 },
			{ x: 1748, y: 0, width: 300, height: 200 },
		]);
		expect(new Set(cells.map((cell) => cell.y)).size).toBe(MAX_CELLS);
		expect(new Set(cells.map((cell) => cell.x)).size).toBeLessThanOrEqual(
			MAX_CELLS,
		);
		expect(cells.reduce((sum, c) => sum + c.width * c.height, 0)).toBe(120_000);
	});
});

describe('serialQueue', () => {
	test('runs one task at a time, and survives a failure', async () => {
		const run = serialQueue();
		const seen: string[] = [];
		const task = (name: string, fail = false) =>
			run(async () => {
				seen.push(`${name} in`);
				await Bun.sleep(5);
				seen.push(`${name} out`);
				if (fail) throw new Error(name);
				return name;
			});
		const results = await Promise.allSettled([
			task('a', true),
			task('b'),
			task('c'),
		]);
		expect(seen).toEqual(['a in', 'a out', 'b in', 'b out', 'c in', 'c out']);
		expect(results.map((result) => result.status)).toEqual([
			'rejected',
			'fulfilled',
			'fulfilled',
		]);
	});

	test('refuses a task past its bound, and takes one again after', async () => {
		const run = serialQueue(2);
		const task = () => run(() => Bun.sleep(5));
		const results = await Promise.allSettled([task(), task(), task()]);
		expect(results.map((result) => result.status)).toEqual([
			'fulfilled',
			'fulfilled',
			'rejected',
		]);
		expect(results[2]).toMatchObject({ reason: { code: 'busy' } });
		await task();
	});
});

describe('loadCanvas', () => {
	test('names the install command when the module is missing', async () => {
		const missing = () =>
			Promise.reject(new Error("Cannot find module '@napi-rs/canvas'\nstack"));
		await expect(loadCanvas(missing)).rejects.toMatchObject({
			code: 'canvas-missing',
			message:
				'Canvas missing: install it with `bun add @napi-rs/canvas` to burn blurs in',
			cause: expect.any(Error),
		});
	});
});
