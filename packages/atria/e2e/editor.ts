import type { Browser, Page } from 'playwright-core';
import type { Check } from './behaviours';
import { type OpenOptions, open, ready } from './story';

export const openEditor = (
	browser: Browser,
	base: string,
	story: string,
	options: OpenOptions = {},
) => open(browser, base, story, { ...options, component: 'toureditor' });

export const draftOf = async (page: Page) =>
	JSON.parse((await page.locator('[data-draft]').textContent()) ?? '{}');

export const button = (page: Page, name: string) =>
	page.getByRole('button', { name, exact: true });

export const photoFile = (name: string) => ({
	name,
	mimeType: 'image/jpeg',
	buffer: Buffer.from('photo'),
});

export async function editor(
	browser: Browser,
	base: string,
	check: Check,
): Promise<void> {
	await uploading(browser, base, check);
	await editing(browser, base, check);
	await publishing(browser, base, check);
	await unpublishing(browser, base, check);
	await openingView(browser, base, check);
	await planRemoval(browser, base, check);
	await phone(browser, base, check);
}

async function uploading(browser: Browser, base: string, check: Check) {
	const at = await openEditor(browser, base, 'empty');
	const { page } = at;
	await page
		.locator('input[type="file"]')
		.first()
		.setInputFiles([photoFile('bad.jpg'), photoFile('main_hall.jpg')]);
	await page.getByRole('alert').waitFor();
	await page.locator('.atria-ed-place').waitFor();
	const { places } = await draftOf(page);
	check(
		places.length === 1 && places[0].names[0].label === 'main hall',
		'a damaged photo never stops the next one',
	);
	await button(page, 'Fermer').click();
	check(
		(await page.getByRole('alert').count()) === 0,
		'a refusal can be dismissed',
	);
	check(at.problems.length === 0, `uploads: clean ${at.problems.join(' ')}`);
	await at.close();
}

async function editing(browser: Browser, base: string, check: Check) {
	const at = await openEditor(browser, base, 'places');
	const { page } = at;
	await ready(page);
	const first = async () => (await draftOf(page)).places[0];

	await button(page, 'Info').click();
	check((await first()).infos.length === 2, 'an info point is added');
	const added = async () => (await first()).infos[1];
	const before = (await added()).at;
	const mark = page.getByRole('button', { name: 'Info sans titre' });
	await mark.focus();
	await page.keyboard.press('ArrowRight');
	check((await added()).at.yaw > before.yaw, 'the arrow keys move a mark');

	const box = await mark.boundingBox();
	if (box) {
		const x = box.x + box.width / 2;
		const y = box.y + box.height / 2;
		await page.mouse.move(x, y);
		await page.mouse.down();
		await page.mouse.move(x - 80, y + 30, { steps: 5 });
		await page.mouse.up();
	}
	check((await added()).at.yaw < before.yaw, 'a mark is dragged');

	await mark.focus();
	await page.keyboard.press('Delete');
	check((await first()).infos.length === 1, 'Delete removes it');
	await page.waitForTimeout(100);
	check(
		await page.evaluate(() => document.activeElement !== document.body),
		'and focus stays in the editor',
	);
	await button(page, 'Annuler').click();
	check((await first()).infos.length === 2, 'and the removal is undone');

	await button(page, 'Flou').click();
	await page
		.getByText('Préparation', { exact: false })
		.first()
		.waitFor({ timeout: 4000 });
	await page.waitForFunction(
		() => document.querySelector('[data-draft]')?.textContent?.includes('"v2:'),
		undefined,
		{ timeout: 8000 },
	);
	check(true, 'a new blur has the photo prepared again');

	for (const control of await page
		.locator('.atria-editor button:visible')
		.all()) {
		const size = await control.boundingBox();
		if (size && (size.width < 44 || size.height < 44))
			check(false, `a target is under 44px: ${await control.innerHTML()}`);
	}
	check(at.problems.length === 0, `editing: clean ${at.problems.join(' ')}`);
	await at.close();
}

async function publishing(browser: Browser, base: string, check: Check) {
	const blocked = await openEditor(browser, base, 'issues');
	await button(blocked.page, 'Publier').click();
	const issues = blocked.page.getByRole('dialog');
	await issues.waitFor();
	check(
		(await issues.getByRole('button', { name: 'Corriger' }).count()) > 0,
		'a blocked draft lists what to fix',
	);
	await issues.getByRole('button', { name: 'Corriger' }).first().click();
	await issues.waitFor({ state: 'detached' });
	check(true, 'Fix leads out of the list');
	await blocked.close();

	const at = await openEditor(browser, base, 'places');
	const { page } = at;
	await button(page, 'Publier').click();
	const dialog = page.getByRole('dialog');
	await dialog.getByRole('button', { name: 'Publier' }).click();
	await dialog.getByRole('alert').waitFor();
	check(true, 'publishing asks for the faces box first');
	await dialog.getByRole('checkbox').click();
	await dialog.getByRole('button', { name: 'Publier' }).click();
	await page.getByText('https://example.org/visite').waitFor();
	check(true, 'the published link is given');
	check(at.problems.length === 0, `publishing: clean ${at.problems.join(' ')}`);
	await at.close();
}

