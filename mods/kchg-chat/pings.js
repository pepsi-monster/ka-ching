// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { machines, agents, exec, shared, appHome } from 'herdr';
import * as fs from 'fs/promises';
import { livePings, sameAsk, PINGS } from './pingdata.js';
import { awayOf, onAway } from './away.js';

const livePingsNow = () => {
  const away = awayOf(machines()), live = new Set(agents().map((a) => a.address).filter((a) => !onAway(away, a)));
  return livePings(pings(), (a) => live.has(a));
};
const pingDir = () => `${appHome()}/data/kchg-chat/pings`;
const askFile = (address) => `${pingDir()}/${String(address).replace(/\//g, "_")}.json`;

const pings = () => shared(PINGS) ?? {};

async function askStands(address, at) {
  const now = await fs.readFile(askFile(address), "utf8").then((t) => JSON.parse(t)).catch(() => null);
  return at != null && sameAsk(now, at);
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

export { PINGS, askFile, askStands, clearPing, livePingsNow, pingDir, pings };
