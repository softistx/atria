import { Button, Icon } from '@softistx/material/components';
import type { RefObject } from 'react';
import type {
	BlurArea,
	Direction,
	InfoPoint,
	Place,
	PlaceLink,
	Tour,
} from '../types';
import { BlurPanel } from './blur-panel';
import { useEditor } from './context';
import { InfoPanel } from './info-panel';
import { itemOf, nudged, type Selection, updateItem } from './items';
import { LinkPanel } from './link-panel';
import { Nudge } from './nudge';
import type { StageHandle } from './stage';
import { STEP } from './stage-mark';

export interface ItemPanelProps {
	tour: Tour;
	place: Place;
	selection: Selection;
	stage: RefObject<StageHandle | null>;
	onBack: () => void;
	onRemove: (selection: Selection) => void;
}

/** What is edited of the arrow, info point or blur that is selected. */
export function ItemPanel(props: ItemPanelProps) {
	const { tour, place, selection, stage } = props;
	const { text, change } = useEditor();
	const item = itemOf(place, selection);
	if (!item) return null;
	const names = { link: text.arrow, info: text.info, blur: text.blur };

	const moveTo = (at: Direction) => {
		change((draft) =>
			updateItem(draft, place.id, selection, (now) => ({ ...now, at })),
		);
		stage.current?.lookAt(at);
	};

	return (
		<>
			<div className="atria-ed-row">
				<Button variant="tonal" size="lg" onClick={props.onBack}>
					<Icon name="arrow-left" aria-hidden />
					{text.back}
				</Button>
				<h3>{names[selection.kind]}</h3>
			</div>
			{selection.kind === 'link' ? (
				<LinkPanel tour={tour} place={place} link={item as PlaceLink} />
			) : null}
			{selection.kind === 'info' ? (
				<InfoPanel key={item.id} place={place} info={item as InfoPoint} />
			) : null}
			{selection.kind === 'blur' ? (
				<BlurPanel place={place} blur={item as BlurArea} />
			) : null}
			<Nudge
				label={text.position}
				onNudge={(x, y) => moveTo(nudged(item.at, x * STEP, y * STEP))}
				onCentre={() => {
					const at = stage.current?.centre();
					if (at) moveTo(at);
				}}
			/>
			<Button
				variant="tonal"
				size="lg"
				onClick={() => props.onRemove(selection)}
			>
				<Icon name="trash" aria-hidden />
				{text.remove}
			</Button>
		</>
	);
}
