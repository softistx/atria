import { AtriaError } from '../errors';
import { clamp, wrapYaw } from '../geometry/angles';
import { resolveLimits } from '../limits';
import type { Direction, Place, PlaceLink, Tour } from '../types';
import { type EditOptions, placeById } from './places';

/** How far below the horizon a return arrow is put. */
const RETURN_PITCH = -10;

/** Adds an arrow to a place. */
export function addLink(
	tour: Tour,
	placeId: string,
	link: PlaceLink,
	options: EditOptions = {},
): Tour {
	const place = placeById(tour, placeId);
	placeById(tour, link.to);
	const taken = [...place.links, ...place.infos, ...place.blurs];
	if (taken.some((item) => item.id === link.id)) {
		throw new AtriaError(
			'duplicate-id',
			`Duplicate id: give the new arrow another id than "${link.id}"`,
		);
	}
	const { maxLinksPerPlace } = resolveLimits(options.limits);
	if (place.links.length >= maxLinksPerPlace) {
		throw new AtriaError(
			'limit-reached',
			`Limit reached: remove an arrow, a place holds ${maxLinksPerPlace} arrows`,
		);
	}
	return {
		...tour,
		places: tour.places.map((other) =>
			other === place ? { ...place, links: [...place.links, link] } : other,
		),
	};
}

/**
 * Behind the visitor who opens the place: the opposite of its start view on a
 * full turn, the start view itself on a narrower photo.
 */
function behind(place: Place): Direction {
	const { photo, start } = place;
	const low = photo.centerPitch - photo.vfov / 2;
	const high = photo.centerPitch + photo.vfov / 2;
	return {
		yaw: photo.hfov >= 360 ? wrapYaw(start.yaw + 180) : start.yaw,
		pitch: clamp(RETURN_PITCH, low, high),
	};
}

/**
 * Adds the arrow back for the arrow `linkId` of `placeId`, in the place it
 * leads to. `at` defaults to a direction the person should then check. The tour
 * is returned as it is when that place already has an arrow back.
 */
export function addReturnLink(
	tour: Tour,
	placeId: string,
	linkId: string,
	back: { id: string; at?: Direction },
	options: EditOptions = {},
): Tour {
	const link = placeById(tour, placeId).links.find(({ id }) => id === linkId);
	if (!link) {
		throw new AtriaError(
			'unknown-link',
			`Unknown arrow: place "${placeId}" has no arrow "${linkId}"`,
		);
	}
	const target = placeById(tour, link.to);
	if (target.links.some(({ to }) => to === placeId)) return tour;
	return addLink(
		tour,
		target.id,
		{ id: back.id, to: placeId, at: back.at ?? behind(target) },
		options,
	);
}
