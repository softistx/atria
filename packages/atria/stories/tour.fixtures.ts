import type { Label, PublicPlace, PublicTour } from '../src/types';

const both = (fr: string, en: string): Label[] => [
	{ language: 'fr', label: fr },
	{ language: 'en', label: en },
];

const photo = (
	name: string,
	width: number,
	height: number,
): PublicPlace['photo']['variants'] => [
	{
		width: 900,
		height: Math.round((900 * height) / width),
		url: `./photos/${name}-s.webp`,
	},
	{ width, height, url: `./photos/${name}.webp` },
];

const small = (name: string, height: number) => [
	{ width: 900, height, url: `./photos/${name}-s.webp` },
];

const link = (id: string, to: string, yaw: number, pitch: number) => ({
	id,
	to,
	at: { yaw, pitch },
});

const sphere = {
	kind: 'sphere',
	hfov: 360,
	vfov: 180,
	centerPitch: 0,
} as const;

export const places: PublicPlace[] = [
	{
		id: 'esplanade',
		names: both('Esplanade', 'Esplanade'),
		photo: {
			kind: 'panorama',
			hfov: 208.8,
			vfov: 93.6,
			centerPitch: 7.2,
			variants: photo('esplanade', 4096, 1836),
		},
		start: { yaw: 8, pitch: 0 },
		planPosition: { x: 0.5, y: 0.62 },
		north: 0,
		links: [link('l1', 'cour', 20, -13)],
		infos: [
			{
				id: 'admin',
				at: { yaw: 62, pitch: 8 },
				titles: both('Administration', 'Administration'),
				texts: both(
					'Inscriptions, bourses et vie étudiante, du lundi au vendredi de 8 h à 16 h.',
					'Admissions, grants and student life, Monday to Friday, 8 am to 4 pm.',
				),
			},
		],
	},
	{
		id: 'cour',
		names: both('Cour d’honneur', 'Main courtyard'),
		photo: { ...sphere, variants: small('cour', 450) },
		start: { yaw: -8, pitch: -2 },
		planPosition: { x: 0.5, y: 0.42 },
		north: 0,
		links: [
			link('l2', 'foyer', -8, -11),
			link('l3', 'preau', 84, -11),
			link('l4', 'esplanade', 178, -13),
		],
		infos: [
			{
				id: 'walk',
				at: { yaw: 45, pitch: 6 },
				titles: both('Un campus à pied', 'A walkable campus'),
				texts: both(
					'Tout est à moins de cinq minutes.',
					'All within five minutes.',
				),
			},
		],
	},
	{
		id: 'foyer',
		names: both('Foyer étudiant', 'Student lounge'),
		photo: { ...sphere, variants: photo('foyer', 4096, 2048) },
		start: { yaw: -60, pitch: -4 },
		planPosition: { x: 0.34, y: 0.22 },
		north: 0,
		links: [link('l5', 'cour', -4, -9), link('l6', 'amphi', 168, -10)],
		infos: [
			{
				id: 'work',
				at: { yaw: -98, pitch: -14 },
				titles: both('Travailler à plusieurs', 'Working together'),
			},
		],
	},
	{
		id: 'amphi',
		names: both('Grand amphi', 'Lecture hall'),
		photo: { ...sphere, variants: small('amphi', 450) },
		start: { yaw: 92, pitch: -3 },
		planPosition: { x: 0.66, y: 0.22 },
		links: [link('l7', 'foyer', 35, -9), link('l8', 'preau', -152, -11)],
		infos: [],
	},
	{
		id: 'preau',
		names: both('Préau', 'Covered yard'),
		photo: { ...sphere, variants: small('preau', 450) },
		start: { yaw: -20, pitch: 0 },
		planPosition: { x: 0.78, y: 0.42 },
		links: [
			link('l9', 'cour', 172, -9),
			link('l10', 'secretariat', -96, -9),
			link('l11', 'amphi', 60, -9),
		],
		infos: [],
	},
	{
		id: 'secretariat',
		names: both('Secrétariat', 'Front office'),
		photo: {
			kind: 'flat',
			hfov: 115.2,
			vfov: 73.8,
			centerPitch: 8.1,
			variants: photo('secretariat', 2621, 1679),
		},
		start: { yaw: 0, pitch: 0 },
		planPosition: { x: 0.84, y: 0.6 },
		links: [link('l12', 'preau', 19, -14)],
		infos: [
			{
				id: 'file',
				at: { yaw: -38, pitch: 8 },
				titles: both('Déposer un dossier papier', 'Hand in a paper file'),
				texts: both('Au guichet, avant 16 h.', 'At the desk, before 4 pm.'),
			},
		],
	},
];

export const campus: PublicTour = { firstPlaceId: 'esplanade', places };

/** A tour that starts, and may stay, on one of the places. */
export function tourOf(id: string, only = false): PublicTour {
	const chosen = places.filter((place) => place.id === id);
	return only
		? {
				firstPlaceId: id,
				places: chosen.map((place) => ({ ...place, links: [] })),
			}
		: { firstPlaceId: id, places };
}
