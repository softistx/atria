import type { Icon } from '@softistx/material/components';
import type { ComponentProps } from 'react';
import type { PublicTour } from '../types';
import type { ViewerMessages } from './messages';

export type ViewerIconName = ComponentProps<typeof Icon>['name'];

/** The app's own button, shown over the tour and in an info point. */
export interface TourViewerAction {
	/** One or two words, already in the viewer's language. */
	label: string;
	/** A Font Awesome icon name; `paper-plane` by default. */
	icon?: ViewerIconName;
	onPress: (context: { placeId: string }) => void;
}

/** What the visitor did. The viewer records nothing else. */
export type TourViewerEvent =
	| { type: 'tour-opened' }
	| { type: 'place-seen'; placeId: string }
	| { type: 'info-opened'; placeId: string; infoId: string }
	| { type: 'action-pressed'; placeId: string };

export interface TourViewerProps {
	tour: PublicTour;
	/**
	 * The language of the texts, `en` and `fr` being built in for the
	 * interface. Defaults to material's `I18nProvider`, else `en`.
	 */
	language?: string;
	/** The language a tour text falls back to when `language` lacks it. `fr` by default. */
	fallbackLanguage?: string;
	messages?: Partial<ViewerMessages>;
	action?: TourViewerAction;
	onEvent?: (event: TourViewerEvent) => void;
	/** Shows a "Leave the tour" button that calls this. */
	onClose?: () => void;
	/** The place to open on; the tour's first place by default. */
	initialPlaceId?: string;
	/**
	 * `true` (default): the viewer sits in a page, which vertical swipes and the
	 * wheel keep scrolling. `false`: it owns the screen and takes every gesture.
	 */
	embedded?: boolean;
	className?: string;
}
