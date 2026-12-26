import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const json = (file) => JSON.parse(readFileSync(new URL(file, root), 'utf8'));

test('manifest files exist and versions agree', () => {
  const manifest = json('manifest.json');
  assert.equal(manifest.version, json('package.json').version);
  const files = [
    manifest.background.service_worker,
    ...Object.values(manifest.icons),
    ...manifest.content_scripts.flatMap((s) => [...s.js, ...(s.css || [])]),
  ];
  for (const file of files) assert.ok(existsSync(new URL(file, root)), file);
});
