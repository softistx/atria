/** A finger still for this long before lifting does not fling, in ms. */
const RESTED = 100;

export interface LastMove {
	dx: number;
	dy: number;
	/** The move's time stamp. */
	at: number;
}

/** What a lifted finger throws the view with. */
export function flingOf(
	last: LastMove,
	now: number,
): { dx: number; dy: number } {
	if (now - last.at > RESTED) return { dx: 0, dy: 0 };
	return { dx: last.dx, dy: last.dy };
}
