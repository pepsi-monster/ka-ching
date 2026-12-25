// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { spaces, panes, terminals, exec } from 'herdr';
import { CLAUDES } from './ours.js';

const DAYS = 14;
const AGENTS = ["claude-code", "codex", "antigravity", "pi"];

const SCAN = String.raw`use strict; use warnings; use JSON::PP; use POSIX (); use Time::Local qw(timegm);
my ($days, @who) = @ARGV;
my $J = JSON::PP->new->utf8->canonical;
my $since = time - $days * 86400;
my $from = POSIX::strftime("%Y-%m-%dT%H:%M:%S", gmtime $since);
print $J->encode({ host => (POSIX::uname())[1] }), "\n";
my %pid;
while (my @few = splice @who, 0, 8) {
  my @asks;
  for my $t (@few) { if (open(my $h, "-|", "hc", "get", $t, "--json")) { push @asks, [$t, $h] } }
  for (@asks) {
    my ($t, $h) = @$_;
    my $d = do { local $/; eval { $J->decode(scalar(<$h>) // "") } };
    close $h;
    my $p = ref $d eq "HASH" && ref $d->{foreground} eq "HASH" ? $d->{foreground}{pid} : undef;
    $pid{$t} = $p if defined $p && $p =~ /^\d+$/;
  }
}
for my $t (sort keys %pid) {
  my ($dir, $sid);
  for my $d (qw(${CLAUDES.join(" ")})) {
    open(my $s, "<", "$ENV{HOME}/$d/sessions/$pid{$t}.json") or next;
    my $j = do { local $/; eval { $J->decode(scalar(<$s>) // "") } };
    next unless ref $j eq "HASH" && ($j->{sessionId} // "") =~ /^[\w-]+$/;
    ($dir, $sid) = ("$ENV{HOME}/$d/projects", $j->{sessionId});
    last;
  }
  next unless $sid;
  opendir(my $all, $dir) or next;
  my @files = grep { -f } map { "$dir/$_/$sid.jsonl" } grep { !/^\./ } readdir $all;
  my ($turns, $out, $last, $id, $was) = (0, 0, 0, "", 0);
  my (%models, @msgs);
  for my $f (@files) {
    my $at = (stat $f)[9];
    next if $at < $since;
    $last = $at * 1000 if $at * 1000 > $last;
    open(my $h, "<", $f) or next;
    while (my $l = <$h>) {
      my $mine = index($l, '"type":"user"') >= 0;
      next unless $mine || index($l, '"type":"assistant"') >= 0;
      my ($ts) = $l =~ /"timestamp":"(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)/;
      next unless $ts && $ts ge $from;
      if ($mine) {
        next if index($l, '"isMeta":true') >= 0 || index($l, '"type":"tool_result"') >= 0;
        if ($l =~ /"(?:content|text)":"\s*<hc from=\\"([^"\\]+)/) {
          my $s = $1;
          my ($y, $mo, $d, $hh, $mi, $ss) = split /[-T:]/, $ts;
          my $ms = eval { timegm($ss, $mi, $hh, $d, $mo - 1, $y) * 1000 } or next;
          push @msgs, [$s, $ms];
        }
        $turns++;
        next;
      }
      my ($n) = $l =~ /"usage":\{.*?"output_tokens":(\d+)/;
      my ($m) = $l =~ /"id":"(msg_[^"]+)"/;
      my ($model) = $l =~ /"model":"([^"]+)"/;
      $n //= 0;
      if (defined $m && $m eq $id) { $out += $n - $was }
      else { $out += $n; $models{$model}++ if defined $model && $model ne "<synthetic>" }
      ($id, $was) = ($m // "", $n);
    }
  }
  print $J->encode({ at => $t, turns => $turns, out => $out, models => \%models, last => $last, msgs => \@msgs }), "\n";
}`;

