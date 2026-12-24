import type { Browser, Locator } from 'playwright-core';
import type { Check } from './behaviours';
import { open, ready } from './story';

/** A place's name in the wide column: whole words, and nothing overflows. */
export async function placeName(
	browser: Browser,
	base: string,
	check: Check,
): Promise<void> {
	// The default width, and one near the narrowest with three columns.
	for (const width of [1440, 930]) await atWidth(browser, base, check, width);
}

async function atWidth(
	browser: Browser,
	base: string,
	check: Check,
	width: number,
) {
	const at = await open(browser, base, 'places', {
		component: 'toureditor',
		viewport: { width, height: 900 },
	});
	const { page } = at;
	await ready(page);
	const field = page.locator('.atria-ed-panel input').first();
	const name = page.locator('.atria-ed-pick-name').first();

	await field.fill('Bibliothèque');
	const lines = await linesOf(name);
	check(lines === 1, `${width}px: « Bibliothèque » is on one line (${lines})`);

	await field.fill('a'.repeat(60));
	const fits = await name.evaluate((node) => {
		const card = node.closest('.atria-ed-place');
		const column = node.closest('.atria-ed-places');
		if (!card || !column) return false;
		const menu = card.lastElementChild?.getBoundingClientRect();
		const edge = column.getBoundingClientRect().right;
		return (
			card.scrollWidth <= card.clientWidth &&
			column.scrollWidth <= column.clientWidth &&
			!!menu &&
			menu.right <= edge &&
			document.documentElement.scrollWidth <= window.innerWidth
		);
	});
	check(fits, `${width}px: a 60-letter word breaks inside the column`);
	check(at.problems.length === 0, `${width}px: clean ${at.problems.join(' ')}`);
	await at.close();
}

/** The lines a text is drawn on, from the boxes of its glyphs. */
function linesOf(text: Locator) {
	return text.evaluate((node) => {
		const range = document.createRange();
		range.selectNodeContents(node);
		return new Set(
			[...range.getClientRects()].map((box) => Math.round(box.top)),
		).size;
	});
}
