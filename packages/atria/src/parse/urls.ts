import { type Reader, refuse } from './fields';

// Browsers drop tabs and newlines and read a backslash as a slash, so either
// could turn a path into an address of another site: both are refused.
const UNSAFE = /[\s\p{Cc}\\]/u;

/** The most characters of an address, and of a placeholder. */
const LONGEST_URL = 4096;
const LONGEST_PLACEHOLDER = 65_536;

const isWeb = (value: string): boolean =>
	/^https?:\/\//i.test(value) && URL.canParse(value);

const isAddress = (value: unknown): value is string =>
	typeof value === 'string' &&
	value.length <= LONGEST_URL &&
	!UNSAFE.test(value);

/** A link a visitor follows: `http:` or `https:` only. */
export const linkUrl: Reader<string> = (value, path) =>
	isAddress(value) && isWeb(value)
		? value
		: refuse(path, 'an http: or https: link');

/** A photo or plan: `http(s)`, or a path of the same origin. */
export const mediaUrl: Reader<string> = (value, path) =>
	isAddress(value) &&
	(isWeb(value) || (value.startsWith('/') && !value.startsWith('//')))
		? value
		: refuse(path, 'an http(s) URL or a path starting with a single "/"');

export const dataImageUrl: Reader<string> = (value, path) =>
	typeof value === 'string' &&
	value.length <= LONGEST_PLACEHOLDER &&
	/^data:image\/(png|jpeg|webp|gif|avif)[;,]/i.test(value)
		? value
		: refuse(path, 'a small data:image/ URL of a PNG, JPEG, WebP, GIF or AVIF');
