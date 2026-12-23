import { AtriaError } from '../errors';
import { type Limits, resolveLimits } from '../limits';
import { blurKeyOf } from '../publish';
import type { BlurArea, PhotoGeometry, PhotoKind } from '../types';
import { burn } from './burn';
import { loadCanvas } from './canvas';
import { type GeometryChoice, photoGeometry } from './geometry';
import { decodeError, readInfo, toBytes } from './inspect';
import { serialQueue } from './queue';
import { variantWidths } from './widths';

export interface PreparePhotoOptions {
	/** The blurs of the place, as drawn on a photo of the same geometry. */
	blurs?: readonly BlurArea[] | undefined;
	/** What the person corrected; read from the photo's size otherwise. */
	kind?: PhotoKind | undefined;
	hfov?: number | undefined;
	vfov?: number | undefined;
	centerPitch?: number | undefined;
	/** The widths to publish; `DEFAULT_WIDTHS` otherwise. */
	widths?: readonly number[] | undefined;
	limits?: Partial<Limits> | undefined;
}

export interface PreparedVariant {
	width: number;
	height: number;
	/** A WebP file without metadata, to store and give a URL. */
	bytes: Uint8Array;
	type: 'image/webp';
}

export interface PreparedPhoto extends PhotoGeometry {
	/** Smallest first. */
	variants: PreparedVariant[];
	/** A `data:image/png` URL. */
	placeholder: string;
	/** `blurKeyOf(blurs, geometry)` of these files: store it on the photo. */
	blurKey: string;
}

/** The quality of the intermediate JPEG, and of the published WebP. */
const MASTER_QUALITY = 95;
const WEBP_QUALITY = 80;

const oneAtATime = serialQueue();

function checkBlurs(blurs: readonly BlurArea[], limits: Limits): void {
	if (blurs.length > limits.maxBlursPerPlace) {
		throw new AtriaError(
			'limit-reached',
			`Limit reached: remove a blur, a place takes ${limits.maxBlursPerPlace}`,
		);
	}
	// A value that is not finite blurs the whole photo; an empty size would
	// blur nothing the person meant.
	if (blurs.some((blur) => blur.width <= 0 || blur.height <= 0)) {
		throw new AtriaError(
			'invalid-photo-options',
			'Invalid photo options: a blur needs a width and a height above 0',
		);
	}
}

async function prepare(
	bytes: Uint8Array,
	options: PreparePhotoOptions,
): Promise<PreparedPhoto> {
	const limits = resolveLimits(options.limits);
	const blurs = options.blurs ?? [];
	const info = await readInfo(bytes, limits);
	const photo = photoGeometry(info.width, info.height, {
		kind: options.kind,
		hfov: options.hfov,
		vfov: options.vfov,
		centerPitch: options.centerPitch,
	} satisfies GeometryChoice);
	checkBlurs(blurs, limits);
	const widths = variantWidths(info, options.widths);
	const top = widths.at(-1) as number;
	const canvas = blurs.length > 0 ? await loadCanvas() : null;

	try {
		// The original is decoded once. Everything published is made from
		// this copy, after the blurs are burnt into it.
		let master: Uint8Array = await new Bun.Image(bytes, {
			maxPixels: limits.maxPhotoPixels,
		})
			.resize(top)
			.jpeg({ quality: MASTER_QUALITY })
			.bytes();
		if (canvas) {
			master = await burn(canvas, master, photo, blurs, MASTER_QUALITY);
		}
		const variants: PreparedVariant[] = [];
		for (const width of widths) {
			const image = new Bun.Image(master);
			if (width < top) image.resize(width);
			const encoded = await image.webp({ quality: WEBP_QUALITY }).bytes();
			variants.push({
				width: image.width,
				height: image.height,
				bytes: encoded,
				type: 'image/webp',
			});
		}
		const smallest = variants[0] as PreparedVariant;
		const placeholder = await new Bun.Image(smallest.bytes).placeholder();
		return {
			...photo,
			variants,
			placeholder,
			blurKey: blurKeyOf([...blurs], photo),
		};
	} catch (error) {
		throw decodeError(error, limits);
	}
}

/**
 * Makes the files to publish from an original: oriented, resized, with the
 * blurs pixelated for good and no metadata. One photo at a time per process.
 */
export function preparePhoto(
	bytes: Uint8Array | ArrayBuffer,
	options: PreparePhotoOptions = {},
): Promise<PreparedPhoto> {
	return oneAtATime(() => prepare(toBytes(bytes), options));
}
