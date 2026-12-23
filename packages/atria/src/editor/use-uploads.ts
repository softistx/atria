import { useCallback, useEffect, useRef, useState } from 'react';
import { addPlace } from '../edits';
import type { Limits } from '../limits';
import type { Photo, Tour } from '../types';
import { newId } from './ids';
import { newPlace } from './new-place';
import { failureOf, queueFiles, type Upload } from './uploads-queue';

export interface UploadsOptions {
	latest: { readonly current: Tour };
	change: (edit: (tour: Tour) => Tour) => void;
	mark: () => () => boolean;
	upload: (file: File) => Promise<Photo>;
	limits: Limits;
	language: string;
	onAdded: (placeId: string) => void;
}

/** Sends the chosen photos one at a time; a failed one never stops the rest. */
export function useUploads(options: UploadsOptions) {
	const [queue, setQueue] = useState<Upload[]>([]);
	const held = useRef(options);
	held.current = options;
	const running = useRef<string | null>(null);
	/** For which tour each file was chosen. */
	const chosen = useRef(new Map<string, () => boolean>());
	const next = queue.find((entry) => !entry.failure);

	useEffect(() => {
		if (!next || running.current) return;
		const { id, file } = next;
		running.current = id;
		const settle = (edit: (queue: Upload[]) => Upload[]) => {
			running.current = null;
			setQueue(edit);
		};
		const here = chosen.current.get(id) ?? held.current.mark();
		chosen.current.set(id, here);
		const drop = () =>
			settle((all) => all.filter((entry) => entry.id !== id));
		if (!here()) return drop();
		held.current
			.upload(file)
			.then((photo) => {
				if (!here()) return drop();
				const { change, language, limits, onAdded } = held.current;
				const place = newPlace(file.name, photo, language);
				change((tour) => addPlace(tour, place, { limits }));
				settle((all) => all.filter((entry) => entry.id !== id));
				onAdded(place.id);
			})
			.catch((error: unknown) => {
				if (!here()) return drop();
				const code = (error as { code?: unknown } | null | undefined)?.code;
				const full = code === 'limit-reached';
				const failure = full ? 'too-many-places' : failureOf(error);
				settle((all) =>
					all.map((entry) => (entry.id === id ? { ...entry, failure } : entry)),
				);
			});
	}, [next]);

	const add = useCallback((files: File[]) => {
		const { latest, limits, mark } = held.current;
		const here = mark();
		setQueue((all) => {
			const waiting = all.filter((entry) => !entry.failure).length;
			const taken = latest.current.places.length + waiting;
			return [
				...all,
				...queueFiles(files, taken, limits, () => {
					const id = newId('upload');
					chosen.current.set(id, here);
					return id;
				}),
			];
		});
	}, []);
	const dismiss = useCallback((id: string) => {
		setQueue((all) => all.filter((entry) => entry.id !== id));
	}, []);
	const retry = useCallback((id: string) => {
		setQueue((all) =>
			all.map((entry) =>
				entry.id === id ? { id: entry.id, file: entry.file } : entry,
			),
		);
	}, []);

	return {
		queue,
		sending: queue.some((entry) => !entry.failure),
		add,
		dismiss,
		retry,
	};
}
