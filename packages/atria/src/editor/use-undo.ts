import { useCallback, useState } from 'react';
import type { Tour } from '../types';

export interface Undo {
	message: string;
	run: (tour: Tour) => Tour;
	/** What takes the focus when what was removed held it. */
	focus?: string;
}

/**
 * The removal that can still be undone. It belongs to the tour it was made on:
 * once the app gives another one, it is no longer offered.
 */
export function useUndo(mark: () => () => boolean) {
	const [held, setHeld] = useState<(Undo & { here: () => boolean }) | null>(
		null,
	);
	const offer = useCallback(
		(undo: Undo) => setHeld({ ...undo, here: mark() }),
		[mark],
	);
	const clear = useCallback(() => setHeld(null), []);
	return [held?.here() ? held : null, offer, clear] as const;
}
