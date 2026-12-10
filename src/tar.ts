import { gunzipSync } from 'node:zlib';

export type EntryKind = 'file' | 'directory' | 'symlink' | 'other';

export interface TarEntry {
  path: string;
  size: number;
  kind: EntryKind;
  mode: number;
  mtime: Date;
}

export class TarFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TarFormatError';
  }
}

function text(block: Buffer, start: number, length: number): string {
  const slice = block.subarray(start, start + length);
  const zero = slice.indexOf(0);
  return slice.subarray(0, zero === -1 ? slice.length : zero).toString('utf8');
}

function octal(block: Buffer, start: number, length: number): number {
  const raw = text(block, start, length).trim();
  if (raw === '') return 0;
  if (!/^[0-7]+$/.test(raw)) throw new TarFormatError('invalid octal header field');
  return Number.parseInt(raw, 8);
}

function kindOf(type: string): EntryKind {
  if (type === '0' || type === '') return 'file';
  if (type === '5') return 'directory';
  if (type === '2') return 'symlink';
  return 'other';
}

export function parseTar(buffer: Buffer): TarEntry[] {
  const entries: TarEntry[] = [];
  let offset = 0;
  while (offset + 512 <= buffer.length) {
    const header = buffer.subarray(offset, offset + 512);
    if (header.every((byte) => byte === 0)) break;
    const size = octal(header, 124, 12);
    const name = text(header, 0, 100);
    const prefix = text(header, 345, 155);
    const path = prefix ? `${prefix}/${name}` : name;
    if (!path) throw new TarFormatError('entry without a name');
    entries.push({
      path,
      size,
      kind: kindOf(text(header, 156, 1)),
      mode: octal(header, 100, 8),
      mtime: new Date(octal(header, 136, 12) * 1000),
    });
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  return entries;
}

export function parseTarGz(buffer: Buffer): TarEntry[] {
  try {
    return parseTar(gunzipSync(buffer));
  } catch (error) {
    if (error instanceof TarFormatError) throw error;
    const message = error instanceof Error ? error.message : String(error);
    throw new TarFormatError(`cannot read gzip stream: ${message}`);
  }
}
