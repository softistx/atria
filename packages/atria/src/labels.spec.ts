import { describe, expect, test } from 'bun:test';
import { hasLabel, labelOf } from './labels';

const labels = [
	{ language: 'de', label: 'Halle' },
	{ language: 'fr', label: '  ' },
	{ language: 'en', label: 'Hall' },
];

describe('labelOf', () => {
	test('takes the language, then the fallback, then the first', () => {
		expect(labelOf(labels, 'en', 'de')).toBe('Hall');
		expect(labelOf(labels, 'es', 'en')).toBe('Hall');
		expect(labelOf(labels, 'es', 'it')).toBe('Halle');
	});

	test('ignores blank texts', () => {
		expect(labelOf(labels, 'fr', 'en')).toBe('Hall');
		expect(labelOf([{ language: 'fr', label: ' ' }], 'fr', 'fr')).toBe('');
		expect(labelOf(undefined, 'fr', 'fr')).toBe('');
		expect(hasLabel(labels, 'fr')).toBe(false);
		expect(hasLabel(labels)).toBe(true);
	});
});
