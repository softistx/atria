import { describe, expect, test } from 'bun:test';
import { createCanvas } from '@napi-rs/canvas';
import { blurRects, type PixelRect } from '../geometry';
import type { BlurArea, PhotoGeometry } from '../types';
import { grow, type Size } from './burn';
import {
	blur,
	checker,
	detail,
	difference,
	jpegOf,
	type Pixels,
	pixelsOf,
	SPHERE,
	secretPair,
	withMetadata,
} from './photos.fixtures';
import { type PreparedPhoto, preparePhoto } from './prepare';

const WIDTHS = [512, 1024, 2048];

const decoded = (photo: PreparedPhoto): Promise<Pixels[]> =>
	Promise.all(photo.variants.map((variant) => pixelsOf(variant.bytes)));

const areas = (
	blurs: readonly BlurArea[],
	size: Size,
	photo: PhotoGeometry = SPHERE,
): PixelRect[] =>
	blurs.flatMap((area) => blurRects(photo, area, size.width, size.height));

/**
 * Nothing of what differs between two originals is left in any variant, in the
 * area or round it.
 */
async function expectHidden(blurs: BlurArea[], widths = WIDTHS): Promise<void> {
	const [secret, plain] = await Promise.all(
		secretPair(2048, 1024, blurs).map(jpegOf),
	);
	const options = { blurs, widths };
	const burnt = await decoded(
		await preparePhoto(secret as Uint8Array, options),
	);
	const other = await decoded(await preparePhoto(plain as Uint8Array, options));
	const clear = await decoded(
		await preparePhoto(secret as Uint8Array, { widths }),
	);
	const clearOther = await decoded(
		await preparePhoto(plain as Uint8Array, { widths }),
	);
	for (const [index, pixels] of burnt.entries()) {
		const rects = areas(blurs, pixels);
		const unburnt = clear[index] as Pixels;
		// The control: without a blur the two differ, and show detail.
		const control = difference(unburnt, clearOther[index] as Pixels, rects);
		expect(control.mean).toBeGreaterThan(40);
		expect(detail(unburnt, rects)).toBeGreaterThan(15);
		// Burnt, up to the very edge of the area drawn, and no pixel of the
		// picture kept a trace of it.
		const same = other[index] as Pixels;
		expect(difference(pixels, same, rects).mean).toBeLessThan(4);
		const { width, height } = pixels;
		const all = [{ x: 0, y: 0, width, height }];
		expect(difference(pixels, same, all).max).toBeLessThan(24);
		expect(detail(pixels, rects)).toBeLessThan(detail(unburnt, rects) / 5);
	}
}

