// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { KEEP, CLAUDES } from './ours.js';

const READ = String.raw`use strict;
my ($f, $mode, $a, $b) = @ARGV;
open(my $h, '<', $f) or do { print "no-transcript\n"; exit 4 };
my $AGY = $f =~ m{/antigravity-cli/brain/[^/]+/\.system_generated/logs/transcript\.jsonl$};
my $JS;
if ($AGY) { require JSON::PP; $JS = JSON::PP->new->utf8->canonical }
binmode $h;
my $size = -s $h;
my $CH = 4 << 20;
my $CAP = 64 << 20;
if ($mode eq 'image') {
  seek($h, $a, 0);
  my $l = <$h> // '';
  my $i = 0;
  while ($l =~ /\{"type":"image","source":\{"type":"base64","media_type":"[^"]*","data":"([^"]*)"\}\}/g) { if ($i++ == $b) { print $1; exit 0 } }
  exit 5;
}
my $LONG = 65536;
my $KEEP = 16384;
my $NOTE = '\n\n[Cut in Ka-Chat!: the rest is in the terminal.]';
sub cutlong {
  my $l = shift;
  return $l if length($l) <= $LONG;
  my ($out, $p) = ('', 0);
  while ($l =~ /"(?:text|content|prompt)":"/g) {
    my $s = pos($l);
    my $e = $s;
    while (1) {
      $e = index($l, '"', $e);
      last if $e < 0;
      my ($k, $bs) = ($e - 1, 0);
      while ($k >= $s && substr($l, $k, 1) eq '\\') { $bs++; $k-- }
      last unless $bs % 2;
      $e++;
    }
    last if $e < 0;
    if ($e - $s > $KEEP) {
      my $c = $s + $KEEP;
      $c-- while $c > $s && (ord(substr($l, $c, 1)) & 0xC0) == 0x80;
      for my $i (1 .. 5) {
        if ($c - $i >= $s && substr($l, $c - $i, 2) eq '\\u') {
          my ($k, $bs) = ($c - $i - 1, 0);
          while ($k >= $s && substr($l, $k, 1) eq '\\') { $bs++; $k-- }
          if ($bs % 2 == 0) { $c -= $i; last }
        }
      }
      my ($k, $bs) = ($c - 1, 0);
      while ($k >= $s && substr($l, $k, 1) eq '\\') { $bs++; $k-- }
      $c-- if $bs % 2;
      $out .= substr($l, $p, $c - $p) . $NOTE . '"';
      $p = $e + 1;
    }
    pos($l) = $e + 1;
  }
  return $out . substr($l, $p);
}
sub agy {
  my $l = shift;
  return undef unless index($l, '"type":"USER_INPUT"') >= 0 || index($l, '"type":"PLANNER_RESPONSE"') >= 0;
  my $d = eval { $JS->decode($l) };
  return undef unless ref $d eq 'HASH';
  my $ts = $d->{created_at} // '';
  my $c = $d->{content};
  return undef unless defined $c && !ref $c;
  if ($d->{type} eq 'USER_INPUT') {
    if ($c =~ /<USER_REQUEST>\n?(.*?)\n?<\/USER_REQUEST>/s) { $c = $1 } else { $c =~ s/<ADDITIONAL_METADATA>.*//s }
    return undef unless $c =~ /\S/;
    return $JS->encode({ type => 'user', timestamp => $ts, message => { role => 'user', content => $c } });
  }
  return undef unless $d->{type} eq 'PLANNER_RESPONSE' && $c =~ /\S/;
  return $JS->encode({ type => 'assistant', timestamp => $ts, message => { content => [{ type => 'text', text => $c }] } });
}
sub keep {
  my ($l, $at) = @_;
  if ($AGY) { my $k = agy($l); return defined $k ? cutlong($k) : undef }
  return undef if index($l, '{"type":"api-request') == 0;
  if (index($l, '"type":"tool_result"') >= 0) {
    my @ids = $l =~ /"tool_use_id":"([A-Za-z0-9_-]+)"/g;
    return undef unless @ids;
    my $ts = $l =~ /"timestamp":"([^"]*)"/ ? $1 : '';
    my $err = index($l, '"is_error":true') >= 0 ? ',"error":true' : '';
    my $ans = '';
    if (index($l, '"answers":{') >= 0) {
      require JSON::PP;
      my $j = JSON::PP->new->utf8->canonical;
      my $d = eval { $j->decode($l) };
      my $a = ref $d eq 'HASH' && ref $d->{toolUseResult} eq 'HASH' ? $d->{toolUseResult}{answers} : undef;
      if (ref $a eq 'HASH' && %$a) {
        my $w = join(' · ', map { my $v = $a->{$_}; ref $v eq 'ARRAY' ? join(', ', @$v) : ($v // '') } sort keys %$a);
        $w =~ s/\s+/ /g;
        $w = substr($w, 0, 199) . "\x{2026}" if length($w) > 200;
        $ans = ',"answer":' . $j->encode([$w]) =~ s/^\[|\]$//gr;
      }
    }
    return '{"type":"tool-result","timestamp":"' . $ts . '","ids":["' . join('","', @ids) . '"]' . $err . $ans . '}';
  }
  return cutlong($l) if index($l, '"type":"assistant"') >= 0 && index($l, '"name":"AskUserQuestion"') >= 0 && index($l, '"type":"tool_use"') >= 0;
  return undef unless index($l, '"type":"user"') >= 0 || index($l, '"type":"text"') >= 0 || index($l, '"type":"queued_command"') >= 0;
  my $n = 0;
  $l =~ s/\{"type":"image","source":\{"type":"base64","media_type":"([^"]*)","data":"[^"]*"\}\}/'{"type":"image","media_type":"'.$1.'","at":'.$at.',"n":'.($n++).'}'/ge;
  return cutlong($l);
}
sub prompt { my $l = shift; (index($l, '"type":"user"') >= 0 || index($l, '"type":"queued_command"') >= 0) && index($l, '"isMeta":true') < 0 }
if ($mode eq 'from' && ($a > $size || $size - $a > (2 << 20))) { $mode = 'tail'; $a = $b }
if ($mode eq 'from') {
  my $off = $a > $size ? $size : $a;
  seek($h, $off, 0);
  local $/;
  my $d = <$h> // '';
  my $cut = rindex($d, "\n");
  my $end = $cut >= 0 ? $off + $cut + 1 : $off;
  print "$size\t$off\t$end\n";
  if ($cut >= 0) { my $o = $off; for my $l (split /\n/, substr($d, 0, $cut)) { my $k = keep($l, $o); print "$o\t$k\n" if defined $k; $o += length($l) + 1 } }
  exit 0;
}
my $want = $mode eq 'tail' ? $a : $b;
my $top = $mode eq 'tail' ? $size : ($a > $size ? $size : $a);
if ($mode eq 'tail') {
  my $p = $top;
  while ($p > 0) {
    my $len = $p >= 65536 ? 65536 : $p; $p -= $len;
    seek($h, $p, 0); read($h, my $c, $len);
    my $i = rindex($c, "\n");
    if ($i >= 0) { $top = $p + $i + 1; last }
    $top = 0 if $p == 0;
  }
}
my $end = $top;
my ($pos, $left, $n, @got) = ($top, '', 0);
my $start = $top;
while ($pos > 0 && $n < $want && $end - $pos < $CAP) {
  my $len = $pos >= $CH ? $CH : $pos; $pos -= $len;
  seek($h, $pos, 0); read($h, my $c, $len);
  my $buf = $c . $left;
  my $body;
  if ($pos > 0) {
    my $i = index($buf, "\n");
    if ($i < 0) { $left = $buf; next }
    $left = substr($buf, 0, $i + 1); $body = substr($buf, $i + 1);
  } else { $left = ''; $body = $buf }
  my @lines = split /\n/, $body;
  my $o = $pos + length($left);
  my @at = map { my $x = $o; $o += length($_) + 1; $x } @lines;
  for my $j (reverse 0 .. $#lines) { my $k = keep($lines[$j], $at[$j]); next unless defined $k; unshift @got, "$at[$j]\t$k"; $n++ if prompt($k) }
  $start = $pos + length($left);
}
print "$size\t$start\t$end\n";
print "$_\n" for @got;
`;

