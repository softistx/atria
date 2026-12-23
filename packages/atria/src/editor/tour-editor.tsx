import { EmptyState } from '@softistx/material/components';
import { useEffect, useRef, useState } from 'react';
import { resolveLimits } from '../limits';
import { toPublicTour } from '../publish/public-tour';
import type { PublicTour, Tour } from '../types';
import { useLanguage } from '../viewer/use-language';
import { addItem } from './add-item';
import { ChecksDialog } from './checks-dialog';
import { EditorContext, type EditorContextValue } from './context';
import { Header } from './header';
import { rescueFocus } from './rescue-focus';
import { editorIssues, type IssueTarget } from './issues';
import { ItemPanel } from './item-panel';
import {
	type ItemKind,
	removeItem,
	restoreItem,
	type Selection,
	updateItem,
} from './items';
import { resolveEditorMessages } from './messages';
import { PlacePanel } from './place-panel';
import { AddPhotos, PlacesList } from './places-list';
import { PlanField } from './plan-field';
import { PreviewDialog } from './preview-dialog';
import { PublishDialog } from './publish-dialog';
import { ShareDialog } from './share-dialog';
import { Stage, type StageHandle } from './stage';
import { Toolbar } from './toolbar';
import type { TourEditorProps } from './types';
import { UndoBar } from './undo-bar';
import { useDraft } from './use-draft';
import { useLinkDrafts } from './use-link-drafts';
import { usePlanUpload } from './use-plan-upload';
import { usePreparation } from './use-preparation';
import { useUploads } from './use-uploads';

const TEXT_LANGUAGES = ['fr', 'en'];

type Open =
	| { kind: 'checks' | 'publish' | 'share' }
	| { kind: 'preview'; tour: PublicTour }
	| null;

interface Undo {
	message: string;
	run: (tour: Tour) => Tour;
	/** What takes the focus when what was removed held it. */
	focus?: string;
}

