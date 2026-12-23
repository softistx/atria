import {
	type KeyboardEvent,
	type PointerEvent,
	type RefObject,
	useEffect,
	useRef,
} from 'react';
import { flingOf } from './fling';
import type { Engine } from './use-engine';

const TURN = 8;
const TILT = 6;
const IN = 0.88;
const OUT = 1.14;

/**
 * Drag, pinch, wheel and keys on the view. With `embedded`, the wheel scrolls
 * the page unless Ctrl or ⌘ is held (a trackpad pinch holds Ctrl).
 */
export function useGestures(
	target: RefObject<HTMLElement | null>,
	engine: Engine,
	embedded: boolean,
	onTouch: () => void,
) {
	const { motion, request } = engine;
	const pointers = useRef(new Map<number, { x: number; y: number }>());
	const last = useRef({ dx: 0, dy: 0, spread: 0, at: 0 });

	useEffect(() => {
		const node = target.current;
		if (!node) return;
		const wheel = (event: WheelEvent) => {
			if (embedded && !event.ctrlKey && !event.metaKey) return;
			event.preventDefault();
			motion.zoom(event.deltaY > 0 ? 1.06 : 0.94);
			request();
		};
		node.addEventListener('wheel', wheel, { passive: false });
		return () => node.removeEventListener('wheel', wheel);
	}, [target, motion, request, embedded]);

	const spread = (): number => {
		const [a, b] = [...pointers.current.values()];
		return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
	};
	const end = (event: PointerEvent) => {
		if (!pointers.current.delete(event.pointerId)) return;
		if (pointers.current.size === 0 && event.type === 'pointerup') {
			const { dx, dy } = flingOf(last.current, event.timeStamp);
			motion.release(dx, dy);
		}
		request();
	};

	return {
		onPointerDown(event: PointerEvent<HTMLElement>) {
			if (event.button !== 0) return;
			event.currentTarget.setPointerCapture(event.pointerId);
			pointers.current.set(event.pointerId, {
				x: event.clientX,
				y: event.clientY,
			});
			last.current = { dx: 0, dy: 0, spread: spread(), at: event.timeStamp };
			motion.drag(0, 0);
			onTouch();
		},
		onPointerMove(event: PointerEvent<HTMLElement>) {
			const before = pointers.current.get(event.pointerId);
			if (!before) return;
			const at = { x: event.clientX, y: event.clientY };
			pointers.current.set(event.pointerId, at);
			if (pointers.current.size > 1) {
				const apart = spread();
				if (apart > 0 && last.current.spread > 0)
					motion.zoom(last.current.spread / apart);
				last.current = { dx: 0, dy: 0, spread: apart, at: event.timeStamp };
			} else {
				const [dx, dy] = [at.x - before.x, at.y - before.y];
				last.current = { dx, dy, spread: 0, at: event.timeStamp };
				motion.drag(last.current.dx, last.current.dy);
			}
			request();
		},
		onPointerUp: end,
		onPointerCancel: end,
		onKeyDown(event: KeyboardEvent) {
			if (event.altKey || event.ctrlKey || event.metaKey) return;
			const moves = new Map<string, () => void>([
				['ArrowLeft', () => motion.turn(-TURN, 0)],
				['ArrowRight', () => motion.turn(TURN, 0)],
				['ArrowUp', () => motion.turn(0, TILT)],
				['ArrowDown', () => motion.turn(0, -TILT)],
				['+', () => motion.zoom(IN)],
				['=', () => motion.zoom(IN)],
				['-', () => motion.zoom(OUT)],
			]);
			const move = moves.get(event.key);
			if (!move) return;
			event.preventDefault();
			move();
			onTouch();
			request();
		},
	};
}
