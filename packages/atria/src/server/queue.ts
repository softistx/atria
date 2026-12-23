import { AtriaError } from '../errors';

/** Each waiting task holds its photo in memory. */
const MOST = 16;

/**
 * Runs tasks one at a time, in the order given; a failure stops only itself.
 * Past `most` tasks running or waiting, one is refused with `busy`.
 */
export function serialQueue(
	most = MOST,
): <T>(task: () => Promise<T>) => Promise<T> {
	let last: Promise<unknown> = Promise.resolve();
	let held = 0;
	return (task) => {
		if (held >= most) {
			return Promise.reject(
				new AtriaError(
					'busy',
					'Busy: too many photos are waiting to be prepared',
				),
			);
		}
		held++;
		const next = last.then(task).finally(() => held--);
		// The caller gets the failure; the queue goes on.
		last = next.catch(() => undefined);
		return next;
	};
}
