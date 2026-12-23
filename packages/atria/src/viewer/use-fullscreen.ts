import { type RefObject, useEffect, useState } from 'react';

/** Full screen of one element; `available` is false where the device has none. */
export function useFullscreen(target: RefObject<HTMLElement | null>) {
	const [available, setAvailable] = useState(false);
	const [full, setFull] = useState(false);
	useEffect(() => {
		setAvailable(document.fullscreenEnabled);
		const update = () => setFull(document.fullscreenElement === target.current);
		document.addEventListener('fullscreenchange', update);
		return () => document.removeEventListener('fullscreenchange', update);
	}, [target]);
	const toggle = () => {
		if (document.fullscreenElement) void document.exitFullscreen();
		else void target.current?.requestFullscreen().catch(() => undefined);
	};
	return { available, full, toggle };
}
