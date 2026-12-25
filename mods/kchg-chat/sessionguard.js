// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { CLAUDES } from './ours.js';

const GUARD = String.raw`use strict; use JSON::PP; use POSIX (); use Time::HiRes ();
my ($verb, $in) = @ARGV;
my $J = JSON::PP->new->utf8->canonical;
my $q = $J->decode($in);
my $a = $q->{address};
my $w = ref $q->{who} eq 'HASH' ? $q->{who} : {};
sub out { my %r = @_; $| = 1; print $J->encode(\%r), "\n"; exit 0 }
sub now { Time::HiRes::time() }
sub nap { Time::HiRes::sleep($_[0]) }
sub run {
  my @c = @_; utf8::encode($_) for @c;
  my $pid = open(my $p, '-|');
  return (-1, '') unless defined $pid;
  if (!$pid) { open(STDERR, '>', '/dev/null'); exec(@c) or POSIX::_exit(127) }
  local $/; my $o = <$p> // ''; close $p; my $code = code($?);
  utf8::decode($o);
  return ($code, $o);
}
sub code { return $_[0] & 127 ? -2 : $_[0] >> 8 }
sub parsed { my $t = shift; utf8::encode($t); my $d = eval { $J->decode($t) }; return ref $d eq 'HASH' ? $d : undef }
sub file { my $f = shift; open(my $h, '<', $f) or return undef; local $/; my $t = <$h>; utf8::decode($t); return $t }
sub get { my ($c, $o) = run('hc', 'get', $a, '--json'); return $c == 0 ? parsed($o) : undef }
sub st { my $g = shift; return ref $g eq 'HASH' && ref $g->{status} eq 'HASH' ? $g->{status} : {} }
sub sess {
  my $g = shift; my $app = st($g)->{app} // '';
  my $pid = ref $g->{foreground} eq 'HASH' ? $g->{foreground}{pid} // 0 : 0;
  return (0, undef) unless $pid =~ /^[1-9][0-9]*$/;
  if ($app eq 'claude-code') {
    for my $d (qw(${CLAUDES.join(" ")})) {
      my $s = file("$ENV{HOME}/$d/sessions/$pid.json"); next unless defined $s;
      my $j = parsed($s);
      return ($pid, $j->{sessionId}) if $j && $j->{sessionId};
    }
    return (0, undef);
  }
  if ($app eq 'antigravity') {
    my (undef, $c) = run('ps', '-o', 'comm=', '-p', $pid);
    if ($c !~ m{(?:^|/)agy\s*$}) { my (undef, $k) = run('pgrep', '-P', $pid, '-x', 'agy'); return (0, undef) unless $k =~ /^(\d+)/; $pid = $1 }
    my (undef, $l) = run('lsof', '-p', $pid, '-Fn');
    return ($pid, $l =~ m{^n.*/antigravity-cli/presence/([^/\n]+)\.lock$}m ? $1 : undef);
  }
  return ($pid, undef);
}
sub other {
  my $g = shift;
  return 'gone' unless $g && ($g->{state} // '') eq 'live';
  my $s = st($g);
  return 'program' unless $s->{state} && (!defined $w->{app} || ($s->{app} // '') eq $w->{app});
  my ($pid, $sid) = sess($g);
  return 'program' unless $pid;
  return defined $sid && $sid eq $w->{sid} ? '' : 'session' if $w->{sid};
  return $pid == $w->{pid} ? '' : 'session' if $w->{pid};
  return 'unknown';
}
sub waiting {
  my $f = shift; return [] unless defined $f && length $f;
  open(my $h, '<', $f) or return []; binmode $h;
  my $size = -s $h; my $from = $size > 2097152 ? $size - 2097152 : 0; seek($h, $from, 0);
  local $/; my $d = <$h> // ''; my @l = split /\n/, $d; shift @l if $from > 0;
  my @open;
  for my $l (@l) {
    next if index($l, '"isSidechain":true') >= 0;
    if (index($l, '"type":"tool_result"') >= 0) { my %r = map { $_ => 1 } $l =~ /"tool_use_id":"([A-Za-z0-9_-]+)"/g; @open = grep { !$r{$_->{id}} } @open; next }
    if (index($l, '"type":"user"') >= 0 && index($l, '"type":"assistant"') < 0 && index($l, '"isMeta":true') < 0) { @open = (); next }
    next unless index($l, '"type":"tool_use"') >= 0 && index($l, '"type":"assistant"') >= 0;
    my $j = eval { $J->decode($l) };
    next unless ref $j eq 'HASH' && ref $j->{message} eq 'HASH' && ref $j->{message}{content} eq 'ARRAY';
    for my $x (@{$j->{message}{content}}) { push @open, $x if ref $x eq 'HASH' && ($x->{type} // '') eq 'tool_use' && defined $x->{id} }
  }
  return \@open;
}
sub screen { my (undef, $s) = run('hc', 'read', $a); return $s }
sub block {
  my @l = map { s/\s+/ /g; s/^ | $//g; $_ } split /\n/, shift;
  my $top = 0; for my $i (0 .. $#l) { $top = $i if $l[$i] =~ /^\x{2500}{20,}/ }
  return join "\n", grep { length } @l[$top .. $#l];
}
sub tight { my $t = shift // ''; $t =~ s/[\s\x{2502}]+//g; return $t }
sub shows {
  my ($scr, $s) = @_;
  return 0 unless index(tight(block($scr)), tight($s->{text})) >= 0;
  my @l = map { s/^\s*(?:\x{276f}\s*)?//; s/\s+$//; $_ } split /\n/, block($scr);
  for my $o (@{$s->{options}}) {
    my @at = grep { $l[$_] =~ /^\Q$o->{n}\E\.\s/ } 0 .. $#l; return 0 unless @at == 1;
    my $on = $l[$at[0]] =~ s/^\d+\.\s+//r;
    for (my $i = $at[0] + 1; $i <= $#l && $l[$i] !~ /^\d+\.\s/; $i++) { $on .= $l[$i] }
    return 0 unless length tight($o->{label}) && index(tight($on), tight($o->{label})) == 0;
  }
  return 1;
}
sub alone {
  my $open = shift; my ($c) = grep { $_->{id} eq $q->{call} } @$open; return 0 unless $c;
  my $cmd = sub { my $x = shift; my $t = ref $x->{input} eq 'HASH' && !ref $x->{input}{command} ? $x->{input}{command} // '' : ''; $t =~ s/\s+/ /g; $t =~ s/^ | $//g; return $t };
  return 1 == grep { ($_->{name} // '') eq ($c->{name} // '') && ($q->{kind} eq 'question' || $cmd->($_) eq $cmd->($c)) } @$open;
}
sub moved {
  my $opened = shift;
  return 'call' if $q->{kind} eq 'question' && !(($opened || length($q->{block} // '')) && defined $q->{msg} && defined $q->{since});
  if (defined $q->{call}) { return 'call' unless alone(waiting($q->{path})) }
  else { return 'call' unless $q->{kind} eq 'question' && !defined $q->{own} }
  my $g = get(); my $o = other($g); return $o if $o;
  my $s = st($g);
  return 'prompt' unless $s->{state} eq 'blocked' && ($s->{kind} // '') eq $q->{kind};
  return 'prompt' if defined $q->{msg} && ($s->{msg} // '') ne $q->{msg};
  return 'prompt' if defined $q->{since} && ($g->{status_ms} // 0) != $q->{since};
  my $scr = screen();
  return 'screen' if defined $q->{block} && block($scr) ne $q->{block};
  return 'screen' if $q->{shows} && !shows($scr, $q->{shows});
  return '';
}
sub watched {
  my ($c, $still, $until) = @_;
  my @c = @$c; utf8::encode($_) for @c;
  pipe(my $r, my $wr) or return (-1, 'no pipe', '');
  my $pid = fork(); return (-1, 'no fork', '') unless defined $pid;
  if (!$pid) { close $r; open(STDOUT, '>&', $wr); open(STDERR, '>&', $wr); exec(@c) or POSIX::_exit(127) }
  close $wr; my $t0 = now();
  my $done = sub { my $code = code($?); local $/; my $o = <$r> // ''; return ($code, $o, '') };
  while (1) {
    return $done->() if waitpid($pid, POSIX::WNOHANG()) == $pid;
    my $why = now() > $until ? 'draft' : $still->(now() - $t0);
    if ($why) { kill 'KILL', $pid; waitpid($pid, 0); return $done->() if POSIX::WIFEXITED($?); return (-1, '', $why) }
    nap(now() - $t0 < 0.4 ? 0.01 : 0.1);
  }
}
sub answered {
  my $until = now() + shift;
  while (now() < $until) {
    nap(0.1); my $g = get() or next; my $s = st($g);
    return 1 if ($s->{state} // '') ne 'blocked' || ($s->{kind} // '') ne $q->{kind} || (defined $q->{since} && ($g->{status_ms} // 0) != $q->{since})
      || (defined $q->{msg} && ($s->{msg} // '') ne $q->{msg}) || (defined $q->{call} && !grep { $_->{id} eq $q->{call} } @{waiting($q->{path})});
  }
  return 0;
}
sub asked {
  return '' unless ref $q->{ask} eq 'HASH';
  my $t = file($q->{ask}{file}); my $j = defined $t ? parsed($t) : undef;
  return $j && ($j->{at} // 0) == $q->{ask}{at} ? '' : 'ask';
}
sub typed {
  my $t = $q->{text}; my $end = tight(length $t > 60 ? substr($t, -60) : $t); my $scr = screen();
  return index(tight($scr), $end) >= 0 || (length $t > 500 && $scr =~ /\[Pasted text/);
}
sub first { my $o = shift; return $1 if $o =~ /"message":"((?:[^"\\]|\\.)*)"/; $o =~ s/^\s+//; return (split /\n/, $o)[0] // '' }

if ($verb eq 'who') {
  my $g = get(); out(outcome => 'gone') unless $g && ($g->{state} // '') eq 'live';
  my ($pid, $sid) = sess($g);
  out(outcome => $pid && st($g)->{state} ? 'ok' : 'program', app => st($g)->{app}, state => st($g)->{state}, pid => $pid, sid => $sid);
}
if ($verb eq 'look') {
  for (1 .. 4) {
    my $g = get(); out(outcome => 'gone') unless $g && ($g->{state} // '') eq 'live';
    my ($pid, $sid) = sess($g); my $s = st($g);
    my @open = map { my $e = $J->encode($_->{input} // {}); { id => $_->{id}, name => $_->{name}, length($e) > 8192 ? (big => \1) : (input => $_->{input}) } } @{waiting($q->{path})};
    my $scr = screen(); my $h = get();
    if (!$h || ($h->{status_ms} // 0) != ($g->{status_ms} // 0) || (st($h)->{msg} // '') ne ($s->{msg} // '') || (st($h)->{state} // '') ne ($s->{state} // '')) { nap(0.05); next }
    my @l = split /\n/, $scr; @l = @l[-60 .. -1] if @l > 60;
    out(outcome => 'ok', app => $s->{app}, state => $s->{state}, kind => $s->{kind}, msg => $s->{msg}, since => $g->{status_ms}, pid => $pid, sid => $sid, open => \@open, screen => join("\n", @l), block => block($scr));
  }
  out(outcome => 'changed', why => 'prompt');
}
if ($verb eq 'say') {
  my $until = now() + 285;
  for (1 .. 40) {
    my $g = get(); my $why = other($g) || asked(); out(outcome => 'changed', why => $why) if $why;
    my $s = st($g)->{state};
    out(outcome => 'held') if $s eq 'blocked';
    my @if = $s eq 'idle' || $s eq 'working' ? ('--if', $s) : ();
    my ($code, $o, $d) = watched(['hc', 'send', @if, $a, $q->{text}], sub {
      my $h = get(); my $x = other($h); return $x if $x;
      return $_[0] <= 0.5 ? '' : st($h)->{state} eq 'blocked' ? 'prompt' : asked();
    }, $until);
    if ($d) { nap(0.25); out(outcome => 'unknown', why => 'it was stopped as it went') if typed(); out(outcome => $d eq 'prompt' ? 'held' : 'changed', why => $d) }
    out(outcome => 'sent') if $code == 0;
    out(outcome => 'held') if $code == 9;
    out(outcome => 'unknown', why => 'hc send was ended in the middle') if $code == -2;
    out(outcome => 'failed', why => first($o)) unless $code == 10;
    nap(0.05);
  }
  out(outcome => 'failed', why => "its status kept changing: nothing was sent");
}
if ($verb eq 'press') {
  my $why = moved(); out(outcome => 'changed', why => $why) if $why;
  my ($code, $o) = run('hc', 'keys', $a, @{$q->{keys}});
  out(outcome => 'unsure', why => first($o)) if $code != 0;
  if (defined $q->{own}) {
    my ($n, $until, $open) = ($q->{keys}[0], now() + 1.5, 0);
    while (now() < $until) {
      my $b = block(screen());
      if ($b =~ /^\x{276f} ?\Q$n\E\. /m && $b =~ /enter to submit/i) { $open = 1; last }
      nap(0.04);
    }
    out(outcome => 'changed', why => 'field') unless $open;
    delete $q->{block};
    $why = moved(1); out(outcome => 'changed', why => $why) if $why;
    my ($was, $in) = (block(screen()), 0);
    my ($c, $e, $d) = watched(['hc', 'send', '--force', $a, $q->{own}], sub {
      my $t = shift; return '' if $in;
      if (block(screen()) ne $was) { $in = 1; return '' }
      return $t > 0.18 ? 'typing' : '';
    }, now() + 20);
    out(outcome => 'unsure', why => first($e)) if !$d && $c != 0;
    if ($d) { out(outcome => 'sent') if answered(0.6); out(outcome => 'changed', why => $d) }
  }
  out(outcome => answered($q->{confirm} // 6) ? 'sent' : 'unsure');
}
out(outcome => 'failed', why => "no such verb");`;

