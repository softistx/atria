/*
 * Whether a photo's published files match its place. A change of blurs shows in
 * `blurKey`; a change of kind or field of view is recorded by writing a
 * `blurKey` no set of blurs has, so the draft itself says so after a reload.
 */

import { blurKeyOf, STALE_KEY } from '../publish/blur-key';
import type { Photo, PhotoGeometry, Place, PublicPhoto } from '../types';

export { STALE_KEY };

export function needsPreparation(place: Place): boolean {
	const { blurKey } = place.photo;
	if (place.blurs.length > 0)
		return blurKey !== blurKeyOf(place.blurs, place.photo);
	return blurKey !== undefined && blurKey !== 'none';
}

/** The photo with another geometry, its files now out of date. */
export function withGeometry(photo: Photo, geometry: PhotoGeometry): Photo {
	return { ...photo, ...geometry, blurKey: STALE_KEY };
}

/** Names what a preparation was asked for, to tell a late answer. */
export function preparationKey(place: Place): string {
	const { kind, hfov, vfov, centerPitch, variants } = place.photo;
	return [
		place.id,
		variants[0]?.url,
		kind,
		hfov,
		vfov,
		centerPitch,
		blurKeyOf(place.blurs, place.photo),
	].join('|');
}

/** Whether a prepared photo is the one the place asked for. */
export function answers(place: Place, photo: Photo): boolean {
	const asked = place.photo;
	return (
		photo.kind === asked.kind &&
		photo.hfov === asked.hfov &&
		photo.vfov === asked.vfov &&
		photo.centerPitch === asked.centerPitch &&
		!needsPreparation({ ...place, photo })
	);
}

/** The photo as the viewer's parts take it: without its preparation record. */
export function shownPhoto(photo: Photo): PublicPhoto {
	const { blurKey: _record, ...shown } = photo;
	return shown;
}
