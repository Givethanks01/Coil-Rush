#!/bin/sh
# Serve the folder on :8123 first. Runs every part, five at a time.
cd "$(dirname "$0")/.."
printf '%s\n' loop alarm repeat decoys denied setup alarm2 voices deletes upgrade layout | xargs -P 5 -I{} sh -c 'o=$(timeout 55 node test/qa.cjs {} '"$1"' 2>&1); echo "== {} (exit $?)
$o"'
