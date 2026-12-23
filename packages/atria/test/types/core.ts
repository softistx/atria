/* Compiled by `bun check`, never run: what the core's types allow. */

import {
	type AtriaErrorCode,
	labelOf,
	type PublicTour,
	parseTour,
	type Tour,
	toPublicTour,
} from '../../src';

export const parsed: Tour = parseTour(JSON.parse('{}') as unknown);
export const published: PublicTour = toPublicTour(parsed);
export const readable: Tour['places'] | PublicTour['places'] = published.places;
export const title: string = labelOf(undefined, 'en', 'en');

// @ts-expect-error a draft is not what a visitor receives
export const draft: PublicTour = parsed as Tour & { firstPlaceId: string };

// @ts-expect-error a published place holds no blur
export const blurs: unknown[] = published.places[0]?.blurs ?? '';

// @ts-expect-error codes are a closed list
export const code: AtriaErrorCode = 'other';
