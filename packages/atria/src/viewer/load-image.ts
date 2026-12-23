/** Loads and decodes an image; another origin's is asked with CORS, which WebGL needs. */
export function loadImage(url: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const image = new Image();
		if (/^https?:/.test(url) && !url.startsWith(`${window.location.origin}/`))
			image.crossOrigin = 'anonymous';
		image.onload = () => resolve(image);
		image.onerror = () => reject(new Error(`Could not load ${url}`));
		image.src = url;
	});
}
