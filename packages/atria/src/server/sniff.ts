import { AtriaError } from '../errors';

/*
 * What the bytes are, read from the container only. Nothing is decoded, so a
 * file of another type or cut short is refused before it costs any memory.
 * `Bun.Image` alone would take a GIF or a HEIC, and would fill a cut JPEG
 * with grey.
 */

export type PhotoFormat = 'jpeg' | 'png' | 'webp';

export function unsupported(): AtriaError {
	return new AtriaError(
		'unsupported-photo',
		'Unsupported photo: send a JPEG, PNG or WebP file',
	);
}

export function damaged(): AtriaError {
	return new AtriaError(
		'damaged-photo',
		'Damaged photo: the file is cut short or does not decode, send it again',
	);
}

const startsWith = (bytes: Uint8Array, at: number, expected: string): boolean =>
	[...expected].every(
		(character, index) => bytes[at + index] === character.charCodeAt(0),
	);

/** An end marker after the first scan; the EXIF thumbnail's own is skipped. */
function jpegIsWhole(bytes: Uint8Array): boolean {
	let at = 2;
	while (at + 3 < bytes.length) {
		if (bytes[at] !== 0xff) return false;
		const marker = bytes[at + 1] as number;
		// A fill byte, or a marker without a length.
		if (marker === 0xff) at += 1;
		else if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) at += 2;
		else if (marker === 0xda) {
			// In the scan data every 0xff is stuffed, so this pair is a marker.
			for (let end = bytes.indexOf(0xff, at + 2); end !== -1; ) {
				if (bytes[end + 1] === 0xd9) return true;
				end = bytes.indexOf(0xff, end + 1);
			}
			return false;
		} else {
			at += 2 + (((bytes[at + 2] as number) << 8) | (bytes[at + 3] as number));
		}
	}
	return false;
}

function pngIsWhole(bytes: Uint8Array): boolean {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	for (let at = 8; at + 12 <= bytes.length; ) {
		if (startsWith(bytes, at + 4, 'IEND')) return true;
		at += 12 + view.getUint32(at);
	}
	return false;
}

function webpIsWhole(bytes: Uint8Array): boolean {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	return view.getUint32(4, true) + 8 <= bytes.length;
}

/** The format of a whole file, or `unsupported-photo` / `damaged-photo`. */
export function sniff(bytes: Uint8Array): PhotoFormat {
	let format: PhotoFormat;
	let whole: (bytes: Uint8Array) => boolean;
	if (startsWith(bytes, 0, '\xff\xd8\xff')) {
		[format, whole] = ['jpeg', jpegIsWhole];
	} else if (startsWith(bytes, 0, '\x89PNG\r\n\x1a\n')) {
		[format, whole] = ['png', pngIsWhole];
	} else if (startsWith(bytes, 0, 'RIFF') && startsWith(bytes, 8, 'WEBP')) {
		[format, whole] = ['webp', webpIsWhole];
	} else {
		throw unsupported();
	}
	if (bytes.length < 16 || !whole(bytes)) throw damaged();
	return format;
}
