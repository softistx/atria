import type { PhotoGeometry } from '../types';
import type { Size, View } from './camera';

/** What the lazy chunk gives: no type of the rendering library shows. */
export interface Scene {
	readonly maxTextureSize: number;
	/** Shows an image on the surface of this photo. */
	show(photo: PhotoGeometry, image: HTMLImageElement): void;
	/** Takes the current photo off. */
	clear(): void;
	render(view: View, size: Size): void;
	dispose(): void;
}
