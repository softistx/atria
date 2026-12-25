/** Every text of the editor's own interface. `{name}` and the like are replaced. */
export interface EditorMessages {
	editor: string;
	heading: string;
	draft: string;
	changed: string;
	online: string;
	preview: string;
	checks: string;
	publish: string;
	share: string;
	unpublish: string;
	places: string;
	addPhotos: string;
	emptyTitle: string;
	emptyText: string;
	unnamed: string;
	kindSphere: string;
	kindPanorama: string;
	kindFlat: string;
	moveUp: string;
	moveDown: string;
	placeActions: string;
	remove: string;
	undo: string;
	dismiss: string;
	placeRemoved: string;
	itemRemoved: string;
	uploading: string;
	waiting: string;
	tooManyPlaces: string;
	tooLarge: string;
	unreadable: string;
	uploadFailed: string;
	retry: string;
	arrow: string;
	info: string;
	blur: string;
	tools: string;
	view: string;
	arrowTo: string;
	infoNamed: string;
	infoUntitled: string;
	blurArea: string;
	markHint: string;
	noWebgl: string;
	loading: string;
	photoFailed: string;
	preparing: string;
	preparingBadge: string;
	prepareFailed: string;
	full: string;
	noTarget: string;
	back: string;
	name: string;
	noArrowHere: string;
	noArrowOut: string;
	startHere: string;
	startsHere: string;
	startBadge: string;
	keepView: string;
	startView: string;
	startViewHint: string;
	viewKept: string;
	photoSettings: string;
	kind: string;
	hfov: string;
	vfov: string;
	horizon: string;
	target: string;
	returnArrow: string;
	returnAdded: string;
	title: string;
	text: string;
	linkUrl: string;
	linkLabel: string;
	linkInvalid: string;
	blurNote: string;
	blurWidth: string;
	blurHeight: string;
	position: string;
	left: string;
	right: string;
	up: string;
	down: string;
	centre: string;
	plan: string;
	addPlan: string;
	removePlan: string;
	planFailed: string;
	planHint: string;
	planDot: string;
	offPlan: string;
	notOnPlan: string;
	planNorth: string;
	planNorthHint: string;
	planRemoved: string;
	northSet: string;
	checksTitle: string;
	allGood: string;
	fix: string;
	blocking: string;
	advice: string;
	issueNoPlace: string;
	issueNoFirst: string;
	issueUnnamed: string;
	issueUntitled: string;
	issueMissingTarget: string;
	issueTooManyPlaces: string;
	issueTooManyLinks: string;
	issueTooManyInfos: string;
	issueTooManyBlurs: string;
	issueUnreachable: string;
	issueDeadEnd: string;
	issueUnprepared: string;
	issueBadLink: string;
	issueUploading: string;
	issueInvalid: string;
	publishTitle: string;
	summary: string;
	confirmFaces: string;
	confirmFirst: string;
	publishFailed: string;
	cancel: string;
	shareTitle: string;
	shareText: string;
	shareOutdated: string;
	unpublishTitle: string;
	unpublishText: string;
	unpublishFailed: string;
	done: string;
	closePreview: string;
	zoomIn: string;
	zoomOut: string;
}

