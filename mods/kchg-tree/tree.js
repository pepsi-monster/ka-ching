// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { shared } from 'herdr';
import { sessionStatusesOf, subAgentStatusesOf } from './status.js';
export { agentKids, isAgent } from './status.js';

function sessionStatuses({ spaces, panes, terminals }) {
  const modWords = new Map();
  for (const p of panes) {
    const w = p.mod ? shared(`${p.mod}.status`)?.[p.tab] : null;
    if (w) modWords.set(p.tab, [...(modWords.get(p.tab) ?? []), w]);
  }
  return sessionStatusesOf({ spaces, panes, terminals, chatSeen: {}, pings: {}, modWords });
}

function subAgentStatuses({ panes, terminals }) {
  return subAgentStatusesOf({ panes, terminals, pings: {} });
}

export { sessionStatuses, subAgentStatuses };
