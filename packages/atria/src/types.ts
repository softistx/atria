/** One text in one language. A text shown to a visitor is a list of these. */
export interface Label {
	language: string;
	label: string;
}

/**
 * A direction seen from the camera, in degrees. `yaw` is -180 to 180, 0 at the
 * photo's centre, growing to the right. `pitch` is -90 to 90, growing upwards.
 */
export interface Direction {
	yaw: number;
	pitch: number;
}

/** How a photo was taken, which decides its projection. */
export type PhotoKind = 'sphere' | 'panorama' | 'flat';

export interface PhotoVariant {
	width: number;
	height: number;
	url: string;
}

/** What the geometry needs to know about a photo. */
export interface PhotoGeometry {
	kind: PhotoKind;
	/** Horizontal field of view in degrees; a sphere is 360. */
	hfov: number;
	/** Vertical field of view in degrees; a sphere is 180. */
	vfov: number;
	/**
	 * The middle of the vertical field: the photo covers
	 * `centerPitch ± vfov / 2`. It places the horizon; a sphere is 0.
	 */
	centerPitch: number;
}

export interface Photo extends PhotoGeometry {
	/** Smallest first. */
	variants: PhotoVariant[];
	/** A data URL shown while the first variant loads. */
	placeholder?: string;
	/** `blurKeyOf(blurs, photo)` of what is burnt into these variants. */
	blurKey?: string;
}

/** An arrow to another place. */
export interface PlaceLink {
	id: string;
	to: string;
	at: Direction;
}

export interface InfoPoint {
	id: string;
	at: Direction;
	titles: Label[];
	texts?: Label[];
	image?: { url: string; alts?: Label[] };
	link?: { url: string; labels: Label[] };
}

/** An area to pixelate, centred on `at`; `width` and `height` are degrees. */
export interface BlurArea {
	id: string;
	at: Direction;
	width: number;
	height: number;
}

export interface Place {
	id: string;
	names: Label[];
	photo: Photo;
	start: Direction;
	/** Position on the plan, both from 0 to 1. */
	planPosition?: { x: number; y: number };
	/** The yaw that points to the plan's top. */
	north?: number;
	links: PlaceLink[];
	infos: InfoPoint[];
	blurs: BlurArea[];
}

export interface Plan {
	url: string;
	width: number;
	height: number;
}

/** The draft an editor works on. */
export interface Tour {
	firstPlaceId?: string;
	plan?: Plan;
	places: Place[];
}

/** A published photo: no record of what was blurred. */
export type PublicPhoto = Omit<Photo, 'blurKey'> & { blurKey?: never };

/** A published place: it holds no blur. */
export type PublicPlace = Omit<Place, 'blurs' | 'photo'> & {
	photo: PublicPhoto;
	blurs?: never;
};

/** What a visitor's page receives; made by `toPublicTour`. */
export type PublicTour = Omit<Tour, 'firstPlaceId' | 'places'> & {
	firstPlaceId: string;
	places: PublicPlace[];
};
