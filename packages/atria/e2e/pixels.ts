import type { Page } from 'playwright-core';

/** The centre of the red pixels of the canvas, in page pixels. */
export async function redCentre(
	page: Page,
): Promise<{ x: number; y: number; count: number }> {
	const box = await page.locator('.atria-canvas').boundingBox();
	if (!box) throw new Error('no canvas');
	// The markers lie over the square they are checked against.
	await page.locator('.atria-markers').evaluate((node) => {
		(node as HTMLElement).style.visibility = 'hidden';
	});
	const shot = await page.screenshot({ clip: box });
	await page.locator('.atria-markers').evaluate((node) => {
		(node as HTMLElement).style.visibility = '';
	});
	const found = await page.evaluate(async (data) => {
		const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
		const image = await createImageBitmap(new Blob([bytes]));
		const canvas = new OffscreenCanvas(image.width, image.height);
		const draw = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D;
		draw.drawImage(image, 0, 0);
		const { data: rgba } = draw.getImageData(0, 0, image.width, image.height);
		let x = 0;
		let y = 0;
		let count = 0;
		for (let i = 0; i < rgba.length; i += 4) {
			const [r = 0, g = 0, b = 0] = rgba.subarray(i, i + 3);
			if (r < 200 || g > 60 || b > 60) continue;
			x += (i / 4) % image.width;
			y += Math.floor(i / 4 / image.width);
			count += 1;
		}
		return { x: x / count, y: y / count, count, width: image.width };
	}, shot.toString('base64'));
	const scale = box.width / found.width;
	return {
		x: box.x + found.x * scale,
		y: box.y + found.y * scale,
		count: found.count,
	};
}
