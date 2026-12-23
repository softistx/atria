import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { Browser, Page } from 'playwright-core';
import { type OpenOptions, open, ready } from './story';

interface Shot {
	name: string;
	story: string;
	options?: OpenOptions;
	act?: (page: Page) => Promise<void>;
}

const openPlaces = async (page: Page) => {
	const button = page.locator('.atria-open-places');
	if ((await button.count()) > 0) await button.click();
};

const SHOTS: Shot[] = [
	{ name: 'tour', story: 'tour' },
	{ name: 'sphere', story: 'sphere' },
	{ name: 'places', story: 'sphere', act: openPlaces },
	{
		name: 'info',
		story: 'tour',
		act: async (page) => {
			await page.locator('[data-marker="admin"]').focus();
			await page.waitForTimeout(1000);
			await page.keyboard.press('Enter');
		},
	},
	{ name: 'flat', story: 'flat' },
	{ name: 'panorama', story: 'panorama' },
	{ name: 'no-webgl', story: 'no-webgl', options: { noWebgl: true } },
	{ name: 'failed', story: 'failed-photo' },
	{ name: 'long', story: 'long-texts' },
];

export async function captures(
	browser: Browser,
	base: string,
	out: string,
): Promise<void> {
	await mkdir(out, { recursive: true });
	for (const shot of SHOTS)
		for (const [width, height] of [
			[360, 740],
			[1440, 900],
		] as const)
			for (const mode of ['light', 'dark'] as const) {
				const at = await open(browser, base, shot.story, {
					...shot.options,
					mode,
					viewport: { width, height },
				});
				const { page } = at;
				if (shot.name === 'no-webgl')
					await page.locator('.atria-gallery').waitFor();
				else if (shot.name === 'failed')
					await page.getByRole('alert').waitFor();
				else await ready(page);
				await shot.act?.(page);
				await page.waitForTimeout(600);
				await page.screenshot({
					path: join(out, `${shot.name}-${width}-${mode}.png`),
				});
				await at.close();
			}
}
