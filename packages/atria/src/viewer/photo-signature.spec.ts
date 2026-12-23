import { expect, test } from 'bun:test';
import { photoSignature } from './photo-signature';
import { tour } from './tour.fixtures';

test('is the same for an equal place, another for another file or shape', () => {
	const [place] = tour.places;
	if (!place) throw new Error('no place');
	const first = photoSignature(place);
	expect(photoSignature(structuredClone(place))).toBe(first);
	const other = structuredClone(place);
	other.photo.hfov = 100;
	expect(photoSignature(other)).not.toBe(first);
});
