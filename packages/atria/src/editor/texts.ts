/* Between the tour's lists of labels and the record a text field edits. */

import type { Label } from '../types';

export type Texts = Record<string, string>;

export function toTexts(labels: readonly Label[] | undefined): Texts {
	return Object.fromEntries(
		(labels ?? []).map(({ language, label }) => [language, label]),
	);
}

/** The labels of a record, keeping the order the tour had; blanks left out. */
export function toLabels(
	texts: Partial<Texts>,
	before: readonly Label[] = [],
): Label[] {
	const languages = [
		...before.map(({ language }) => language),
		...Object.keys(texts),
	];
	return [...new Set(languages)].flatMap((language) => {
		const label = texts[language];
		return label ? [{ language, label }] : [];
	});
}

/** The languages a field shows: the page's first, then those asked and written. */
export function fieldLanguages(
	page: string,
	asked: readonly string[],
	labels: readonly Label[] | undefined,
): string[] {
	return [
		...new Set([
			page,
			...asked,
			...(labels ?? []).map(({ language }) => language),
		]),
	];
}
