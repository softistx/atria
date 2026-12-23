import { describe, expect, test } from 'bun:test';
import { place, tour } from '../tour.fixtures';
import { addLink, addReturnLink } from './links';
import { addPlace, movePlace, removePlace } from './places';

const ids = (draft: ReturnType<typeof tour>) => draft.places.map((p) => p.id);

describe('places', () => {
	test('adds last and takes the first place when there is none', () => {
		const draft = addPlace({ places: [] }, place('a'));
		expect(draft.firstPlaceId).toBe('a');
		expect(ids(addPlace(tour(), place('a')))).toEqual(['hall', 'yard', 'a']);
		expect(() => addPlace(draft, place('a'))).toThrow('Duplicate id');
		expect(() =>
			addPlace(draft, place('b'), { limits: { maxPlaces: 1 } }),
		).toThrow('Limit reached');
	});

	test('removes a place with the arrows to it, leaving the draft as it was', () => {
		const draft = tour();
		const next = removePlace(draft, 'hall');
		expect(ids(next)).toEqual(['yard']);
		expect(next.places[0]?.links).toEqual([]);
		expect(next.firstPlaceId).toBe('yard');
		expect(removePlace(next, 'yard').firstPlaceId).toBeUndefined();
		expect(draft).toEqual(tour());
	});

	test('reorders within the ends', () => {
		expect(ids(movePlace(tour(), 'yard', -3))).toEqual(['yard', 'hall']);
		expect(ids(movePlace(tour(), 'hall', 9))).toEqual(['yard', 'hall']);
		expect(() => movePlace(tour(), 'gone', 0)).toThrow('Unknown place');
	});
});

describe('arrows', () => {
	const at = { yaw: 90, pitch: 0 };

	test('adds an arrow and its return', () => {
		let draft = addPlace(
			tour(),
			place('roof', { start: { yaw: 30, pitch: 0 } }),
		);
		draft = addLink(draft, 'hall', { id: 'l9', to: 'roof', at });
		draft = addReturnLink(draft, 'hall', 'l9', { id: 'r9' });
		expect(draft.places[2]?.links).toEqual([
			{ id: 'r9', to: 'hall', at: { yaw: -150, pitch: -10 } },
		]);
		expect(addReturnLink(draft, 'hall', 'l9', { id: 'again' })).toBe(draft);
	});

	test('refuses what the tour cannot hold', () => {
		const add =
			(to: string, id: string, max = 12) =>
			() =>
				addLink(
					tour(),
					'hall',
					{ id, to, at },
					{ limits: { maxLinksPerPlace: max } },
				);
		expect(add('gone', 'n')).toThrow('Unknown place');
		expect(add('yard', 'l1')).toThrow('Duplicate id');
		expect(add('yard', 'n', 1)).toThrow('Limit reached');
		expect(() => addReturnLink(tour(), 'hall', 'no', { id: 'r' })).toThrow(
			'Unknown arrow',
		);
	});
});
