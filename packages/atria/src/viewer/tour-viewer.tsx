import {
	Button,
	Icon,
	IconButton,
	PortalContainerProvider,
	Spinner,
} from '@softistx/material/components';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { labelOf } from '../labels';
import type { PublicPlace } from '../types';
import type { Size, View } from './camera';
import { Controls } from './controls';
import { Gallery } from './gallery';
import { InfoPanel } from './info-panel';
import { Markers, useMarkers } from './markers';
import { fill, resolveMessages } from './messages';
import { PlacesPanel } from './places-panel';
import type { PlanHandle } from './plan';
import type { TourViewerProps } from './types';
import { useCalm } from './use-calm';
import { useEngine } from './use-engine';
import { useEvents } from './use-events';
import { useFullscreen } from './use-fullscreen';
import { useGestures } from './use-gestures';
import { useLanguage } from './use-language';
import { usePhoto } from './use-photo';

/** The width from which the plan is open at first. */
const WIDE = 700;
const HINT_TIME = 6000;

/**
 * A published tour, as a visitor walks it. Give it a height: it fills its
 * parent and is never lower than 24rem. A tour without a place renders nothing.
 */
export function TourViewer(props: TourViewerProps) {
	if (props.tour.places.length === 0) return null;
	return <Walk {...props} />;
}