const AS_OWNER = ["-u", "HC_TERMINAL_ID", "-u", "HC_TERMINAL_SOCKET", "-u", "HC_SCOPE"];
async function guardCall(exec, verb, q, { machine = null } = {}) {
  const address = machine ? q.address.slice(machine.length + 1) : q.address;
  let r;
  try { r = await exec("env", [...AS_OWNER, "perl", "-e", GUARD, verb, JSON.stringify({ ...q, address })], { on: machine, timeout: verb === "say" ? 300000 : 20000 }); }
  catch (e) { return { outcome: "unknown", why: String(e?.message ?? e) }; }
  try {
    const d = JSON.parse(String(r?.stdout ?? "").trim().split("\n").pop());
    if (d && typeof d.outcome === "string") return d;
  } catch (_e) { }
  return { outcome: "unknown", why: String(r?.stderr ?? "").trim().split("\n")[0] || "no answer" };
}

const sidOf = (path) => String(path ?? "").match(/\/antigravity-cli\/brain\/([^/]+)\//)?.[1] ?? String(path ?? "").match(/\/([^/]+)\.jsonl$/)?.[1] ?? null;
function whoFrom(app, path, seen = null) {
  const sid = sidOf(path) ?? seen?.sid ?? null;
  if (sid) return { app: app ?? seen?.app, sid };
  return seen?.pid ? { app: app ?? seen.app, pid: seen.pid } : null;
}
const sameWho = (a, b) => Boolean(a && b && (a.app ?? null) === (b.app ?? null) && (a.sid || b.sid ? a.sid === b.sid : a.pid && a.pid === b.pid));
const changedWords = (why) => (why === "ask" ? "It asks something else now, or nothing: your answer wasn't sent" : why === "gone" ? "That session ended: nothing was sent"
  : why === "program" ? "Its agent isn't running there now: nothing was sent"
  : why === "session" ? "Another conversation is open there now: nothing was sent"
  : why === "draft" || why === "typing" ? "Someone is typing in that terminal: nothing was sent"
  : "It changed in the terminal: nothing was sent");

export { GUARD, changedWords, guardCall, sameWho, sidOf, whoFrom };
