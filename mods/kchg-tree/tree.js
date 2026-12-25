// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { shared, machines } from 'herdr';
import { PINGS } from './pingdata.js';
import { awayOf } from './away.js';
import { sessionStatusesOf, subAgentStatusesOf } from './status.js';
export { agentKids, isAgent } from './status.js';

function sessionStatuses({ spaces, panes, terminals, machines: ms = machines() }) {
  const modWords = new Map();
  for (const p of panes) {
    const w = p.mod ? shared(`${p.mod}.status`)?.[p.tab] : null;
    if (w) modWords.set(p.tab, [...(modWords.get(p.tab) ?? []), w]);
  }
  return sessionStatusesOf({ spaces, panes, terminals, chatSeen: shared("kchg-chat.seen") ?? {} , pings: shared(PINGS) ?? {} , modWords, away: awayOf(ms) });
}

function subAgentStatuses({ panes, terminals, machines: ms = machines() }) {
  return subAgentStatusesOf({ panes, terminals, pings: shared(PINGS) ?? {} , away: awayOf(ms) });
}

export { sessionStatuses, subAgentStatuses };
