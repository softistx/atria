/** The core of `@softistx/atria`: the tour's types and rules, with no dependency. */
export * from './edits';
export {
	AtriaError,
	type AtriaErrorCode,
	type AtriaErrorOptions,
} from './errors';
export * from './geometry';
export { hasLabel, labelOf } from './labels';
export { DEFAULT_LIMITS, type Limits, resolveLimits } from './limits';
export { parseTour } from './parse';
export * from './publish';
export type {
	BlurArea,
	Direction,
	InfoPoint,
	Label,
	Photo,
	PhotoGeometry,
	PhotoKind,
	PhotoVariant,
	Place,
	PlaceLink,
	Plan,
	PublicPhoto,
	PublicPlace,
	PublicTour,
	Tour,
} from './types';
