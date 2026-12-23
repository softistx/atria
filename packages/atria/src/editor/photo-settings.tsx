import {
	Button,
	Icon,
	NumberField,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	Spinner,
} from '@softistx/material/components';
import { useId } from 'react';
import type { PhotoGeometry, PhotoKind, Place } from '../types';
import { useEditor } from './context';
import { updatePlace } from './items';
import { FIELD_LIMITS, geometryOfKind, holdGeometry } from './kinds';
import { withGeometry } from './preparation';
import type { PreparationState } from './use-preparation';

const KINDS = ['sphere', 'panorama', 'flat'] as const;

export interface PhotoSettingsProps {
	place: Place;
	state: PreparationState;
	onRetry: () => void;
}

/** The photo's kind and fields of view; any change prepares its files again. */
export function PhotoSettings({ place, state, onRetry }: PhotoSettingsProps) {
	const { text, change } = useEditor();
	const id = useId();
	const { photo } = place;
	const names = {
		sphere: text.kindSphere,
		panorama: text.kindPanorama,
		flat: text.kindFlat,
	};
	const apply = (geometry: PhotoGeometry) =>
		change((draft) =>
			updatePlace(draft, place.id, (now) => ({
				...now,
				photo: withGeometry(now.photo, geometry),
			})),
		);
	const set = (
		field: 'hfov' | 'vfov' | 'centerPitch',
		value: number | null,
	) => {
		if (value === null) return;
		const { kind, hfov, vfov, centerPitch } = photo;
		const next = holdGeometry({
			kind,
			hfov,
			vfov,
			centerPitch,
			[field]: value,
		});
		if (next[field] !== photo[field]) apply(next);
	};

	return (
		<section className="atria-ed-group" aria-labelledby={id}>
			<h3 id={id}>{text.photoSettings}</h3>
			<div className="atria-ed-field">
				<span aria-hidden="true">{text.kind}</span>
				<Select
					value={photo.kind}
					onValueChange={(kind) =>
						apply(geometryOfKind(photo, kind as PhotoKind))
					}
				>
					<SelectTrigger aria-label={text.kind}>
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{KINDS.map((kind) => (
							<SelectItem key={kind} value={kind}>
								{names[kind]}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
			{photo.kind === 'sphere' ? null : (
				<>
					<NumberField
						label={text.hfov}
						value={photo.hfov}
						min={FIELD_LIMITS[photo.kind].hfov[0]}
						max={FIELD_LIMITS[photo.kind].hfov[1]}
						onChange={(value) => set('hfov', value)}
					/>
					<NumberField
						label={text.vfov}
						value={photo.vfov}
						min={FIELD_LIMITS[photo.kind].vfov[0]}
						max={FIELD_LIMITS[photo.kind].vfov[1]}
						onChange={(value) => set('vfov', value)}
					/>
					<NumberField
						label={text.horizon}
						value={photo.centerPitch}
						min={-84}
						max={84}
						onChange={(value) => set('centerPitch', value)}
					/>
				</>
			)}
			{state === 'pending' ? (
				<p className="atria-ed-hint" role="status">
					<Spinner /> {text.preparing}
				</p>
			) : null}
			{state === 'failed' ? (
				<div className="atria-ed-group" role="alert">
					<p>{text.prepareFailed}</p>
					<Button variant="tonal" size="lg" onClick={onRetry}>
						<Icon name="rotate-right" aria-hidden />
						{text.retry}
					</Button>
				</div>
			) : null}
		</section>
	);
}
