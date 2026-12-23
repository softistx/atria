/**
 * Checks the built viewer and editor:
 *   - `three` is only in a chunk loaded by `import()`, under 200 KB gzip;
 *   - no declaration names `three`;
 *   - no preload runtime, whose URLs break once a consumer bundles again.
 *
 *   bun e2e/chunk-check.ts   (after `bun run build`)
 */
import { dirname, join, resolve } from 'node:path';

const LIMIT = 200 * 1024;
const dist = resolve(import.meta.dir, '../dist');
const transpiler = new Bun.Transpiler({ loader: 'js' });
const failures: string[] = [];

/** A module and all it imports statically, then what it imports lazily. */
async function graph(entry: string) {
	const eager = new Set<string>();
	const lazy = new Set<string>();
	const queue = [entry];
	for (let file = queue.pop(); file; file = queue.pop()) {
		if (eager.has(file)) continue;
		eager.add(file);
		const code = await Bun.file(file).text();
		for (const { kind, path } of transpiler.scanImports(code)) {
			if (!path.startsWith('.')) continue;
			const target = join(dirname(file), path);
			if (kind === 'dynamic-import') lazy.add(target);
			else queue.push(target);
		}
	}
	return { eager, lazy };
}

const viewer = await graph(join(dist, 'viewer/index.js'));
for (const file of viewer.eager)
	if ((await Bun.file(file).text()).includes('WebGLRenderer'))
		failures.push(`three is loaded eagerly, by ${file}`);

// The editor shares the viewer's parts and must not pull three in either.
for (const file of (await graph(join(dist, 'editor/index.js'))).eager)
	if ((await Bun.file(file).text()).includes('WebGLRenderer'))
		failures.push(`three is loaded eagerly by the editor, in ${file}`);

let size = 0;
for (const entry of viewer.lazy)
	for (const file of (await graph(entry)).eager)
		if (!viewer.eager.has(file))
			size += Bun.gzipSync(await Bun.file(file).bytes()).length;
if (size === 0) failures.push('no lazy chunk found');
if (size > LIMIT) failures.push(`the lazy chunk is over ${LIMIT} bytes gzip`);

for await (const file of new Bun.Glob('**/*.{js,d.ts}').scan(dist)) {
	const code = await Bun.file(join(dist, file)).text();
	if (file.endsWith('.d.ts') && /from 'three|from "three/.test(code))
		failures.push(`${file} names three`);
	if (code.includes('__chunkGraphs'))
		failures.push(`${file} has a preload runtime`);
}

console.log(`lazy chunk: ${(size / 1024).toFixed(1)} KB gzip (limit 200)`);
for (const failure of failures) console.error(`FAIL ${failure}`);
process.exit(failures.length === 0 ? 0 : 1);
