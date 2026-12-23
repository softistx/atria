import { Alert, Button, Icon } from '@softistx/material/components';
import { type RefObject, useState } from 'react';
import type { Place, Tour } from '../types';
import { useEditor } from './context';
import { updatePlace } from './items';
import { LabelField } from './label-field';
import { PhotoSettings } from './photo-settings';
import type { StageHandle } from './stage';
import type { PreparationState } from './use-preparation';

export interface PlacePanelProps {
	tour: Tour;
	place: Place;
	stage: RefObject<StageHandle | null>;
	state: PreparationState;
	onRetry: () => void;
}

/** The place's name, its starting point and view, and its photo. */
export function PlacePanel({
	tour,
	place,
	stage,
	state,
	onRetry,
}: PlacePanelProps) {
	const { text, change } = useEditor();
	const several = tour.places.length > 1;
	const reached = tour.places.some((other) =>
		other.links.some((link) => link.to === place.id),
	);
	const first = tour.firstPlaceId === place.id;
	// The panel is keyed by place, so the answer goes with it.
	const [kept, setKept] = useState(false);

	return (
		<>
			{several && !first && !reached ? (
				<Alert variant="warning" description={text.noArrowHere} />
			) : null}
			{several && place.links.length === 0 ? (
				<Alert variant="warning" description={text.noArrowOut} />
			) : null}
			<LabelField
				label={text.name}
				labels={place.names}
				required
				onChange={(names) =>
					change((draft) =>
						updatePlace(draft, place.id, (now) => ({ ...now, names })),
					)
				}
			/>
			{several && first ? (
				<p className="atria-ed-hint atria-ed-starts">
					<Icon name="flag" aria-hidden /> {text.startsHere}
				</p>
			) : null}
			{several && !first ? (
				<Button
					variant="tonal"
					size="lg"
					onClick={() =>
						change((draft) => ({ ...draft, firstPlaceId: place.id }))
					}
				>
					<Icon name="flag" aria-hidden />
					{text.startHere}
				</Button>
			) : null}
			<section className="atria-ed-group" aria-label={text.startView}>
				<p className="atria-ed-hint">{text.startViewHint}</p>
				<Button
					variant="tonal"
					size="lg"
					onClick={() => {
						const start = stage.current?.centre();
						if (!start) return;
						change((draft) =>
							updatePlace(draft, place.id, (now) => ({ ...now, start })),
						);
						setKept(true);
					}}
				>
					<Icon name="eye" aria-hidden />
					{text.keepView}
				</Button>
				<p className="atria-ed-hint" role="status">
					{kept ? text.viewKept : null}
				</p>
			</section>
			<PhotoSettings place={place} state={state} onRetry={onRetry} />
		</>
	);
}
