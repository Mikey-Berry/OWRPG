#!/usr/bin/env bash
# Extract the last inline <script> block from a single-file app and run
# node --check over it. Prints SYNTAX OK, or the parse error and exits 1.
#
#   ./tests/x.sh app/oldworld.html
#
# Writes check.js next to the target's repo root so the Monte Carlo
# harnesses can load the same extracted source.
set -euo pipefail

FILE="${1:-app/oldworld.html}"
OUT="${2:-check.js}"

if [ ! -f "$FILE" ]; then
  echo "x.sh: no such file: $FILE" >&2
  exit 1
fi

node - "$FILE" "$OUT" <<'NODE'
const fs = require('fs');
const [, , file, out] = process.argv;
const html = fs.readFileSync(file, 'utf8');

// Match every inline <script> with no src attribute, take the last.
const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
let m, last = null, count = 0;
while ((m = re.exec(html)) !== null) { last = m[1]; count++; }

if (last === null) {
  console.error('x.sh: no inline <script> found in ' + file);
  process.exit(1);
}
fs.writeFileSync(out, last, 'utf8');
console.error('x.sh: ' + count + ' inline script(s); extracted the last, ' +
  last.split('\n').length + ' lines -> ' + out);
NODE

if node --check "$OUT"; then
  echo "SYNTAX OK  ($FILE -> $OUT)"
else
  echo "SYNTAX FAILED  ($FILE)" >&2
  exit 1
fi
