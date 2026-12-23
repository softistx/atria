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
	await button(page, 'Annuler').click();
	check((await first()).infos.length === 2, 'and the removal is undone');

	await button(page, 'Flou').click();
	await page
		.getByText('Préparation', { exact: false })
		.first()
		.waitFor({ timeout: 4000 });
	await page.waitForFunction(
		() => document.querySelector('[data-draft]')?.textContent?.includes('"v1:'),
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
	check(at.problems.length === 0, `phone: clean ${at.problems.join(' ')}`);
	await at.close();
}
