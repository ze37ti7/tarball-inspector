import type { TarEntry } from './tar.ts';

export interface EntryView {
  path: string;
  size: number;
  kind: string;
  duplicate: boolean;
}

export interface Listing {
  entries: EntryView[];
  duplicates: string[];
  totalBytes: number;
}

export function buildListing(entries: TarEntry[]): Listing {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    if (entry.kind === 'directory') continue;
    counts.set(entry.path, (counts.get(entry.path) ?? 0) + 1);
  }
  const duplicates = [...counts.entries()]
    .filter(([, count]) => count > 1)
    .map(([path]) => path)
    .sort();
  const duplicateSet = new Set(duplicates);
  return {
    entries: entries.map((entry) => ({
      path: entry.path,
      size: entry.size,
      kind: entry.kind,
      duplicate: entry.kind !== 'directory' && duplicateSet.has(entry.path),
    })),
    duplicates,
    totalBytes: entries.reduce((sum, entry) => sum + (entry.kind === 'file' ? entry.size : 0), 0),
  };
}

export function formatListing(listing: Listing, options: { dupesOnly?: boolean } = {}): string {
  const rows = options.dupesOnly ? listing.entries.filter((entry) => entry.duplicate) : listing.entries;
  const lines = rows.map((entry) => {
    const marker = entry.duplicate ? 'dup' : '   ';
    return `${entry.kind.padEnd(9)} ${String(entry.size).padStart(9)} ${marker} ${entry.path}`;
  });
  if (listing.duplicates.length > 0) {
    lines.push('');
    lines.push(`duplicate paths: ${listing.duplicates.join(', ')}`);
  }
  lines.push(`total files: ${listing.entries.filter((entry) => entry.kind === 'file').length}`);
  lines.push(`total bytes: ${listing.totalBytes}`);
  return `${lines.join('\n')}\n`;
}
