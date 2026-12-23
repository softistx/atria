import { describe, expect, test } from 'bun:test';
import { AtriaError } from '../errors';
import { blur, tour } from '../tour.fixtures';
import type { Tour } from '../types';
import { toPublicTour } from './public-tour';

function codeOf(draft: Tour): string {
	try {
		toPublicTour(draft);
	} catch (error) {
		return (error as AtriaError).code;
	}
	return 'published';
}

describe('toPublicTour', () => {
	test('holds no blur, no blurKey and no unknown key', () => {
		const draft = tour();
		const extra = { originalUrl: '/private/original.jpg' };
		Object.assign(draft, extra);
		Object.assign(draft.places[0] as object, extra);
		Object.assign(draft.places[0]?.photo as object, extra);
		const json = JSON.stringify(toPublicTour(draft));
		for (const word of ['blur', 'original', 'private']) {
			expect(json).not.toContain(word);
		}
	});

	test('refuses a photo that does not carry its blurs', () => {
		const added = tour();
		added.places[1]?.blurs.push(blur());
		expect(codeOf(added)).toBe('photo-not-burnt');

		const moved = tour();
		const first = moved.places[0]?.blurs[0];
		if (first) first.at.yaw = 5;
		expect(codeOf(moved)).toBe('photo-not-burnt');
	});

	test('refuses a photo burnt with another geometry', () => {
		const changes = [
			{ kind: 'panorama', hfov: 200, vfov: 50 },
			{ kind: 'flat', hfov: 90, vfov: 60 },
		] as const;
		for (const change of changes) {
			const draft = tour();
			Object.assign(draft.places[0]?.photo as object, change);
			expect(codeOf(draft)).toBe('photo-not-burnt');
		}
	});

	test('refuses a stale photo, without any blur too', () => {
		const draft = tour();
		Object.assign(draft.places[1]?.photo as object, { blurKey: 'stale' });
		expect(codeOf(draft)).toBe('photo-not-burnt');
	});

	test('refuses a tour with errors and gives them', () => {
		const draft = tour();
		delete draft.firstPlaceId;
		expect(() => toPublicTour(draft)).toThrow(AtriaError);
		expect(codeOf(draft)).toBe('not-publishable');
		expect(() => toPublicTour(tour(), { language: 'fr' })).toThrow(
			'unnamed-place',
		);
	});

	test('refuses data that does not parse', () => {
		const draft = tour();
		Object.assign(draft.plan as object, { url: 'javascript:alert(1)' });
		expect(codeOf(draft)).toBe('invalid-tour');
	});

	test('publishes warnings', () => {
		const draft = tour();
		draft.places[1]?.links.splice(0);
		expect(codeOf(draft)).toBe('published');
	});
});
