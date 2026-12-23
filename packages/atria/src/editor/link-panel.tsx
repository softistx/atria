import {
	Button,
	Icon,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@softistx/material/components';
import { addReturnLink } from '../edits';
import { labelOf } from '../labels';
import type { Place, PlaceLink, Tour } from '../types';
import { useEditor } from './context';
import { newId } from './ids';
import { updateItem } from './items';

export interface LinkPanelProps {
	tour: Tour;
	place: Place;
	link: PlaceLink;
}

/** Where an arrow leads, and its return arrow. */
export function LinkPanel({ tour, place, link }: LinkPanelProps) {
	const { text, language, change, limits } = useEditor();
	const target = tour.places.find((other) => other.id === link.to);
	const returns = target?.links.some((other) => other.to === place.id) ?? false;
	const full = (target?.links.length ?? 0) >= limits.maxLinksPerPlace;

	return (
		<>
			<div className="atria-ed-field">
				<span aria-hidden="true">{text.target}</span>
				<Select
					value={target ? link.to : ''}
					onValueChange={(to) =>
						change((draft) =>
							updateItem<PlaceLink>(
								draft,
								place.id,
								{ kind: 'link', id: link.id },
								(now) => ({ ...now, to }),
							),
						)
					}
				>
					<SelectTrigger aria-label={text.target}>
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{tour.places
							.filter((other) => other.id !== place.id)
							.map((other) => (
								<SelectItem key={other.id} value={other.id}>
									{labelOf(other.names, language, language) || text.unnamed}
								</SelectItem>
							))}
					</SelectContent>
				</Select>
			</div>
			{returns ? (
				<p className="atria-ed-hint" role="status">
					<Icon name="check" aria-hidden /> {text.returnAdded}
				</p>
			) : (
				<Button
					variant="tonal"
					size="lg"
					disabled={!target || full}
					onClick={() =>
						change((draft) =>
							addReturnLink(
								draft,
								place.id,
								link.id,
								{ id: newId('link') },
								{ limits },
							),
						)
					}
				>
					<Icon name="arrows-rotate" aria-hidden />
					{text.returnArrow}
				</Button>
			)}
		</>
	);
}
