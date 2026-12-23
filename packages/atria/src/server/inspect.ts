import { AtriaError } from '../errors';
import { type Limits, resolveLimits } from '../limits';
import type { PhotoGeometry } from '../types';
import { photoGeometry } from './geometry';
import { damaged, type PhotoFormat, sniff } from './sniff';

export interface PhotoInfo extends PhotoGeometry {
	/** Pixels, once the EXIF orientation is applied. */
	width: number;
	height: number;
	format: PhotoFormat;
}

export interface InspectOptions {
	limits?: Partial<Limits> | undefined;
}

/**
 * The longest side taken. It bounds the memory a decoder needs for one row,
 * which the pixel count alone does not.
 */
const MAX_SIDE = 32_767;

export function tooLarge(what: string): AtriaError {
	return new AtriaError('photo-too-large', `Photo too large: ${what}`);
}

/** A decoder's error as one of the package's; anything else as it is. */
export function decodeError(error: unknown, limits: Limits): unknown {
	const code = (error as { code?: unknown } | null)?.code;
	if (code === 'ERR_IMAGE_TOO_MANY_PIXELS') {
		return tooLarge(`send at most ${limits.maxPhotoPixels} pixels`);
	}
	return typeof code === 'string' && code.startsWith('ERR_IMAGE_')
		? damaged()
		: error;
}

export async function readInfo(
	bytes: Uint8Array,
	limits: Limits,
): Promise<PhotoInfo> {
	if (bytes.byteLength > limits.maxPhotoBytes) {
		throw tooLarge(`send at most ${limits.maxPhotoBytes} bytes`);
	}
	const format = sniff(bytes);
	let size: { width: number; height: number };
	try {
		// Reads the header only; the size given is the oriented one.
		size = await new Bun.Image(bytes, {
			maxPixels: limits.maxPhotoPixels,
		}).metadata();
	} catch (error) {
		throw decodeError(error, limits);
	}
	const { width, height } = size;
	if (width * height > limits.maxPhotoPixels) {
		throw tooLarge(`send at most ${limits.maxPhotoPixels} pixels`);
	}
	if (Math.max(width, height) > MAX_SIDE) {
		throw tooLarge(`send at most ${MAX_SIDE} pixels on a side`);
	}
	return { width, height, format, ...photoGeometry(width, height) };
}

export const toBytes = (bytes: Uint8Array | ArrayBuffer): Uint8Array =>
	bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);

/**
 * What a photo is, from its header: nothing is decoded. It refuses a file that
 * is too large, of another type or cut short.
 */
export function inspectPhoto(
	bytes: Uint8Array | ArrayBuffer,
	options: InspectOptions = {},
): Promise<PhotoInfo> {
	return readInfo(toBytes(bytes), resolveLimits(options.limits));
}
