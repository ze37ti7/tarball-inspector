import test from 'node:test';
import assert from 'node:assert/strict';
import { buildListing, formatListing } from '../src/list.ts';
import type { TarEntry } from '../src/tar.ts';

function entry(path: string, size: number, kind: TarEntry['kind'] = 'file'): TarEntry {
  return { path, size, kind, mode: 0o644, mtime: new Date(0) };
}

test('detects duplicate file paths', () => {
  const listing = buildListing([
    entry('logs/app.log', 10),
    entry('logs/app.log', 20),
    entry('logs', 0, 'directory'),
  ]);
  assert.deepEqual(listing.duplicates, ['logs/app.log']);
  assert.equal(listing.totalBytes, 30);
  assert.equal(listing.entries[0]?.duplicate, true);
});

test('formats duplicate-only rows', () => {
  const listing = buildListing([entry('a.txt', 1), entry('a.txt', 2), entry('b.txt', 3)]);
  const text = formatListing(listing, { dupesOnly: true });
  assert.ok(text.includes('a.txt'));
  assert.ok(!text.includes('b.txt'));
  assert.ok(text.includes('duplicate paths: a.txt'));
});
