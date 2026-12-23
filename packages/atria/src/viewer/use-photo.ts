import { useEffect, useState } from 'react';
import type { PublicPlace } from '../types';
import { loadImage } from './load-image';
import type { Engine } from './use-engine';
import { pickVariants } from './variants';

export type PhotoState = 'loading' | 'shown' | 'failed';

/**
 * Shows the place's photo: its placeholder, its lightest variant, then the one
 * this device takes. A photo of a place already left is dropped.
 */
export function usePhoto(
	engine: Engine,
	place: PublicPlace,
	host: { current: HTMLElement | null },
): { state: PhotoState; retry: () => void } {
	const [state, setState] = useState<PhotoState>('loading');
	const [attempt, setAttempt] = useState(0);
	const { scene, motion, request } = engine;

	useEffect(() => {
		motion.open(place.photo, place.start);
		request();
	}, [motion, request, place]);

	useEffect(() => {
		if (!scene) return;
		let left = false;
		let sharp = false;
		scene.clear();
		request();
		setState('loading');
		const show = (image: HTMLImageElement) => {
			if (left) return;
			scene.show(place.photo, image);
			request();
		};
		const { first, best } = pickVariants(place.photo, {
			width: host.current?.clientWidth || window.innerWidth,
			height: host.current?.clientHeight || window.innerHeight,
			ratio: window.devicePixelRatio,
			maxTextureSize: scene.maxTextureSize,
		});
		const { placeholder } = place.photo;
		if (placeholder)
			loadImage(placeholder).then(
				(image) => {
					if (!sharp) show(image);
				},
				() => undefined,
			);
		void (async () => {
			const urls = [...new Set([first.url, best.url])];
			for (const url of urls) {
				try {
					const image = await loadImage(url);
					if (left) return;
					sharp = true;
					show(image);
					setState('shown');
				} catch {
					// A lighter photo already on screen stays.
					if (!left && !sharp) setState('failed');
				}
				if (left) return;
			}
		})();
		return () => {
			left = true;
		};
	}, [scene, request, place, host, attempt]);

	return { state, retry: () => setAttempt((n) => n + 1) };
}
