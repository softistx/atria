import type { BlurArea, InfoPoint, Place, PlaceLink } from '../types';
import {
	between,
	direction,
	labels,
	list,
	name,
	object,
	type Reader,
	unique,
} from './fields';
import { photo } from './photo';
import { linkUrl, mediaUrl } from './urls';

/** The widest a blur is, in degrees: a rectangle facing the viewer. */
const MAX_BLUR_SIZE = 170;

const link: Reader<PlaceLink> = (value, path) => {
	const source = object(value, path);
	return {
		id: name(source['id'], `${path}.id`),
		to: name(source['to'], `${path}.to`),
		at: direction(source['at'], `${path}.at`),
	};
};

const image: Reader<NonNullable<InfoPoint['image']>> = (value, path) => {
	const source = object(value, path);
	const parsed: NonNullable<InfoPoint['image']> = {
		url: mediaUrl(source['url'], `${path}.url`),
	};
	if (source['alts'] !== undefined) {
		parsed.alts = labels(source['alts'], `${path}.alts`);
	}
	return parsed;
};

const action: Reader<NonNullable<InfoPoint['link']>> = (value, path) => {
	const source = object(value, path);
	return {
		url: linkUrl(source['url'], `${path}.url`),
		labels: labels(source['labels'], `${path}.labels`),
	};
};

const info: Reader<InfoPoint> = (value, path) => {
	const source = object(value, path);
	const parsed: InfoPoint = {
		id: name(source['id'], `${path}.id`),
		at: direction(source['at'], `${path}.at`),
		titles: labels(source['titles'], `${path}.titles`),
	};
	if (source['texts'] !== undefined) {
		parsed.texts = labels(source['texts'], `${path}.texts`);
	}
	if (source['image'] !== undefined) {
		parsed.image = image(source['image'], `${path}.image`);
	}
	if (source['link'] !== undefined) {
		parsed.link = action(source['link'], `${path}.link`);
	}
	return parsed;
};

const blur: Reader<BlurArea> = (value, path) => {
	const source = object(value, path);
	return {
		id: name(source['id'], `${path}.id`),
		at: direction(source['at'], `${path}.at`),
		width: between(0.1, MAX_BLUR_SIZE)(source['width'], `${path}.width`),
		height: between(0.1, MAX_BLUR_SIZE)(source['height'], `${path}.height`),
	};
};

export const place: Reader<Place> = (value, path) => {
	const source = object(value, path);
	const parsed: Place = {
		id: name(source['id'], `${path}.id`),
		names: labels(source['names'], `${path}.names`),
		photo: photo(source['photo'], `${path}.photo`),
		start: direction(source['start'], `${path}.start`),
		links: list(source['links'], `${path}.links`, link),
		infos: list(source['infos'], `${path}.infos`, info),
		blurs: list(source['blurs'], `${path}.blurs`, blur),
	};
	if (source['planPosition'] !== undefined) {
		const at = `${path}.planPosition`;
		const position = object(source['planPosition'], at);
		parsed.planPosition = {
			x: between(0, 1)(position['x'], `${at}.x`),
			y: between(0, 1)(position['y'], `${at}.y`),
		};
	}
	if (source['north'] !== undefined) {
		parsed.north = between(-180, 180)(source['north'], `${path}.north`);
	}
	// Arrows, info points and blurs share one set of ids within their place.
	const seen = new Set<string>();
	for (const key of ['links', 'infos', 'blurs'] as const) {
		unique<{ id: string }>(
			parsed[key],
			(item) => item.id,
			seen,
			(index) => `${path}.${key}[${index}].id`,
		);
	}
	return parsed;
};