const machineOf = (address) => (address.includes("/") ? address.slice(0, address.lastIndexOf("/")) : "");
const bare = (address) => address.slice(address.lastIndexOf("/") + 1);
const plain = (host) => String(host ?? "").toLowerCase().replace(/\.(local|lan)$/, "");
const alike = (a, b) => !/^[\d.:]+$/.test(a + b) && !(a.includes(".") && b.includes(".")) && a.split(".")[0] === b.split(".")[0];
function macOf(names, host) {
  const h = plain(host), of = (same) => [...new Set(names.filter(([n]) => n && same(plain(n))).map(([, m]) => m))];
  const whole = of((n) => n === h), found = whole.length ? whole : of((n) => alike(n, h));
  return found.length === 1 ? found[0] : null;
}
const rowsOf = (text) => text.split("\n").map((l) => { try { return JSON.parse(l); } catch (_) { return null; } }).filter((x) => x && typeof x === "object");

function nodesOf(terms, paneList, spaceList) {
  const tabAt = new Map(paneList.filter((p) => p.terminal).map((p) => [p.terminal, p.tab]));
  const where = new Map(spaceList.flatMap((s) => (s.tabs ?? []).map((c) => [c.id, { space: s, tab: c }])));
  const by = new Map(terms.map((x) => [x.address, x]));
  const placeOf = (x) => { for (let k = x, n = 0; k && n < 9; k = by.get(k.parent), n++) { const at = where.get(tabAt.get(k.address)); if (at) return { ...at, own: k === x }; } return null; };
  return terms.filter((x) => (x.state ?? "live") === "live" && AGENTS.includes(x.report?.app ?? x.agent)).map((x) => {
    const at = placeOf(x);
    return { id: x.address, address: x.address, agent: x.report?.app ?? x.agent, parent: x.parent ?? null, cwd: x.cwd ?? null, msg: x.report?.msg ?? null,
      space: at?.space.name ?? "Not in a space", tab: at?.own ? at.tab.name ?? "" : "", title: x.title || x.name || x.address,
      herdr_space: at?.own ? at.space.id : null, herdr_tab: at?.own ? at.tab.id : null };
  });
}

function joined(nodes, scans) {
  const read = scans.map(({ machine, text }) => ({ machine, rows: rowsOf(text) }));
  const names = [...nodes.map((n) => machineOf(n.address)).filter(Boolean).map((m) => [m, m]), ...read.flatMap(({ machine, rows }) => rows.filter((x) => typeof x.host === "string").map((x) => [x.host, machine]))];
  const at = (machine, terminal) => (machine ? `${machine}/${terminal}` : terminal);
  const by = new Map(nodes.map((n) => [n.address, n])), edges = new Map();
  for (const { machine, rows } of read) for (const row of rows.filter((x) => typeof x.at === "string" && Array.isArray(x.msgs))) {
    const n = by.get(at(machine, row.at));
    if (!n) continue;
    Object.assign(n, { turns: row.turns, out: row.out, models: row.models, last_active: row.last });
    for (const [sender, ms] of row.msgs.filter((x) => typeof x?.[0] === "string" && Number.isFinite(x[1]))) {
      const s = sender.trim().split(/\s/)[0], host = machineOf(s), mac = host ? macOf(names, host) : machine;
      if (mac === null) continue;
      const from = at(mac, bare(s));
      if (!by.has(from) || from === n.address) continue;
      const k = `${from} ${n.address}`, e = edges.get(k) ?? { from, to: n.address, count: 0, last: 0 };
      e.count++;
      e.last = Math.max(e.last, ms);
      edges.set(k, e);
    }
  }
  return { nodes, edges: [...edges.values()] };
}

const links = async () => [];

async function collect() {
  const nodes = nodesOf(terminals(), panes(), spaces()), macs = [...new Set(nodes.map((n) => machineOf(n.address)))];
  const scans = await Promise.all(macs.map(async (machine) => {
    const mine = nodes.filter((n) => machineOf(n.address) === machine).map((n) => bare(n.address));
    const r = await exec("perl", ["-e", SCAN, String(DAYS), ...mine], { on: machine || null, timeout: 60000 }).catch(() => null);
    return { machine, text: r?.code === 0 ? r.stdout : "" };
  }));
  return { generated: Date.now(), ...joined(nodes, scans) };
}

export { SCAN, collect, joined, links, macOf, nodesOf };
