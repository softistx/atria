import { Button, Icon, Spinner } from '@softistx/material/components';
import { FileInputButton } from '@softistx/material/files/drop';
import { type PointerEvent, type RefObject, useId, useState } from 'react';
import { clamp } from '../geometry/angles';
import { labelOf } from '../labels';
import type { Place, Plan, Tour } from '../types';
import { fill } from '../viewer/messages';
import { useEditor } from './context';
import { removePlan, restorePlan, updatePlace } from './items';
import { Nudge } from './nudge';
import { PHOTO_TYPES } from './photo-types';
import type { StageHandle } from './stage';

/** A share of the plan one press moves a dot. */
const PLAN_STEP = 0.02;

type Point = NonNullable<Place['planPosition']>;

const held = ({ x, y }: Point): Point => ({
	x: clamp(x, 0, 1),
	y: clamp(y, 0, 1),
});

export interface PlanFieldProps {
	tour: Tour;
	place: Place;
	stage: RefObject<StageHandle | null>;
	upload: ((file: File) => Promise<Plan>) | undefined;
}

/** The floor plan, the place's dot on it and which way the map's top is. */
export function PlanField({ tour, place, stage, upload }: PlanFieldProps) {
	const { text, language, change, latest, offerUndo } = useEditor();
	const id = useId();
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);
	const { plan } = tour;
	if (!plan && !upload) return null;
	const name = labelOf(place.names, language, language) || text.unnamed;

	const add = async ([file]: File[]) => {
		if (!file || !upload) return;
		setBusy(true);
		setFailed(false);
		try {
			const next = await upload(file);
			change((draft) => ({ ...draft, plan: next }));
		} catch {
			setFailed(true);
		} finally {
			setBusy(false);
		}
	};
	const put = (position: Point) =>
		change((draft) =>
			updatePlace(draft, place.id, (now) => ({
				...now,
				planPosition: held(position),
			})),
		);
	const nudge = (x: number, y: number) => {
		const at = place.planPosition ?? { x: 0.5, y: 0.5 };
		put({ x: at.x + x * PLAN_STEP, y: at.y - y * PLAN_STEP });
	};
	const remove = () => {
		const before = latest.current;
		change(removePlan);
		offerUndo(text.planRemoved, (draft) => restorePlan(draft, before));
	};
	const follow = (event: PointerEvent<HTMLElement>) => {
		const box = event.currentTarget.getBoundingClientRect();
		if (box.width === 0) return;
		put({
			x: (event.clientX - box.left) / box.width,
			y: (event.clientY - box.top) / box.height,
		});
	};

	return (
		<section className="atria-ed-group" aria-labelledby={id}>
			<h3 id={id}>{text.plan}</h3>
			{plan ? (
				<>
					<p className="atria-ed-hint">{text.planHint}</p>
					<div
						className="atria-ed-plan"
						onPointerDown={(event) => {
							if (event.button !== 0) return;
							event.currentTarget.setPointerCapture(event.pointerId);
							follow(event);
						}}
						onPointerMove={(event) => {
							if (event.currentTarget.hasPointerCapture(event.pointerId))
								follow(event);
						}}
					>
						<img src={plan.url} alt="" draggable={false} />
						{tour.places.map((other) =>
							other.planPosition ? (
								<span
									key={other.id}
									className="atria-ed-plan-dot"
									data-selected={other.id === place.id ? '' : undefined}
									style={{
										left: `${other.planPosition.x * 100}%`,
										top: `${other.planPosition.y * 100}%`,
									}}
								>
									<span className="atria-hidden">
										{fill(
											text.planDot,
											labelOf(other.names, language, language) || text.unnamed,
										)}
									</span>
								</span>
							) : null,
						)}
					</div>
					{place.planPosition ? (
						<Button
							variant="tonal"
							size="lg"
							onClick={() =>
								change((draft) =>
									updatePlace(
										draft,
										place.id,
										({ planPosition: _gone, ...now }) => now,
									),
								)
							}
						>
							<Icon name="location-dot" aria-hidden />
							{text.offPlan}
						</Button>
					) : (
						<p className="atria-ed-hint" role="status">
							{fill(text.notOnPlan, name)}
						</p>
					)}
					<Nudge
						label={fill(text.planDot, name)}
						onNudge={nudge}
						onCentre={() => put({ x: 0.5, y: 0.5 })}
					/>
					<p className="atria-ed-hint">{text.planNorthHint}</p>
					<Button
						variant="tonal"
						size="lg"
						onClick={() => {
							const north = stage.current?.centre().yaw;
							if (north === undefined) return;
							change((draft) =>
								updatePlace(draft, place.id, (now) => ({ ...now, north })),
							);
						}}
					>
						<Icon name="location-arrow" aria-hidden />
						{text.planNorth}
					</Button>
					{place.north === undefined ? null : (
						<p className="atria-ed-hint" role="status">
							{text.northSet}
						</p>
					)}
					<Button variant="tonal" size="lg" onClick={remove}>
						<Icon name="trash" aria-hidden />
						{text.removePlan}
					</Button>
				</>
			) : (
				<FileInputButton
					variant="tonal"
					size="lg"
					accept={PHOTO_TYPES}
					disabled={busy}
					onFiles={add}
				>
					{busy ? <Spinner /> : <Icon name="map" aria-hidden />}
					{text.addPlan}
				</FileInputButton>
			)}
			{failed ? <p role="alert">{text.planFailed}</p> : null}
		</section>
	);
}