const english: EditorMessages = {
	editor: 'Tour editor',
	heading: 'Virtual tour',
	draft: 'Draft',
	changed: 'Unpublished changes',
	online: 'Online',
	preview: 'Preview',
	checks: 'Checks',
	publish: 'Publish',
	share: 'Share',
	unpublish: 'Unpublish',
	places: 'Places',
	addPhotos: 'Add photos',
	emptyTitle: 'Start with a photo',
	emptyText:
		'Add one photo per place: a 360° photo, a panorama or an ordinary one.',
	unnamed: 'Unnamed place',
	kindSphere: '360° photo',
	kindPanorama: 'Panorama',
	kindFlat: 'Ordinary photo',
	moveUp: 'Move up',
	moveDown: 'Move down',
	placeActions: 'Actions for {name}',
	remove: 'Remove',
	undo: 'Undo',
	dismiss: 'Dismiss',
	placeRemoved: 'Place removed.',
	itemRemoved: 'Marker removed.',
	uploading: 'Sending {name}',
	waiting: 'Waiting: {name}',
	tooManyPlaces: '{name}: the tour is full. Remove a place first.',
	tooLarge: '{name} is too large. Choose a smaller file.',
	unreadable: '{name} could not be read. Try a JPEG, PNG or WebP photo.',
	uploadFailed: '{name} could not be sent.',
	retry: 'Retry',
	arrow: 'Arrow',
	info: 'Info',
	blur: 'Blur',
	tools: 'Add to the photo',
	view: 'Photo of {name}. Drag, or use the arrow keys, plus and minus.',
	arrowTo: 'Arrow to {name}',
	infoNamed: 'Info point: {name}',
	infoUntitled: 'Info point without a title',
	blurArea: 'Blurred area {name}',
	markHint: 'Drag, or use the arrow keys. Delete removes it.',
	noWebgl:
		'This device cannot show the 360° view. Names, texts and order can still be changed.',
	loading: 'Loading the photo',
	photoFailed: 'This photo could not be loaded.',
	preparing: 'Preparing the photo',
	preparingBadge: 'Preparing',
	prepareFailed: 'The photo could not be prepared. Publishing waits for it.',
	full: 'This place holds no more of these.',
	noTarget: 'Add a second place first.',
	back: 'Back',
	name: 'Name',
	noArrowHere: 'No arrow leads here.',
	noArrowOut: 'No arrow leaves this place.',
	startHere: 'Start here',
	startsHere: 'The visit starts here.',
	startBadge: 'Start',
	keepView: 'Keep view',
	startView: 'Opening view',
	startViewHint: 'Turn the photo, then keep the view.',
	viewKept: 'Opening view saved.',
	photoSettings: 'Photo',
	kind: 'Kind of photo',
	hfov: 'Width of view (°)',
	vfov: 'Height of view (°)',
	horizon: 'Horizon offset (°)',
	target: 'Leads to',
	returnArrow: 'Return arrow',
	returnAdded: 'Return arrow added: check where it stands.',
	title: 'Title',
	text: 'Text',
	linkUrl: 'Link address',
	linkLabel: 'Link label',
	linkInvalid: 'Start with https:// or http://.',
	blurNote:
		'The blur is burnt into the published photo. Your original stays private.',
	blurWidth: 'Width (°)',
	blurHeight: 'Height (°)',
	position: 'Position',
	left: 'Left',
	right: 'Right',
	up: 'Up',
	down: 'Down',
	centre: 'Place here',
	plan: 'Map',
	addPlan: 'Add map',
	removePlan: 'Remove map',
	planFailed: 'The map could not be sent. Choose it again.',
	planHint: 'Tap or click the map to put this place, or use the buttons.',
	planDot: '{name} on the map. Arrow keys move it.',
	offPlan: 'Off the map',
	notOnPlan: '{name} is not on the map yet.',
	planNorth: 'Align with the map',
	planNorthHint:
		'Face the top of the map, then align: visitors see which way they look.',
	planRemoved: 'Map removed.',
	northSet: 'This view now points to the top of the map.',
	checksTitle: 'Before publishing',
	allGood: 'Nothing to fix.',
	fix: 'Fix',
	blocking: 'Blocks publishing',
	advice: 'Advice',
	issueNoPlace: 'The tour has no place.',
	issueNoFirst: 'No place starts the visit.',
	issueUnnamed: 'Place {name} has no name.',
	issueUntitled: '{name}: an info point has no title.',
	issueMissingTarget: '{name}: an arrow leads nowhere.',
	issueTooManyPlaces: 'The tour has too many places.',
	issueTooManyLinks: '{name}: too many arrows.',
	issueTooManyInfos: '{name}: too many info points.',
	issueTooManyBlurs: '{name}: too many blurred areas.',
	issueUnreachable: '{name}: no arrow leads here.',
	issueDeadEnd: '{name}: no arrow leaves it.',
	issueUnprepared: '{name}: the photo is not ready yet.',
	issueBadLink:
		'A link typed in “{name}” is not an address: correct or empty it.',
	issueUploading: 'Photos are still being sent.',
	issueInvalid: 'The tour holds a value that is refused: {name}',
	publishTitle: 'Publish the tour',
	summary: 'Places: {places}. Blurred areas: {blurs}.',
	confirmFaces:
		'I checked every photo: no recognisable face, no readable number plate or document.',
	confirmFirst: 'Tick the box to publish.',
	publishFailed: 'The tour could not be published. Try again.',
	cancel: 'Cancel',
	shareTitle: 'Your tour is online',
	shareText: 'Send this link to your visitors.',
	shareOutdated: 'Changes are not online yet: publish again.',
	unpublishTitle: 'Unpublish the tour?',
	unpublishText: 'The link will stop working for visitors.',
	unpublishFailed: 'The tour could not be unpublished. Try again.',
	done: 'Done',
	closePreview: 'Close',
	zoomIn: 'Zoom in',
	zoomOut: 'Zoom out',
};

