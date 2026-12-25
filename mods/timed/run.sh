# Runs one check for Ka-Tick! and leaves its answer in one file, whole or not at all. It goes on by itself when the window
# or all of Herdr is gone; the answer is read when KA-CHING! is open again.
#   sh run.sh <check> <seconds it may take> <the answer's file> <the hash of the file that was turned on>
# The answer: "exit <code | gone | unread | changed | late | big> <bytes it wrote as errors>", then what the check printed if
# it ended well (64 KB at most: more is "big").
check=$1 limit=$2 to=$3 sha=$4
# Nothing of its own to say: with the app gone nobody reads it, and one word of the shell's ("Killed: 9") would end it here.
exec > /dev/null 2>&1
# The check is nobody's session.
unset HC_TERMINAL_ID HC_TERMINAL_SOCKET HC_SCOPE
PATH="$PATH:$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin"
export PATH

answer() {
  { echo "$1"; case "$1" in "exit 0 "*) cat "$to.out" ;; esac; } > "$to.tmp" && mv "$to.tmp" "$to"
  rm -f "$to.out" "$to.err" "$to.end"
}
size() { cat "$to.out" "$to.err" 2> /dev/null | wc -c | tr -d ' '; }

[ -f "$check" ] && cd "$(dirname "$check")" || { answer "exit gone 0"; exit; }
# Only the very file the person said yes to, looked at right before it runs.
is=$(shasum -a 256 < "$check")
case "${is%% *}" in
  "") answer "exit unread 0"; exit ;;
  "$sha") ;;
  *) answer "exit changed 0"; exit ;;
esac
if [ -x "$check" ]; then set -- "$check"; else set -- sh "$check"; fi
# A process group of its own, so the time limit ends what the check started too.
set -m
"$@" > "$to.out" 2> "$to.err" < /dev/null &
job=$!
(
  n=0
  while [ "$n" -lt "$limit" ]; do
    sleep 1
    n=$((n + 1))
    [ "$(size)" -lt 1048576 ] || { echo big > "$to.end"; break; }
  done
  [ -f "$to.end" ] || echo late > "$to.end"
  kill -9 -- "-$job"
) > /dev/null 2>&1 &
watch=$!
wait "$job"
code=$?
kill -9 -- "-$watch" 2> /dev/null
if [ -f "$to.end" ]; then
  code=$(cat "$to.end")
elif [ "$code" = 0 ] && [ "$(wc -c < "$to.out")" -gt 65536 ]; then
  code=big
fi
answer "exit $code $(wc -c < "$to.err" | tr -d ' ')"
