import { describe, expect, test } from 'bun:test';
import { removePlace } from '../edits';
import {
	nextTarget,
	nudged,
	removeItem,
	restoreItem,
	restorePlace,
	whyNoItem,
} from './items';
import { draft, place } from './tour.fixtures';

const at = { kind: 'link', id: 'out' } as const;

describe('undo', () => {
	test('puts a removed item back, once', () => {
		const without = removeItem(draft, 'hall', at);
		expect(without.places[0]?.links).toEqual([]);
		const back = restoreItem(without, 'hall', at, draft);
		expect(back).toEqual(draft);
		expect(restoreItem(back, 'hall', at, draft)).toEqual(draft);
	});

	test('puts a removed place back with the arrows that led to it', () => {
		const without = removePlace(draft, 'hall');
		expect(restorePlace(without, 'hall', draft)).toEqual(draft);
	});
});

describe('adding', () => {
	test('says why an arrow cannot be added', () => {
		const alone = { places: [place('a')] };
		expect(whyNoItem(alone, place('a'), 'link')).toBe('no-target');
		const hall = draft.places[0] ?? place('hall');
		expect(whyNoItem(draft, hall, 'link', { maxLinksPerPlace: 1 })).toBe(
			'full',
		);
		expect(whyNoItem(draft, hall, 'link')).toBeNull();
	});

	test('leads to a place not reached yet', () => {
		const tour = { places: [...draft.places, place('roof')] };
		expect(nextTarget(tour, tour.places[0] ?? place('a'))).toBe('roof');
	});
});

test('nudged stays on the sphere', () => {
	expect(nudged({ yaw: 179, pitch: 89 }, 2, 2)).toEqual({
		yaw: -179,
		pitch: 90,
	});
});
