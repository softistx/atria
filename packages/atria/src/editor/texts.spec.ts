import { describe, expect, test } from 'bun:test';
import { fieldLanguages, toLabels, toTexts } from './texts';

const labels = [
	{ language: 'fr', label: 'Cour' },
	{ language: 'en', label: 'Yard' },
];

describe('labels', () => {
	test('round-trip in the order the tour had', () => {
		expect(toLabels(toTexts(labels), labels)).toEqual(labels);
	});

	test('drop a blank language', () => {
		expect(toLabels({ fr: '', en: 'Yard' }, labels)).toEqual([
			{ language: 'en', label: 'Yard' },
		]);
	});

	test('show the page language first, then every written one', () => {
		expect(fieldLanguages('en', ['fr', 'en'], labels)).toEqual(['en', 'fr']);
	});
});
