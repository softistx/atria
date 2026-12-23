import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { Browser, Page } from 'playwright-core';
import { button, openEditor, photoFile } from './editor';
import { ready } from './story';

interface Shot {
	name: string;
	story: string;
	act?: (page: Page) => Promise<void>;
}

const publishDialog = async (page: Page) => {
	await button(page, 'Publier').click();
	await page.getByRole('dialog').waitFor();
};

const SHOTS: Shot[] = [
	{ name: 'empty', story: 'empty' },
	{ name: 'places', story: 'places' },
	{
		name: 'arrow',
		story: 'places',
		act: (page) => button(page, 'Flèche').click(),
	},
	{
		name: 'info',
		story: 'places',
		act: (page) => button(page, 'Info').click(),
	},
	{
		name: 'blurs',
		story: 'places',
		act: (page) => button(page, 'Flou').click(),
	},
	{
		name: 'plan',
		story: 'with-plan',
		act: (page) => page.locator('.atria-ed-plan').scrollIntoViewIfNeeded(),
	},
	{
		name: 'unpublish',
		story: 'published',
		act: async (page) => {
			await button(page, 'Partager').click();
			const dialog = page.getByRole('dialog');
			await dialog.getByRole('button', { name: 'Dépublier' }).click();
			await dialog.getByText('Dépublier la visite ?').waitFor();
		},
	},
	{ name: 'issues', story: 'issues', act: publishDialog },
	{ name: 'publish', story: 'places', act: publishDialog },
	{
		name: 'published',
		story: 'places',
		act: async (page) => {
			await publishDialog(page);
			const dialog = page.getByRole('dialog');
			await dialog.getByRole('checkbox').click();
			await dialog.getByRole('button', { name: 'Publier' }).click();
			await page.getByText('https://example.org/visite').waitFor();
		},
	},
	{
		name: 'upload-error',
		story: 'places',
		act: async (page) => {
			await page
				.locator('input[type="file"]')
				.first()
				.setInputFiles([photoFile('bad.jpg')]);
			await page.getByRole('alert').waitFor();
		},
	},
	{
		name: 'preview',
		story: 'places',
		act: async (page) => {
			await button(page, 'Aperçu').click();
			await page.locator('.atria-viewer .atria-canvas').waitFor({
				state: 'attached',
			});
			await page.waitForTimeout(1500);
		},
	},
];

export async function editorCaptures(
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
				const at = await openEditor(browser, base, shot.story, {
					mode,
					viewport: { width, height },
				});
				const { page } = at;
				if (shot.name !== 'empty') await ready(page);
				try {
					await shot.act?.(page);
				} catch (error) {
					console.error(`${shot.name}-${width}-${mode}`, String(error));
				}
				await page.waitForTimeout(600);
				await page.screenshot({
					path: join(out, `${shot.name}-${width}-${mode}.png`),
				});
				// The whole page, to look at what is under the first screen.
				if (width === 360 && mode === 'light')
					await page.screenshot({
						path: join(out, `${shot.name}-${width}-full.png`),
						fullPage: true,
					});
				await at.close();
			}
}
