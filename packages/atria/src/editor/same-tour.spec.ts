import { expect, test } from 'bun:test';
import { sameTour } from './same-tour';
import { draft, place } from './tour.fixtures';

test('tells a newer state of the tour from another tour', () => {
	const tour = draft;
	expect(sameTour(tour, structuredClone(tour))).toBe(true);
	expect(sameTour(tour, { places: [place('elsewhere')] })).toBe(false);
	expect(sameTour(tour, { places: [] })).toBe(false);
	expect(sameTour({ places: [] }, tour)).toBe(false);
	expect(sameTour({ places: [] }, { places: [] })).toBe(true);
});
