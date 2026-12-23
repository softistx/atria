import { AtriaError } from '../errors';

export type CanvasModule = typeof import('@napi-rs/canvas');

/**
 * `@napi-rs/canvas`, imported only when a photo has blurs: an API without them
 * needs no native module.
 */
export async function loadCanvas(
	load: () => Promise<CanvasModule> = () => import('@napi-rs/canvas'),
): Promise<CanvasModule> {
	try {
		return await load();
	} catch (error) {
		const reason = error instanceof Error ? error.message : String(error);
		throw new AtriaError(
			'canvas-missing',
			`Canvas missing: install it with \`bun add @napi-rs/canvas\` to burn blurs in (${reason.split('\n')[0]})`,
		);
	}
}