describe('preparePhoto', () => {
	test('leaves nothing of the area in any variant', async () => {
		await expectHidden([blur(10, 5, 60, 50)]);
	});

	test('leaves nothing when the photo is made smaller first', async () => {
		await expectHidden([blur(10, 5, 60, 50)], [512, 1024]);
	});

	test('pixelates a margin round the area too', async () => {
		const blurs = [blur(10, 5, 60, 50)];
		const [secret] = secretPair(2048, 1024, blurs);
		const bytes = await jpegOf(secret);
		const widths = [1024];
		const [burnt] = (await decoded(
			await preparePhoto(bytes, { blurs, widths }),
		)) as [Pixels];
		const [clear] = (await decoded(await preparePhoto(bytes, { widths }))) as [
			Pixels,
		];
		const [{ x, y, width, height }] = areas(blurs, burnt) as [PixelRect];
		const ring = [
			{ x: x - 8, y: y - 8, width: width + 16, height: 8 },
			{ x: x - 8, y: y + height, width: width + 16, height: 8 },
			{ x: x - 8, y, width: 8, height },
			{ x: x + width, y, width: 8, height },
		];
		expect(detail(clear, ring)).toBeGreaterThan(30);
		expect(detail(burnt, ring)).toBeLessThan(10);
	});

	test('covers an area across the seam', async () => {
		await expectHidden([blur(178, -10, 60, 50)]);
	});

	test('covers an area high up, widened', async () => {
		await expectHidden([blur(-40, 62, 40, 36)]);
	});

	test('covers overlapping areas', async () => {
		await expectHidden([blur(0, 0, 50, 45), blur(28, 14, 50, 45)]);
	});

	test('leaves the rest of the photo as it was', async () => {
		const blurs = [blur(30, 0, 40, 40)];
		const [secret] = secretPair(2048, 1024, blurs);
		const bytes = await jpegOf(secret);
		const widths = [2048];
		const [burnt] = await decoded(await preparePhoto(bytes, { blurs, widths }));
		const [clear] = await decoded(await preparePhoto(bytes, { widths }));
		const size = { width: 2048, height: 1024 };
		const [area] = areas(blurs, size).map((rect) =>
			grow(grow(rect, size), size),
		) as [PixelRect];
		const right = area.x + area.width;
		const outside = [
			{ x: 0, y: 0, width: area.x, height: 1024 },
			{ x: right, y: 0, width: 2048 - right, height: 1024 },
		];
		const change = difference(burnt as Pixels, clear as Pixels, outside);
		expect(change.mean).toBeLessThan(3);
		expect(change.max).toBeLessThan(40);
	});

	test('gives the widths asked, a placeholder and the key of the blurs', async () => {
		const surface = createCanvas(1600, 800);
		checker(surface.getContext('2d'), {
			x: 0,
			y: 0,
			width: 1600,
			height: 800,
		});
		const bytes = await jpegOf(surface);
		const photo = await preparePhoto(bytes, {
			widths: [4096, 400, 800],
			blurs: [blur(0, 0, 20, 20)],
		});
		expect(photo.variants.map(({ width, height }) => [width, height])).toEqual([
			[400, 200],
			[800, 400],
			[1600, 800],
		]);
		expect(photo).toMatchObject(SPHERE);
		expect(photo.placeholder).toStartWith('data:image/png;base64,');
		expect(photo.blurKey).toBe('v2:sphere,360,180,0|0,0,20,20');
		expect((await preparePhoto(bytes, { widths: [400] })).blurKey).toBe('none');
	});

	test('applies the EXIF orientation before the blurs', async () => {
		const blurs = [blur(0, 20, 30, 20)];
		const flat: PhotoGeometry = {
			kind: 'flat',
			hfov: 75,
			vfov: 113.8,
			centerPitch: 0,
		};
		const [upright] = secretPair(1024, 2048, blurs, {
			...flat,
			vfov: (Math.atan(Math.tan((75 * Math.PI) / 360) * 2) * 360) / Math.PI,
		});
		// Orientation 6 is shown a quarter turn clockwise: store it turned back.
		const stored = createCanvas(2048, 1024);
		const context = stored.getContext('2d');
		context.translate(0, 1024);
		context.rotate(-Math.PI / 2);
		context.drawImage(upright, 0, 0);
		const photo = await preparePhoto(withMetadata(await jpegOf(stored), 6), {
			blurs,
			widths: [1024],
		});
		expect(photo.kind).toBe('flat');
		const [pixels] = (await decoded(photo)) as [Pixels];
		expect([pixels.width, pixels.height]).toEqual([1024, 2048]);
		const rects = areas(blurs, pixels, photo);
		expect(detail(pixels, rects)).toBeLessThan(3);
		expect(
			detail(pixels, [{ x: 0, y: 1500, width: 200, height: 200 }]),
		).toBeGreaterThan(20);
	});

	test('drops GPS and every other metadata', async () => {
		const surface = createCanvas(800, 400);
		const input = withMetadata(await jpegOf(surface), 1);
		const markers = ['Exif', 'GPS-SECRET-PLACE', 'ns.adobe.com'];
		for (const marker of markers) {
			expect(Buffer.from(input).includes(marker)).toBe(true);
		}
		for (const blurs of [[], [blur(0, 0, 30, 30)]]) {
			const photo = await preparePhoto(input, { blurs, widths: [400, 800] });
			for (const variant of photo.variants) {
				for (const marker of markers) {
					expect(Buffer.from(variant.bytes).includes(marker)).toBe(false);
				}
			}
		}
	});

	test('takes a correction of the kind and the fields of view', async () => {
		const bytes = await jpegOf(createCanvas(800, 400));
		const photo = await preparePhoto(bytes, {
			kind: 'panorama',
			hfov: 200,
			widths: [400],
		});
		expect(photo).toMatchObject({ kind: 'panorama', hfov: 200, vfov: 55 });
		await expect(
			preparePhoto(bytes, { kind: 'flat', hfov: 200 }),
		).rejects.toMatchObject({ code: 'invalid-photo-options' });
	});

	test('refuses options it cannot follow', async () => {
		const bytes = await jpegOf(createCanvas(80, 40));
		await expect(preparePhoto(bytes, { widths: [] })).rejects.toMatchObject({
			code: 'invalid-photo-options',
		});
		await expect(
			preparePhoto(bytes, { blurs: [blur(0, 0, 0, 10)] }),
		).rejects.toMatchObject({ code: 'invalid-photo-options' });
		await expect(
			preparePhoto(bytes, {
				blurs: [blur(0, 0, 9, 9), blur(1, 1, 9, 9)],
				limits: { maxBlursPerPlace: 1 },
			}),
		).rejects.toMatchObject({ code: 'limit-reached' });
	});

	test('keeps going after a photo that fails', async () => {
		const bytes = await jpegOf(createCanvas(80, 40));
		const [failed, next] = await Promise.allSettled([
			preparePhoto(new Uint8Array(20)),
			preparePhoto(bytes),
		]);
		expect(failed.status).toBe('rejected');
		expect(next.status).toBe('fulfilled');
	});
});
