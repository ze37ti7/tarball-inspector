import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { parseTar, parseTarGz, TarFormatError } from '../src/tar.ts';

function octal(value: number, width: number): string {
  return value.toString(8).padStart(width - 1, '0') + '\0';
}

function header(name: string, size: number, type = '0'): Buffer {
  const block = Buffer.alloc(512, 0);
  block.write(name, 0, 100, 'utf8');
  block.write(octal(0o644, 8), 100, 8, 'ascii');
  block.write(octal(size, 12), 124, 12, 'ascii');
  block.write(octal(0, 12), 136, 12, 'ascii');
  block.write('        ', 148, 8, 'ascii');
  block.write(type, 156, 1, 'ascii');
  block.write('ustar\0', 257, 6, 'ascii');
  block.write('00', 263, 2, 'ascii');
  let sum = 0;
  for (const byte of block) sum += byte;
  block.write(sum.toString(8).padStart(6, '0') + '\0 ', 148, 8, 'ascii');
  return block;
}

function archive(entries: { name: string; body?: string; type?: string }[]): Buffer {
  const blocks: Buffer[] = [];
  for (const entry of entries) {
    const body = Buffer.from(entry.body ?? '', 'utf8');
    blocks.push(header(entry.name, body.length, entry.type));
    blocks.push(body);
    blocks.push(Buffer.alloc((512 - (body.length % 512)) % 512));
  }
  blocks.push(Buffer.alloc(1024));
  return Buffer.concat(blocks);
}

test('reads file sizes and paths', () => {
  const entries = parseTar(archive([{ name: 'logs/app.log', body: 'abc' }, { name: 'logs', type: '5' }]));
  assert.deepEqual(entries.map((entry) => [entry.path, entry.size, entry.kind]), [
    ['logs/app.log', 3, 'file'],
    ['logs', 0, 'directory'],
  ]);
});

test('reads gzip wrapped tar data', () => {
  const entries = parseTarGz(gzipSync(archive([{ name: 'notes.txt', body: 'hello' }])));
  assert.equal(entries[0]?.path, 'notes.txt');
  assert.equal(entries[0]?.size, 5);
});

test('rejects non gzip bytes', () => {
  assert.throws(() => parseTarGz(Buffer.from('not gzip')), TarFormatError);
});
