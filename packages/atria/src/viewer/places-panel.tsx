import { Button, Icon, IconButton } from '@softistx/material/components';
import { type Ref, useState } from 'react';
import { labelOf } from '../labels';
import type { PublicTour } from '../types';
import type { ViewerMessages } from './messages';
import { Plan, type PlanHandle } from './plan';
import { Thumbnail } from './thumbnail';

export interface PlacesPanelProps {
	tour: PublicTour;
	placeId: string;
	text: ViewerMessages;
	language: string;
	fallback: string;
	open: boolean;
	onOpen: (open: boolean) => void;
	onPlace: (placeId: string) => void;
	planRef: Ref<PlanHandle>;
}

/** The mini-plan and the list of places, one press away. */
export function PlacesPanel(props: PlacesPanelProps) {
	const { tour, placeId, text, language, fallback, open } = props;
	const [tab, setTab] = useState<'plan' | 'places'>(
		tour.plan ? 'plan' : 'places',
	);
	const current = tour.places.find((p) => p.id === placeId);
	if (!open)
		return (
			<Button
				className="atria-open-places"
				variant="tonal"
				size="lg"
				aria-expanded={false}
				onClick={() => props.onOpen(true)}
			>
				<Icon name={tour.plan ? 'map' : 'list'} aria-hidden />
				{tour.plan ? text.plan : text.places}
			</Button>
		);
	return (
		<nav className="atria-card atria-places" aria-label={text.findYourWay}>
			<div className="atria-places-head">
				{tour.plan ? (
					<>
						<Button
							variant="tonal"
							selected={tab === 'plan'}
							onClick={() => setTab('plan')}
						>
							<Icon name="map" aria-hidden />
							{text.plan}
						</Button>
						<Button
							variant="tonal"
							selected={tab === 'places'}
							onClick={() => setTab('places')}
						>
							<Icon name="list" aria-hidden />
							{text.places}
						</Button>
					</>
				) : (
					<strong>{text.places}</strong>
				)}
				<IconButton
					className="atria-end"
					variant="ghost"
					size="lg"
					aria-label={text.close}
					onClick={() => props.onOpen(false)}
				>
					<Icon name="xmark" aria-hidden />
				</IconButton>
			</div>
			{tab === 'plan' && tour.plan && current ? (
				<Plan
					ref={props.planRef}
					plan={tour.plan}
					label={text.plan}
					places={tour.places}
					current={current}
					language={language}
					fallback={fallback}
					onPlace={props.onPlace}
				/>
			) : (
				<ul>
					{tour.places.map((place) => (
						<li key={place.id}>
							<button
								type="button"
								className="atria-place"
								aria-current={place.id === placeId ? 'location' : undefined}
								onClick={() => props.onPlace(place.id)}
							>
								<Thumbnail photo={place.photo} alt="" />
								<span>{labelOf(place.names, language, fallback)}</span>
							</button>
						</li>
					))}
				</ul>
			)}
		</nav>
	);
}