const RUN = String.raw`P="$1"; shift
MAPD="$HOME/${KEEP}/agy-map"
hcfields() { printf '%s' "$1" | perl -MJSON::PP -0777 -ne 'my $d = eval { JSON::PP->new->utf8->decode($_) }; $d = {} unless ref $d eq "HASH"; my $fg = ref $d->{foreground} eq "HASH" ? $d->{foreground} : {}; my $st = ref $d->{status} eq "HASH" ? $d->{status} : {}; my @v = ($fg->{pid}, $st->{app}, $st->{state}, $d->{status_ms}); my @k = (q{0-9}, q{a-z0-9-}, q{a-z0-9-}, q{0-9}); for my $i (0 .. 3) { my $x = defined $v[$i] && !ref $v[$i] ? "$v[$i]" : ""; $x = "" unless $x =~ /^[$k[$i]]+$/; $v[$i] = $x } print join("|", @v), "\n"'; }
sesfields() { perl -MJSON::PP -0777 -ne 'binmode STDOUT, ":utf8"; my $d = eval { JSON::PP->new->utf8->decode($_) }; $d = {} unless ref $d eq "HASH"; for my $k ("sessionId", "cwd") { my $x = defined $d->{$k} && !ref $d->{$k} ? $d->{$k} : ""; $x =~ s/\n//g; print $x, "\n" }' "$1"; }
agyid() {
  ap="$1"; force="$2"
  ls0=$(ps -o lstart= -p "$ap" 2>/dev/null | tr -s ' ')
  [ -n "$ls0" ] || return 0
  mf="$MAPD/$ap"
  if [ -z "$force" ] && [ -f "$mf" ] && [ "$(sed -n 1p "$mf")" = "$ls0" ]; then sed -n 2p "$mf"; return 0; fi
  id=$(lsof -p "$ap" -Fn 2>/dev/null | sed -n 's|^n.*/antigravity-cli/presence/\([^/]*\)\.lock$|\1|p' | head -n 1)
  mkdir -p "$MAPD"
  for o in "$MAPD"/*; do [ -f "$o" ] || continue; kill -0 "$(basename "$o")" 2>/dev/null || rm -f "$o"; done
  printf '%s\n%s\n' "$ls0" "$id" > "$mf"
  printf '%s\n' "$id"
}
agyfile() {
  ap="$1"
  [ "$(ps -o comm= -p "$ap" 2>/dev/null | sed 's|.*/||')" = agy ] || ap=$(pgrep -P "$1" -x agy 2>/dev/null | head -n 1)
  [ -n "$ap" ] || { echo "no-process"; return 0; }
  ast="$2"; ams="$3"
  mf="$MAPD/$ap"; force=""
  [ "$ast" = working ] && [ -n "$ams" ] && [ -f "$mf" ] && [ $((ams / 1000)) -gt "$(stat -f %m "$mf" 2>/dev/null || echo 0)" ] && force=1
  id=$(agyid "$ap" "$force")
  af="$HOME/.gemini/antigravity-cli/brain/$id/.system_generated/logs/transcript.jsonl"
  abehind() { [ "$ast" = done ] && [ -n "$ams" ] && [ $((ams / 1000)) -gt $(( $(stat -f %m "$1" 2>/dev/null || echo 0) + 10 )) ]; }
  if [ -z "$id" ] || [ ! -f "$af" ] || abehind "$af"; then
    [ -n "$force" ] || { id=$(agyid "$ap" 1); af="$HOME/.gemini/antigravity-cli/brain/$id/.system_generated/logs/transcript.jsonl"; }
    [ -n "$id" ] && [ -f "$af" ] || { echo "no-transcript"; return 0; }
    abehind "$af" && { echo "behind"; return 0; }
  fi
  echo "$af"
}
while [ $# -ge 5 ]; do
  a="$1"; known="$2"; m="$3"; x="$4"; y="$5"; shift 5
  printf '\036%s\n' "$a"
  h=$(hc get "$a" --json 2>/dev/null)
  IFS='|' read -r pid app st ms <<EOF_HC
$(hcfields "$h")
EOF_HC
  [ -n "$pid" ] || { echo "no-process"; continue; }
  if [ "$app" = antigravity ]; then
    f=$(agyfile "$pid" "$st" "$ms")
    case "$f" in /*) ;; "") echo "no-transcript"; continue ;; *) echo "$f"; continue ;; esac
    echo "$f"
    [ "$f" = "$known" ] || { m=tail; x="$y"; }
    [ "$m" = tail ] && x="$y"
    perl -e "$P" "$f" "$m" "$x" "$y"
    continue
  fi
  s=""; for d in ${CLAUDES.map((d) => `"$HOME/${d}"`).join(" ")}; do [ -f "$d/sessions/$pid.json" ] && { s="$d/sessions/$pid.json"; break; }; done
  [ -n "$s" ] || { echo "no-session"; continue; }
  { IFS= read -r sid; IFS= read -r cwd; } <<EOF_SES
$(sesfields "$s")
EOF_SES
  own="$d/projects/$(printf '%s' "$cwd" | sed 's/[^A-Za-z0-9]/-/g')/$sid.jsonl"
  f=""; [ -n "$cwd" ] && [ -f "$own" ] && f="$own"
  [ -n "$f" ] || f=$(ls -t "$d"/projects/*/"$sid".jsonl 2>/dev/null | head -n 1)
  [ -n "$f" ] || { echo "no-transcript"; continue; }
  behind() { [ "$st" = done ] && [ -n "$ms" ] && [ $((ms / 1000)) -gt $(( $(stat -f %m "$1" 2>/dev/null || echo 0) + 10 )) ]; }
  if behind "$f"; then
    f=$(ls -t "$d"/projects/*/"$sid".jsonl 2>/dev/null | head -n 1)
    behind "$f" && { echo "behind"; continue; }
  fi
  echo "$f"
  [ "$f" = "$known" ] || { m=tail; x="$y"; }
  [ "$m" = tail ] && x="$y"
  perl -e "$P" "$f" "$m" "$x" "$y"
done`;
const WAIT = String.raw`f="$1"
[ -f "$f" ] || exit 4
s=$(wc -c < "$f")
t="$2"; [ -n "$t" ] || t=110
p=$$
r="$TMPDIR"; [ -n "$r" ] || r=/tmp
d=$(mktemp -d "$r/kchg-wait.XXXXXX") || exit 5
q="$d/q"; mkfifo "$q" || { rm -rf "$d"; exit 5; }
tail -n0 -F "$f" > "$q" 2>/dev/null & tp=$!
( i=0; while [ "$i" -lt "$t" ] && kill -0 "$p" 2>/dev/null; do sleep 1; i=$((i + 1)); done
  kill "$tp" 2>/dev/null; rm -rf "$d" ) >/dev/null 2>&1 & w=$!
head -c 1 < "$q" >/dev/null
kill "$tp" "$w" 2>/dev/null; rm -rf "$d"
[ "$(wc -c < "$f")" -gt "$s" ] && echo grew
exit 0`;

export { READ, RUN, WAIT };
