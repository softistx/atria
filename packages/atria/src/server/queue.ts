/** Runs tasks one at a time, in the order given; a failure stops only itself. */
export function serialQueue(): <T>(task: () => Promise<T>) => Promise<T> {
	let last: Promise<unknown> = Promise.resolve();
	return (task) => {
		const next = last.then(task);
		// The caller gets the failure; the queue goes on.
		last = next.catch(() => undefined);
		return next;
	};
}
