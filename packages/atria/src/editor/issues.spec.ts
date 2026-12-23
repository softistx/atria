import { describe, expect, test } from 'bun:test';
import { resolveLimits } from '../limits';
import { editorIssues } from './issues';
import { editorMessages } from './messages';
import { draft, place } from './tour.fixtures';

const options = {
	text: editorMessages.en,
	language: 'en',
	limits: resolveLimits(),
	sending: false,
};

describe('editorIssues', () => {
	test('finds nothing on a sound draft', () => {
		expect(editorIssues(draft, options)).toEqual([]);
	});

	test('blocks on photos to prepare or still sending, errors first', () => {
		const tour = {
			...draft,
			places: [
				...draft.places,
				place('roof', {
					blurs: [{ id: 'b', at: { yaw: 0, pitch: 0 }, width: 5, height: 5 }],
				}),
			],
		};
		const found = editorIssues(tour, { ...options, sending: true });
		expect(found.map(({ severity }) => severity)).toEqual(
			found.map(({ severity }) => severity).sort(),
		);
		expect(found.map(({ key }) => key)).toContain('unprepared-roof');
		expect(found.map(({ key }) => key)).toContain('uploading');
	});

	test('blocks on an address typed and not held', () => {
		const tour = {
			...draft,
			places: draft.places.map((one) =>
				one.id === 'hall'
					? {
							...one,
							infos: [{ id: 'i', at: { yaw: 0, pitch: 0 }, titles: [] }],
						}
					: one,
			),
		};
		const found = editorIssues(tour, {
			...options,
			links: new Map([['i', 'example']]),
		});
		expect(found.map(({ key }) => key)).toContain('bad-link-i');
	});

	test('points at the info point to title', () => {
		const tour = {
			...draft,
			places: draft.places.map((one) =>
				one.id === 'hall'
					? {
							...one,
							infos: [{ id: 'i', at: { yaw: 0, pitch: 0 }, titles: [] }],
						}
					: one,
			),
		};
		expect(editorIssues(tour, options)[0]?.target).toEqual({
			placeId: 'hall',
			selection: { kind: 'info', id: 'i' },
		});
	});

	test('tells an unnamed place by its position', () => {
		const tour = {
			...draft,
			places: draft.places.map((one, index) =>
				index === 1 ? { ...one, names: [] } : one,
			),
		};
		expect(editorIssues(tour, options).map(({ message }) => message)).toContain(
			'Place 2 has no name.',
		);
	});

	test('blocks a tour parseTour refuses, so publishing never says all is well', () => {
		const tour = {
			...draft,
			places: draft.places.map((one) => ({
				...one,
				photo: {
					...one.photo,
					variants: [{ width: 900, height: 450, url: 'photo.webp' }],
				},
			})),
		};
		const [issue] = editorIssues(tour, options);
		expect(issue).toMatchObject({ key: 'invalid', severity: 'error' });
	});
});
