import type { Browser, BrowserContextOptions, Page } from 'playwright-core';
import { watch } from './watch';

export interface Opened {
	page: Page;
	problems: string[];
	close(): Promise<void>;
}

export interface OpenOptions extends BrowserContextOptions {
	mode?: 'light' | 'dark';
	/** Takes WebGL away from the page. */
	noWebgl?: boolean;
	component?: 'tourviewer' | 'toureditor';
}

export async function open(
	browser: Browser,
	base: string,
	story: string,
	options: OpenOptions = {},
): Promise<Opened> {
	const {
		mode = 'light',
		noWebgl,
		component = 'tourviewer',
		...rest
	} = options;
	const context = await browser.newContext({
		viewport: { width: 1440, height: 900 },
		...rest,
	});
	const page = await context.newPage();
	const problems = await watch(page);
	if (noWebgl)
		await page.addInitScript(() => {
			const get = HTMLCanvasElement.prototype.getContext;
			HTMLCanvasElement.prototype.getContext = function (
				this: HTMLCanvasElement,
				kind: string,
				settings?: unknown,
			) {
				return kind.startsWith('webgl') ? null : get.call(this, kind, settings);
			} as typeof get;
		});
	await page.goto(
		`${base}/iframe.html?id=atria-${component}--${story}&viewMode=story&globals=mode:${mode}`,
	);
	const root = component === 'tourviewer' ? '.atria-viewer' : '.atria-editor';
	await page.waitForSelector(root, { timeout: 30_000 });
	return { page, problems, close: () => context.close() };
}

/** Waits for the sharp photo and for the frame that draws it. */
export async function ready(page: Page): Promise<void> {
	await page.waitForSelector('.atria-canvas', { state: 'attached' });
	await page.waitForLoadState('networkidle');
	await page.waitForSelector('.atria-busy', { state: 'detached' });
	await page.waitForTimeout(400);
}

export const title = (page: Page) =>
	page.locator('.atria-title h2').innerText();

export const events = (page: Page) =>
	page.locator('[data-events]').textContent();
