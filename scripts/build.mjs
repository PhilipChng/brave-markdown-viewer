import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { Resvg } from '@resvg/resvg-js';
import { build } from 'esbuild';

const text = (path) => readFile(path, 'utf8');
const manifest = JSON.parse(await text('manifest.json'));
const pkg = JSON.parse(await text('package.json'));
if (manifest.version !== pkg.version) throw new Error('Align the manifest and package versions');

await rm('dist', { recursive: true, force: true });
await cp('public', 'dist', { recursive: true });
await cp('manifest.json', 'dist/manifest.json');
await cp('LICENSE', 'dist/LICENSE');
await cp('docs/coast.svg', 'dist/coast.svg');
await mkdir('dist/icons', { recursive: true });

const options = {
  bundle: true,
  target: 'chrome120',
  format: 'iife',
  minify: true,
  legalComments: 'eof',
  loader: { '.css': 'text', '.svg': 'text', '.md': 'text', '.woff2': 'binary' },
  outdir: 'dist',
  logLevel: 'info',
};
await build({ ...options, entryPoints: ['src/background.ts', 'src/reader.ts'] });
// Both entry scripts call the same renderer, in the extension's isolated world.
await build({ ...options, entryPoints: ['src/content.ts'], globalName: 'Markshore' });

const logo = await text('src/logo.svg');
for (const size of Object.keys(manifest.icons)) {
  const image = new Resvg(logo, { fitTo: { mode: 'width', value: Number(size) } });
  await writeFile(`dist/icons/${size}.png`, image.render().asPng());
}

const notices = [];
for (const [name, version] of Object.entries(pkg.dependencies)) {
  const license =
    name === 'marked-footnote'
      ? 'scripts/licenses/marked-footnote.txt'
      : `node_modules/${name}/LICENSE`;
  notices.push(`${name} ${version}\n\n${(await text(license)).trim()}`);
}
await writeFile(
  'dist/THIRD_PARTY_NOTICES.txt',
  notices.join('\n\n' + '-'.repeat(72) + '\n\n') + '\n',
);
