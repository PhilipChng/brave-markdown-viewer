import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { unzipSync } from 'fflate';

const { version } = JSON.parse(await readFile('package.json', 'utf8'));
const name = `markshore-${version}.zip`;
const bytes = await readFile(`release/${name}`);
const sum = createHash('sha256').update(bytes).digest('hex');
assert.equal(await readFile(`release/${name}.sha256`, 'utf8'), `${sum}  ${name}\n`);

const unpacked = await mkdtemp(join(tmpdir(), 'markshore-test-'));
try {
  const files = unzipSync(bytes);
  assert.ok(files['manifest.json'], 'Expected a manifest at the ZIP root');
  for (const [file, data] of Object.entries(files)) {
    assert.match(file, /^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/);
    const target = join(unpacked, file);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, data);
  }
  console.log(`Testing ${name} (SHA-256 ${sum})`);
  execFileSync(process.execPath, [resolve('node_modules/@playwright/test/cli.js'), 'test'], {
    stdio: 'inherit',
    env: { ...process.env, EXTENSION_PATH: unpacked },
  });
} finally {
  await rm(unpacked, { recursive: true, force: true });
}
