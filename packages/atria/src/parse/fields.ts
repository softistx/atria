/* Strict readers of unknown data: each names the path it refuses. */

import { AtriaError } from '../errors';
import type { Direction, Label } from '../types';

export type Reader<T> = (value: unknown, path: string) => T;

export function refuse(path: string, expected: string): never {
	throw new AtriaError(
		'invalid-tour',
		`Invalid tour: ${path || 'the value'} must be ${expected}`,
		{ path },
	);
}

export function object(
	value: unknown,
	path: string,
): Readonly<Record<string, unknown>> {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		refuse(path, 'an object');
	}
	return value as Readonly<Record<string, unknown>>;
}

export function list<T>(value: unknown, path: string, item: Reader<T>): T[] {
	if (!Array.isArray(value)) refuse(path, 'a list');
	// Array.from visits holes too, so a sparse list is refused.
	return Array.from(value as unknown[], (entry, index) =>
		item(entry, `${path}[${index}]`),
	);
}

/** Refuses the second item with a key already seen. */
export function unique<T>(
	items: readonly T[],
	keyOf: (item: T) => string,
	seen: Set<string>,
	pathOf: (index: number) => string,
): void {
	items.forEach((item, index) => {
		const key = keyOf(item);
		if (seen.has(key)) refuse(pathOf(index), `unique, not "${key}" again`);
		seen.add(key);
	});
}

/** The most characters of a label, and of an id or a language. */
const LONGEST_TEXT = 5000;
const LONGEST_NAME = 200;
/** A blur key holds every blur of a place, so an app's limit can make it long. */
const LONGEST_BLUR_KEY = 65_536;

export const text: Reader<string> = (value, path) =>
	typeof value === 'string' && value.length <= LONGEST_TEXT
		? value
		: refuse(path, `a string of at most ${LONGEST_TEXT} characters`);

export const blurKeyText: Reader<string> = (value, path) =>
	typeof value === 'string' && value.length <= LONGEST_BLUR_KEY
		? value
		: refuse(path, `a string of at most ${LONGEST_BLUR_KEY} characters`);

export const name: Reader<string> = (value, path) =>
	typeof value === 'string' && value !== '' && value.length <= LONGEST_NAME
		? value
		: refuse(path, `a non-empty string of at most ${LONGEST_NAME} characters`);

export function between(min: number, max: number): Reader<number> {
	return (value, path) =>
		typeof value === 'number' && value >= min && value <= max
			? value
			: refuse(path, `a number from ${min} to ${max}`);
}

export const pixels: Reader<number> = (value, path) =>
	Number.isSafeInteger(value) && (value as number) > 0
		? (value as number)
		: refuse(path, 'a positive whole number');

export const direction: Reader<Direction> = (value, path) => {
	const source = object(value, path);
	return {
		yaw: between(-180, 180)(source['yaw'], `${path}.yaw`),
		pitch: between(-90, 90)(source['pitch'], `${path}.pitch`),
	};
};

export const labels: Reader<Label[]> = (value, path) => {
	const entries = list(value, path, (entry, at) => {
		const source = object(entry, at);
		return {
			language: name(source['language'], `${at}.language`),
			label: text(source['label'], `${at}.label`),
		};
	});
	unique(
		entries,
		(entry) => entry.language,
		new Set(),
		(index) => `${path}[${index}].language`,
	);
	return entries;
};
