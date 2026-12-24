/**
 * Opens the built stories in Chromium behind the strict CSP, checks the
 * viewer's behaviour and, with a folder, captures it at 360 and 1440 px.
 *
 *   bun run build-storybook && bun run e2e [--editor] [captures-dir]
 *
 * `--editor` checks the editor alone.
 */
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { behaviours } from './behaviours';
import { captures } from './captures';
import { editor } from './editor';
import { editorCaptures } from './editor-captures';
import { placeName } from './place-name';
import { serveStrict } from './serve';
import { LAUNCH } from './watch';

const directory = resolve(import.meta.dir, '../storybook-static');
const server = serveStrict(directory);
const browser = await chromium.launch(LAUNCH);
const failures: string[] = [];
const check = (ok: boolean, label: string) => {
	console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`);
	if (!ok) failures.push(label);
};
const args = Bun.argv.slice(2);
const editorOnly = args.includes('--editor');
const out = args.find((arg) => !arg.startsWith('--'));
const suites = editorOnly
	? [editor, placeName]
	: [behaviours, editor, placeName];
try {
	for (const suite of suites)
		try {
			await suite(browser, server.url, check);
		} catch (error) {
			console.error(error);
			failures.push(`${suite.name} stopped`);
		}
	if (out && !editorOnly) await captures(browser, server.url, out);
	if (out) await editorCaptures(browser, server.url, out);
} finally {
	await browser.close();
	await server.stop();
}
console.log(failures.length ? `${failures.length} failed` : 'all passed');
process.exit(failures.length ? 1 : 0);
