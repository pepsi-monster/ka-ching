// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { appHome, exec, terminals } from 'herdr';
import { CLAUDES } from './ours.js';

const MAP_FIRST = 45_000, MAP_EVERY = 3 * 60_000, MAP_LOOK = 5000, MAP_FAILS = 3;

const SCRIPT = String.raw`use strict; use JSON::PP; use POSIX (); use Time::HiRes (); use Fcntl qw(:flock);
my ($verb, $in) = @ARGV;
my $J = JSON::PP->new->utf8->canonical;
my $q = $J->decode($in);
$ENV{PATH} = join ':', $ENV{PATH} || '/usr/bin:/bin:/usr/sbin:/sbin', "$ENV{HOME}/.local/bin", '/opt/homebrew/bin', '/usr/local/bin';
delete @ENV{qw(HC_TERMINAL_ID HC_TERMINAL_SOCKET HC_SCOPE)};
my %NAME = ('claude-code' => 'Claude Code', 'antigravity' => 'Antigravity', 'codex' => 'Codex');
sub out { my %r = @_; print $J->encode(\%r), "\n"; exit 0 }
sub order { return length($a) <=> length($b) || $a cmp $b }
sub nap { Time::HiRes::sleep($_[0]) }
sub parsed { my $t = shift; utf8::encode($t); my $d = eval { $J->decode($t) }; return ref $d eq 'HASH' ? $d : undef }
sub file { open(my $h, '<', $_[0]) or return undef; local $/; my $t = <$h>; utf8::decode($t); return $t }
sub start { my @c = @_; utf8::encode($_) for @c; my $pid = open(my $p, '-|'); return undef unless defined $pid; if (!$pid) { open(STDERR, '>', '/dev/null'); exec(@c) or POSIX::_exit(127) } return $p }
sub done { my $p = shift or return ''; local $/; my $o = <$p> // ''; close $p; utf8::decode($o); return $o }
sub run { return done(start(@_)) }

sub look {
  my $l = parsed(run('hc', 'ls', '--json')); return undef unless $l && ref $l->{terminals} eq 'ARRAY';
  my %t = map { $_->{address} => { where => $_->{where} } } grep { ref $_ eq 'HASH' && ($_->{address} // '') =~ /^\w+$/ && ($_->{state} // '') eq 'live' } @{$l->{terminals}};
  my @ats = sort keys %t; my %pid;
  while (my @few = splice @ats, 0, 8) { my @p = map { [$_, start('hc', 'get', $_, '--json')] } @few; $pid{$_} = 1 for map { said($t{$_->[0]}, parsed(done($_->[1]))) } @p }
  return (\%t, \%pid);
}
sub said {
  my ($x, $g) = @_; delete @$x{qw(get app argv cwd first front)};
  if (!$g || $g->{error}) { $x->{gone} = 1 if $g && ref $g->{error} eq 'HASH' && ($g->{error}{kind} // '') eq 'not_found'; return () }
  my $f = ref $g->{foreground} eq 'HASH' ? $g->{foreground} : {}; $x->{get} = $g;
  $x->{app} = $g->{status}{app} if ref $g->{status} eq 'HASH' && $g->{status}{app};
  $x->{argv} = ref $f->{argv} eq 'ARRAY' ? [map { $_ // '' } @{$f->{argv}}] : []; $x->{cwd} = $f->{cwd};
  $x->{first} = num($g->{pid}); $x->{front} = num($f->{pid}); return grep { $_ } $x->{first}, $x->{front};
}
sub num { return ($_[0] // '') =~ /^([1-9][0-9]*)$/ ? $1 : 0 }
sub born {
  my @p = sort { $a <=> $b } keys %{$_[0]}; return {} unless @p; local $ENV{TZ} = 'UTC0'; local $ENV{LC_ALL} = 'C'; my %born;
  for (split /\n/, run('ps', '-o', 'pid=,lstart=', '-p', join(',', @p))) { $born{$1} = "$1 $2" if /^\s*(\d+)\s+(.*\S)/ }
  return \%born;
}
sub conversation {
  my $x = shift; my $pid = $x->{front};
  if ($x->{app} eq 'claude-code') {
    for my $d (qw(${CLAUDES.join(" ")})) { my $j = parsed(file("$ENV{HOME}/$d/sessions/$pid.json") // next) or next; return (good($j->{sessionId}), $j->{cwd} // $x->{cwd}) if $j->{sessionId} }
  }
  if ($x->{app} eq 'antigravity') {
    if (run('ps', '-o', 'comm=', '-p', $pid) !~ m{(?:^|/)agy\s*$}) { $pid = num((split /\n/, run('pgrep', '-P', $pid, '-x', 'agy'))[0]) or return (undef, $x->{cwd}) }
    return (good(run('lsof', '-p', $pid, '-Fn') =~ m{^n.*/antigravity-cli/presence/([^/\n]+)\.lock$}m ? $1 : undef), $x->{cwd});
  }
  return (undef, $x->{cwd});
}
sub good { my $i = shift; return defined $i && !ref $i && $i =~ /\A[0-9A-Za-z][0-9A-Za-z_-]{7,79}\z/ ? $i : undef }
sub core { my $s = parsed(run('hc', 'server', 'status', '--json')); return $s && ref $s->{core} eq 'HASH' ? $s->{core}{id} : undef }
sub list { my $m = parsed(file($q->{map}) // return undef); return $m && ref $m->{terminals} eq 'HASH' ? $m : undef }
sub shell {
  my $x = shift; return '' if $x->{app} || !$x->{front} || $x->{front} != $x->{first};
  my ($p, @o) = @{$x->{argv}}; $p = base($p);
  return '' if grep { !/^-/ || /^-[^-]*c/ } @o; return $p =~ /^(?:zsh|bash|fish|sh)$/ ? $p : '';
}
sub base { my $p = shift // ''; $p =~ s{.*/}{}; $p =~ s/^-//; return $p }

if ($verb eq 'map') {
  my ($t, $pid) = look(); out(error => 'hc gave no list') unless $t;
  my $core = core() // out(error => "hc didn't say which core it is");
  my $m = list(); my $was = $m && ($m->{core} // '') eq $core ? $m->{terminals} : {}; my %next;
  for (values %$was) { $pid->{$1} = 1 if ref $_ eq 'HASH' && ($_->{pid} // '') =~ /^(\d+) / }
  my $born = born($pid);
  for my $at (keys %$t) {
    my $x = $t->{$at}; my $old = ref $was->{$at} eq 'HASH' ? $was->{$at} : undef;
    my $root = $born->{$x->{first} // 0};
    if (!$x->{get} || !$root || !$born->{$x->{front}}) { $next{$at} = $old if $old; next }
    if ($x->{app}) {
      my ($id, $cwd) = conversation($x);
      if (!$id && $old && $old->{id} && $old->{app} eq $x->{app} && $old->{root} eq $root) { $next{$at} = $old; next }
      $next{$at} = { app => $x->{app}, id => $id, cwd => $cwd, where => $x->{where}, seen => time, root => $root, pid => $born->{$x->{front}} };
      next;
    }
    next unless $old;
    my ($p) = ($old->{pid} // '') =~ /^(\d+)/;
    my $lives = $p && ($born->{$p} // '') eq $old->{pid};
    $next{$at} = $old if $lives || ($old->{root} ne $root && time - ($old->{seen} // 0) < 14 * 86400);
  }
  umask 077; my ($dir) = $q->{map} =~ m{^(.*)/}; my $up = $dir =~ s{/[^/]+$}{}r; mkdir $up; mkdir $dir;
  my $new = "$q->{map}.$$"; open(my $h, '>', $new) or out(error => "$!: $new");
  print $h $J->encode({ core => $core, written => time, terminals => \%next }); close $h && rename($new, $q->{map}) or out(error => "$!: $new");
  out(kept => scalar keys %next);
}

sub last_of { my $f = shift; open(my $h, '<', $f) or return ''; binmode $h; my $n = -s $h; seek($h, $n > 400000 ? $n - 400000 : 0, 0); local $/; my $t = <$h> // ''; return $t }
sub slug { my $s = shift; $s =~ s/([^A-Za-z0-9])/ord($1) > 0xffff ? '--' : '-'/ge; return $s }
sub quoted { my $s = shift; return $s if $s =~ m{\A[A-Za-z0-9_/.,:+@%=-]+\z}; $s =~ s/'/'\\''/g; return "'$s'" }
sub isdir { my $d = shift; utf8::encode($d); return -d $d }
sub line_for {
  my ($e, $sh) = @_; my $folder = $e->{cwd}; my $tail = $e->{app} eq 'antigravity' ? "agy --conversation $e->{id}" : "claude --resume $e->{id}";
  if ($e->{app} eq 'claude-code') {
    my @f;
    for my $d (map { "$ENV{HOME}/$_/projects" } qw(${CLAUDES.join(" ")})) { opendir(my $all, $d) or next; push @f, grep { -f } map { "$d/$_/$e->{id}.jsonl" } grep { !/^\./ } readdir $all }
    return (undef, "its conversation's file is gone") unless @f;
    my ($f) = sort { (stat $b)[9] <=> (stat $a)[9] } @f; my ($model, @in);
    for my $l (split /\n/, last_of($f)) {
      next if index($l, '"isSidechain":true') >= 0;
      push @in, $1 if $l =~ /"cwd":("(?:[^"\\]|\\.)*")/;
      $model = $1 if index($l, '"type":"assistant"') >= 0 && $l =~ /"model":"(claude-[A-Za-z0-9._-]+(?:\[\w+\])?)"/;
    }
    my %filed = map { m{([^/]+)/[^/]+\z} ? ($1 => 1) : () } @f;
    if (!defined $folder || !$filed{slug($folder)}) { for (reverse @in) { my $c = eval { $J->decode("[$_]")->[0] } // next; if ($filed{slug($c)} && isdir($c)) { $folder = $c; last } } }
    $tail .= ' --model ' . quoted($model) if $model;
  }
  return (undef, 'its folder is gone') unless defined $folder && $folder =~ m{\A/} && isdir($folder);
  return (undef, "its folder's name can't be typed safely") if $folder =~ /[\x00-\x1f\x7f-\x9f\x{200b}-\x{200f}\x{2028}-\x{202e}\x{2060}-\x{2069}\x{feff}\x{fffd}]/ || ($sh eq 'fish' && $folder =~ /\\/);
  return ('cd ' . quoted($folder) . " && $tail", undef);
}
sub judge {
  my ($at, $e, $t, $born, $open) = @_; my $x = $t->{$at}; my $name = $NAME{$e->{app}} // $e->{app};
  return (undef, 'its tab is closed') unless $x;
  return () if $x->{app};
  return (undef, "hc doesn't say what is there") unless $x->{get} && $born->{$x->{first}};
  return (undef, 'a program runs there') unless $x->{front};
  my $sh = shell($x) or return (undef, 'something runs there: ' . (base($x->{argv}[0]) || '?'));
  return (undef, 'it ended by itself or was closed, nothing went down') if $born->{$x->{first}} eq ($e->{root} // '');
  return (undef, "$name can't be resumed by its id") unless $e->{app} eq 'claude-code' || $e->{app} eq 'antigravity';
  return (undef, "which conversation it had isn't known") unless good($e->{id});
  return (undef, "its conversation is open in $open->{$e->{id}}") if $open->{$e->{id}};
  return line_for($e, $sh);
}
sub words_there {
  my $r = parsed(run('hc', 'read', $_[0], '--json')); return undef if !$r || !defined $r->{text} || ref $r->{text} || (exists $r->{complete} && !$r->{complete});
  my @l = grep { /\S/ } split /\n/, $r->{text}; my $l = $l[-1] // return 0; $l =~ s/\s{3,}\S.*$//;
  return $l =~ /[%\$#>\x{276f}\x{00bb}\x{203a}\x{03bb}]\s+\S[^%\$#>\x{276f}\x{00bb}\x{203a}\x{03bb}]*$/ || $l =~ /[%\$#>\x{276f}]\s+\S.*[^%\$#>\x{276f}\s]\s*$/ ? 1 : 0;
}
sub unsure { my ($x, $born) = @_; return !$x->{get} || ($x->{app} && !$born->{$x->{front}}) }
sub plan {
  my $only = shift;
  my $m = list() or return 'No list yet: it is written every few minutes while this layout is open'; my ($t, $pid) = look();
  my $core = core(); return "hc didn't answer, so nothing can be checked" unless $t && defined $core;
  return 'The list is of another Herdr, not of this one' unless $core eq ($m->{core} // '');
  my $born = born($pid); my (%open, %twin, @back, @left);
  my @again = grep { unsure($t->{$_}, $born) || !$t->{$_}{front} } sort keys %$t; nap(0.3) if @again;
  for my $at (@again) { my %p = map { $_ => 1 } said($t->{$at}, parsed(run('hc', 'get', $at, '--json'))); $born = { %$born, %{born(\%p)} }; delete $t->{$at} if $t->{$at}{gone} }
  for my $at (sort keys %$t) {
    my $x = $t->{$at}; return "hc doesn't answer for " . ($x->{where} // $at) . ', where one of them could be open. Ask again, or close that tab' if unsure($x, $born);
    my ($id) = $x->{app} ? conversation($x) : ();
    $open{$_} //= $x->{where} // $at for $id ? $id : grep { good($_) } map { split /=/ } @{$x->{argv}};
  }
  for my $at (sort order keys %{$m->{terminals}}) {
    my $e = $m->{terminals}{$at}; next unless ref $e eq 'HASH' && $e->{app} && $at =~ /^\w+$/;
    my ($line, $why) = judge($at, $e, $t, $born, \%open); next unless defined $line || defined $why;
    my %r = (address => $at, where => ($t->{$at} && $t->{$at}{where}) // $e->{where} // $at);
    ($line, $why) = (undef, "the same conversation as $twin{$e->{id}}") if defined $line && $twin{$e->{id}};
    if (defined $line && ($only // $at) eq $at) { my $words = words_there($at); ($line, $why) = (undef, defined $words ? 'words stand at its prompt' : "its screen can't be read") if $words || !defined $words }
    if (defined $line) { $twin{$e->{id}} = $r{where}; push @back, { %r, name => $NAME{$e->{app}}, app => $e->{app}, line => $line } } else { push @left, { %r, why => $why } }
  }
  return (undef, \@back, \@left);
}
if ($verb eq 'plan') { my ($wrong, $back, $left) = plan(); out(restore => $back // [], left => $left // [], $wrong ? (error => $wrong) : ()) }

sub typed {
  my ($at, $line) = @_; my @c = ('hc', 'send', $at, $line); utf8::encode($_) for @c;
  pipe(my $r, my $w) or return (0, 'no pipe'); my $pid = fork(); return (0, 'no fork') unless defined $pid;
  if (!$pid) { close $r; open(STDOUT, '>&', $w); open(STDERR, '>&', $w); exec(@c) or POSIX::_exit(127) }
  close $w; my $until = Time::HiRes::time() + ($q->{hold} // 2.5);
  while (waitpid($pid, POSIX::WNOHANG()) != $pid) { if (Time::HiRes::time() > $until) { kill 'KILL', $pid; waitpid($pid, 0); return (0, 'somebody is typing there') } nap(0.02) }
  return (1) if $? == 0;
  local $/; my $o = <$r> // ''; utf8::decode($o); return (0, $o =~ /"message":"((?:[^"\\]|\\.)*)"/ ? $1 : (split /\n/, $o)[0] || 'hc said no');
}
sub up { my ($at, $app) = @_; my $g = parsed(run('hc', 'get', $at, '--json')); return $g && ref $g->{status} eq 'HASH' && ($g->{status}{app} // '') eq $app }

if ($verb eq 'run') {
  umask 077; my $lock; open($lock, '>', "$q->{map}.lock") && flock($lock, LOCK_EX | LOCK_NB) or out(error => 'It is already putting them back', sent => [], quiet => [], failed => []);
  my (@typed, @failed); my $n = 0;
  for my $at (sort order keys %{$q->{lines}}) {
    nap($q->{gap} // 3) if $n++;
    my ($wrong, $back, $left) = plan($at);
    my ($it) = grep { $_->{address} eq $at } @{$back // []}; my ($not) = grep { $_->{address} eq $at } @{$left // []};
    my $why = $wrong // ($it ? $it->{line} eq $q->{lines}{$at} ? '' : 'it changed since the list was shown' : $not ? $not->{why} : 'it runs already');
    if (!$why) {
      my $g = parsed(run('hc', 'get', $at, '--json')) // {}; my $f = ref $g->{foreground} eq 'HASH' ? $g->{foreground} : {};
      $why = 'something started there' unless shell({ app => ref $g->{status} eq 'HASH' ? $g->{status}{app} : undef, front => num($f->{pid}), first => num($g->{pid}), argv => ref $f->{argv} eq 'ARRAY' ? $f->{argv} : [] });
    }
    my $went; ($went, $why) = typed($at, $it->{line}) unless $why;
    if ($went) { push @typed, $it } else { push @failed, { address => $at, where => ($it // $not // {})->{where} // $at, why => $why } }
  }
  my %up; my $until = Time::HiRes::time() + ($q->{wait} // 20);
  while (@typed) { $up{$_->{address}} ||= up($_->{address}, $_->{app}) for @typed; last if Time::HiRes::time() > $until || !grep { !$up{$_->{address}} } @typed; nap(0.3) }
  out(sent => [grep { $up{$_->{address}} } @typed], quiet => [grep { !$up{$_->{address}} } @typed], failed => \@failed);
}
out(error => 'no such verb');`;

