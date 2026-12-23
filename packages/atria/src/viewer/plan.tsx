import {
	type KeyboardEvent,
	type Ref,
	useImperativeHandle,
	useRef,
} from 'react';
import { labelOf } from '../labels';
import type { Plan as PlanData, PublicPlace } from '../types';

export interface PlanHandle {
	/** Turns the current place's cone with the view. */
	heading(yaw: number): void;
}

export interface PlanProps {
	plan: PlanData;
	places: PublicPlace[];
	current: PublicPlace;
	/** The plan's accessible name. */
	label: string;
	language: string;
	fallback: string;
	onPlace: (placeId: string) => void;
	ref: Ref<PlanHandle>;
}

/** The cone's turn on the plan, whose top is at the yaw `north` in the photo. */
export const coneTurn = (yaw: number, north = 0): number => yaw - north;

/** The floor plan: a dot a place, and where the visitor looks. */
export function Plan(props: PlanProps) {
	const { plan, places, current, language, fallback } = props;
	const cone = useRef<SVGPathElement>(null);
	useImperativeHandle(
		props.ref,
		() => ({
			heading(yaw) {
				cone.current?.setAttribute(
					'transform',
					`rotate(${coneTurn(yaw, current.north)})`,
				);
			},
		}),
		[current],
	);
	// A dot is 44 px on a plan about 280 px wide.
	const unit = plan.width / 280;
	return (
		// biome-ignore lint/a11y/useSemanticElements: a fieldset cannot draw the plan.
		<svg
			className="atria-plan"
			viewBox={`0 0 ${plan.width} ${plan.height}`}
			role="group"
			aria-label={props.label}
		>
			<image href={plan.url} width={plan.width} height={plan.height} />
			{places.map((place) => {
				const at = place.planPosition;
				if (!at) return null;
				const here = place.id === current.id;
				const name = labelOf(place.names, language, fallback);
				return (
					// biome-ignore lint/a11y/useSemanticElements: an SVG has no button element.
					<g
						key={place.id}
						className="atria-dot"
						transform={`translate(${at.x * plan.width} ${at.y * plan.height}) scale(${unit})`}
						role="button"
						tabIndex={0}
						aria-label={name}
						aria-current={here ? 'location' : undefined}
						onClick={() => props.onPlace(place.id)}
						onKeyDown={(event: KeyboardEvent) => {
							if (event.key !== 'Enter' && event.key !== ' ') return;
							event.preventDefault();
							props.onPlace(place.id);
						}}
					>
						<circle className="atria-dot-hit" r="22" />
						{here ? (
							<path
								ref={cone}
								className="atria-dot-cone"
								d="M0 0 L-20 -34 A40 40 0 0 1 20 -34 Z"
							/>
						) : null}
						<circle className="atria-dot-mark" r="8" />
					</g>
				);
			})}
		</svg>
	);
}
