import { expect, test } from 'bun:test';
import { AtriaError } from './errors';

test('carries its code and path', () => {
	const error = new AtriaError('invalid-tour', 'no', { path: 'places' });
	expect(error).toBeInstanceOf(Error);
	expect(error.name).toBe('AtriaError');
	expect(error.code).toBe('invalid-tour');
	expect(error.path).toBe('places');
	expect('issues' in error && error.issues).toBeFalsy();
});
