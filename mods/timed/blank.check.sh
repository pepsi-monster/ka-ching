#!/bin/bash
# <name>: <what it looks for, in one line>
# Can't look: ends with an error. Nothing: prints nothing. Found: "key: …", then the words. Reads only; calls no AI.
set -euo pipefail

# 1. Read. A step that fails ends the check here.
rows=$(echo "the check isn't written yet" >&2; exit 1)

# 2. Pick what counts.
found=$(awk '/./' <<<"$rows")
[ -n "$found" ] || exit 0

# 3. Say it: the same key for the same finding (no times, no amounts in it).
echo "key: $(sort <<<"$found" | paste -sd, -)"
echo "$found"
