// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "tabs" (Apache License 2.0), changed.
import { terminals, spaces, agents, shared, panes } from 'herdr';

const clean = (s) => (s ?? "").replace(/^[^\p{L}\p{N}]+/u, "").trim();
const MARK = { pi: /^π - /u, opencode: /^OC \| / };
const OWN = {
  pi: (s, folder) => { s = s.replace(MARK.pi, ""); return folder && s.endsWith(` - ${folder}`) ? s.slice(0, -folder.length - 3) : s; },
  opencode: (s) => s.replace(MARK.opencode, ""),
};

const programOf = (x) => x.mod ? shared(`${x.mod}.program`) ?? null : x.program;

let lastShell = null;
const SHELLS = /^(zsh|bash|fish|sh|nu|pwsh|tcsh|ksh|dash|elvish|xonsh)$/;
function shellName(x, k, all) {
  if (!/^shell$/i.test(x.program?.name ?? "")) return x.program?.name;
  if (SHELLS.test(k?.agent ?? "")) return k.agent;
  if (SHELLS.test(k?.program?.name ?? "")) return k.program.name;
  const seen = [...panes().filter((p) => p.program?.shell && SHELLS.test(p.program.name ?? "")).map((p) => p.program.name),
    ...all.map((t) => (SHELLS.test(t.agent ?? "") ? t.agent : SHELLS.test(t.program?.name ?? "") ? t.program.name : null)).filter(Boolean)];
  const named = seen.sort((a, b) => seen.filter((v) => v === b).length - seen.filter((v) => v === a).length)[0]
    ?? String(k?.argv?.[0] ?? "").split("/").pop().replace(/^-/, "");
  if (SHELLS.test(named ?? "")) lastShell = named;
  return SHELLS.test(named ?? "") ? named : lastShell ?? x.program?.name;
}

function namer(given = null) {
  const term = new Map((given?.terminals ?? terminals()).map((k) => [k.address, k]));
  const tabs = new Map((given?.spaces ?? spaces()).flatMap((s) => s.tabs.map((c) => [c.id, { ...c, space: s.name }])));
  const sub = (address) => term.get(term.get(address)?.parent)?.state === "live";
  const leads = new Map();
  for (const a of given?.agents ?? agents()) if (!sub(a.address)) leads.set(a.tab, (leads.get(a.tab) ?? 0) + 1);
  return (x) => {
    if (x.mod) return shared(`${x.mod}.titles`)?.[x.tab] || x.title;
    const address = x.address ?? x.terminal;
    const tab = tabs.get(x.tab);
    const folder = (term.get(address)?.cwd ?? x.cwd ?? "").split(/[\\/]/).pop();
    const own = OWN[x.program?.key];
    const left = !x.program?.agent && Object.values(MARK).some((m) => m.test(clean(x.title)));
    const live = left ? "" : own ? own(clean(x.title), folder) : clean(x.title);
    const telling = live && live !== x.program?.name && live.toLowerCase() !== x.program?.key
      && !/^[~/]|^[A-Za-z]:\\/.test(live) && !live.includes("@") && live !== address
      && live !== folder && live !== (x.space_name ?? tab?.space);
    return (x.program?.key === "pi" && term.get(address)?.labels?.["pi.session"]) || (x.status != null && tab?.named && !sub(address) && (leads.get(x.tab) ?? 0) < 2 && tab.name)
      || (telling && live) || shellName(x, term.get(address), [...term.values()]) || address || "shell";
  };
}

export { namer, programOf };
