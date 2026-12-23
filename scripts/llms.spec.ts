import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import {
	buildFull,
	FIX,
	headingOf,
	OUTPUT,
	readPages,
	renderFull,
} from './llms';

const root = join(import.meta.dir, '..');

describe('headingOf', () => {
	test('skips code fences', () => {
		expect(headingOf('```\n# no\n```\n# yes\n')).toBe('yes');
	});
});

describe('renderFull', () => {
	test('puts each page in full under its title and source', () => {
		const out = renderFull([
			{ path: 'README.md', title: 'T', text: '# T\n\nBody.\n' },
		]);
		expect(out).toStartWith('Every page of @softistx/atria in full.');
		expect(out).toContain(
			'# @softistx/atria — T\n\nSource: node_modules/@softistx/atria/README.md\n\n# T\n\nBody.\n',
		);
	});
});

describe('the committed file', () => {
	test('holds the README, the guides and troubleshooting, no roadmap', () => {
		const paths = readPages(root).map((page) => page.path);
		expect(paths[0]).toBe('README.md');
		expect(paths).toContain('docs/guide/publishing-safely.md');
		expect(paths.at(-1)).toBe('docs/troubleshooting.md');
		expect(paths).not.toContain('docs/roadmap.md');
	});

	test(`equals what llms.ts generates now (${FIX})`, async () => {
		const committed = await Bun.file(join(root, OUTPUT)).text();
		expect(committed === buildFull(root), `${OUTPUT} is stale: ${FIX}`).toBe(
			true,
		);
	});
});
