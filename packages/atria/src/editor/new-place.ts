import type { Photo, Place } from '../types';
import { newId } from './ids';
import { nameOfFile } from './uploads-queue';

/** The place a sent photo becomes, named after its file until renamed. */
export function newPlace(
	fileName: string,
	photo: Photo,
	language: string,
): Place {
	const label = nameOfFile(fileName);
	return {
		id: newId('place'),
		names: label ? [{ language, label }] : [],
		photo,
		start: { yaw: 0, pitch: photo.centerPitch },
		links: [],
		infos: [],
		blurs: [],
	};
}
