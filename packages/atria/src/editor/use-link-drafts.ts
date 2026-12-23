import { useState } from 'react';

export interface LinkDrafts {
	/** By info point id, an address typed that the draft cannot hold. */
	typed: ReadonlyMap<string, string>;
	/** `undefined` once the draft holds what was typed. */
	keep(infoId: string, url: string | undefined): void;
}

/** Keeps a refused address past its panel, so publishing can tell of it. */
export function useLinkDrafts(): LinkDrafts {
	const [typed, setTyped] = useState<ReadonlyMap<string, string>>(new Map());
	return {
		typed,
		keep(infoId, url) {
			setTyped((all) => {
				if (all.get(infoId) === url) return all;
				const next = new Map(all);
				if (url === undefined) next.delete(infoId);
				else next.set(infoId, url);
				return next;
			});
		},
	};
}
