import { Icon } from '@softistx/material/components';
import { useCallback, useRef } from 'react';
import { labelOf } from '../labels';
import type { Direction, PublicPlace } from '../types';
import { project, type Size, type View } from './camera';
import { fill, type ViewerMessages } from './messages';

/** A marker's element and where it stands, so a frame can move it. */
interface Pinned {
	node: HTMLElement;
	at: Direction;
}

/** How far outside the view a marker is still drawn, in pixels. */
const MARGIN = 24;

/** Keeps the markers' elements and moves them with the view, without React. */
export function useMarkers() {
	const pinned = useRef(new Map<string, Pinned>());
	const last = useRef<{ view: View; size: Size } | null>(null);
	const place = useCallback(({ node, at }: Pinned) => {
		if (!last.current) return;
		const { view, size } = last.current;
		const point = project(view, at, size);
		const inside =
			point.visible ||
			(point.x > -MARGIN &&
				point.x < size.width + MARGIN &&
				point.y > -MARGIN &&
				point.y < size.height + MARGIN &&
				project({ ...view, vfov: 179 }, at, size).visible);
		// An off-screen marker waits at the edge: focusing it turns the view.
		const x = inside ? point.x : size.width / 2;
		const y = inside ? point.y : size.height / 2;
		node.style.transform = `translate(${x}px, ${y}px) translate(-50%, -28px)`;
		node.toggleAttribute('data-off', !inside);
	}, []);
	return {
		move: useCallback(
			(view: View, size: Size) => {
				last.current = { view: { ...view }, size };
				for (const marker of pinned.current.values()) place(marker);
			},
			[place],
		),
		pin: useCallback(
			(id: string, at: Direction) => (node: HTMLElement | null) => {
				if (!node) return void pinned.current.delete(id);
				const marker = { node, at };
				pinned.current.set(id, marker);
				place(marker);
			},
			[place],
		),
	};
}

export interface MarkersProps {
	place: PublicPlace;
	places: PublicPlace[];
	text: ViewerMessages;
	language: string;
	fallback: string;
	pin: ReturnType<typeof useMarkers>['pin'];
	onFocus: (at: Direction) => void;
	onLink: (placeId: string) => void;
	onInfo: (infoId: string, button: HTMLButtonElement) => void;
}

/** The arrows and information points of a place, as buttons over the view. */
export function Markers(props: MarkersProps) {
	const { place, places, text, language, fallback, pin } = props;
	// Left to right from the first view, which is the order Tab takes.
	const around = (at: Direction) =>
		((at.yaw - place.start.yaw + 540) % 360) - 180;
	const markers = [
		...place.links.map((link) => ({
			kind: 'link' as const,
			at: link.at,
			link,
		})),
		...place.infos.map((info) => ({
			kind: 'info' as const,
			at: info.at,
			info,
		})),
	].sort((a, b) => around(a.at) - around(b.at));

	return (
		<div className="atria-markers">
			{markers.map((marker) => {
				if (marker.kind === 'link') {
					const { link } = marker;
					const to = places.find((p) => p.id === link.to);
					if (!to) return null;
					const name = labelOf(to.names, language, fallback);
					return (
						<button
							key={`${place.id}-${link.id}`}
							type="button"
							className="atria-marker atria-marker-link"
							data-off=""
							data-marker={link.id}
							aria-label={fill(text.goTo, name)}
							ref={pin(link.id, link.at)}
							onFocus={() => props.onFocus(link.at)}
							onClick={() => props.onLink(to.id)}
						>
							<span className="atria-marker-dot">
								<Icon name="arrow-up" aria-hidden />
							</span>
							<span className="atria-marker-name">{name}</span>
						</button>
					);
				}
				const { info } = marker;
				const title = labelOf(info.titles, language, fallback);
				return (
					<button
						key={`${place.id}-${info.id}`}
						type="button"
						className="atria-marker atria-marker-info"
						data-off=""
						data-marker={info.id}
						aria-label={fill(text.info, title)}
						aria-haspopup="dialog"
						ref={pin(info.id, info.at)}
						onFocus={() => props.onFocus(info.at)}
						onClick={(event) => props.onInfo(info.id, event.currentTarget)}
					>
						<span className="atria-marker-dot">
							<Icon name="info" aria-hidden />
						</span>
					</button>
				);
			})}
		</div>
	);
}
