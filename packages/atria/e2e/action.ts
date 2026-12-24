import type { Browser, Locator } from 'playwright-core';
import type { Check } from './behaviours';
import { open, ready } from './story';

/** The action stays filled and legible; the close button keeps the card surface. */
export async function actionLook(
	browser: Browser,
	base: string,
	check: Check,
): Promise<void> {
	for (const mode of ['light', 'dark'] as const) {
		// The one story that has both a close button and an action.
		const at = await open(browser, base, 'closable', { mode });
		const { page } = at;
		await ready(page);
		const action = page.locator('.atria-top > .atria-end');
		const states = {
			rest: async () => {},
			hover: () => action.hover(),
			focus: async () => {
				await page.mouse.move(0, 0);
				await page.locator('.atria-top > button').first().focus();
				await page.keyboard.press('Tab');
			},
		};
		for (const [state, reach] of Object.entries(states)) {
			await reach();
			await page.waitForTimeout(400);
			const look = await measure(action);
			check(
				look.filled && look.label >= 4.5 && look.icon >= 4.5,
				`${mode}, ${state}: the action is filled (${look.filled}), label ${look.label.toFixed(1)}:1, icon ${look.icon.toFixed(1)}:1`,
			);
		}
		const close = await measure(page.getByRole('button', { name: 'Quitter la visite' }));
		check(
			close.card && close.primaryText,
			`${mode}: the close button keeps the card surface and primary text`,
		);
		await at.close();
	}
}

/** The colours a button is painted with, compared as the sRGB pixels drawn. */
function measure(button: Locator) {
	return button.evaluate((node) => {
		const draw = document
			.createElement('canvas')
			.getContext('2d', { willReadFrequently: true });
		if (!draw) throw new Error('no 2d context');
		const paint = (...colours: string[]) => {
			for (const colour of colours) {
				draw.fillStyle = colour;
				draw.fillRect(0, 0, 1, 1);
			}
			return [...draw.getImageData(0, 0, 1, 1).data.subarray(0, 3)];
		};
		const luminance = (rgb: number[]) => {
			const [r = 0, g = 0, b = 0] = rgb.map((value) => {
				const c = value / 255;
				return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
			});
			return 0.2126 * r + 0.7152 * g + 0.0722 * b;
		};
		const token = (name: string) =>
			paint(getComputedStyle(node).getPropertyValue(name)).join();
		const background = getComputedStyle(node).backgroundColor;
		const contrast = (element: Element) => {
			const under = paint('white', background);
			const over = paint(
				'white',
				background,
				getComputedStyle(element).color,
			);
			const [low = 0, high = 0] = [luminance(under), luminance(over)].sort(
				(a, b) => a - b,
			);
			return (high + 0.05) / (low + 0.05);
		};
		const icon = node.querySelector('[aria-hidden]');
		return {
			filled: paint(background).join() !== token('--card'),
			card: paint(background).join() === token('--card'),
			primaryText:
				paint(getComputedStyle(node).color).join() === token('--primary'),
			label: contrast(node),
			icon: icon ? contrast(icon) : 0,
		};
	});
}
