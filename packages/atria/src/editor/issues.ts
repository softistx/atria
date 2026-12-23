/* What stops or weakens a publication, worded, with where to fix it. */

import { labelOf } from '../labels';
import type { Limits } from '../limits';
import { parseTour } from '../parse';
import { type PublishIssueCode, publishIssues } from '../publish/issues';
import type { Tour } from '../types';
import { fill } from '../viewer/messages';
import type { Selection } from './items';
import type { EditorMessages } from './messages';
import { needsPreparation } from './preparation';

/** Where an issue is fixed: a place, and what of it. */
export interface IssueTarget {
	placeId: string;
	selection?: Selection;
}

export interface EditorIssue {
	key: string;
	severity: 'error' | 'warning';
	message: string;
	target?: IssueTarget;
}

const MESSAGES = {
	'no-place': 'issueNoPlace',
	'no-first-place': 'issueNoFirst',
	'unnamed-place': 'issueUnnamed',
	'untitled-info': 'issueUntitled',
	'missing-link-target': 'issueMissingTarget',
	'too-many-places': 'issueTooManyPlaces',
	'too-many-links': 'issueTooManyLinks',
	'too-many-infos': 'issueTooManyInfos',
	'too-many-blurs': 'issueTooManyBlurs',
	'unreachable-place': 'issueUnreachable',
	'dead-end': 'issueDeadEnd',
} as const satisfies Record<PublishIssueCode, keyof EditorMessages>;

const ITEM_KINDS = {
	'untitled-info': 'info',
	'missing-link-target': 'link',
} as const;

export interface IssuesOptions {
	text: EditorMessages;
	language: string;
	limits: Limits;
	sending: boolean;
	/** By info point id, the addresses typed and not held by the draft. */
	links?: ReadonlyMap<string, string>;
}

/** What `parseTour` refuses, such as a photo URL the app answered wrongly. */
function refusalOf(tour: Tour): string | undefined {
	if (tour.places.length === 0) return;
	try {
		parseTour(tour);
		return;
	} catch (error) {
		return error instanceof Error ? error.message : String(error);
	}
}

/** The draft's issues, the editor's own pending work included; errors first. */
export function editorIssues(
	tour: Tour,
	{ text, language, limits, sending, links }: IssuesOptions,
): EditorIssue[] {
	const nameOf = (placeId: string | undefined): string => {
		const place = tour.places.find((other) => other.id === placeId);
		return labelOf(place?.names, language, language) || text.unnamed;
	};
	const found: EditorIssue[] = publishIssues(tour, { language, limits }).map(
		({ code, severity, placeId, itemId }) => {
			const kind = ITEM_KINDS[code as keyof typeof ITEM_KINDS];
			const place =
				placeId ?? (code === 'no-first-place' ? tour.places[0]?.id : undefined);
			// An unnamed place has nothing else to be told apart by.
			const named =
				code === 'unnamed-place'
					? String(tour.places.findIndex(({ id }) => id === placeId) + 1)
					: nameOf(placeId);
			return {
				key: `${code}-${placeId ?? ''}-${itemId ?? ''}`,
				severity,
				message: fill(text[MESSAGES[code]], named),
				...(place === undefined
					? {}
					: {
							target: {
								placeId: place,
								...(kind && itemId ? { selection: { kind, id: itemId } } : {}),
							},
						}),
			};
		},
	);
	for (const place of tour.places) {
		if (!needsPreparation(place)) continue;
		found.push({
			key: `unprepared-${place.id}`,
			severity: 'error',
			message: fill(text.issueUnprepared, nameOf(place.id)),
			target: { placeId: place.id },
		});
	}
	for (const place of tour.places) {
		for (const info of place.infos) {
			if (!links?.has(info.id)) continue;
			found.push({
				key: `bad-link-${info.id}`,
				severity: 'error',
				message: fill(text.issueBadLink, nameOf(place.id)),
				target: {
					placeId: place.id,
					selection: { kind: 'info', id: info.id },
				},
			});
		}
	}
	const refused = found.some((issue) => issue.severity === 'error')
		? undefined
		: refusalOf(tour);
	if (refused)
		found.push({
			key: 'invalid',
			severity: 'error',
			message: fill(text.issueInvalid, refused),
		});
	if (sending)
		found.push({
			key: 'uploading',
			severity: 'error',
			message: text.issueUploading,
		});
	return found.sort((a, b) => a.severity.localeCompare(b.severity));
}
