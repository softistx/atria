import { useEffect, useRef } from 'react';
import type { TourViewerEvent } from './types';

/** `tour-opened` once, then `place-seen` each time another place shows. */
export function useEvents(
	placeId: string,
	onEvent: ((event: TourViewerEvent) => void) | undefined,
): (event: TourViewerEvent) => void {
	const handler = useRef(onEvent);
	handler.current = onEvent;
	const opened = useRef(false);
	const seen = useRef<string | null>(null);
	useEffect(() => {
		if (!opened.current) {
			opened.current = true;
			handler.current?.({ type: 'tour-opened' });
		}
		if (seen.current === placeId) return;
		seen.current = placeId;
		handler.current?.({ type: 'place-seen', placeId });
	}, [placeId]);
	const emit = useRef((event: TourViewerEvent) => handler.current?.(event));
	return emit.current;
}
