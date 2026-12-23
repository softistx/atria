import { AtriaError } from '../errors';
import { parseTour } from '../parse';
import type {
	Photo,
	PublicPhoto,
	PublicPlace,
	PublicTour,
	Tour,
} from '../types';
import { blurKeyOf, STALE_KEY } from './blur-key';
import { type PublishOptions, publishIssues } from './issues';

// Fields are picked one by one: a field added to a draft stays private until it
// is added here.
function publicPhoto(photo: Photo): PublicPhoto {
	const { kind, hfov, vfov, centerPitch, variants, placeholder } = photo;
	return {
		kind,
		hfov,
		vfov,
		centerPitch,
		variants,
		...(placeholder === undefined ? {} : { placeholder }),
	};
}

/**
 * What a visitor's page receives: a copy with no blur and no `blurKey`.
 *
 * Throws an `AtriaError`: `invalid-tour` as `parseTour` does, `photo-not-burnt`
 * when a place has blurs its photo does not carry as drawn (on the same kind,
 * field of view and centre pitch) or its files are marked stale,
 * `not-publishable` (with `issues`) when `publishIssues` has an error. Pass the same `language` and
 * `limits` as to `publishIssues`.
 */
export function toPublicTour(
	draft: Tour,
	options: PublishOptions = {},
): PublicTour {
	const tour = parseTour(draft);
	tour.places.forEach((place, index) => {
		const { blurKey } = place.photo;
		if (
			blurKey === STALE_KEY ||
			(place.blurs.length > 0 &&
				blurKey !== blurKeyOf(place.blurs, place.photo))
		) {
			throw new AtriaError(
				'photo-not-burnt',
				`Photo not burnt: prepare the photo of place "${place.id}" again with its blurs`,
				{ path: `places[${index}].photo.blurKey` },
			);
		}
	});
	const errors = publishIssues(tour, options).filter(
		(issue) => issue.severity === 'error',
	);
	const { firstPlaceId } = tour;
	if (errors.length > 0 || firstPlaceId === undefined) {
		const codes = [...new Set(errors.map((issue) => issue.code))].join(', ');
		throw new AtriaError(
			'not-publishable',
			`Tour not publishable: fix ${codes}`,
			{ issues: errors },
		);
	}
	const places = tour.places.map((place): PublicPlace => {
		const { id, names, start, planPosition, north, links, infos } = place;
		return {
			id,
			names,
			photo: publicPhoto(place.photo),
			start,
			links,
			infos,
			...(planPosition === undefined ? {} : { planPosition }),
			...(north === undefined ? {} : { north }),
		};
	});
	return {
		firstPlaceId,
		places,
		...(tour.plan === undefined ? {} : { plan: tour.plan }),
	};
}
