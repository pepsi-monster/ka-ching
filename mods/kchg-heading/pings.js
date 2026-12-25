// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { watchFolder, terminals, setShared, appHome, exec, shared, agents, spaces, notify } from 'herdr';
import * as fs from 'fs/promises';
import { staleOnes, PINGS, parsePings, newPings, askName } from './pingdata.js';

const pingDir = () => `${appHome()}/data/kchg-chat/pings`;
const askFile = (address) => `${pingDir()}/${String(address).replace(/\//g, "_")}.json`;

const pings = () => shared(PINGS) ?? {};

async function readPings() {
  const names = await fs.readdir(pingDir()).catch(() => []);
  const files = [];
  for (const name of names) {
    if (!name.endsWith(".json")) continue;
    const text = await fs.readFile(`${pingDir()}/${name}`, "utf8").catch(() => null);
    if (text != null) files.push({ name, text });
  }
  return parsePings(files);
}

const CLEAR = String.raw`use strict; use JSON::PP; my ($f, $at) = @ARGV;
sub its { open(my $h, '<', $_[0]) or return 0; local $/; my $d = eval { JSON::PP->new->utf8->decode(<$h> // '') }; return ref $d eq 'HASH' && ($d->{at} // 0) == $at }
exit 0 unless its($f);
my $aside = "$f.gone-$$"; rename($f, $aside) or exit 0;
link($aside, $f) unless its($aside);
unlink $aside;`;
async function clearPing(address, at) {
  if (Number.isFinite(at)) await exec("perl", ["-e", CLEAR, askFile(address), String(at)], { timeout: 10000 });
}

function keepPings(cx) {
  cx.spawn(async (cx) => {
    await fs.mkdir(pingDir(), { recursive: true }).catch(() => {});
    let first = true;
    for (;;) {
      const next = watchFolder(pingDir());
      let now = await readPings().catch(() => null);
      if (now) for (const a of staleOnes(now, terminals())) { await clearPing(a, now[a].at).catch(() => {}); delete now[a]; }
      if (now) {
        const was = pings();
        if (JSON.stringify(was) !== JSON.stringify(now)) setShared(PINGS, now);
        if (!first) for (const p of newPings(was, now)) notice(p);
        first = false;
      }
      const late = new Promise((done) => cx.timer.after(60000, () => done("late")));
      if (await Promise.race([next.catch(() => new Promise((done) => cx.timer.after(5000, done))), late]) === "late") { try { next.cancel?.(); } catch (_e) { } }
    }
  });
}

function notice(p) {
  const ag = agents().find((a) => a.address === p.address);
  const tab = spaces().flatMap((s) => s.tabs ?? []).find((c) => c.id === ag?.tab);
  notify({ title: `${askName(ag, tab, p.address)} needs you`, body: p.text, level: "error",
    action: { name: `kchg-heading.chat:${p.address}`, args: { terminal: p.address } } });
}

export { PINGS, askFile, clearPing, keepPings, pingDir, pings, readPings };
