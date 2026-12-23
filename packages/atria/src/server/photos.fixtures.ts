/* Photos made at run time for the specs: none is committed. */
import {
	type Canvas,
	createCanvas,
	loadImage,
	type SKRSContext2D,
} from '@napi-rs/canvas';
import { blurRects, type PixelRect } from '../geometry';
import type { BlurArea, PhotoGeometry } from '../types';

export const SPHERE: PhotoGeometry = {
	kind: 'sphere',
	hfov: 360,
	vfov: 180,
	centerPitch: 0,
};

export const blur = (
	yaw: number,
	pitch: number,
	width: number,
	height: number,
): BlurArea => ({
	id: `${yaw}/${pitch}`,
	at: { yaw, pitch },
	width,
	height,
});

/** Black and white squares of `square` pixels over `rect`. */
export function checker(
	context: SKRSContext2D,
	rect: PixelRect,
	square = 8,
): void {
	const right = rect.x + rect.width;
	const bottom = rect.y + rect.height;
	for (let y = Math.floor(rect.y / square) * square; y < bottom; y += square) {
		for (let x = Math.floor(rect.x / square) * square; x < right; x += square) {
			const left = Math.max(x, rect.x);
			const top = Math.max(y, rect.y);
			context.fillStyle = (x / square + y / square) % 2 ? '#fff' : '#000';
			context.fillRect(
				left,
				top,
				Math.min(x + square, right) - left,
				Math.min(y + square, bottom) - top,
			);
		}
	}
}

/**
 * Two photos that differ only inside the blurs: a checkerboard in one (the
 * secret), a flat grey of the same mean in the other.
 */
export function secretPair(
	width: number,
	height: number,
	blurs: readonly BlurArea[],
	photo: PhotoGeometry = SPHERE,
): [Canvas, Canvas] {
	const make = (secret: boolean): Canvas => {
		const surface = createCanvas(width, height);
		const context = surface.getContext('2d');
		checker(context, { x: 0, y: 0, width, height });
		for (const area of blurs) {
			for (const rect of blurRects(photo, area, width, height)) {
				if (secret) {
					// The checkerboard one square over: every pixel inverted.
					context.save();
					context.beginPath();
					context.rect(rect.x, rect.y, rect.width, rect.height);
					context.clip();
					context.translate(8, 0);
					checker(context, {
						x: rect.x - 8,
						y: rect.y,
						width: rect.width,
						height: rect.height,
					});
					context.restore();
				} else {
					context.fillStyle = 'rgb(128, 128, 128)';
					context.fillRect(rect.x, rect.y, rect.width, rect.height);
				}
			}
		}
		return surface;
	};
	return [make(true), make(false)];
}

export const jpegOf = async (surface: Canvas): Promise<Uint8Array> =>
	new Uint8Array(await surface.encode('jpeg', 95));

export interface Pixels {
	width: number;
	height: number;
	/** The red channel, which is the grey of these photos. */
	at(x: number, y: number): number;
}

export async function pixelsOf(bytes: Uint8Array): Promise<Pixels> {
	const image = await loadImage(Buffer.from(bytes));
	const surface = createCanvas(image.width, image.height);
	const context = surface.getContext('2d');
	context.drawImage(image, 0, 0);
	const { data } = context.getImageData(0, 0, image.width, image.height);
	const { width, height } = image;
	return {
		width,
		height,
		at: (x, y) => data[(y * width + x) * 4] as number,
	};
}

/** The mean step between neighbours within the rectangles: the detail left. */
export function detail(pixels: Pixels, rects: readonly PixelRect[]): number {
	let sum = 0;
	let count = 0;
	for (const rect of rects) {
		for (let y = rect.y; y < rect.y + rect.height - 1; y++) {
			for (let x = rect.x; x < rect.x + rect.width - 1; x++) {
				const here = pixels.at(x, y);
				sum += Math.abs(here - pixels.at(x + 1, y));
				sum += Math.abs(here - pixels.at(x, y + 1));
				count += 2;
			}
		}
	}
	return sum / count;
}

/** The mean and the largest difference of two pictures within rectangles. */
export function difference(
	a: Pixels,
	b: Pixels,
	rects: readonly PixelRect[],
): { mean: number; max: number } {
	let sum = 0;
	let max = 0;
	let count = 0;
	for (const rect of rects) {
		for (let y = rect.y; y < rect.y + rect.height; y++) {
			for (let x = rect.x; x < rect.x + rect.width; x++) {
				const step = Math.abs(a.at(x, y) - b.at(x, y));
				sum += step;
				max = Math.max(max, step);
				count++;
			}
		}
	}
	return { mean: sum / count, max };
}

const u16 = (value: number) => [value >> 8, value & 0xff];
const u32 = (value: number) => [...u16(value >>> 16), ...u16(value & 0xffff)];
const ascii = (text: string) => [...Buffer.from(text, 'latin1')];

/** A JPEG with an EXIF orientation, a GPS block and an XMP packet. */
export function withMetadata(
	jpeg: Uint8Array,
	orientation: number,
	secret = 'GPS-SECRET-PLACE',
): Uint8Array {
	const entry = (tag: number, type: number, count: number, value: number[]) => [
		...u16(tag),
		...u16(type),
		...u32(count),
		...value,
	];
	// Header (8), IFD0 with two entries (30), GPS IFD with one (18), the text.
	const text = ascii(`${secret}\0`);
	const tiff = [
		...ascii('MM'),
		...u16(42),
		...u32(8),
		...u16(2),
		...entry(0x0112, 3, 1, [...u16(orientation), 0, 0]),
		...entry(0x8825, 4, 1, u32(38)),
		...u32(0),
		...u16(1),
		...entry(0x001b, 7, text.length, u32(56)),
		...u32(0),
		...text,
	];
	const app1 = (body: number[]) => [
		0xff,
		0xe1,
		...u16(body.length + 2),
		...body,
	];
	const segments = [
		...app1([...ascii('Exif\0\0'), ...tiff]),
		...app1(ascii(`http://ns.adobe.com/xap/1.0/\0<x:xmpmeta>${secret}`)),
	];
	return new Uint8Array([0xff, 0xd8, ...segments, ...jpeg.subarray(2)]);
}

/** A PNG whose header claims a size, with no pixels behind it. */
export function claimedPng(width: number, height: number): Uint8Array {
	const chunk = (type: string, body: number[]) => {
		const data = [...ascii(type), ...body];
		return [
			...u32(body.length),
			...data,
			...u32(Bun.hash.crc32(new Uint8Array(data))),
		];
	};
	return new Uint8Array([
		0x89,
		...ascii('PNG\r\n\x1a\n'),
		...chunk('IHDR', [...u32(width), ...u32(height), 8, 2, 0, 0, 0]),
		...chunk('IDAT', [0x78, 0x9c, 3, 0, 0, 0, 0, 1]),
		...chunk('IEND', []),
	]);
}