function Walk(props: TourViewerProps) {
	const {
		tour,
		action,
		onClose,
		embedded = true,
		fallbackLanguage = 'en',
	} = props;
	const language = useLanguage(props.language);
	const text = resolveMessages(language, props.messages);

	const [asked, setAsked] = useState(props.initialPlaceId ?? tour.firstPlaceId);
	const place = (tour.places.find((p) => p.id === asked) ??
		tour.places.find((p) => p.id === tour.firstPlaceId) ??
		tour.places[0]) as PublicPlace;
	const name = labelOf(place.names, language, fallbackLanguage);

	const [root, setRoot] = useState<HTMLElement | null>(null);
	const rootRef = useRef<HTMLElement | null>(null);
	const attach = useCallback((node: HTMLElement | null) => {
		rootRef.current = node;
		setRoot(node);
	}, []);
	const host = useRef<HTMLDivElement>(null);
	const view = useRef<HTMLDivElement>(null);
	const plan = useRef<PlanHandle>(null);
	const nameId = useId();

	const calm = useCalm();
	const markers = useMarkers();
	const onFrame = useCallback(
		(seen: View, size: Size) => {
			markers.move(seen, size);
			plan.current?.heading(seen.yaw);
		},
		[markers.move],
	);
	const engine = useEngine(host, calm, onFrame);
	const photo = usePhoto(engine, place, host);
	const fullscreen = useFullscreen(rootRef);
	const emit = useEvents(place.id, props.onEvent);

	const [hint, setHint] = useState(true);
	useEffect(() => {
		const timer = setTimeout(() => setHint(false), HINT_TIME);
		return () => clearTimeout(timer);
	}, []);
	const touched = useCallback(() => setHint(false), []);
	const gestures = useGestures(
		view,
		engine,
		embedded && !fullscreen.full,
		touched,
	);

	const [open, setOpen] = useState(false);
	useEffect(() => {
		setOpen((rootRef.current?.clientWidth ?? 0) >= WIDE);
	}, []);

	const [info, setInfo] = useState<{ placeId: string; infoId: string } | null>(
		null,
	);
	const opener = useRef<HTMLElement | null>(null);
	const shownInfo = info
		? tour.places
				.find((p) => p.id === info.placeId)
				?.infos.find((i) => i.id === info.infoId)
		: undefined;
	const openInfo = (
		placeId: string,
		infoId: string,
		button: HTMLButtonElement,
	) => {
		opener.current = button;
		setInfo({ placeId, infoId });
		touched();
		emit({ type: 'info-opened', placeId, infoId });
	};
	const closeInfo = () => {
		setInfo(null);
		opener.current?.focus({ preventScroll: true });
	};

	// The button that led here is gone with its place: focus goes to the view.
	const refocus = useRef(false);
	const goTo = (placeId: string) => {
		if (placeId === place.id) return;
		refocus.current = true;
		setInfo(null);
		setAsked(placeId);
		touched();
		if ((rootRef.current?.clientWidth ?? 0) < WIDE) setOpen(false);
	};
	useEffect(() => {
		if (!refocus.current) return;
		refocus.current = false;
		const active = document.activeElement;
		if (!active || active === document.body || !active.isConnected)
			view.current?.focus({ preventScroll: true });
	}, [place.id]);

	const press = (placeId: string) => {
		emit({ type: 'action-pressed', placeId });
		action?.onPress({ placeId });
	};

	const gallery = engine.webgl === 'none' || engine.webgl === 'lost';
	const classes = ['atria-viewer', props.className].filter(Boolean).join(' ');

	return (
		<PortalContainerProvider container={root}>
			<section
				ref={attach}
				className={classes}
				aria-label={text.viewer}
				data-embedded={embedded && !fullscreen.full ? '' : undefined}
				data-gallery={gallery ? '' : undefined}
				data-failed={photo.state === 'failed' ? '' : undefined}
			>
				<div className="atria-top">
					{onClose ? (
						<IconButton
							className="atria-close"
							variant="tonal"
							size="lg"
							aria-label={text.leave}
							tooltip={text.leave}
							onClick={onClose}
						>
							<Icon name="xmark" aria-hidden />
						</IconButton>
					) : null}
					<div className="atria-title">
						<h2 id={nameId} aria-live="polite">
							{name}
						</h2>
					</div>
					{action ? (
						<Button
							className="atria-end"
							size="lg"
							onClick={() => press(place.id)}
						>
							<Icon name={action.icon ?? 'paper-plane'} aria-hidden />
							{action.label}
						</Button>
					) : null}
				</div>

				<div className="atria-stage">
					<div
						ref={view}
						className="atria-view"
						role="application"
						tabIndex={gallery ? -1 : 0}
						aria-label={fill(text.view, name)}
						{...gestures}
					>
						<div ref={host} className="atria-host" />
					</div>
					{gallery ? null : (
						<>
							<Markers
								place={place}
								places={tour.places}
								text={text}
								language={language}
								fallback={fallbackLanguage}
								pin={markers.pin}
								onFocus={(at) => {
									engine.motion.lookAt(at);
									engine.request();
								}}
								onLink={goTo}
								onInfo={(infoId, button) => openInfo(place.id, infoId, button)}
							/>
							{photo.state === 'loading' ? (
								<div className="atria-busy" role="status">
									<Spinner />
									<span className="atria-hidden">{text.loading}</span>
								</div>
							) : null}
							{photo.state === 'failed' ? (
								<div className="atria-card atria-failed" role="alert">
									<p>{text.photoFailed}</p>
									<Button size="lg" onClick={photo.retry}>
										<Icon name="rotate-right" aria-hidden />
										{text.retry}
									</Button>
								</div>
							) : null}
							{hint && !open && photo.state !== 'failed' ? (
								<p className="atria-hint">{text.hint}</p>
							) : null}
							<Controls
								text={text}
								fullscreen={fullscreen}
								onZoom={(factor) => {
									engine.motion.zoom(factor);
									engine.request();
									touched();
								}}
							/>
							<PlacesPanel
								tour={tour}
								placeId={place.id}
								text={text}
								language={language}
								fallback={fallbackLanguage}
								open={open}
								onOpen={(next) => {
									setOpen(next);
									if (next) touched();
								}}
								onPlace={goTo}
								planRef={(handle) => {
									plan.current = handle;
									if (handle) engine.request();
								}}
							/>
						</>
					)}
				</div>
				{gallery ? (
					<Gallery
						tour={tour}
						text={text}
						language={language}
						fallback={fallbackLanguage}
						// The place followed is the one shown: `useEvents` tells of it.
						onSeen={setAsked}
						onInfo={openInfo}
					/>
				) : null}
				{shownInfo ? (
					<InfoPanel
						key={shownInfo.id}
						info={shownInfo}
						text={text}
						language={language}
						fallback={fallbackLanguage}
						action={action}
						onAction={() => press(info?.placeId ?? place.id)}
						onClose={closeInfo}
					/>
				) : null}
			</section>
		</PortalContainerProvider>
	);
}
