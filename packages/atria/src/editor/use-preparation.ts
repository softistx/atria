import { useCallback, useEffect, useRef, useState } from 'react';
import type { Photo, Place, Tour } from '../types';
import { updatePlace } from './items';
import { answers, needsPreparation, preparationKey } from './preparation';

/** How long the draft must rest before a photo is prepared again. */
const REST = 1200;

export interface PreparationOptions {
	tour: Tour;
	latest: { readonly current: Tour };
	change: (edit: (tour: Tour) => Tour) => void;
	mark: () => () => boolean;
	prepare: (place: Place) => Promise<Photo>;
}

export type PreparationState = 'ready' | 'pending' | 'failed';

/** Keeps each place's published files in step with its blurs and geometry. */
export function usePreparation(options: PreparationOptions) {
	const [failed, setFailed] = useState<ReadonlySet<string>>(new Set());
	const [ended, setEnded] = useState(0);
	const held = useRef(options);
	held.current = options;
	const busy = useRef(false);
	const next = options.tour.places.find(
		(place) => needsPreparation(place) && !failed.has(preparationKey(place)),
	);
	const key = next ? preparationKey(next) : undefined;

	useEffect(() => {
		if (!key || busy.current) return;
		const timer = setTimeout(async () => {
			const { latest, prepare, change, mark } = held.current;
			const place = latest.current.places.find(
				(other) => preparationKey(other) === key,
			);
			if (!place) return;
			busy.current = true;
			const here = mark();
			try {
				const photo = await prepare(place);
				if (!here()) return;
				if (!answers(place, photo))
					throw new Error('The prepared photo does not match its place');
				change((tour) =>
					updatePlace(tour, place.id, (now) =>
						preparationKey(now) === key ? { ...now, photo } : now,
					),
				);
			} catch {
				if (here()) setFailed((all) => new Set([...all, key]));
			} finally {
				busy.current = false;
				setEnded((count) => count + 1);
			}
		}, REST);
		return () => clearTimeout(timer);
	}, [key, ended]);

	const stateOf = useCallback(
		(place: Place): PreparationState => {
			if (!needsPreparation(place)) return 'ready';
			return failed.has(preparationKey(place)) ? 'failed' : 'pending';
		},
		[failed],
	);
	const retry = useCallback((place: Place) => {
		setFailed((all) => {
			const left = new Set(all);
			left.delete(preparationKey(place));
			return left;
		});
	}, []);

	return { stateOf, retry };
}
