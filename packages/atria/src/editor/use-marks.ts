import { useCallback, useRef } from 'react';
import { toRadians } from '../geometry/angles';
import type { Direction } from '../types';
import { project, type Size, type View } from '../viewer/camera';

export interface Box {
	width: number;
	height: number;
}

interface Pinned {
	node: HTMLElement;
	at: Direction;
	box?: Box;
}

const span = (degrees: number, focal: number): number =>
	2 * focal * Math.tan(toRadians(Math.min(degrees, 150) / 2));

function place({ node, at, box }: Pinned, view: View, size: Size) {
	const point = project(view, at, size);
	const x = point.visible ? point.x : size.width / 2;
	const y = point.visible ? point.y : size.height / 2;
	node.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
	node.toggleAttribute('data-off', !point.visible);
	if (!box) return;
	const focal = size.height / 2 / Math.tan(toRadians(view.vfov / 2));
	node.style.width = `${span(box.width, focal)}px`;
	node.style.height = `${span(box.height, focal)}px`;
}

/** Keeps the marks on their directions as the view moves, without React. */
export function useMarks() {
	const pinned = useRef(new Map<string, Pinned>());
	const last = useRef<{ view: View; size: Size } | null>(null);
	const draw = useCallback((mark: Pinned) => {
		if (last.current) place(mark, last.current.view, last.current.size);
	}, []);
	const move = useCallback(
		(view: View, size: Size) => {
			last.current = { view: { ...view }, size };
			for (const mark of pinned.current.values()) draw(mark);
		},
		[draw],
	);
	const pin = useCallback(
		(id: string, at: Direction, box?: Box) => (node: HTMLElement | null) => {
			if (!node) return void pinned.current.delete(id);
			const mark = { node, at, ...(box ? { box } : {}) };
			pinned.current.set(id, mark);
			draw(mark);
		},
		[draw],
	);
	/** Moves one mark before the draft knows, while it is dragged. */
	const drag = useCallback(
		(id: string, at: Direction) => {
			const mark = pinned.current.get(id);
			if (!mark) return;
			mark.at = at;
			draw(mark);
		},
		[draw],
	);
	return { move, pin, drag };
}
