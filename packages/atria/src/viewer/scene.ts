import {
	BufferAttribute,
	BufferGeometry,
	DoubleSide,
	LinearFilter,
	Mesh,
	MeshBasicMaterial,
	PerspectiveCamera,
	SRGBColorSpace,
	Texture,
	Scene as ThreeScene,
	WebGLRenderer,
} from 'three';
import { toRadians } from '../geometry/angles';
import type { PhotoGeometry } from '../types';
import { photoMesh } from './mesh';
import type { Scene } from './scene-types';

const sameShape = (a: PhotoGeometry, b: PhotoGeometry): boolean =>
	a.kind === b.kind &&
	a.hfov === b.hfov &&
	a.vfov === b.vfov &&
	a.centerPitch === b.centerPitch;

/** Draws on `canvas`; throws when the device has no WebGL. */
export function createScene(canvas: HTMLCanvasElement): Scene {
	const renderer = new WebGLRenderer({ canvas, antialias: true });
	const camera = new PerspectiveCamera(75, 1, 0.1, 1000);
	camera.rotation.order = 'YXZ';
	const stage = new ThreeScene();
	let shown: {
		photo: PhotoGeometry;
		mesh: Mesh<BufferGeometry, MeshBasicMaterial>;
	} | null = null;

	const clear = (): void => {
		if (!shown) return;
		stage.remove(shown.mesh);
		shown.mesh.geometry.dispose();
		shown.mesh.material.map?.dispose();
		shown.mesh.material.dispose();
		shown = null;
	};

	let drawn = '';

	return {
		maxTextureSize: renderer.capabilities.maxTextureSize,
		show(photo, image) {
			const texture = new Texture(image);
			texture.colorSpace = SRGBColorSpace;
			texture.generateMipmaps = false;
			texture.minFilter = LinearFilter;
			texture.anisotropy = 4;
			texture.needsUpdate = true;
			if (shown && sameShape(shown.photo, photo)) {
				shown.mesh.material.map?.dispose();
				shown.mesh.material.map = texture;
				return;
			}
			clear();
			const { positions, uvs, indices } = photoMesh(photo);
			const geometry = new BufferGeometry();
			geometry.setAttribute('position', new BufferAttribute(positions, 3));
			geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
			geometry.setIndex(indices);
			const material = new MeshBasicMaterial({
				map: texture,
				side: DoubleSide,
			});
			const mesh = new Mesh(geometry, material);
			stage.add(mesh);
			shown = { photo, mesh };
		},
		clear,
		render(view, size) {
			const ratio = Math.min(window.devicePixelRatio, 2);
			// Resizing the drawing buffer is costly: only when it changes.
			const wanted = `${ratio}:${size.width}x${size.height}`;
			if (wanted !== drawn) {
				drawn = wanted;
				renderer.setPixelRatio(ratio);
				renderer.setSize(size.width, size.height, false);
			}
			camera.fov = view.vfov;
			camera.aspect = size.width / size.height;
			camera.rotation.set(toRadians(view.pitch), -toRadians(view.yaw), 0);
			camera.updateProjectionMatrix();
			renderer.render(stage, camera);
		},
		dispose() {
			clear();
			renderer.dispose();
			renderer.forceContextLoss();
		},
	};
}
