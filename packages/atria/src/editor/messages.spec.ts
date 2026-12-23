import { describe, expect, test } from 'bun:test';
import { editorMessages, resolveEditorMessages } from './messages';

describe('editor messages', () => {
	test('have the same keys and placeholders in both languages', () => {
		const shape = (text: Record<string, string>) =>
			Object.entries(text)
				.map(([key, value]) => `${key} ${value.match(/\{\w*\}/g) ?? ''}`)
				.sort();
		expect(shape({ ...editorMessages.fr })).toEqual(
			shape({ ...editorMessages.en }),
		);
	});

	test('take the region off a language and lay overrides on top', () => {
		expect(resolveEditorMessages('fr-CM')).toEqual(editorMessages.fr);
		expect(resolveEditorMessages('de')).toEqual(editorMessages.en);
	});
});
