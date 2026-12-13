import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseTarGz, TarFormatError } from './tar.ts';
import { buildListing, formatListing } from './list.ts';

export interface CliOptions {
  archive: string;
  dupesOnly: boolean;
  json: boolean;
  help: boolean;
}

export function parseArgs(argv: string[]): CliOptions {
  let archive = '';
  let dupesOnly = false;
  let json = false;
  let help = false;
  for (const arg of argv) {
    if (arg === '--dupes') dupesOnly = true;
    else if (arg === '--json') json = true;
    else if (arg === '--help' || arg === '-h') help = true;
    else if (arg.startsWith('-')) throw new Error(`unknown option: ${arg}`);
    else if (archive === '') archive = arg;
    else throw new Error(`unexpected argument: ${arg}`);
  }
  return { archive, dupesOnly, json, help };
}

function usage(): string {
  return [
    'Usage: tlist <archive.tar.gz> [--dupes] [--json]',
    '',
    'List tar entries with sizes and duplicate paths.',
    '',
    'Options:',
    '  --dupes   show only duplicate entries',
    '  --json    print a JSON report',
    '  -h, --help  show this text',
  ].join('\n') + '\n';
}

export function main(argv: string[] = process.argv.slice(2)): number {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`tlist: ${message}\n`);
    return 2;
  }
  if (options.help) {
    process.stdout.write(usage());
    return 0;
  }
  if (options.archive === '') {
    process.stderr.write(usage());
    return 2;
  }
  try {
    const listing = buildListing(parseTarGz(readFileSync(options.archive)));
    if (options.json) {
      const entries = options.dupesOnly ? listing.entries.filter((entry) => entry.duplicate) : listing.entries;
      process.stdout.write(`${JSON.stringify({ ...listing, entries }, null, 2)}\n`);
    } else {
      process.stdout.write(formatListing(listing, { dupesOnly: options.dupesOnly }));
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`tlist: ${message}\n`);
    return error instanceof TarFormatError ? 3 : 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
