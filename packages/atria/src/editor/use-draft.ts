import { useCallback, useRef } from 'react';
import type { Tour } from '../types';

/**
 * The controlled draft, edited from its latest state: two uploads that end
 * before the app renders again both keep their place.
 */
export function useDraft(value: Tour, onChange: (tour: Tour) => void) {
	const latest = useRef(value);
	const seen = useRef(value);
	if (seen.current !== value) {
		seen.current = value;
		latest.current = value;
	}
	const emit = useRef(onChange);
	emit.current = onChange;
	const change = useCallback((edit: (tour: Tour) => Tour) => {
		const next = edit(latest.current);
		if (next === latest.current) return;
		latest.current = next;
		emit.current(next);
	}, []);
	return { latest, change };
}