async function restoreCall(exec, verb, q) {
  try {
    const r = await exec("perl", ["-e", SCRIPT, verb, JSON.stringify(q)], { timeout: verb === "run" ? 600000 : 60000 });
    try { return JSON.parse(String(r?.stdout ?? "").trim()); } catch (_) { return { error: String(r?.stderr ?? "").trim().split("\n")[0] || "no answer" }; }
  } catch (e) { return { error: String(e?.message ?? e) }; }
}
const ask = (verb, more = {}) => restoreCall(exec, verb, { map: `${appHome()}/data/kchg-heading/sessions.json`, ...more });

function keepResumeMap(cx, { notify }) {
  let busy = false, failed = 0, told = false, wrote = null;
  const who = () => terminals().filter((x) => !x.address.includes("/")).map((x) => `${x.address} ${x.report?.app ?? ""}`).sort().join("\n");
  const write = async (regular) => {
    if (busy) return;
    busy = true;
    const now = who(), r = await ask("map");
    busy = false;
    if (!r.error) { failed = 0; wrote = now; return; }
    if (regular && ++failed >= MAP_FAILS && !told) { told = true; notify({ title: "The list of sessions isn't being kept", body: r.error.slice(0, 200), level: "error" }); }
  };
  cx.timer.after(MAP_FIRST, () => { write(true); });
  cx.timer.every(MAP_EVERY, () => { write(true); });
  cx.timer.every(MAP_LOOK, () => { if (wrote !== null && who() !== wrote) write(false); });
}

