import { Button, Icon } from '@softistx/material/components';
import { useRef } from 'react';
import { labelOf } from '../labels';
import type { PublicTour } from '../types';
import { fill, type ViewerMessages } from './messages';

export interface GalleryProps {
	tour: PublicTour;
	text: ViewerMessages;
	language: string;
	fallback: string;
	onSeen: (placeId: string) => void;
	onInfo: (placeId: string, infoId: string, button: HTMLButtonElement) => void;
}

/** The places as pictures, for a device that cannot draw the view. */
export function Gallery(props: GalleryProps) {
	const { tour, text, language, fallback } = props;
	const figures = useRef(new Map<string, HTMLElement>());
	const name = (id: string) =>
		labelOf(
			tour.places.find((p) => p.id === id)?.names ?? [],
			language,
			fallback,
		);
	const go = (placeId: string) => {
		const figure = figures.current.get(placeId);
		figure?.focus({ preventScroll: true });
		figure?.scrollIntoView({ block: 'nearest' });
		props.onSeen(placeId);
	};
	return (
		<div className="atria-gallery">
			<p className="atria-gallery-note">{text.gallery}</p>
			{tour.places.map((place) => (
				<figure
					key={place.id}
					className="atria-card"
					tabIndex={-1}
					ref={(node) => {
						if (node) figures.current.set(place.id, node);
						else figures.current.delete(place.id);
					}}
				>
					<img
						src={place.photo.variants[0]?.url}
						alt={name(place.id)}
						loading="lazy"
					/>
					<figcaption>
						<h3>{name(place.id)}</h3>
						<div className="atria-gallery-actions">
							{place.infos.map((info) => (
								<Button
									key={info.id}
									variant="tonal"
									size="lg"
									aria-haspopup="dialog"
									onClick={(event) =>
										props.onInfo(place.id, info.id, event.currentTarget)
									}
								>
									<Icon name="info" aria-hidden />
									{labelOf(info.titles, language, fallback)}
								</Button>
							))}
							{place.links.map((link) => (
								<Button
									key={link.id}
									variant="tonal"
									size="lg"
									aria-label={fill(text.goTo, name(link.to))}
									onClick={() => go(link.to)}
								>
									<Icon name="arrow-right" aria-hidden />
									{name(link.to)}
								</Button>
							))}
						</div>
					</figcaption>
				</figure>
			))}
		</div>
	);
}
