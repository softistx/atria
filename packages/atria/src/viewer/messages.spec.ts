import { describe, expect, test } from 'bun:test';
import { fill, resolveMessages, viewerMessages } from './messages';

describe('resolveMessages', () => {
	test('has every text in each language', () => {
		const keys = Object.keys(viewerMessages.en).sort();
		expect(Object.keys(viewerMessages.fr).sort()).toEqual(keys);
	});

	test('takes the region off and falls back to English', () => {
		expect(resolveMessages('fr-CM').retry).toBe(viewerMessages.fr.retry);
		expect(resolveMessages('de').retry).toBe(viewerMessages.en.retry);
	});

	test('lets the app change a text', () => {
		expect(resolveMessages('en', { retry: 'Again' }).retry).toBe('Again');
	});

	test('names the place', () => {
		expect(fill('Go to: {name}', '$& hall')).toBe('Go to: $& hall');
	});
});
