import { addLink } from '../edits';
import type { Limits } from '../limits';
import type { Direction, Tour } from '../types';
import { newId } from './ids';
import { type ItemKind, nextTarget, nudged, updatePlace } from './items';

/** The size of a new blur, in degrees: about a face a few metres away. */
const BLUR = { width: 12, height: 14 };

/** A new item where the view looks; `null` when the place or target is gone. */
export function addItem(
	tour: Tour,
	placeId: string,
	kind: ItemKind,
	centre: Direction,
	limits: Limits,
): { tour: Tour; id: string } | null {
	const place = tour.places.find((other) => other.id === placeId);
	if (!place) return null;
	const id = newId(kind);
	if (kind === 'link') {
		const to = nextTarget(tour, place);
		if (!to) return null;
		// Below the middle of the view, where a way on is looked for.
		const link = { id, to, at: nudged(centre, 0, -8) };
		return { tour: addLink(tour, placeId, link, { limits }), id };
	}
	const next = updatePlace(tour, placeId, (now) =>
		kind === 'info'
			? { ...now, infos: [...now.infos, { id, at: centre, titles: [] }] }
			: { ...now, blurs: [...now.blurs, { id, at: centre, ...BLUR }] },
	);
	return { tour: next, id };
}
