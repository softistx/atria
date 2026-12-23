import { useCallback, useEffect, useRef } from 'react';
import type { Tour } from '../types';
import { sameTour } from './same-tour';

/**
 * The controlled draft, edited from its latest state: two uploads that end
 * before the app renders again both keep their place.
 *
 * `mark()` answers, later, whether an answer asked now is still for the tour
 * on screen: the editor is mounted and the app gave no other tour since.
 */
export function useDraft(value: Tour, onChange: (tour: Tour) => void) {
	const latest = useRef(value);
	const seen = useRef(value);
	const generation = useRef(0);
	if (seen.current !== value) {
		if (!sameTour(latest.current, value)) generation.current++;
		seen.current = value;
		latest.current = value;
	}
	const mounted = useRef(true);
	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);
	const mark = useCallback(() => {
		const asked = generation.current;
		return () => mounted.current && generation.current === asked;
	}, []);
	const emit = useRef(onChange);
	emit.current = onChange;
	const change = useCallback((edit: (tour: Tour) => Tour) => {
		const next = edit(latest.current);
		if (next === latest.current) return;
		latest.current = next;
		emit.current(next);
	}, []);
	return { latest, change, mark };
}
