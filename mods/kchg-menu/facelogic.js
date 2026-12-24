// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "menu" (Apache License 2.0), changed.
import { fitTo } from './fit.js';

const faceKey = { tab: (id) => `tab:${id}`, term: (address) => `term:${address}` };

const AGY = /antigravity|(^|[^a-z0-9])agy([^a-z0-9]|$)/;
function faceKind(app, program) {
  for (const v of [app, program?.key, program?.name]) {
    const k = String(v ?? "").toLowerCase();
    if (/claude/.test(k) && !/codex/.test(k)) return "claude";
    if (/codex/.test(k) && !/claude/.test(k)) return "codex";
    if (AGY.test(k) && !/claude|codex/.test(k)) return "agy";
  }
  const k = `${app ?? ""} ${program?.key ?? ""} ${program?.name ?? ""}`.toLowerCase();
  return /claude/.test(k) ? "claude" : /codex/.test(k) ? "codex" : AGY.test(k) ? "agy" : null;
}

function tabFaceAgent(tabId, all, terms) {
  const born = (x) => terms.find((k) => k.address === x.address)?.created_ms ?? Infinity;
  return all.filter((x) => x.tab === tabId && faceKind(x.app, x.program)).reduce((m, x) => (!m || born(x) < born(m) ? x : m), null);
}

function agentKeyOf(a, all, terms, index = null) {
  if (!a?.tab) return faceKey.term(a?.address);
  const first = index ? index.first.get(a.tab) ?? null : tabFaceAgent(a.tab, all, terms);
  return first && first.address !== a.address ? faceKey.term(a.address) : faceKey.tab(a.tab);
}

const PICKER = { width: 600, height: 456, narrowBelow: 584, narrowHeight: 656 };
function pickerLayout(win) {
  const width = fitTo(PICKER.width, win), narrow = width < PICKER.narrowBelow;
  return { width, height: narrow ? PICKER.narrowHeight : PICKER.height, narrow };
}

export { PICKER, agentKeyOf, faceKey, faceKind, pickerLayout, tabFaceAgent };
