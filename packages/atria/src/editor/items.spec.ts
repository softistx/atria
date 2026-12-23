import { describe, expect, test } from 'bun:test';
import { removePlace } from '../edits';
import {
	nextTarget,
	nudged,
	removeItem,
	removePlan,
	restoreItem,
	restorePlace,
	restorePlan,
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

describe('the plan', () => {
	const mapped = {
		...draft,
		plan: { url: '/plan.webp', width: 600, height: 420 },
		places: draft.places.map((one) => ({
			...one,
			planPosition: { x: 0.2, y: 0.4 },
			north: 90,
		})),
	};

	test('goes with the positions on it, and comes back with them', () => {
		const without = removePlan(mapped);
		expect(without).toEqual(draft);
		expect(restorePlan(without, mapped)).toEqual(mapped);
	});

	test('is left alone when another one has taken its place', () => {
		const next = { ...draft, plan: { ...mapped.plan, url: '/new.webp' } };
		expect(restorePlan(next, mapped)).toBe(next);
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
