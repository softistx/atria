import type { Limits } from '../limits';
import type { Photo, Place, Plan, Tour } from '../types';
import type { EditorMessages } from './messages';

export interface TourEditorProps {
	/** The draft. The editor is controlled: it holds no copy of its own. */
	value: Tour;
	onChange: (tour: Tour) => void;
	/** Sends one photo to the app and answers with its published files. */
	upload: (file: File) => Promise<Photo>;
	/**
	 * Makes the files of a place again after its kind, its fields of view or its
	 * blurs changed: answers a photo whose `blurKey` is
	 * `blurKeyOf(place.blurs, place.photo)`.
	 */
	prepare: (place: Place) => Promise<Photo>;
	/** Puts the tour online; asked once the faces checkbox is ticked. */
	onPublish: (tour: Tour) => Promise<void>;
	/** Takes the tour offline; the button shows when given. */
	onUnpublish?: () => Promise<void>;
	/** The online tour: its link, and whether the draft has moved on since. */
	published?: { url: string; outdated?: boolean };
	/**
	 * Sends the plan's picture; without it the tour has no plan to add. Atria
	 * passes the file as chosen, for the plan and for an information picture:
	 * its metadata (EXIF, GPS) is still there, so the app re-encodes it before
	 * it publishes it.
	 */
	uploadPlan?: (file: File) => Promise<Plan>;
	/**
	 * The page's language, also the one names and titles must be written in.
	 * Defaults to material's `I18nProvider`, else `en`.
	 */
	language?: string;
	/** The languages the text fields offer; `fr` and `en` by default. */
	textLanguages?: readonly string[];
	messages?: Partial<EditorMessages>;
	limits?: Partial<Limits>;
	className?: string;
}
