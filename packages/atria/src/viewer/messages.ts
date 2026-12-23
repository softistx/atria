/** Every text of the viewer's own interface. `{name}` is replaced. */
export interface ViewerMessages {
	viewer: string;
	view: string;
	goTo: string;
	info: string;
	plan: string;
	places: string;
	findYourWay: string;
	hint: string;
	close: string;
	leave: string;
	zoomIn: string;
	zoomOut: string;
	fullScreen: string;
	exitFullScreen: string;
	loading: string;
	photoFailed: string;
	retry: string;
	gallery: string;
	openLink: string;
}

const english: ViewerMessages = {
	viewer: 'Virtual tour',
	view: 'Photo of {name}. Drag, or use the arrow keys, plus and minus.',
	goTo: 'Go to: {name}',
	info: 'Information: {name}',
	plan: 'Map',
	places: 'Places',
	findYourWay: 'Find your way',
	hint: 'Drag to look around',
	close: 'Close',
	leave: 'Leave the tour',
	zoomIn: 'Zoom in',
	zoomOut: 'Zoom out',
	fullScreen: 'Full screen',
	exitFullScreen: 'Exit full screen',
	loading: 'Loading the photo',
	photoFailed: 'This photo could not be loaded.',
	retry: 'Retry',
	gallery: 'This device cannot show the 360° view. Here are the places.',
	openLink: 'Open link',
};

const french: ViewerMessages = {
	viewer: 'Visite virtuelle',
	view: 'Photo de {name}. Faites glisser, ou utilisez les flèches, plus et moins.',
	goTo: 'Aller à : {name}',
	info: 'Information : {name}',
	plan: 'Plan',
	places: 'Lieux',
	findYourWay: 'Se repérer',
	hint: 'Glissez pour regarder autour de vous',
	close: 'Fermer',
	leave: 'Quitter la visite',
	zoomIn: 'Agrandir',
	zoomOut: 'Réduire',
	fullScreen: 'Plein écran',
	exitFullScreen: 'Quitter le plein écran',
	loading: 'Chargement de la photo',
	photoFailed: "Cette photo n'a pas pu être chargée.",
	retry: 'Réessayer',
	gallery: 'Cet appareil ne peut pas afficher la vue à 360°. Voici les lieux.',
	openLink: 'Ouvrir le lien',
};

export const viewerMessages = { en: english, fr: french } as const;

/** The built-in bundle of a language (`en` when unknown), with the app's overrides. */
export function resolveMessages(
	language: string,
	overrides?: Partial<ViewerMessages>,
): ViewerMessages {
	const base = language.toLowerCase().startsWith('fr') ? french : english;
	return { ...base, ...overrides };
}

export function fill(text: string, name: string): string {
	return text.replaceAll('{name}', () => name);
}
