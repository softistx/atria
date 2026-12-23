import { useState } from 'react';
import type { Plan, Tour } from '../types';

export interface PlanUpload {
	busy: boolean;
	failed: boolean;
	/** Absent when the app takes no plan. */
	add: ((file: File) => Promise<void>) | undefined;
}

/**
 * The plan's picture on its way. Held by the editor, so that it outlives the
 * panel and counts as pending.
 */
export function usePlanUpload(options: {
	upload: ((file: File) => Promise<Plan>) | undefined;
	change: (edit: (tour: Tour) => Tour) => void;
	mark: () => () => boolean;
}): PlanUpload {
	const { upload, change, mark } = options;
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);
	const send = async (file: File) => {
		if (!upload) return;
		const here = mark();
		setBusy(true);
		setFailed(false);
		try {
			const plan = await upload(file);
			if (here()) change((draft) => ({ ...draft, plan }));
		} catch {
			if (here()) setFailed(true);
		} finally {
			setBusy(false);
		}
	};
	return { busy, failed, add: upload ? send : undefined };
}
