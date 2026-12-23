import type { Tour } from '../types';

/**
 * Whether two drafts are states of one tour: they share a place, or both have
 * none. A tour has no id, so two tours without a place cannot be told apart.
 */
export function sameTour(a: Tour, b: Tour): boolean {
	if (a.places.length === 0 || b.places.length === 0)
		return a.places.length === b.places.length;
	const ids = new Set(a.places.map((place) => place.id));
	return b.places.some((place) => ids.has(place.id));
}
