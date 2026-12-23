import { type RefObject, useEffect, useRef, useState } from 'react';
import type { Size, View } from './camera';
import { createMotion, type Motion } from './motion';
import { createRenderLoop } from './render-loop';
import { retried } from './retried';
import type { Scene } from './scene-types';

/** `pending` while the chunk loads; `none` without WebGL; `lost` for good. */
export type WebglState = 'pending' | 'ready' | 'none' | 'lost';

export interface Engine {
	readonly motion: Motion;
	/** Draws a frame, then more while the view moves. */
	request(): void;
	webgl: WebglState;
	scene: Scene | null;
}

/** How long a lost context may take to come back before the gallery shows. */
const LOST_GRACE = 2500;

/** The canvas in `host`, the scene from its lazy chunk, and the loop that draws them. */
export function useEngine(
	host: RefObject<HTMLDivElement | null>,
	calm: () => boolean,
	onFrame: (view: View, size: Size) => void,
): Engine {
	const [motion] = useState(() => createMotion(calm));
	const [scene, setScene] = useState<Scene | null>(null);
	const [webgl, setWebgl] = useState<WebglState>('pending');
	const current = useRef<Scene | null>(null);
	const frame = useRef(onFrame);
	frame.current = onFrame;
	const loop = useRef<ReturnType<typeof createRenderLoop> | null>(null);
	const request = useRef(() => loop.current?.request());

	useEffect(() => {
		const node = host.current;
		if (!node) return;
		let size: Size = { width: 0, height: 0 };
		const drawing = createRenderLoop(() => {
			if (size.width === 0 || size.height === 0) return false;
			const moving = motion.frame();
			current.current?.render(motion.view, size);
			frame.current(motion.view, size);
			return moving;
		});
		loop.current = drawing;

		// A canvas of its own each time: a disposed context cannot be used again.
		const canvas = document.createElement('canvas');
		canvas.className = 'atria-canvas';
		canvas.setAttribute('aria-hidden', 'true');
		node.append(canvas);
		let gone = false;
		let timer: ReturnType<typeof setTimeout> | undefined;
		const lost = (event: Event) => {
			event.preventDefault();
			clearTimeout(timer);
			timer = setTimeout(() => setWebgl('lost'), LOST_GRACE);
		};
		const restored = () => {
			clearTimeout(timer);
			setWebgl('ready');
			drawing.request();
		};

		void retried(() => import('./scene'), [1000, 3000]).then(
			({ createScene }) => {
				if (gone) return;
				try {
					const made = createScene(canvas);
					canvas.addEventListener('webglcontextlost', lost);
					canvas.addEventListener('webglcontextrestored', restored);
					current.current = made;
					setScene(made);
					setWebgl('ready');
					drawing.request();
				} catch {
					setWebgl('none');
				}
			},
			() => {
				if (!gone) setWebgl('none');
			},
		);

		const observer = new ResizeObserver(([entry]) => {
			if (!entry) return;
			const { width, height } = entry.contentRect;
			// The hidden view of the gallery keeps its last size.
			if (width === 0 || height === 0) return;
			size = { width, height };
			motion.resize(size);
			drawing.request();
		});
		observer.observe(node);
		const shown = () => drawing.request();
		document.addEventListener('visibilitychange', shown);

		return () => {
			gone = true;
			clearTimeout(timer);
			canvas.removeEventListener('webglcontextlost', lost);
			canvas.removeEventListener('webglcontextrestored', restored);
			document.removeEventListener('visibilitychange', shown);
			observer.disconnect();
			drawing.stop();
			current.current?.dispose();
			current.current = null;
			canvas.remove();
			setScene(null);
		};
	}, [host, motion]);

	return { motion, request: request.current, webgl, scene };
}
