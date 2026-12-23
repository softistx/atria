import type { PublishIssue } from './publish/issues';

/** Stable codes; each has an entry in `docs/troubleshooting.md`. */
export type AtriaErrorCode =
	| 'invalid-tour'
	| 'not-publishable'
	| 'photo-not-burnt'
	| 'unknown-place'
	| 'unknown-link'
	| 'duplicate-id'
	| 'limit-reached'
	| 'unsupported-photo'
	| 'damaged-photo'
	| 'photo-too-large'
	| 'invalid-photo-options'
	| 'canvas-missing'
	| 'busy';

export interface AtriaErrorOptions {
	/** Where in the value, as `places[2].links[0].to`. */
	path?: string;
	/** The blocking issues of a `not-publishable` error. */
	issues?: readonly PublishIssue[];
	/** What failed underneath; its text may name a path of the server. */
	cause?: unknown;
}

/** Every error the package throws. Branch on `code`, never on the message. */
export class AtriaError extends Error {
	readonly code: AtriaErrorCode;
	readonly path?: string;
	readonly issues?: readonly PublishIssue[];

	constructor(
		code: AtriaErrorCode,
		message: string,
		options: AtriaErrorOptions = {},
	) {
		super(
			message,
			options.cause === undefined ? undefined : { cause: options.cause },
		);
		this.name = 'AtriaError';
		this.code = code;
		if (options.path !== undefined) this.path = options.path;
		if (options.issues !== undefined) this.issues = options.issues;
	}
}
