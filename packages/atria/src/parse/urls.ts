import { type Reader, refuse } from './fields';

// Browsers drop tabs and newlines and read a backslash as a slash, so either
// could turn a path into an address of another site: both are refused.
const UNSAFE = /[\s\p{Cc}\\]/u;

const isWeb = (value: string): boolean =>
	/^https?:\/\//i.test(value) && URL.canParse(value);

/** A link a visitor follows: `http:` or `https:` only. */
export const linkUrl: Reader<string> = (value, path) =>
	typeof value === 'string' && !UNSAFE.test(value) && isWeb(value)
		? value
		: refuse(path, 'an http: or https: link');

/** A photo or plan: `http(s)`, or a path of the same origin. */
export const mediaUrl: Reader<string> = (value, path) =>
	typeof value === 'string' &&
	!UNSAFE.test(value) &&
	(isWeb(value) || (value.startsWith('/') && !value.startsWith('//')))
		? value
		: refuse(path, 'an http(s) URL or a path starting with a single "/"');

export const dataImageUrl: Reader<string> = (value, path) =>
	typeof value === 'string' && /^data:image\/[a-z0-9.+-]+[;,]/i.test(value)
		? value
		: refuse(path, 'a data:image/ URL');
