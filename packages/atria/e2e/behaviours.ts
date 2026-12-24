import type { Browser } from 'playwright-core';
import { actionLook } from './action';
import { overlays } from './overlays';
import { redCentre } from './pixels';
import { events, open, ready, title } from './story';

export type Check = (ok: boolean, label: string) => void;

export async function behaviours(
	browser: Browser,
	base: string,
	check: Check,
): Promise<void> {
	await projection(browser, base, check);
	await walking(browser, base, check);
	await keyboard(browser, base, check);
	await failures(browser, base, check);
	await embedded(browser, base, check);
	await overlays(browser, base, check);
	await actionLook(browser, base, check);
}

/** The arrow of a direction sits on the pixel the photo has there. */
async function projection(browser: Browser, base: string, check: Check) {
	for (const [width, height] of [
		[1440, 900],
		[360, 740],
	] as const) {
		const at = await open(browser, base, 'marker', {
			viewport: { width, height },
		});
		const { page } = at;
		await ready(page);
		// On a narrow view the mark is off screen: focusing its arrow turns to it.
		await page.locator('[data-marker="to-b"]').focus();
		await page.waitForTimeout(1200);
		const red = await redCentre(page);
		const marker = await page.locator('[data-marker="to-b"]').boundingBox();
		const dx = marker ? marker.x + marker.width / 2 - red.x : 999;
		const dy = marker ? marker.y + 28 - red.y : 999;
		check(
			red.count > 20 && Math.hypot(dx, dy) < 4,
			`${width}px: the arrow sits on its pixel (off by ${dx.toFixed(1)}, ${dy.toFixed(1)})`,
		);
		check(at.problems.length === 0, `marker: clean ${at.problems.join(' ')}`);
		await at.close();
	}
}

async function walking(browser: Browser, base: string, check: Check) {
	const at = await open(browser, base, 'tour');
	const { page } = at;
	await ready(page);
	check(
		(await title(page)) === 'Esplanade',
		'the tour starts on its first place',
	);
	await page.getByRole('button', { name: 'Aller à : Cour d’honneur' }).click();
	await ready(page);
	check((await title(page)) === 'Cour d’honneur', 'an arrow changes the place');
	check(
		await page.evaluate(
			() => document.activeElement?.classList.contains('atria-view') === true,
		),
		'focus moves to the view with the place',
	);

	const info = page.getByRole('button', {
		name: 'Information : Un campus à pied',
	});
	await info.focus();
	await page.keyboard.press('Enter');
	await page.getByRole('dialog').waitFor();
	await page.keyboard.press('Escape');
	check(
		(await page.getByRole('dialog').count()) === 0 &&
			(await info.evaluate((node) => node === document.activeElement)),
		'Escape closes the information and gives focus back',
	);

	const closed = page.locator('.atria-open-places');
	if (await closed.count()) await closed.click();
	await page.locator('.atria-place', { hasText: 'Grand amphi' }).click();
	await ready(page);
	check((await title(page)) === 'Grand amphi', 'the list changes the place');
	await page.getByRole('button', { name: 'Candidater' }).click();
	const seen = (await events(page)) ?? '';
	for (const event of [
		'tour-opened',
		'place-seen:cour',
		'info-opened:cour:walk',
		'action-pressed:amphi',
	])
		check(seen.includes(event), `reports ${event}`);
	check(
		(await page.locator('.atria-canvas').count()) === 1,
		'one canvas after three places',
	);
	check(at.problems.length === 0, `walk: clean ${at.problems.join(' ')}`);
	await at.close();
}

