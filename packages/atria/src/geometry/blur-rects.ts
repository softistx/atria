import type { BlurArea, PhotoGeometry } from '../types';
import { clamp, toRadians } from './angles';
import { angularBounds } from './blur-cover';
import { flatSpan, type Span } from './blur-flat';
import { verticalSpan } from './projection';

/** A rectangle of whole pixels; `x` and `y` are its top left corner. */
export interface PixelRect {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** Values no rectangle facing the viewer can have. */
const undrawable = ({ at, width, height }: BlurArea): boolean =>
	![at.yaw, at.pitch, width, height].every(Number.isFinite) ||
	width >= 180 ||
	height >= 180;

/** The spans of a sphere or cylinder, split where the photo's edges cut. */
function aroundSpans(photo: PhotoGeometry, blur: BlurArea): Span[] {
	const { yaw, halfYaw, minPitch, maxPitch } = angularBounds(blur);
	const { top, bottom } = verticalSpan(photo);
	const row = (pitch: number): number => {
		const y =
			photo.kind === 'sphere'
				? pitch
				: Math.tan(toRadians(clamp(pitch, -89.999, 89.999)));
		return (top - y) / (top - bottom);
	};
	const vertical = { top: row(maxPitch), bottom: row(minPitch) };
	const column = (angle: number): number => 0.5 + angle / photo.hfov;
	const half = photo.hfov / 2;

	if (halfYaw >= 180) return [{ left: 0, right: 1, ...vertical }];
	// The same area one turn to each side: on a full turn this is the seam.
	return [-360, 0, 360].flatMap((turn) => {
		const from = Math.max(yaw - halfYaw + turn, -half);
		const to = Math.min(yaw + halfYaw + turn, half);
		return from < to
			? [{ left: column(from), right: column(to), ...vertical }]
			: [];
	});
}

function toPixels(
	span: Span,
	widthPx: number,
	heightPx: number,
): PixelRect | null {
	const x = clamp(Math.floor(span.left * widthPx), 0, widthPx);
	const right = clamp(Math.ceil(span.right * widthPx), 0, widthPx);
	const y = clamp(Math.floor(span.top * heightPx), 0, heightPx);
	const bottom = clamp(Math.ceil(span.bottom * heightPx), 0, heightPx);
	return right > x && bottom > y
		? { x, y, width: right - x, height: bottom - y }
		: null;
}

/**
 * The pixels to pixelate for a blur on a photo of `widthPx` × `heightPx`.
 *
 * The rectangles cover at least the area drawn (the rectangle facing the
 * viewer, `width` by `height` degrees, centred on `at`), rounded outwards and
 * clamped to the photo. The projection follows the kind, as in
 * `directionToPhoto`: on a sphere or a panorama an area widens by
 * `1 / cos(pitch)`, takes the whole width when it holds a pole, and is split
 * in two at the seam. An area off the photo gives no rectangle. A size of 180
 * degrees or more, or a value that is not finite, gives the whole photo.
 */
export function blurRects(
	photo: PhotoGeometry,
	blur: BlurArea,
	widthPx: number,
	heightPx: number,
): PixelRect[] {
	if (undrawable(blur)) {
		return [{ x: 0, y: 0, width: widthPx, height: heightPx }];
	}
	const flat = photo.kind === 'flat' ? flatSpan(photo, blur) : null;
	const spans =
		photo.kind === 'flat' ? (flat ? [flat] : []) : aroundSpans(photo, blur);
	return spans.flatMap((span) => toPixels(span, widthPx, heightPx) ?? []);
}
