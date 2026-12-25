# Ka-Tick! for a session: a blank timed job, puts one up, lists them, answers a wake. SKILL.md beside it says how.
#   sh timed.sh new <name> [--tell]     timed/<name>.job.md, its sheet, and timed/<name>.check.sh, its check: blank ones
#   sh timed.sh add timed/<name>.job.md
#   sh timed.sh ls
#   sh timed.sh done <wake id> [--blocked "<why>"]
# add and done only write a request; KA-CHING! takes it while it is open, and says what came of it.
here=$(cd "$(dirname "$0")" && pwd) && home=$(cd "$here/../.." && pwd) || exit 2
data="$home/data/timed"
nl='
'
die() { echo "timed.sh: $1" >&2; exit 2; }
[ -d "$data/in" ] || die "Ka-Tick! hasn't started here yet. It starts when the layout KA-CHING! is open in Herdr."

put() {
  case "$2" in *"$nl"*) die "$1 takes one line" ;; esac
  printf '%s %s\n' "$1" "$2"
}
# Sends the request $1: ok is its answer's first word (ok, no, try), said the rest. Nobody takes it: the end (exit 3), and
# only an answer to a wake is left to be taken later.
sent=0
send() {
  sent=$((sent + 1))
  name="$(date +%s)000-$$-$sent"
  printf '%s\n' "$1" > "$data/in/$name.tmp" && mv "$data/in/$name.tmp" "$data/in/$name.req" || die "can't write in $data/in"
  n=0
  while [ "$n" -lt 40 ]; do
    if [ -f "$data/in/$name.said" ]; then
      ok=$(sed -n 1p "$data/in/$name.said")
      said=$(sed 1d "$data/in/$name.said")
      rm -f "$data/in/$name.said"
      return
    fi
    sleep 1
    n=$((n + 1))
  done
  if [ "$ask" = add ]; then
    rm -f "$data/in/$name.req"
    echo "Nobody took it in 40 seconds: Ka-Tick! runs only while KA-CHING! is open. Nothing was added; add it again when it is open."
  else
    echo "Written down, but nobody took it in 40 seconds: Ka-Tick! runs only while KA-CHING! is open. It is taken when it opens; don't send it again."
  fi
  exit 3
}
finish() {
  printf '%s\n' "$said"
  [ "$ok" = ok ]
  exit
}

ask=${1:-}
[ $# -eq 0 ] || shift
case "$ask" in
  new)
    how="new <name> [--tell]: a name is small letters, digits and -, 2 to 40 long"
    case "$#:${2:-}" in 1: | 2:--tell) ;; *) die "$how" ;; esac
    case "$1" in ? | -* | *[!abcdefghijklmnopqrstuvwxyz0123456789-]*) die "$how" ;; esac
    [ ${#1} -le 40 ] || die "$how"
    dir=$PWD
    [ "$(basename "$dir")" = timed ] || dir=$dir/timed
    sheet=$dir/$1.job.md check=$dir/$1.check.sh
    for f in "$sheet" "$check"; do [ ! -e "$f" ] || die "$f is there already; nothing was written"; done
    # A tell has no parts, and nobody who does something then.
    tell=
    [ $# -eq 1 ] || tell='s/^Do: .*/Do: tell/;s/^Then: .*/Then: -/;/^## /,$d'
    mkdir -p "$dir" && sed -e "s/<name>/$1/" -e "$tell" "$here/blank.job.md" > "$sheet" &&
      sed "s/<name>/$1/" "$here/blank.check.sh" > "$check" && chmod 755 "$check" || die "can't write in $dir"
    printf '%s\n' "$sheet" "$check" "Fill in both (every line and part of the sheet stays), try the check by hand, then: add $sheet"
    ;;
  ls)
    # The last tick that went through: a clock that holds the lock and fails isn't running.
    ok=$(sed -n 's/.*"ok":\([0-9]*\)[0-9]\{3\}[^0-9].*/\1/p' "$data/clock.json" 2> /dev/null)
    [ $(($(date +%s) - ${ok:-0})) -lt 120 ] || echo "NOT RUNNING: Ka-Tick! runs only while KA-CHING! is open."
    cat "$data/list.txt" 2> /dev/null || echo "No jobs"
    ;;
  add)
    case "$#:${1:-}" in
      1:*.job.md) ;;
      *) die "add takes one thing, the job's sheet: \`new <name>\` makes a blank one (timed/<name>.job.md, with its check beside it). Fill it in, then add timed/<name>.job.md" ;;
    esac
    [ -f "$1" ] && sheet=$(cat "$1") && dir=$(cd "$(dirname "$1")" && pwd) || die "can't read $1"
    id=$(basename "$1" .job.md)
    head="ask add${nl}$(put id "$id")" || exit 2
    head="$head${nl}$(put address "${HC_TERMINAL_ID:-none}")" || exit 2
    head="$head${nl}$(put dir "$dir")" || exit 2
    send "$head$nl$nl$sheet"
    # The sheet is whole: its check is tried, by this session (Ka-Tick! runs nothing that isn't turned on) and in what Herdr
    # gives a program, so what works here works there. "try": how long it may take, and the hash of the file as it is now.
    while [ "$ok" = try ]; do
      is=$said tried=$name out=$data/out/$name
      env -i HOME="$HOME" USER="${USER:-}" LOGNAME="${LOGNAME:-}" SHELL="${SHELL:-/bin/zsh}" TMPDIR="${TMPDIR:-/tmp}" PATH=/usr/bin:/bin:/usr/sbin:/sbin \
        /bin/sh "$here/run.sh" "$dir/$id.check.sh" "${is% *}" "$out" "${is#* }"
      send "$head${nl}tried $tried${nl}sha ${is#* }$nl$nl$sheet"
      rm -f "$out"
    done
    finish
    ;;
  done)
    [ $# -eq 1 ] || { [ $# -eq 3 ] && [ "$2" = --blocked ] && [ -n "$3" ]; } || die 'done <wake id> [--blocked "<why>"]'
    # All of it first, then sent: half a request would say something else.
    head="ask done${nl}$(put id "$1")" || exit 2
    head="$head${nl}$(put address "${HC_TERMINAL_ID:-none}")" || exit 2
    [ $# -eq 1 ] || head="$head${nl}$(put blocked "$3")" || exit 2
    send "$head"
    finish
    ;;
  *) die "new, add, ls or done. SKILL.md beside this file says how" ;;
esac
