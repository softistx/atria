import { useEffect, useRef, useState } from 'react';
import type { PublicPlace } from '../types';
import { loadImage } from './load-image';
import { photoSignature } from './photo-signature';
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

	// An equal tour in new objects must not reset the view.
	const signature = photoSignature(place);
	const held = useRef(place);
	held.current = place;

	// The signature stands for the place, read through the ref.
	useEffect(() => {
		motion.open(held.current.photo, held.current.start);
		request();
	}, [motion, request, signature]);

	// As above; `attempt` asks again.
	useEffect(() => {
		if (!scene) return;
		const { photo } = held.current;
		let left = false;
		let sharp = false;
		scene.clear();
		request();
		setState('loading');
		const show = (image: HTMLImageElement) => {
			if (left) return;
			scene.show(photo, image);
			request();
		};
		const { first, best } = pickVariants(photo, {
			width: host.current?.clientWidth || window.innerWidth,
			height: host.current?.clientHeight || window.innerHeight,
			ratio: window.devicePixelRatio,
			maxTextureSize: scene.maxTextureSize,
		});
		const { placeholder } = photo;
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
				}
				if (left) return;
			}
			// Only once every file failed: the next one may still load.
			if (!sharp) setState('failed');
		})();
		return () => {
			left = true;
		};
	}, [scene, request, signature, host, attempt]);

	return { state, retry: () => setAttempt((n) => n + 1) };
}
