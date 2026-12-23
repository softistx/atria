import { describe, expect, test } from 'bun:test';
import { place, tour } from '../tour.fixtures';
import type { Tour } from '../types';
import { type PublishOptions, publishIssues } from './issues';

const codes = (draft: Tour, options?: PublishOptions) =>
	publishIssues(draft, options).map((issue) => issue.code);

describe('publishIssues', () => {
	test('finds nothing wrong with a good tour', () => {
		expect(publishIssues(tour(), { language: 'en' })).toEqual([]);
	});

	test('reports the errors, with their ids', () => {
		expect(codes({ places: [] })).toEqual(['no-place']);
		const draft = tour();
		draft.firstPlaceId = 'gone';
		draft.places[0]?.infos.push({
			id: 'i1',
			at: { yaw: 0, pitch: 0 },
			titles: [{ language: 'en', label: ' ' }],
		});
		draft.places[1]?.links.push({
			id: 'l3',
			to: 'gone',
			at: { yaw: 0, pitch: 0 },
		});
		const found = publishIssues(draft, { language: 'fr' });
		expect(found).toContainEqual({ code: 'no-first-place', severity: 'error' });
		expect(found).toContainEqual({
			code: 'unnamed-place',
			severity: 'error',
			placeId: 'hall',
		});
		expect(found).toContainEqual({
			code: 'untitled-info',
			severity: 'error',
			placeId: 'hall',
			itemId: 'i1',
		});
		expect(found).toContainEqual({
			code: 'missing-link-target',
			severity: 'error',
			placeId: 'yard',
			itemId: 'l3',
		});
	});

	test('reports the limits passed', () => {
		const limits = {
			maxPlaces: 1,
			maxLinksPerPlace: 0,
			maxInfosPerPlace: 0,
			maxBlursPerPlace: 0,
		};
		expect(codes(tour(), { limits })).toEqual([
			'too-many-places',
			'too-many-links',
			'too-many-blurs',
			'too-many-links',
		]);
	});

	test('warns about places without a way in or out', () => {
		const draft = tour();
		draft.places.push(place('roof'));
		expect(publishIssues(draft)).toEqual([
			{ code: 'unreachable-place', severity: 'warning', placeId: 'roof' },
			{ code: 'dead-end', severity: 'warning', placeId: 'roof' },
		]);
		expect(publishIssues({ firstPlaceId: 'a', places: [place('a')] })).toEqual(
			[],
		);
	});
});
