import { blurRects, type PixelRect } from '../geometry';
import type { BlurArea, PhotoGeometry } from '../types';
import type { CanvasModule } from './canvas';

/*
 * Pixelation: each cell of a blur is filled with the mean of all its pixels.
 * Cells are counted on the area, never on the photo, so a face keeps at most
 * 8 × 8 values whatever its size.
 */

/** The most cells across a blur, both ways. */
export const MAX_CELLS = 8;
/** The smallest side of a cell, so a small blur still averages something. */
export const MIN_CELL = 12;
/**
 * Pixels added round each rectangle: the resize filter and the JPEG blocks
 * (16 × 16 with chroma) spread the area's pixels that far.
 */
export const BLUR_MARGIN = 16;

type Context = ReturnType<
	ReturnType<CanvasModule['createCanvas']>['getContext']
>;

export interface Size {
	width: number;
	height: number;
}

export function grow(rect: PixelRect, size: Size): PixelRect {
	const x = Math.max(0, rect.x - BLUR_MARGIN);
	const y = Math.max(0, rect.y - BLUR_MARGIN);
	return {
		x,
		y,
		width: Math.min(size.width, rect.x + rect.width + BLUR_MARGIN) - x,
		height: Math.min(size.height, rect.y + rect.height + BLUR_MARGIN) - y,
	};
}

/** The cells of one blur's rectangles, two of them at the seam. */
export function cellsOf(rects: readonly PixelRect[]): PixelRect[] {
	const total = rects.reduce((sum, rect) => sum + rect.width, 0);
	const tallest = Math.max(0, ...rects.map((rect) => rect.height));
	const cellWidth = Math.max(MIN_CELL, Math.ceil(total / MAX_CELLS));
	const cellHeight = Math.max(MIN_CELL, Math.ceil(tallest / MAX_CELLS));
	return rects.flatMap((rect) => {
		const columns = Math.max(1, Math.floor(rect.width / cellWidth));
		const rows = Math.max(1, Math.floor(rect.height / cellHeight));
		const edge = (from: number, length: number, of: number, index: number) =>
			from + Math.floor((index * length) / of);
		return Array.from({ length: columns * rows }, (_, index) => {
			const column = index % columns;
			const row = Math.floor(index / columns);
			const x = edge(rect.x, rect.width, columns, column);
			const y = edge(rect.y, rect.height, rows, row);
			return {
				x,
				y,
				width: edge(rect.x, rect.width, columns, column + 1) - x,
				height: edge(rect.y, rect.height, rows, row + 1) - y,
			};
		});
	});
}

function fillWithMean(context: Context, cell: PixelRect): void {
	const { data } = context.getImageData(
		cell.x,
		cell.y,
		cell.width,
		cell.height,
	);
	let red = 0;
	let green = 0;
	let blue = 0;
	for (let at = 0; at < data.length; at += 4) {
		red += data[at] as number;
		green += data[at + 1] as number;
		blue += data[at + 2] as number;
	}
	const mean = (sum: number) => Math.round((sum * 4) / data.length);
	context.fillStyle = `rgb(${mean(red)}, ${mean(green)}, ${mean(blue)})`;
	context.fillRect(cell.x, cell.y, cell.width, cell.height);
}

/** The photo given as JPEG, with every blur pixelated into it. */
export async function burn(
	canvas: CanvasModule,
	jpeg: Uint8Array,
	photo: PhotoGeometry,
	blurs: readonly BlurArea[],
	quality: number,
): Promise<Uint8Array> {
	const image = await canvas.loadImage(Buffer.from(jpeg));
	const size = { width: image.width, height: image.height };
	const surface = canvas.createCanvas(size.width, size.height);
	const context = surface.getContext('2d');
	context.drawImage(image, 0, 0);
	for (const blur of blurs) {
		const rects = blurRects(photo, blur, size.width, size.height);
		for (const cell of cellsOf(rects.map((rect) => grow(rect, size)))) {
			fillWithMean(context, cell);
		}
	}
	return surface.encode('jpeg', quality);
}
