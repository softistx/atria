import type { Plan, Tour } from '../types';
import { list, name, object, pixels, type Reader, unique } from './fields';
import { place } from './place';
import { mediaUrl } from './urls';

const plan: Reader<Plan> = (value, path) => {
	const source = object(value, path);
	return {
		url: mediaUrl(source['url'], `${path}.url`),
		width: pixels(source['width'], `${path}.width`),
		height: pixels(source['height'], `${path}.height`),
	};
};

/**
 * Reads unknown data as a `Tour`, or throws an `AtriaError` (`invalid-tour`)
 * whose `path` names what is wrong. The result is a copy holding only the known
 * fields. An optional field is left out, never `null`. An arrow to a missing
 * place parses: `publishIssues` reports it.
 */
export function parseTour(value: unknown): Tour {
	const source = object(value, '');
	const places = list(source['places'], 'places', place);
	unique(
		places,
		(entry) => entry.id,
		new Set(),
		(index) => `places[${index}].id`,
	);
	const parsed: Tour = { places };
	if (source['firstPlaceId'] !== undefined) {
		parsed.firstPlaceId = name(source['firstPlaceId'], 'firstPlaceId');
	}
	if (source['plan'] !== undefined) parsed.plan = plan(source['plan'], 'plan');
	return parsed;
}
