import { hasLabel } from '../labels';
import { type Limits, resolveLimits } from '../limits';
import type { Place, Tour } from '../types';

export type PublishIssueCode =
	| 'no-place'
	| 'no-first-place'
	| 'unnamed-place'
	| 'untitled-info'
	| 'missing-link-target'
	| 'too-many-places'
	| 'too-many-links'
	| 'too-many-infos'
	| 'too-many-blurs'
	| 'unreachable-place'
	| 'dead-end';

export interface PublishIssue {
	code: PublishIssueCode;
	/** `error` blocks publishing, `warning` does not. */
	severity: 'error' | 'warning';
	placeId?: string;
	/** The arrow or info point. */
	itemId?: string;
}

export interface PublishOptions {
	/**
	 * The tour's default language: names and titles must be written in it.
	 * Without it, any language will do.
	 */
	language?: string;
	limits?: Partial<Limits>;
}

const error = (
	code: PublishIssueCode,
	placeId?: string,
	itemId?: string,
): PublishIssue => ({
	code,
	severity: 'error',
	...(placeId === undefined ? {} : { placeId }),
	...(itemId === undefined ? {} : { itemId }),
});

function placeErrors(
	place: Place,
	ids: ReadonlySet<string>,
	limits: Limits,
	language?: string,
): PublishIssue[] {
	const found: PublishIssue[] = [];
	const { id } = place;
	if (!hasLabel(place.names, language)) {
		found.push(error('unnamed-place', id));
	}
	for (const info of place.infos) {
		if (!hasLabel(info.titles, language)) {
			found.push(error('untitled-info', id, info.id));
		}
	}
	for (const link of place.links) {
		if (!ids.has(link.to)) {
			found.push(error('missing-link-target', id, link.id));
		}
	}
	if (place.links.length > limits.maxLinksPerPlace) {
		found.push(error('too-many-links', id));
	}
	if (place.infos.length > limits.maxInfosPerPlace) {
		found.push(error('too-many-infos', id));
	}
	if (place.blurs.length > limits.maxBlursPerPlace) {
		found.push(error('too-many-blurs', id));
	}
	return found;
}

/** Places a visitor cannot reach or leave; a tour of one place has neither. */
function walkWarnings(tour: Tour, ids: ReadonlySet<string>): PublishIssue[] {
	if (tour.places.length < 2) return [];
	const reached = new Set(
		tour.places.flatMap((place) =>
			place.links.filter((link) => link.to !== place.id).map(({ to }) => to),
		),
	);
	const warn = (
		code: 'unreachable-place' | 'dead-end',
		placeId: string,
	): PublishIssue => ({ code, severity: 'warning', placeId });
	return tour.places.flatMap((place) => {
		const found: PublishIssue[] = [];
		// The visit starts at the first place: it needs no arrow to it.
		if (place.id !== tour.firstPlaceId && !reached.has(place.id)) {
			found.push(warn('unreachable-place', place.id));
		}
		const leaves = place.links.some(
			(link) => link.to !== place.id && ids.has(link.to),
		);
		if (!leaves) found.push(warn('dead-end', place.id));
		return found;
	});
}

/** What is wrong with a draft, errors and warnings. */
export function publishIssues(
	tour: Tour,
	options: PublishOptions = {},
): PublishIssue[] {
	const limits = resolveLimits(options.limits);
	const ids = new Set(tour.places.map((place) => place.id));
	const found: PublishIssue[] = [];
	if (tour.places.length === 0) found.push(error('no-place'));
	else if (tour.firstPlaceId === undefined || !ids.has(tour.firstPlaceId)) {
		found.push(error('no-first-place'));
	}
	if (tour.places.length > limits.maxPlaces) {
		found.push(error('too-many-places'));
	}
	for (const place of tour.places) {
		found.push(...placeErrors(place, ids, limits, options.language));
	}
	return [...found, ...walkWarnings(tour, ids)];
}