async function keyboard(browser: Browser, base: string, check: Check) {
	const at = await open(browser, base, 'sphere', { reducedMotion: 'reduce' });
	const { page } = at;
	await ready(page);
	const marker = page.locator('[data-marker="l2"]');
	const where = async () => (await marker.boundingBox())?.x ?? 0;
	await page.locator('.atria-view').focus();
	const start = await where();
	await page.keyboard.press('ArrowRight');
	await page.waitForTimeout(200);
	const turned = await where();
	check(turned < start - 20, 'ArrowRight turns the view');
	await page.keyboard.press('+');
	await page.waitForTimeout(200);
	check(Math.abs((await where()) - turned) > 1, '+ zooms');

	// Every arrow and information point is reached by Tab and comes into view.
	const ids: string[] = [];
	let visible = true;
	for (let i = 0; i < 12; i += 1) {
		await page.keyboard.press('Tab');
		const id = await page.evaluate(
			() => (document.activeElement as HTMLElement).dataset['marker'],
		);
		if (!id) continue;
		ids.push(id);
		await page.waitForTimeout(150);
		visible &&= await page.evaluate(
			() => !document.activeElement?.hasAttribute('data-off'),
		);
	}
	check(
		new Set(ids).size === 4,
		`Tab reaches every marker (${ids.join(', ')})`,
	);
	check(visible, 'a focused marker is on screen');
	for (const button of await page.locator('.atria-viewer button').all()) {
		const box = await button.boundingBox();
		if (box && (box.width < 44 || box.height < 44))
			check(false, `a target is under 44px: ${await button.innerHTML()}`);
	}
	check(at.problems.length === 0, `keys: clean ${at.problems.join(' ')}`);
	await at.close();
}

async function failures(browser: Browser, base: string, check: Check) {
	const none = await open(browser, base, 'no-webgl', { noWebgl: true });
	await none.page.locator('.atria-gallery').waitFor();
	check(
		(await none.page.locator('.atria-gallery figure').count()) === 6,
		'without WebGL the gallery lists the places',
	);
	const onward = none.page
		.locator('.atria-gallery figure')
		.first()
		.getByRole('button', { name: 'Aller à : Cour d’honneur' });
	await onward.click();
	await onward.click();
	await none.page.getByRole('button', { name: 'Candidater' }).click();
	const told = ((await events(none.page)) ?? '').split(' ');
	check(
		(await title(none.page)) === 'Cour d’honneur' &&
			told.filter((event) => event === 'place-seen:cour').length === 1,
		'in the gallery the place followed is shown, and told once',
	);
	check(
		told.includes('action-pressed:cour'),
		'in the gallery the action reports the place shown',
	);
	await none.close();

	const lost = await open(browser, base, 'sphere');
	await ready(lost.page);
	await lost.page.evaluate(() => {
		const canvas = document.querySelector('canvas') as HTMLCanvasElement;
		const lose = canvas
			.getContext('webgl2')
			?.getExtension('WEBGL_lose_context');
		(window as unknown as { lose: unknown }).lose = lose;
		lose?.loseContext();
	});
	await lost.page.locator('.atria-gallery').waitFor({ timeout: 8000 });
	check(true, 'a context lost for good shows the gallery');
	await lost.page.evaluate(() =>
		(window as unknown as { lose: WEBGL_lose_context }).lose.restoreContext(),
	);
	await lost.page
		.locator('.atria-gallery')
		.waitFor({ state: 'detached', timeout: 8000 });
	check(true, 'the view comes back with the context');
	await lost.close();

	const failed = await open(browser, base, 'failed-photo');
	const { page } = failed;
	await page.getByRole('alert').waitFor();
	await page.getByRole('button', { name: 'Réessayer' }).click();
	await page.getByRole('alert').waitFor();
	check(true, 'a failed photo says so, with Retry');
	await page.getByRole('button', { name: 'Aller à : Foyer étudiant' }).focus();
	await page.keyboard.press('Enter');
	await ready(page);
	check(
		(await page.getByRole('alert').count()) === 0,
		'the rest of the tour still works',
	);
	await failed.close();
}

async function embedded(browser: Browser, base: string, check: Check) {
	const at = await open(browser, base, 'embedded');
	const { page } = at;
	await ready(page);
	check(
		(await page
			.locator('.atria-view')
			.evaluate((node) => getComputedStyle(node).touchAction)) === 'pan-y',
		'embedded: a vertical swipe scrolls the page',
	);
	await page.mouse.move(700, 300);
	await page.mouse.wheel(0, 300);
	await page.waitForTimeout(400);
	check(
		(await page.evaluate(() => window.scrollY)) > 0,
		'embedded: the wheel scrolls the page',
	);
	check(at.problems.length === 0, `embedded: clean ${at.problems.join(' ')}`);
	await at.close();
}
