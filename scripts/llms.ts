#!/usr/bin/env bun
/**
 * `bun run llms` writes `packages/atria/llms-full.txt`, shipped in the package:
 * its README, guides and troubleshooting page in full (never the roadmap), for
 * an agent to read in one go. `--check` exits 1 when the committed file is
 * stale, and `llms.spec.ts` fails then.
 *
 * `renderFull` is pure: it takes what `readPages` collects.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '');
const NAME = '@softistx/atria';

export const OUTPUT = 'packages/atria/llms-full.txt';
export const FIX = 'run `bun run llms`';

export type Page = {
	/** Path inside the package, e.g. `docs/guide/server.md`. */
	path: string;
	title: string;
	text: string;
};

const INTRO = `Every page of ${NAME} in full. Relative links inside a page are relative to the source path printed above it, which is where the page sits in an installed package.`;

/** The first level-one heading of a markdown text, outside code fences. */
export function headingOf(text: string): string | undefined {
	let fenced = false;
	for (const line of text.split('\n')) {
		if (/^(```|~~~)/.test(line)) fenced = !fenced;
		else if (!fenced && line.startsWith('# ')) return line.slice(2).trim();
	}
	return undefined;
}

/** Every page in full under its own separator. */
export function renderFull(pages: readonly Page[]): string {
	const parts = pages.map((page) =>
		[
			`# ${NAME} — ${page.title}`,
			'',
			`Source: node_modules/${NAME}/${page.path}`,
			'',
			page.text.trim(),
			'',
		].join('\n'),
	);
	return `${INTRO}\n\n${parts.join('\n')}`;
}

/** The pages in reading order: README, guides, troubleshooting. */
export function readPages(root = ROOT): Page[] {
	const base = join(root, 'packages', 'atria');
	const guides = readdirSync(join(base, 'docs', 'guide'))
		.filter((name) => name.endsWith('.md'))
		.sort()
		.map((name) => `docs/guide/${name}`);
	return ['README.md', ...guides, 'docs/troubleshooting.md'].map((path) => {
		const text = readFileSync(join(base, path), 'utf8');
		return { path, title: headingOf(text) ?? path, text };
	});
}

export const buildFull = (root = ROOT): string => renderFull(readPages(root));

if (import.meta.main) {
	const file = join(ROOT, OUTPUT);
	const built = buildFull();
	if (process.argv.includes('--check')) {
		if (!existsSync(file) || readFileSync(file, 'utf8') !== built) {
			console.error(`${OUTPUT} is stale: ${FIX}`);
			process.exit(1);
		}
		console.log(`${OUTPUT} is current`);
	} else {
		writeFileSync(file, built);
		console.log(`wrote ${OUTPUT}`);
	}
}
