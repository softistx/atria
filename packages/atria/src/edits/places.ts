/* Pure edits of the places of a draft: the tour given is never changed. */

import { AtriaError } from '../errors';
import { type Limits, resolveLimits } from '../limits';
import type { Place, Tour } from '../types';

export interface EditOptions {
	limits?: Partial<Limits>;
}

/** The place with this id, or an `unknown-place` error. */
export function placeById(tour: Tour, placeId: string): Place {
	const found = tour.places.find((place) => place.id === placeId);
	if (!found) {
		throw new AtriaError(
			'unknown-place',
			`Unknown place: the tour has no place "${placeId}"`,
		);
	}
	return found;
}

/** Adds a place last; the first one added becomes the tour's first place. */
export function addPlace(
	tour: Tour,
	place: Place,
	options: EditOptions = {},
): Tour {
	if (tour.places.some((other) => other.id === place.id)) {
		throw new AtriaError(
			'duplicate-id',
			`Duplicate id: give the new place another id than "${place.id}"`,
		);
	}
	const { maxPlaces } = resolveLimits(options.limits);
	if (tour.places.length >= maxPlaces) {
		throw new AtriaError(
			'limit-reached',
			`Limit reached: remove a place, a tour holds ${maxPlaces} places`,
		);
	}
	return {
		...tour,
		places: [...tour.places, place],
		firstPlaceId: tour.firstPlaceId ?? place.id,
	};
}

/**
 * Removes a place and the arrows that led to it. When it was the first place,
 * the first of those left takes over.
 */
export function removePlace(tour: Tour, placeId: string): Tour {
	placeById(tour, placeId);
	const places = tour.places
		.filter((place) => place.id !== placeId)
		.map((place) =>
			place.links.some((link) => link.to === placeId)
				? { ...place, links: place.links.filter(({ to }) => to !== placeId) }
				: place,
		);
	if (tour.firstPlaceId !== placeId) return { ...tour, places };
	const { firstPlaceId: _removed, ...rest } = tour;
	const next = places[0];
	return next
		? { ...rest, places, firstPlaceId: next.id }
		: { ...rest, places };
}

/** Moves a place to `toIndex` in the list, held within its ends. */
export function movePlace(tour: Tour, placeId: string, toIndex: number): Tour {
	const moved = placeById(tour, placeId);
	const places = tour.places.filter((place) => place !== moved);
	places.splice(Math.max(0, Math.min(toIndex, places.length)), 0, moved);
	return { ...tour, places };
}
