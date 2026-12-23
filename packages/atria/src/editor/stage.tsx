import {
	Button,
	Icon,
	IconButton,
	Spinner,
} from '@softistx/material/components';
import { type Ref, useImperativeHandle, useMemo, useRef } from 'react';
import { labelOf } from '../labels';
import type { Direction, Place, PublicPlace, Tour } from '../types';
import { unproject } from '../viewer/camera';
import { fill } from '../viewer/messages';
import { useCalm } from '../viewer/use-calm';
import { useEngine } from '../viewer/use-engine';
import { useGestures } from '../viewer/use-gestures';
import { usePhoto } from '../viewer/use-photo';
import { useEditor } from './context';
import type { Selection } from './items';
import { shownPhoto } from './preparation';
import { StageMark } from './stage-mark';
import { useMarks } from './use-marks';

/** What the panel asks of the view. */
export interface StageHandle {
	/** Where the view looks. */
	centre: () => Direction;
	turn: (yaw: number, pitch: number) => void;
	lookAt: (at: Direction) => void;
}

export interface StageProps {
	ref?: Ref<StageHandle>;
	tour: Tour;
	place: Place;
	selection: Selection | null;
	onSelect: (selection: Selection) => void;
	onMove: (selection: Selection, at: Direction) => void;
	onRemove: (selection: Selection) => void;
}

/** The place's photo as visitors see it, with what stands on it to edit. */
export function Stage(props: StageProps) {
	const { tour, place, selection } = props;
	const { text, language } = useEditor();
	const host = useRef<HTMLDivElement>(null);
	const view = useRef<HTMLDivElement>(null);
	const calm = useCalm();
	const marks = useMarks();
	const engine = useEngine(host, calm, marks.move);
	const gestures = useGestures(view, engine, true, () => undefined);

	const opened = useRef<string>(undefined);
	// A new object reopens the view: only for another place or other files.
	const shown = useMemo<PublicPlace>(() => {
		const { yaw, pitch } = engine.motion.view;
		const start = opened.current === place.id ? { yaw, pitch } : place.start;
		opened.current = place.id;
		const photo = shownPhoto(place.photo);
		return { id: place.id, names: [], start, links: [], infos: [], photo };
	}, [place.id, place.photo]);
	const photo = usePhoto(engine, shown, host);

	const flat = engine.webgl === 'none' || engine.webgl === 'lost';
	const name = labelOf(place.names, language, language) || text.unnamed;

	useImperativeHandle(props.ref, () => ({
		centre: () => {
			if (flat) return place.start;
			const { yaw, pitch } = engine.motion.view;
			return { yaw, pitch };
		},
		turn: (yaw, pitch) => {
			engine.motion.turn(yaw, pitch);
			engine.request();
		},
		lookAt: (at) => {
			engine.motion.lookAt(at);
			engine.request();
		},
	}));

	const under = (clientX: number, clientY: number): Direction | null => {
		const box = host.current?.getBoundingClientRect();
		if (!box || box.width === 0) return null;
		const point = { x: clientX - box.left, y: clientY - box.top };
		return unproject(engine.motion.view, point, box);
	};
	const common = (kind: Selection['kind'], id: string) => {
		const at = { kind, id };
		return {
			id,
			kind,
			marks,
			under,
			hint: text.markHint,
			selected: selection?.kind === kind && selection.id === id,
			onSelect: () => props.onSelect(at),
			onMove: (to: Direction) => props.onMove(at, to),
			onRemove: () => props.onRemove(at),
		};
	};
	const look = (at: Direction) => () => {
		engine.motion.lookAt(at);
		engine.request();
	};
	const zoom = (factor: number) => () => {
		engine.motion.zoom(factor);
		engine.request();
	};

	return (
		<div className="atria-ed-stage" data-flat={flat ? '' : undefined}>
			<div
				ref={view}
				className="atria-ed-view"
				role="application"
				tabIndex={flat ? -1 : 0}
				aria-label={fill(text.view, name)}
				{...gestures}
			>
				<div ref={host} className="atria-ed-host" />
			</div>
			{flat ? (
				<p className="atria-ed-note" role="status">
					{text.noWebgl}
				</p>
			) : (
				<>
					<div className="atria-ed-marks">
						{place.blurs.map((blur, index) => (
							<StageMark
								key={blur.id}
								{...common('blur', blur.id)}
								at={blur.at}
								box={{ width: blur.width, height: blur.height }}
								label={fill(text.blurArea, String(index + 1))}
								onFocus={look(blur.at)}
							/>
						))}
						{place.links.map((link) => {
							const to = tour.places.find((other) => other.id === link.to);
							const target =
								labelOf(to?.names, language, language) || text.unnamed;
							return (
								<StageMark
									key={link.id}
									{...common('link', link.id)}
									at={link.at}
									label={fill(text.arrowTo, target)}
									onFocus={look(link.at)}
								>
									<span className="atria-ed-dot">
										<Icon name="arrow-up" aria-hidden />
									</span>
									<span className="atria-ed-mark-name">{target}</span>
								</StageMark>
							);
						})}
						{place.infos.map((info) => {
							const title = labelOf(info.titles, language, language);
							return (
								<StageMark
									key={info.id}
									{...common('info', info.id)}
									at={info.at}
									label={
										title ? fill(text.infoNamed, title) : text.infoUntitled
									}
									onFocus={look(info.at)}
								>
									<span className="atria-ed-dot">
										<Icon name="info" aria-hidden />
									</span>
								</StageMark>
							);
						})}
					</div>
					{photo.state === 'loading' ? (
						<div className="atria-ed-busy" role="status">
							<Spinner />
							<span className="atria-hidden">{text.loading}</span>
						</div>
					) : null}
					{photo.state === 'failed' ? (
						<div className="atria-ed-note" role="alert">
							<p>{text.photoFailed}</p>
							<Button variant="tonal" size="lg" onClick={photo.retry}>
								<Icon name="rotate-right" aria-hidden />
								{text.retry}
							</Button>
						</div>
					) : null}
					<div className="atria-ed-zoom">
						<IconButton
							variant="tonal"
							size="lg"
							aria-label={text.zoomIn}
							onClick={zoom(0.88)}
						>
							<Icon name="plus" aria-hidden />
						</IconButton>
						<IconButton
							variant="tonal"
							size="lg"
							aria-label={text.zoomOut}
							onClick={zoom(1.14)}
						>
							<Icon name="minus" aria-hidden />
						</IconButton>
					</div>
				</>
			)}
		</div>
	);
}
