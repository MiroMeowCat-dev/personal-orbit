import { cp, readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const project = fileURLToPath(new URL('../', import.meta.url));
const output = new URL('../_site/', import.meta.url);
const outputIndex = new URL('index.html', output);
await cp(new URL('../dist/', import.meta.url), output, { recursive: true });

const { metafile } = await build({
  absWorkingDir: project,
  entryPoints: {
    'orbit-scene': 'dist/universe.js',
    'orbit-controller': 'dist/controller.js'
  },
  outdir: fileURLToPath(output),
  entryNames: '[name]-[hash]',
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  metafile: true,
  legalComments: 'linked'
});

let html = await readFile(outputIndex, 'utf8');
for (const [entry, name] of Object.entries({
  'dist/universe.js': 'universe',
  'dist/controller.js': 'controller'
})) {
  const bundle = Object.entries(metafile.outputs).find(([, data]) => data.entryPoint === entry)?.[0];
  const sourcePath = new RegExp(`\\b${name}\\.js\\?v=\\d+`, 'g');
  if (!bundle || !sourcePath.test(html)) throw new Error(`Missing startup entry: ${entry}`);
  html = html.replace(sourcePath, basename(bundle));
}
await writeFile(outputIndex, html.replace(/<link\b[^>]*\bdata-orbit-source\b[^>]*>/g, ''));