async function unpublishing(browser: Browser, base: string, check: Check) {
	const stuck = await openEditor(browser, base, 'unpublish-fails');
	await button(stuck.page, 'Partager').click();
	const dialog = stuck.page.getByRole('dialog');
	await dialog.getByRole('button', { name: 'Dépublier' }).click();
	await dialog.getByText('Dépublier la visite ?').waitFor();
	check(true, 'unpublishing is asked first');
	await dialog.getByRole('button', { name: 'Annuler' }).click();
	await dialog.getByText('https://example.org/visite').waitFor();
	check(true, 'Cancel keeps the tour online');
	await dialog.getByRole('button', { name: 'Dépublier' }).click();
	await dialog.getByRole('button', { name: 'Dépublier' }).click();
	await dialog.getByRole('alert').waitFor();
	check(
		(await dialog.getByText('Dépublier la visite ?').count()) === 1,
		'a failed unpublish stays on the question, with its error',
	);
	await stuck.close();

	const at = await openEditor(browser, base, 'published');
	await button(at.page, 'Partager').click();
	const confirm = at.page.getByRole('dialog');
	await confirm.getByRole('button', { name: 'Dépublier' }).click();
	await confirm.getByText('Dépublier la visite ?').waitFor();
	await confirm.getByRole('button', { name: 'Dépublier' }).click();
	await confirm.waitFor({ state: 'detached' });
	check(
		(await button(at.page, 'Partager').count()) === 0,
		'confirming takes it offline',
	);
	await at.close();
}

async function openingView(browser: Browser, base: string, check: Check) {
	const at = await openEditor(browser, base, 'places');
	const { page } = at;
	await ready(page);
	const answer = page.getByText('Vue d’ouverture enregistrée.');
	check((await answer.count()) === 0, 'no view is said saved before a press');
	await button(page, 'Garder la vue').click();
	await answer.waitFor();
	check(true, 'keeping the view is answered');
	await page.locator('.atria-ed-pick').nth(1).click();
	check((await answer.count()) === 0, 'the answer leaves with its place');
	await at.close();
}

async function planRemoval(browser: Browser, base: string, check: Check) {
	const at = await openEditor(browser, base, 'with-plan');
	const { page } = at;
	await ready(page);
	const before = await draftOf(page);
	await button(page, 'Retirer le plan').click();
	check(!(await draftOf(page)).plan, 'the plan is removed');
	await button(page, 'Annuler').click();
	const after = await draftOf(page);
	check(
		JSON.stringify(after) === JSON.stringify(before) ||
			(Boolean(after.plan) &&
				after.places.every(
					(place: { planPosition?: unknown }, index: number) =>
						JSON.stringify(place.planPosition) ===
						JSON.stringify(before.places[index].planPosition),
				)),
		'and undone, with the positions',
	);
	await at.close();
}

async function phone(browser: Browser, base: string, check: Check) {
	const at = await openEditor(browser, base, 'with-plan', {
		viewport: { width: 360, height: 740 },
	});
	const { page } = at;
	await ready(page);
	const wide = await page.evaluate(
		() => document.documentElement.scrollWidth > window.innerWidth,
	);
	check(!wide, '360px: no sideways scroll');
	const add = await button(page, 'Ajouter').boundingBox();
	const strip = await page.locator('.atria-ed-list').boundingBox();
	check(
		!!add && !!strip && add.y < strip.y + strip.height && add.width < 60,
		'360px: Add ends the strip, as an icon',
	);
	await button(page, 'Flou').click();
	const card = page.locator('.atria-ed-place[data-selected]');
	await card.getByText('Préparation').waitFor();
	const menu = await card
		.getByRole('button', { name: /Esplanade/ })
		.last()
		.boundingBox();
	const shown = await page.locator('.atria-ed-list').boundingBox();
	check(
		!!menu && !!shown && menu.x + menu.width <= shown.x + shown.width,
		'360px: a card with two badges keeps its menu in sight',
	);
	check(at.problems.length === 0, `phone: clean ${at.problems.join(' ')}`);
	await at.close();
}