const many = (n) => `${n} session${n === 1 ? "" : "s"}`;
const cant = (why) => ({ title: "Can't restore sessions", body: String(why).slice(0, 200), level: "error" });

function restoreAsk(plan) {
  if (plan?.error) return { toast: cant(plan.error) };
  const back = plan?.restore ?? [], left = plan?.left ?? [];
  if (!back.length && !left.length) return { toast: { title: "Nothing to restore", body: "Every session on the list is running." } };
  const alone = left.map((x) => ({ title: x.where, why: x.why[0].toUpperCase() + x.why.slice(1) })), lines = back.map((x) => ({ title: `${x.where} · ${x.name}`, line: x.line }));
  const rows = [...(left.length ? [{ head: `Left alone (${left.length})` }, ...alone] : []), ...(left.length && back.length ? [{ head: `To bring back (${back.length})` }] : []), ...lines];
  if (!back.length) return { title: "Nothing to restore", rows, none: true };
  return { title: `Restore ${many(back.length)}?`, rows,
    detail: "Each line is typed into that tab's shell, one every 3 seconds, and only if nothing else runs there by then. The agents start in their default permission mode." };
}

function restoreSaid(r) {
  const sent = r?.sent ?? [], quiet = r?.quiet ?? [], failed = r?.failed ?? [];
  if (r?.error) return cant(r.error);
  const back = `${many(sent.length)} ${sent.length === 1 ? "is" : "are"} back`, not = quiet.length + failed.length;
  return not ? { title: `${back}, ${not} ${not === 1 ? "isn't" : "aren't"}`, body: "The same command in \u2318P says why", level: "error" } : { title: back, body: "In the default permission mode." };
}

let shown = null;

async function askRestore({ notify, open }) {
  shown = null;
  const plan = await ask("plan"), card = restoreAsk(plan);
  if (card.toast) return notify(card.toast);
  if (!card.none) shown = Object.fromEntries(plan.restore.map((x) => [x.address, x.line]));
  open({ actions: "confirm", ...card, ...(card.none ? {} : { yes: "Restore", command: { name: "kchg-heading.restore-run" } }) });
}

async function runRestore({ notify }) {
  const lines = shown;
  shown = null;
  if (!lines) return notify(cant("Look at what would come back first: Cmd-P, Restore sessions after a reboot"));
  notify(restoreSaid(await ask("run", { lines })));
}

export { MAP_EVERY, MAP_FAILS, MAP_FIRST, MAP_LOOK, SCRIPT, ask, askRestore, keepResumeMap, restoreAsk, restoreCall, restoreSaid, runRestore };
