import type { Browser, Page } from 'playwright-core';
import type { Check } from './behaviours';
import { open, ready } from './story';

/** What lies over the view: the hint, and the places' small pictures. */
export async function overlays(
	browser: Browser,
	base: string,
	check: Check,
): Promise<void> {
	await hint(browser, base, check);
	await thumbnails(browser, base, check);
}

/** The hint never lies over an open list or information. */
async function hint(browser: Browser, base: string, check: Check) {
	const phone = { viewport: { width: 360, height: 740 } };
	for (const [what, press] of [
		['the places list', (page: Page) => page.locator('.atria-open-places')],
		['an information', (page: Page) => page.locator('[data-marker="admin"]')],
	] as const) {
		const at = await open(browser, base, 'tour', phone);
		const { page } = at;
		await ready(page);
		const shown = page.locator('.atria-hint');
		check((await shown.count()) === 1, 'the hint shows on arrival');
		await press(page).focus();
		await page.keyboard.press('Enter');
		await page.waitForTimeout(200);
		check((await shown.count()) === 0, `the hint leaves for ${what}`);
		await at.close();
	}
	const wide = await open(browser, base, 'tour');
	await ready(wide.page);
	check(
		(await wide.page.locator('.atria-hint').count()) === 0,
		'no hint over the list a wide view opens with',
	);
	await wide.close();
}

/** A thumbnail that cannot be loaded is an icon tile, never a broken image. */
async function thumbnails(browser: Browser, base: string, check: Check) {
	for (const [where, noWebgl] of [
		['the list', false],
		['the gallery', true],
	] as const) {
		const at = await open(browser, base, 'failed-photo', { noWebgl });
		const { page } = at;
		await page.locator('.atria-thumbnail-none').waitFor();
		const broken = await page
			.locator('img.atria-thumbnail')
			.evaluateAll(
				(images) =>
					(images as HTMLImageElement[]).filter(
						(image) => image.complete && image.naturalWidth === 0,
					).length,
			);
		check(broken === 0, `${where}: no broken thumbnail`);
		await at.close();
	}
}
