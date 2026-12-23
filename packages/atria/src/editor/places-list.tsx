import {
	Alert,
	Badge,
	Button,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
	Icon,
	IconButton,
	ResponsiveButton,
	Spinner,
} from '@softistx/material/components';
import { FileInputButton, useFileDialog } from '@softistx/material/files/drop';
import { useState } from 'react';
import { movePlace, removePlace } from '../edits';
import { labelOf } from '../labels';
import type { Place, Tour } from '../types';
import { fill } from '../viewer/messages';
import { Thumbnail } from '../viewer/thumbnail';
import { useEditor } from './context';
import { restorePlace } from './items';
import { PHOTO_TYPES } from './photo-types';
import { shownPhoto } from './preparation';
import type { Upload } from './uploads-queue';
import type { PreparationState } from './use-preparation';
import type { useUploads } from './use-uploads';

export interface PlacesListProps {
	tour: Tour;
	selected: string | undefined;
	onSelect: (placeId: string) => void;
	stateOf: (place: Place) => PreparationState;
	uploads: ReturnType<typeof useUploads>;
}

export function AddPhotos({
	onFiles,
	variant = 'tonal',
}: {
	onFiles: (files: File[]) => void;
	variant?: 'tonal' | 'filled';
}) {
	const { text } = useEditor();
	return (
		<FileInputButton
			variant={variant}
			size="lg"
			accept={PHOTO_TYPES}
			multiple
			onFiles={onFiles}
		>
			<Icon name="plus" aria-hidden />
			{text.addPhotos}
		</FileInputButton>
	);
}

/** At the end of the places: its icon alone on a phone. */
function AddMore({ onFiles }: { onFiles: (files: File[]) => void }) {
	const { text } = useEditor();
	const picker = useFileDialog({
		accept: PHOTO_TYPES,
		multiple: true,
		onFiles,
	});
	return (
		<>
			<ResponsiveButton
				variant="tonal"
				size="lg"
				icon={<Icon name="plus" aria-hidden />}
				tooltip={text.addPhotos}
				onClick={picker.open}
			>
				{text.addPhotos}
			</ResponsiveButton>
			{picker.input}
		</>
	);
}

function UploadRow({
	entry,
	current,
	uploads,
}: {
	entry: Upload;
	current: boolean;
	uploads: ReturnType<typeof useUploads>;
}) {
	const { text } = useEditor();
	const { name } = entry.file;
	if (!entry.failure)
		return (
			<li className="atria-ed-upload" role="status">
				{current ? <Spinner /> : <Icon name="clock" aria-hidden />}
				<span>{fill(current ? text.uploading : text.waiting, name)}</span>
			</li>
		);
	const words = {
		'too-many-places': text.tooManyPlaces,
		'too-large': text.tooLarge,
		unreadable: text.unreadable,
		failed: text.uploadFailed,
	};
	return (
		<li>
			<Alert
				role="alert"
				variant="error"
				description={fill(words[entry.failure], name)}
				actions={
					<>
						{entry.failure === 'failed' ? (
							<Button
								variant="tonal"
								size="lg"
								onClick={() => uploads.retry(entry.id)}
							>
								<Icon name="rotate-right" aria-hidden />
								{text.retry}
							</Button>
						) : null}
						<Button
							variant="tonal"
							size="lg"
							onClick={() => uploads.dismiss(entry.id)}
						>
							<Icon name="xmark" aria-hidden />
							{text.dismiss}
						</Button>
					</>
				}
			/>
		</li>
	);
}