const french: EditorMessages = {
	editor: 'Éditeur de visite',
	heading: 'Visite virtuelle',
	draft: 'Brouillon',
	changed: 'Modifications non publiées',
	online: 'En ligne',
	preview: 'Aperçu',
	checks: 'Vérifier',
	publish: 'Publier',
	share: 'Partager',
	unpublish: 'Dépublier',
	places: 'Lieux',
	addPhotos: 'Ajouter',
	emptyTitle: 'Commencez par une photo',
	emptyText:
		'Ajoutez une photo par lieu : photo 360°, panorama ou photo ordinaire.',
	unnamed: 'Lieu sans nom',
	kindSphere: 'Photo 360°',
	kindPanorama: 'Panorama',
	kindFlat: 'Photo ordinaire',
	moveUp: 'Monter',
	moveDown: 'Descendre',
	placeActions: 'Actions pour {name}',
	remove: 'Retirer',
	undo: 'Annuler',
	dismiss: 'Fermer',
	placeRemoved: 'Lieu retiré.',
	itemRemoved: 'Repère retiré.',
	uploading: 'Envoi de {name}',
	waiting: 'En attente : {name}',
	tooManyPlaces: '{name} : la visite est pleine. Retirez d’abord un lieu.',
	tooLarge: '{name} est trop lourd. Choisissez un fichier plus léger.',
	unreadable: '{name} n’a pas pu être lu. Essayez une photo JPEG, PNG ou WebP.',
	uploadFailed: '{name} n’a pas pu être envoyé.',
	retry: 'Réessayer',
	arrow: 'Flèche',
	info: 'Info',
	blur: 'Flou',
	tools: 'Ajouter sur la photo',
	view: 'Photo de {name}. Faites glisser, ou utilisez les flèches, plus et moins.',
	arrowTo: 'Flèche vers {name}',
	infoNamed: 'Info : {name}',
	infoUntitled: 'Info sans titre',
	blurArea: 'Zone floutée {name}',
	markHint: 'Faites glisser, ou utilisez les flèches. Suppr pour retirer.',
	noWebgl:
		'Cet appareil ne peut pas afficher la vue 360°. Noms, textes et ordre restent modifiables.',
	loading: 'Chargement de la photo',
	photoFailed: 'Cette photo n’a pas pu être chargée.',
	preparing: 'Préparation de la photo',
	preparingBadge: 'Préparation',
	prepareFailed: 'La photo n’a pas pu être préparée. La publication l’attend.',
	full: 'Ce lieu ne peut plus en recevoir.',
	noTarget: 'Ajoutez d’abord un deuxième lieu.',
	back: 'Retour',
	name: 'Nom',
	noArrowHere: 'Aucune flèche ne mène ici.',
	noArrowOut: 'Aucune flèche ne part de ce lieu.',
	startHere: 'Commencer ici',
	startsHere: 'La visite commence ici.',
	startBadge: 'Départ',
	keepView: 'Garder la vue',
	startView: 'Vue d’ouverture',
	startViewHint: 'Tournez la photo, puis gardez la vue.',
	viewKept: 'Vue d’ouverture enregistrée.',
	photoSettings: 'Photo',
	kind: 'Type de photo',
	hfov: 'Largeur du champ (°)',
	vfov: 'Hauteur du champ (°)',
	horizon: 'Décalage d’horizon (°)',
	target: 'Mène à',
	returnArrow: 'Flèche retour',
	returnAdded: 'Flèche retour ajoutée : vérifiez sa position.',
	title: 'Titre',
	text: 'Texte',
	linkUrl: 'Adresse du lien',
	linkLabel: 'Texte du lien',
	linkInvalid: 'Commencez par https:// ou http://.',
	blurNote:
		'Le flou est gravé dans la photo publiée. Votre photo d’origine reste privée.',
	blurWidth: 'Largeur (°)',
	blurHeight: 'Hauteur (°)',
	position: 'Position',
	left: 'Gauche',
	right: 'Droite',
	up: 'Haut',
	down: 'Bas',
	centre: 'Placer ici',
	plan: 'Plan',
	addPlan: 'Ajouter un plan',
	removePlan: 'Retirer le plan',
	planFailed: 'Le plan n’a pas pu être envoyé. Choisissez-le à nouveau.',
	planHint:
		'Touchez ou cliquez sur le plan pour placer ce lieu, ou utilisez les boutons.',
	planDot: '{name} sur le plan. Les flèches le déplacent.',
	offPlan: 'Retirer du plan',
	notOnPlan: '{name} n’est pas encore sur le plan.',
	planNorth: 'Orienter sur le plan',
	planNorthHint:
		'Regardez vers le haut du plan, puis orientez : le visiteur verra où il regarde.',
	planRemoved: 'Plan retiré.',
	northSet: 'Cette vue pointe désormais vers le haut du plan.',
	checksTitle: 'Avant de publier',
	allGood: 'Rien à corriger.',
	fix: 'Corriger',
	blocking: 'Bloque la publication',
	advice: 'Conseil',
	issueNoPlace: 'La visite n’a aucun lieu.',
	issueNoFirst: 'Aucun lieu ne commence la visite.',
	issueUnnamed: 'Le lieu n° {name} n’a pas de nom.',
	issueUntitled: '{name} : une info n’a pas de titre.',
	issueMissingTarget: '{name} : une flèche ne mène nulle part.',
	issueTooManyPlaces: 'La visite a trop de lieux.',
	issueTooManyLinks: '{name} : trop de flèches.',
	issueTooManyInfos: '{name} : trop d’infos.',
	issueTooManyBlurs: '{name} : trop de zones floutées.',
	issueUnreachable: '{name} : aucune flèche n’y mène.',
	issueDeadEnd: '{name} : aucune flèche n’en part.',
	issueUnprepared: '{name} : la photo n’est pas encore prête.',
	issueBadLink:
		'Un lien saisi dans « {name} » n’est pas une adresse : corrigez-le ou videz-le.',
	issueUploading: 'Des photos sont encore en cours d’envoi.',
	issueInvalid: 'La visite contient une valeur refusée : {name}',
	publishTitle: 'Publier la visite',
	summary: 'Lieux : {places}. Zones floutées : {blurs}.',
	confirmFaces:
		'J’ai vérifié chaque photo : aucun visage reconnaissable, ni plaque ni document lisible.',
	confirmFirst: 'Cochez la case pour publier.',
	publishFailed: 'La visite n’a pas pu être publiée. Réessayez.',
	cancel: 'Annuler',
	shareTitle: 'Votre visite est en ligne',
	shareText: 'Envoyez ce lien à vos visiteurs.',
	shareOutdated:
		'Les modifications ne sont pas encore en ligne : publiez à nouveau.',
	unpublishTitle: 'Dépublier la visite ?',
	unpublishText: 'Le lien ne fonctionnera plus pour les visiteurs.',
	unpublishFailed: 'La visite n’a pas pu être dépubliée. Réessayez.',
	done: 'Terminé',
	closePreview: 'Fermer',
	zoomIn: 'Agrandir',
	zoomOut: 'Réduire',
};

export const editorMessages = { en: english, fr: french };

/** The built-in texts of a language (`en` unless it is French), with overrides. */
export function resolveEditorMessages(
	language: string,
	overrides?: Partial<EditorMessages>,
): EditorMessages {
	const base = language.toLowerCase().startsWith('fr') ? french : english;
	return { ...base, ...overrides };
}
