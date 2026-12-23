/**
 * Opens the built stories in Chromium behind the strict CSP, checks the
 * viewer's behaviour and, with a folder, captures it at 360 and 1440 px.
 *
 *   bun run build-storybook && bun run e2e [captures-dir]
 */
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { behaviours } from './behaviours';
import { captures } from './captures';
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
try {
	try {
		await behaviours(browser, server.url, check);
	} catch (error) {
		console.error(error);
		failures.push('behaviours stopped');
	}
	const out = Bun.argv[2];
	if (out) await captures(browser, server.url, out);
} finally {
	await browser.close();
	await server.stop();
}
console.log(failures.length ? `${failures.length} failed` : 'all passed');
process.exit(failures.length ? 1 : 0);
