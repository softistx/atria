/* The photos waiting to be sent, and why one was not. */

import type { Limits } from '../limits';

export type UploadFailure =
	'too-many-places' | 'too-large' | 'unreadable' | 'failed';

export interface Upload {
	id: string;
	file: File;
	/** `failed` entries stay until retried or dismissed. */
	failure?: UploadFailure;
}

/** A failure found before sending: nothing to retry. */
export const isRefused = (failure: UploadFailure): boolean =>
	failure === 'too-many-places' || failure === 'too-large';

/** Refuses what the limits already tell, so it is never sent. */
export function queueFiles(
	files: readonly File[],
	taken: number,
	limits: Limits,
	id: () => string,
): Upload[] {
	let count = taken;
	return files.map((file) => {
		const entry = { id: id(), file };
		if (file.size > limits.maxPhotoBytes)
			return { ...entry, failure: 'too-large' as const };
		if (count >= limits.maxPlaces)
			return { ...entry, failure: 'too-many-places' as const };
		count += 1;
		return entry;
	});
}

/** What went wrong, from the code of an `AtriaError` the app passed on. */
export function failureOf(error: unknown): UploadFailure {
	const code = (error as { code?: unknown } | null)?.code;
	if (code === 'photo-too-large') return 'too-large';
	if (code === 'unsupported-photo' || code === 'damaged-photo')
		return 'unreadable';
	return 'failed';
}

/** A place's first name: the file's, without its extension. */
export function nameOfFile(name: string): string {
	return name
		.replace(/\.[^.]*$/, '')
		.replace(/[_-]+/g, ' ')
		.trim()
		.slice(0, 40);
}
