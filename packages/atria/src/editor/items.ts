/* Pure edits of a place and of what stands on its photo. */

import { clamp, wrapYaw } from '../geometry/angles';
import { resolveLimits } from '../limits';
import type {
	BlurArea,
	Direction,
	InfoPoint,
	Place,
	PlaceLink,
	Tour,
} from '../types';

export type ItemKind = 'link' | 'info' | 'blur';

export interface Selection {
	kind: ItemKind;
	id: string;
}

export type Item = PlaceLink | InfoPoint | BlurArea;

const LISTS = { link: 'links', info: 'infos', blur: 'blurs' } as const;

export function updatePlace(
	tour: Tour,
	placeId: string,
	change: (place: Place) => Place,
): Tour {
	return {
		...tour,
		places: tour.places.map((place) =>
			place.id === placeId ? change(place) : place,
		),
	};
}

export function itemsOf(place: Place, kind: ItemKind): readonly Item[] {
	return place[LISTS[kind]];
}

export function itemOf(place: Place, at: Selection): Item | undefined {
	return itemsOf(place, at.kind).find((item) => item.id === at.id);
}

function setItems(place: Place, kind: ItemKind, items: readonly Item[]): Place {
	return { ...place, [LISTS[kind]]: items };
}

export function updateItem<T extends Item>(
	tour: Tour,
	placeId: string,
	at: Selection,
	change: (item: T) => T,
): Tour {
	return updatePlace(tour, placeId, (place) =>
		setItems(
			place,
			at.kind,
			itemsOf(place, at.kind).map((item) =>
				item.id === at.id ? change(item as T) : item,
			),
		),
	);
}

export function removeItem(tour: Tour, placeId: string, at: Selection): Tour {
	return updatePlace(tour, placeId, (place) =>
		setItems(
			place,
			at.kind,
			itemsOf(place, at.kind).filter((item) => item.id !== at.id),
		),
	);
}

/** Puts a removed item back where it was; nothing when it is there already. */
export function restoreItem(
	tour: Tour,
	placeId: string,
	at: Selection,
	before: Tour,
): Tour {
	const old = before.places.find((place) => place.id === placeId);
	const item = old ? itemOf(old, at) : undefined;
	if (!old || !item) return tour;
	const index = itemsOf(old, at.kind).indexOf(item);
	return updatePlace(tour, placeId, (place) => {
		if (itemOf(place, at)) return place;
		const items = [...itemsOf(place, at.kind)];
		items.splice(index, 0, item);
		return setItems(place, at.kind, items);
	});
}

/** Puts a removed place back, with the arrows that led to it. */
export function restorePlace(tour: Tour, placeId: string, before: Tour): Tour {
	const index = before.places.findIndex((place) => place.id === placeId);
	const removed = before.places[index];
	if (!removed || tour.places.some((place) => place.id === placeId))
		return tour;
	const places = tour.places.map((place) => {
		const old = before.places.find((other) => other.id === place.id);
		const lost = old?.links.filter(
			(link) =>
				link.to === placeId && !place.links.some(({ id }) => id === link.id),
		);
		return lost?.length
			? { ...place, links: [...place.links, ...lost] }
			: place;
	});
	places.splice(Math.min(index, places.length), 0, removed);
	const first = before.firstPlaceId === placeId ? placeId : tour.firstPlaceId;
	return {
		...tour,
		places,
		...(first === undefined ? {} : { firstPlaceId: first }),
	};
}

/** Takes the floor plan away, with where each place stood on it. */
export function removePlan(tour: Tour): Tour {
	const { plan: _gone, ...rest } = tour;
	return {
		...rest,
		places: tour.places.map(
			({ planPosition: _at, north: _north, ...place }) => place,
		),
	};
}

/** Puts a removed plan back; nothing when the tour has one already. */
export function restorePlan(tour: Tour, before: Tour): Tour {
	const { plan } = before;
	if (!plan || tour.plan) return tour;
	return {
		...tour,
		plan,
		places: tour.places.map((place) => {
			const old = before.places.find((other) => other.id === place.id);
			return {
				...place,
				...(old?.planPosition ? { planPosition: old.planPosition } : {}),
				...(old?.north === undefined ? {} : { north: old.north }),
			};
		}),
	};
}

/** A direction moved by some degrees, kept on the sphere. */
export function nudged(at: Direction, yaw: number, pitch: number): Direction {
	return {
		yaw: wrapYaw(at.yaw + yaw),
		pitch: clamp(at.pitch + pitch, -90, 90),
	};
}

/** Why an item of this kind cannot be added to the place, or `null`. */
export function whyNoItem(
	tour: Tour,
	place: Place,
	kind: ItemKind,
	limits?: Parameters<typeof resolveLimits>[0],
): 'full' | 'no-target' | null {
	const held = resolveLimits(limits);
	const most = {
		link: held.maxLinksPerPlace,
		info: held.maxInfosPerPlace,
		blur: held.maxBlursPerPlace,
	};
	if (itemsOf(place, kind).length >= most[kind]) return 'full';
	if (kind === 'link' && tour.places.length < 2) return 'no-target';
	return null;
}

/** The place a new arrow leads to: the first one not reached from here yet. */
export function nextTarget(tour: Tour, place: Place): string | undefined {
	const others = tour.places.filter((other) => other.id !== place.id);
	const free = others.find(
		(other) => !place.links.some((link) => link.to === other.id),
	);
	return (free ?? others[0])?.id;
}
