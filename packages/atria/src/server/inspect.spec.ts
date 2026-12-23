import { describe, expect, test } from 'bun:test';
import { createCanvas } from '@napi-rs/canvas';
import { inspectPhoto } from './inspect';
import { claimedPng, jpegOf, withMetadata } from './photos.fixtures';
import { preparePhoto } from './prepare';
import { variantWidths } from './widths';

const jpeg = (width: number, height: number) =>
	jpegOf(createCanvas(width, height));

describe('inspectPhoto', () => {
	test('reads the kind from the shape', async () => {
		expect(await inspectPhoto(await jpeg(800, 400))).toEqual({
			width: 800,
			height: 400,
			format: 'jpeg',
			kind: 'sphere',
			hfov: 360,
			vfov: 180,
			centerPitch: 0,
		});
		expect(await inspectPhoto(await jpeg(1200, 300))).toMatchObject({
			kind: 'panorama',
			hfov: 220,
			vfov: 55,
		});
		expect(await inspectPhoto(await jpeg(4000, 400))).toMatchObject({
			hfov: 340,
		});
		const flat = await inspectPhoto(await jpeg(400, 300));
		expect(flat).toMatchObject({ kind: 'flat', hfov: 75 });
		expect(flat.vfov).toBeCloseTo(59.84, 1);
	});

	test('gives the oriented size', async () => {
		const turned = withMetadata(await jpeg(400, 200), 6);
		expect(await inspectPhoto(turned)).toMatchObject({
			width: 200,
			height: 400,
			kind: 'flat',
		});
	});

	test('takes PNG and WebP', async () => {
		for (const format of ['png', 'webp'] as const) {
			const bytes = new Uint8Array(
				await createCanvas(80, 40).encode(format as 'png'),
			);
			expect((await inspectPhoto(bytes)).format).toBe(format);
		}
	});

	test('refuses other types', async () => {
		const others = [
			'<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"/>',
			'GIF89a\x01\x00\x01\x00\x00\x00\x00;',
			'\x00\x00\x00\x18ftypheic\x00\x00\x00\x00',
			'not a photo at all',
			'',
		];
		for (const text of others) {
			await expect(
				inspectPhoto(Buffer.from(text, 'latin1')),
			).rejects.toMatchObject({ code: 'unsupported-photo' });
		}
	});

	test('refuses a file cut short', async () => {
		const canvas = createCanvas(400, 200);
		for (const format of ['jpeg', 'png', 'webp'] as const) {
			const whole = await canvas.encode(format as 'png');
			await expect(
				inspectPhoto(whole.subarray(0, whole.length - 12)),
			).rejects.toMatchObject({ code: 'damaged-photo' });
		}
		// The EXIF block's own end marker does not make a cut photo whole.
		const cut = withMetadata(await jpeg(400, 200), 1);
		await expect(
			preparePhoto(cut.subarray(0, cut.length - 40)),
		).rejects.toMatchObject({ code: 'damaged-photo' });
	});

	test('reports a file that lies about its pixels as damaged', async () => {
		await expect(preparePhoto(claimedPng(400, 200))).rejects.toMatchObject({
			code: 'damaged-photo',
		});
	});

	test('checks the limits before decoding', async () => {
		// No pixels behind these headers: decoding them would say "damaged".
		for (const bytes of [claimedPng(20_000, 10_000), claimedPng(40_000, 2)]) {
			await expect(inspectPhoto(bytes)).rejects.toMatchObject({
				code: 'photo-too-large',
			});
			await expect(preparePhoto(bytes)).rejects.toMatchObject({
				code: 'photo-too-large',
			});
		}
		await expect(
			inspectPhoto(claimedPng(400, 200), { limits: { maxPhotoBytes: 10 } }),
		).rejects.toThrow('Photo too large: send at most 10 bytes');
		await expect(
			inspectPhoto(claimedPng(400, 200), { limits: { maxPhotoPixels: 100 } }),
		).rejects.toThrow('Photo too large: send at most 100 pixels');
	});
});

describe('variantWidths', () => {
	test('never widens a photo, nor passes what WebP holds', () => {
		expect(variantWidths({ width: 3000, height: 1500 })).toEqual([
			1024, 2048, 3000,
		]);
		expect(variantWidths({ width: 4000, height: 25_000 }, [4000])).toEqual([
			2621,
		]);
	});
});
