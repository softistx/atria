/**
 * The package as an application gets it: packed, installed, rendered on the
 * server, bundled by Vite, hydrated and served behind a strict CSP.
 *
 *   bun run build && bun run consumer-check
 */
import { cp, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { serveStrict } from './serve';
import { LAUNCH, watch } from './watch';

const root = resolve(import.meta.dir, '..');
const dir = await mkdtemp(join(tmpdir(), 'atria-consumer-'));
const manifest = await Bun.file(join(root, 'package.json')).json();

async function run(command: string[], cwd: string): Promise<string> {
	const done = Bun.spawn(command, { cwd, stdout: 'pipe', stderr: 'pipe' });
	const [out, error] = await Promise.all([
		new Response(done.stdout).text(),
		new Response(done.stderr).text(),
	]);
	if ((await done.exited) !== 0)
		throw new Error(`${command.join(' ')}\n${out}${error}`);
	return out;
}

const APP = `
import { TourViewer } from '@softistx/atria/viewer';
import { IconSpritesProvider } from '@softistx/material/components';

const place = (id, name, to) => ({
	id,
	names: [{ language: 'fr', label: name }],
	photo: {
		kind: 'sphere', hfov: 360, vfov: 180, centerPitch: 0,
		variants: [{ width: 900, height: 450, url: '/photo.webp' }],
	},
	start: { yaw: 0, pitch: 0 },
	links: [{ id: 'to-' + to, to, at: { yaw: 10, pitch: -10 } }],
	infos: [],
});
const tour = { firstPlaceId: 'a', places: [place('a', 'Cour', 'b'), place('b', 'Hall', 'a')] };

export function App() {
	return (
		<IconSpritesProvider base="/sprites/" edition="free">
			<div className="frame">
				<TourViewer tour={tour} language="fr" />
			</div>
		</IconSpritesProvider>
	);
}
`;

const FILES: Record<string, string> = {
	'package.json': '',
	'app.jsx': APP,
	'server.jsx': `
import { renderToString } from 'react-dom/server';
import { App } from './app.jsx';
if (typeof window !== 'undefined') throw new Error('not a server');
process.stdout.write(renderToString(<App />));
`,
	'client.jsx': `
import './style.css';
import { hydrateRoot } from 'react-dom/client';
import { App } from './app.jsx';
hydrateRoot(document.getElementById('root'), <App />, {
	onRecoverableError: (error) => console.error('hydration: ' + error.message),
});
`,
	'style.css': `
@import "tailwindcss";
@import "@softistx/material/styles.css";
@import "@softistx/material/themes/lavande.css";
@import "@softistx/atria/styles.css";
@source "./node_modules/@softistx/material/";
.frame { height: 600px; }
`,
	'index.html': `<!doctype html>
<html lang="fr" data-nxgt-theme="lavande">
<head><meta charset="utf-8"><link rel="icon" href="data:,"></head>
<body><div id="root"><!--app--></div><script type="module" src="/client.jsx"></script></body>
</html>
`,
	'vite.config.js': `
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
export default { plugins: [react(), tailwindcss()] };
`,
};

try {
	await run(['bun', 'pm', 'pack', '--destination', dir], root);
	const tarball = [...new Bun.Glob('*.tgz').scanSync(dir)][0];
	const uses = [
		'@softistx/material',
		'@tailwindcss/vite',
		'@vitejs/plugin-react',
		'react',
		'react-dom',
		'tailwindcss',
		'tw-animate-css',
		'vite',
	];
	FILES['package.json'] = JSON.stringify({
		type: 'module',
		dependencies: {
			'@softistx/atria': `file:./${tarball}`,
			...Object.fromEntries(
				uses.map((name) => [name, manifest.devDependencies[name]]),
			),
		},
	});
	for (const [name, text] of Object.entries(FILES))
		await Bun.write(join(dir, name), text);
	await run(['bun', 'install'], dir);
	await mkdir(join(dir, 'public'), { recursive: true });
	await cp(
		join(root, 'node_modules/@fortawesome/fontawesome-free/sprites'),
		join(dir, 'public/sprites'),
		{ recursive: true },
	);
	await cp(
		join(root, 'stories/photos/cour-s.webp'),
		join(dir, 'public/photo.webp'),
	);
	await run(['bunx', '--bun', 'vite', 'build'], dir);
	const markup = await run(['bun', 'server.jsx'], dir);
	const page = join(dir, 'dist/index.html');
	await Bun.write(
		page,
		(await Bun.file(page).text()).replace('<!--app-->', () => markup),
	);
	await check(join(dir, 'dist'));
} finally {
	await rm(dir, { recursive: true, force: true });
}

async function check(dist: string): Promise<void> {
	const server = serveStrict(dist);
	const browser = await chromium.launch(LAUNCH);
	try {
		const page = await browser.newPage();
		const problems = await watch(page);
		const scripts: string[] = [];
		page.on('request', (request) => {
			if (request.resourceType() === 'script') scripts.push(request.url());
		});
		await page.goto(server.url);
		await page.waitForSelector('.atria-marker:not([data-off])', {
			timeout: 30_000,
		});
		await page.waitForSelector('.atria-busy', { state: 'detached' });
		await page.getByRole('button', { name: 'Aller à : Hall' }).click();
		await page.locator('.atria-title h2', { hasText: 'Hall' }).waitFor();
		await page.waitForLoadState('networkidle');
		for (const problem of problems) console.error(`FAIL ${problem}`);
		if (scripts.length < 2) throw new Error('three was not a chunk of its own');
		if (problems.length > 0) process.exitCode = 1;
		else console.log('ok   packed, server rendered, hydrated, strict CSP');
	} finally {
		await browser.close();
		await server.stop();
	}
}
