import type { Photo, PhotoKind, PhotoVariant } from '../types';
import {
	between,
	blurKeyText,
	list,
	object,
	pixels,
	type Reader,
	refuse,
} from './fields';
import { dataImageUrl, mediaUrl } from './urls';

const kindOf: Reader<PhotoKind> = (value, path) =>
	value === 'sphere' || value === 'panorama' || value === 'flat'
		? value
		: refuse(path, '"sphere", "panorama" or "flat"');

const variant: Reader<PhotoVariant> = (value, path) => {
	const source = object(value, path);
	return {
		width: pixels(source['width'], `${path}.width`),
		height: pixels(source['height'], `${path}.height`),
		url: mediaUrl(source['url'], `${path}.url`),
	};
};

/** The fields of view a kind allows. */
export function geometry(
	source: Readonly<Record<string, unknown>>,
	path: string,
): Pick<Photo, 'kind' | 'hfov' | 'vfov' | 'centerPitch'> {
	const kind = kindOf(source['kind'], `${path}.kind`);
	const hfov = between(1, 360)(source['hfov'], `${path}.hfov`);
	const vfov = between(1, 180)(source['vfov'], `${path}.vfov`);
	const centerPitch = between(-90, 90)(
		source['centerPitch'],
		`${path}.centerPitch`,
	);
	if (kind === 'sphere') {
		if (hfov !== 360) refuse(`${path}.hfov`, '360 for a sphere');
		if (vfov !== 180) refuse(`${path}.vfov`, '180 for a sphere');
		if (centerPitch !== 0) refuse(`${path}.centerPitch`, '0 for a sphere');
	} else {
		if (kind === 'flat' && hfov >= 180) {
			refuse(`${path}.hfov`, 'under 180 for a flat photo');
		}
		if (Math.abs(centerPitch) + vfov / 2 >= 90) {
			refuse(`${path}.vfov`, 'small enough to stay under a pitch of ±90');
		}
	}
	return { kind, hfov, vfov, centerPitch };
}

export const photo: Reader<Photo> = (value, path) => {
	const source = object(value, path);
	const variants = list(source['variants'], `${path}.variants`, variant);
	if (variants.length === 0) refuse(`${path}.variants`, 'a non-empty list');
	variants.forEach((entry, index) => {
		if (entry.width < (variants[index - 1]?.width ?? 0)) {
			refuse(`${path}.variants[${index}]`, 'listed smallest first');
		}
	});
	const parsed: Photo = { ...geometry(source, path), variants };
	if (source['placeholder'] !== undefined) {
		parsed.placeholder = dataImageUrl(
			source['placeholder'],
			`${path}.placeholder`,
		);
	}
	if (source['blurKey'] !== undefined) {
		parsed.blurKey = blurKeyText(source['blurKey'], `${path}.blurKey`);
	}
	return parsed;
};
