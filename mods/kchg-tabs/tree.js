// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "tabs" (Apache License 2.0), changed.
import { shared, machines } from 'herdr';
import { PINGS } from './pingdata.js';
import { awayOf } from './away.js';
import { sessionStatusesOf } from './status.js';

function sessionStatuses({ spaces, panes, terminals, machines: ms = machines() }) {
  const modWords = new Map();
  for (const p of panes) {
    const w = p.mod ? shared(`${p.mod}.status`)?.[p.tab] : null;
    if (w) modWords.set(p.tab, [...(modWords.get(p.tab) ?? []), w]);
  }
  return sessionStatusesOf({ spaces, panes, terminals, chatSeen: shared("kchg-chat.seen") ?? {} , pings: shared(PINGS) ?? {} , modWords, away: awayOf(ms) });
}

export { sessionStatuses };