/** Makes and changes a virtual tour: its photos, arrows, infos and blurs. */
export function TourEditor(props: TourEditorProps) {
	const { value, published } = props;
	const language = useLanguage(props.language);
	const text = resolveEditorMessages(language, props.messages);
	const limits = resolveLimits(props.limits);
	const { latest, change, mark } = useDraft(value, props.onChange);
	const [placeId, setPlaceId] = useState<string>();
	const [selection, setSelection] = useState<Selection | null>(null);
	const [open, setOpen] = useState<Open>(null);
	const [undo, setUndo] = useState<Undo | null>(null);
	const stage = useRef<StageHandle>(null);
	const root = useRef<HTMLElement>(null);
	const linkDrafts = useLinkDrafts();
	const plan = usePlanUpload({ upload: props.uploadPlan, change, mark });
	useEffect(() => {
		if (!undo) return;
		// After the menus have given the focus back.
		const timer = setTimeout(() => rescueFocus(root.current, undo.focus));
		return () => clearTimeout(timer);
	}, [undo]);

	const select = (id: string) => {
		setPlaceId(id);
		setSelection(null);
	};
	const uploads = useUploads({
		latest,
		change,
		mark,
		upload: props.upload,
		limits,
		language,
		onAdded: (id) => {
			if (!latest.current.places.some((other) => other.id === placeId))
				select(id);
		},
	});
	const preparation = usePreparation({
		tour: value,
		latest,
		change,
		mark,
		prepare: props.prepare,
	});
	const context: EditorContextValue = {
		text,
		language,
		textLanguages: props.textLanguages ?? TEXT_LANGUAGES,
		limits,
		latest,
		change,
		offerUndo: (message, run) => setUndo({ message, run }),
		linkDrafts,
	};
	const place =
		value.places.find((other) => other.id === placeId) ?? value.places[0];
	const issues = editorIssues(value, {
		text,
		language,
		limits,
		sending: uploads.sending || plan.busy,
		links: linkDrafts.typed,
	});

	const add = (kind: ItemKind) => {
		const centre = stage.current?.centre();
		if (!place || !centre) return;
		const added = addItem(latest.current, place.id, kind, centre, limits);
		if (!added) return;
		change(() => added.tour);
		setSelection({ kind, id: added.id });
	};
	const remove = (at: Selection) => {
		if (!place) return;
		const before = latest.current;
		change((draft) => removeItem(draft, place.id, at));
		setSelection(null);
		setUndo({
			message: text.itemRemoved,
			run: (draft) => restoreItem(draft, place.id, at, before),
			focus: '.atria-ed-view[tabindex="0"]',
		});
	};
	const fix = ({ placeId: id, selection: at }: IssueTarget) => {
		setPlaceId(id);
		setSelection(at ?? null);
		setOpen(null);
	};
	const preview = () => {
		try {
			const tour = toPublicTour(latest.current, { language, limits });
			setOpen({ kind: 'preview', tour });
		} catch {
			setOpen({ kind: 'checks' });
		}
	};
	const close = () => setOpen(null);
	const empty = value.places.length === 0;

	return (
		<EditorContext value={context}>
			<section
				ref={root}
				className={['atria-editor', props.className].filter(Boolean).join(' ')}
				aria-label={text.editor}
				lang={language}
			>
				<Header
					published={published}
					issues={empty ? 0 : issues.length}
					empty={empty}
					onPreview={preview}
					onChecks={() => setOpen({ kind: 'checks' })}
					onPublish={() => {
						const blocked = issues.some(({ severity }) => severity === 'error');
						setOpen({ kind: blocked ? 'checks' : 'publish' });
					}}
					onShare={() => setOpen({ kind: 'share' })}
				/>
				{place ? (
					<div className="atria-ed-body">
						<PlacesList
							tour={value}
							selected={place.id}
							onSelect={select}
							stateOf={preparation.stateOf}
							uploads={uploads}
						/>
						<div className="atria-ed-main">
							<Stage
								ref={stage}
								tour={value}
								place={place}
								selection={selection}
								onSelect={setSelection}
								onMove={(at, to) =>
									change((draft) =>
										updateItem(draft, place.id, at, (now) => ({
											...now,
											at: to,
										})),
									)
								}
								onRemove={remove}
							/>
							<Toolbar tour={value} place={place} onAdd={add} />
						</div>
						<div className="atria-ed-panel" key={place.id}>
							{selection ? (
								<ItemPanel
									tour={value}
									place={place}
									selection={selection}
									stage={stage}
									onBack={() => setSelection(null)}
									onRemove={remove}
								/>
							) : (
								<>
									<PlacePanel
										tour={value}
										place={place}
										stage={stage}
										state={preparation.stateOf(place)}
										onRetry={() => preparation.retry(place)}
									/>
									<PlanField
										tour={value}
										place={place}
										stage={stage}
										upload={plan}
									/>
								</>
							)}
						</div>
					</div>
				) : (
					<div className="atria-ed-empty">
						<EmptyState
							title={text.emptyTitle}
							description={text.emptyText}
							action={<AddPhotos onFiles={uploads.add} variant="filled" />}
						/>
						{uploads.queue.length > 0 ? (
							<PlacesList
								tour={value}
								selected={undefined}
								onSelect={select}
								stateOf={preparation.stateOf}
								uploads={uploads}
							/>
						) : null}
					</div>
				)}
				{undo ? (
					<UndoBar
						message={undo.message}
						onUndo={() => {
							change(undo.run);
							setUndo(null);
						}}
						onDismiss={() => setUndo(null)}
					/>
				) : null}
				{open?.kind === 'checks' ? (
					<ChecksDialog issues={issues} onFix={fix} onClose={close} />
				) : null}
				{open?.kind === 'publish' ? (
					<PublishDialog
						tour={value}
						issues={issues}
						onPublish={props.onPublish}
						onPublished={() => setOpen({ kind: 'share' })}
						onClose={close}
					/>
				) : null}
				{open?.kind === 'share' && published ? (
					<ShareDialog
						published={published}
						onUnpublish={props.onUnpublish}
						onClose={close}
					/>
				) : null}
				{open?.kind === 'preview' ? (
					<PreviewDialog
						tour={open.tour}
						initialPlaceId={place?.id}
						onClose={close}
					/>
				) : null}
			</section>
		</EditorContext>
	);
}
