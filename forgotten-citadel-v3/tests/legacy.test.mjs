import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';

test('all legacy portfolio files remain byte-for-byte unchanged', {
  skip: existsSync(new URL('../../uncharted-portfolio/', import.meta.url)) ? false : 'Legacy app is outside the V3 repository',
}, async () => {
  const raw = await readFile(new URL('../legacy-integrity.json', import.meta.url), 'utf8');
  const snapshot = JSON.parse(raw.replace(/^\uFEFF/, ''));
  for (const entry of snapshot) {
    // Snapshot preserves filenames; resolve from this checkout for portability.
    const relative = entry.path.split(/[/\\]uncharted-portfolio[/\\]/)[1].replaceAll('\\', '/');
    const bytes = await readFile(new URL(`../../uncharted-portfolio/${relative}`, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex').toUpperCase(), entry.sha256, relative);
  }
});
