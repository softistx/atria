/** Draws only when asked, and again while `draw` says something still moves. */
export function createRenderLoop(draw: () => boolean): {
	request(): void;
	stop(): void;
} {
	let frame: number | null = null;
	const request = (): void => {
		// A hidden page draws nothing; it asks again when shown.
		if (frame !== null || document.hidden) return;
		frame = requestAnimationFrame(() => {
			frame = null;
			if (draw()) request();
		});
	};
	return {
		request,
		stop() {
			if (frame !== null) cancelAnimationFrame(frame);
			frame = null;
		},
	};
}
