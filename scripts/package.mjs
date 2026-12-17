import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { zipSync } from 'fflate';

const { version } = JSON.parse(await readFile('dist/manifest.json', 'utf8'));
const fileName = `markshore-${version}.zip`;
const files = {};
for (const entry of (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile())
  .map((entry) => `${entry.parentPath}/${entry.name}`.replaceAll('\\', '/').slice(5))
  .sort()) {
  files[entry] = await readFile(`dist/${entry}`);
}
if (!files['manifest.json']) throw new Error('Missing root manifest');
const bytes = zipSync(files, { level: 9, mtime: new Date(2000, 0, 1) });
const checksum = createHash('sha256').update(bytes).digest('hex') + '  ' + fileName + '\n';
await mkdir('release', { recursive: true });
await writeFile(`release/${fileName}`, bytes);
await writeFile(`release/${fileName}.sha256`, checksum);
console.log(checksum.trim());
