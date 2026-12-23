import type { Label } from './types';

const written = (entry: Label): boolean => entry.label.trim() !== '';

/** Whether a list has a text that is not blank, in `language` when given. */
export function hasLabel(
	labels: readonly Label[] | undefined,
	language?: string,
): boolean {
	return (labels ?? []).some(
		(entry) =>
			written(entry) && (language === undefined || entry.language === language),
	);
}

/**
 * The text to show: in `language`, else in `fallback` (the tour's default
 * language), else the first one. Blank texts are ignored; `''` when none is
 * written.
 */
export function labelOf(
	labels: readonly Label[] | undefined,
	language: string,
	fallback: string,
): string {
	const filled = (labels ?? []).filter(written);
	const found =
		filled.find((entry) => entry.language === language) ??
		filled.find((entry) => entry.language === fallback) ??
		filled[0];
	return found?.label ?? '';
}
