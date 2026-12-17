# tarball-inspector

Tarball Inspector reads gzipped tar archives and reports entry sizes, file kinds, and duplicate paths. The parser is a small ustar reader built on `node:zlib`; it does not extract files.

## Quick start

```sh
git clone https://github.com/ze37ti7/tarball-inspector
cd tarball-inspector
node --experimental-strip-types src/cli.ts bundle.tar.gz --dupes
```

Requires Node 22 or newer. No npm packages are installed.

## Flags

| Flag | Argument | Effect |
| --- | --- | --- |
| `--dupes` | none | Show only entries whose paths occur more than once. |
| `--json` | none | Print a JSON object with `entries`, `duplicates`, and `totalBytes`. |
| `--help`, `-h` | none | Print usage text and exit 0. |

## Output

Default output is one row per archive entry. Columns are kind, uncompressed size in bytes, a duplicate marker, and path.

```text
$ tlist bundle.tar.gz --dupes
file            1024 dup logs/app.log
file            2048 dup logs/app.log

duplicate paths: logs/app.log
total files: 2
total bytes: 3072
```

The `--json` form is intended for scripts:

```json
{"entries":[{"path":"logs/app.log","size":1024,"kind":"file","duplicate":true}],"duplicates":["logs/app.log"],"totalBytes":3072}
```

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Archive listed successfully. |
| `1` | File could not be read or JSON output could not be written. |
| `2` | Command-line usage error. |
| `3` | Archive is not a readable gzip or ustar stream. |

## Limits and tests

The reader handles ustar headers, regular files, directories, and symlinks. GNU long-name extensions and PAX headers are ignored, so unusual archives may show truncated names.

```sh
npm test
npm run check
```