/** The places in order: pick, reorder by drag or menu, remove with undo. */
export function PlacesList(props: PlacesListProps) {
	const { tour, selected, onSelect, stateOf, uploads } = props;
	const { text, language, change, latest, offerUndo } = useEditor();
	const [dragged, setDragged] = useState<string | null>(null);
	const current = uploads.queue.find((entry) => !entry.failure);

	const move = (id: string, to: number) =>
		change((draft) => movePlace(draft, id, to));
	const remove = (id: string) => {
		const before = latest.current;
		change((draft) => removePlace(draft, id));
		offerUndo(text.placeRemoved, (draft) => restorePlace(draft, id, before));
	};

	return (
		<nav className="atria-ed-places" aria-label={text.places}>
			{uploads.queue.length > 0 ? (
				<ul className="atria-ed-uploads">
					{uploads.queue.map((entry) => (
						<UploadRow
							key={entry.id}
							entry={entry}
							current={entry === current}
							uploads={uploads}
						/>
					))}
				</ul>
			) : null}
			<div className="atria-ed-strip">
				<ol className="atria-ed-list">
					{tour.places.map((place, index) => {
						const name =
							labelOf(place.names, language, language) || text.unnamed;
						const state = stateOf(place);
						const kinds = {
							sphere: text.kindSphere,
							panorama: text.kindPanorama,
							flat: text.kindFlat,
						};
						return (
							<li
								key={place.id}
								className="atria-ed-place"
								data-selected={place.id === selected ? '' : undefined}
								draggable
								onDragStart={(event) => {
									event.dataTransfer.effectAllowed = 'move';
									event.dataTransfer.setData('text/plain', place.id);
									setDragged(place.id);
								}}
								onDragEnd={() => setDragged(null)}
								onDragOver={(event) => {
									if (dragged) event.preventDefault();
								}}
								onDrop={(event) => {
									event.preventDefault();
									if (dragged && dragged !== place.id) move(dragged, index);
								}}
							>
								<button
									type="button"
									className="atria-ed-pick"
									aria-current={place.id === selected ? 'true' : undefined}
									onClick={() => onSelect(place.id)}
								>
									<Thumbnail photo={shownPhoto(place.photo)} alt="" />
									<span className="atria-ed-pick-text">
										<span className="atria-ed-pick-name">{name}</span>
										<span className="atria-ed-pick-kind">
											{kinds[place.photo.kind]}
										</span>
										<span className="atria-ed-badges">
											{tour.firstPlaceId === place.id &&
											tour.places.length > 1 ? (
												<Badge variant="secondary">{text.startBadge}</Badge>
											) : null}
											{state === 'pending' ? (
												<Badge
													variant="secondary"
													icon={<Icon name="clock" aria-hidden />}
												>
													{text.preparingBadge}
												</Badge>
											) : null}
											{state === 'failed' ? (
												<Badge variant="error">{text.prepareFailed}</Badge>
											) : null}
										</span>
									</span>
								</button>
								<DropdownMenu>
									<DropdownMenuTrigger asChild>
										<IconButton
											variant="ghost"
											size="lg"
											aria-label={fill(text.placeActions, name)}
										>
											<Icon name="ellipsis-vertical" aria-hidden />
										</IconButton>
									</DropdownMenuTrigger>
									<DropdownMenuContent align="end">
										<DropdownMenuItem
											icon={<Icon name="arrow-up" aria-hidden />}
											disabled={index === 0}
											onSelect={() => move(place.id, index - 1)}
										>
											{text.moveUp}
										</DropdownMenuItem>
										<DropdownMenuItem
											icon={<Icon name="arrow-down" aria-hidden />}
											disabled={index === tour.places.length - 1}
											onSelect={() => move(place.id, index + 1)}
										>
											{text.moveDown}
										</DropdownMenuItem>
										<DropdownMenuItem
											icon={<Icon name="trash" aria-hidden />}
											onSelect={() => remove(place.id)}
										>
											{text.remove}
										</DropdownMenuItem>
									</DropdownMenuContent>
								</DropdownMenu>
							</li>
						);
					})}
				</ol>
				{tour.places.length > 0 ? <AddMore onFiles={uploads.add} /> : null}
			</div>
		</nav>
	);
}
