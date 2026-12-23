import { describe, expect, test } from 'bun:test';
import { resolveLimits } from '../limits';
import { failureOf, nameOfFile, queueFiles } from './uploads-queue';

const file = (size: number) => new File([new Uint8Array(size)], 'a.jpg');

describe('queueFiles', () => {
	test('refuses alone what is too large or over the number of places', () => {
		const limits = resolveLimits({ maxPlaces: 2, maxPhotoBytes: 10 });
		const queued = queueFiles(
			[file(11), file(1), file(1), file(1)],
			1,
			limits,
			() => 'id',
		);
		expect(queued.map(({ failure }) => failure)).toEqual([
			'too-large',
			undefined,
			'too-many-places',
			'too-many-places',
		]);
	});
});

test('words the codes of the server, and any other failure', () => {
	expect(failureOf({ code: 'photo-too-large' })).toBe('too-large');
	expect(failureOf({ code: 'damaged-photo' })).toBe('unreadable');
	expect(failureOf(new Error('offline'))).toBe('failed');
	expect(failureOf(null)).toBe('failed');
});

test('names a place after its file', () => {
	expect(nameOfFile('main_hall-2.JPG')).toBe('main hall 2');
});
