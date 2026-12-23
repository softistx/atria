import { type KeyboardEvent, type ReactNode, useRef } from 'react';
import type { Direction } from '../types';
import { nudged } from './items';
import type { Box, useMarks } from './use-marks';

/** Degrees one arrow key moves a mark. */
export const STEP = 1.5;
/** Pixels a press may wander and still be a click. */
const SLACK = 5;

export interface StageMarkProps {
	id: string;
	at: Direction;
	box?: Box;
	kind: 'link' | 'info' | 'blur';
	label: string;
	hint: string;
	selected: boolean;
	marks: ReturnType<typeof useMarks>;
	/** The direction under a pointer, `null` without a view. */
	under: (clientX: number, clientY: number) => Direction | null;
	onSelect: () => void;
	onMove: (at: Direction) => void;
	onRemove: () => void;
	onFocus: () => void;
	children?: ReactNode;
}

const KEYS = new Map<string, readonly [number, number]>([
	['ArrowLeft', [-STEP, 0]],
	['ArrowRight', [STEP, 0]],
	['ArrowUp', [0, STEP]],
	['ArrowDown', [0, -STEP]],
]);

/** An arrow, info point or blur on the photo: press to edit, drag to move. */
export function StageMark(props: StageMarkProps) {
	const press = useRef<{ x: number; y: number; to?: Direction } | null>(null);
	const dragged = useRef(false);

	const keys = (event: KeyboardEvent) => {
		const step = KEYS.get(event.key);
		if (step) {
			event.preventDefault();
			props.onMove(nudged(props.at, ...step));
		} else if (event.key === 'Delete' || event.key === 'Backspace') {
			event.preventDefault();
			props.onRemove();
		}
	};

	return (
		<button
			type="button"
			className={`atria-ed-mark atria-ed-mark-${props.kind}`}
			data-selected={props.selected ? '' : undefined}
			aria-pressed={props.selected}
			aria-label={props.label}
			title={props.hint}
			ref={props.marks.pin(props.id, props.at, props.box)}
			onFocus={(event) => {
				if (event.currentTarget.matches(':focus-visible')) props.onFocus();
			}}
			onKeyDown={keys}
			onPointerDown={(event) => {
				if (event.button !== 0) return;
				event.currentTarget.setPointerCapture(event.pointerId);
				press.current = { x: event.clientX, y: event.clientY };
				dragged.current = false;
			}}
			onPointerMove={(event) => {
				const from = press.current;
				if (!from) return;
				const far = Math.hypot(event.clientX - from.x, event.clientY - from.y);
				if (!dragged.current && far < SLACK) return;
				dragged.current = true;
				const to = props.under(event.clientX, event.clientY);
				if (!to) return;
				from.to = to;
				props.marks.drag(props.id, to);
			}}
			onPointerUp={() => {
				const to = press.current?.to;
				press.current = null;
				if (to) props.onMove(to);
			}}
			onPointerCancel={() => {
				press.current = null;
				props.marks.drag(props.id, props.at);
			}}
			onClick={() => {
				if (!dragged.current) props.onSelect();
				dragged.current = false;
			}}
		>
			{props.children}
		</button>
	);
}
