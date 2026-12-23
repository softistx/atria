import { useEffect, useRef } from 'react';

/** Whether the visitor asks for less motion, read when a move is asked. */
export function useCalm(): () => boolean {
	const calm = useRef(false);
	const read = useRef(() => calm.current);
	useEffect(() => {
		const query = window.matchMedia('(prefers-reduced-motion: reduce)');
		const update = () => {
			calm.current = query.matches;
		};
		update();
		query.addEventListener('change', update);
		return () => query.removeEventListener('change', update);
	}, []);
	return read.current;
}
