import { expect, test } from 'bun:test';
import { editorMessages, resolveEditorMessages } from './messages';

test('reads the language tag whatever its case', () => {
	expect(resolveEditorMessages('FR-ca').publish).toBe(
		editorMessages.fr.publish,
	);
});
