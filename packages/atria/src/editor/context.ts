import { createContext, useContext } from 'react';
import type { Limits } from '../limits';
import type { Tour } from '../types';
import type { EditorMessages } from './messages';

import type { LinkDrafts } from './use-link-drafts';

export interface EditorContextValue {
	text: EditorMessages;
	language: string;
	textLanguages: readonly string[];
	limits: Limits;
	/** The draft as last changed, ahead of the next render. */
	latest: { readonly current: Tour };
	change: (edit: (tour: Tour) => Tour) => void;
	/** Offers to undo a removal. */
	linkDrafts: LinkDrafts;
	offerUndo: (message: string, undo: (tour: Tour) => Tour) => void;
}

export const EditorContext = createContext<EditorContextValue | null>(null);

export function useEditor(): EditorContextValue {
	const value = useContext(EditorContext);
	if (!value) throw new Error('useEditor: outside a TourEditor');
	return value;
}
