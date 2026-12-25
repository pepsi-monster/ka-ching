// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { exec } from 'herdr';
import { newSent, withoutPicPaths } from './logic.js';
import { PROMPT_HELD } from './question.js';
import { guardCall, changedWords, sidOf } from './sessionguard.js';

async function sendLine(address, who, text, machine = null, ask = null) {
  const r = await guardCall(exec, "say", { address, who, text, ...(ask ? { ask } : {}) }, { machine });
  if (r.outcome === "sent") return { code: 0 };
  if (!["held", "changed", "failed"].includes(r.outcome)) return { unknown: true, why: r.why };
  const asked = r.outcome === "changed" && r.why === "ask";
  return { code: 1, stderr: r.outcome === "held" ? PROMPT_HELD : r.outcome === "changed" ? changedWords(r.why) : r.why ?? "", other: r.outcome === "changed" && !asked, ...(asked ? { ask: true } : {}) };
}
const presser = (address) => (q) => guardCall(exec, "press", { address, ...q });

const wordsBack = (s) => String(s.words ?? withoutPicPaths(s.text)).trim();
const samePics = (a, b) => (a ?? []).length === (b ?? []).length && (a ?? []).every((p, i) => p === (b ?? [])[i]);

function sendFromBox(view, cx) {
  const key = view.open, pics = view.attachFor(key);
  const text = String(typeof view.sayText === "function" ? view.sayText() : view.say.value()).trim();
  if ((!text && !pics.length) || !key) return;
  if (view.picsComing?.get(key)) { view.error = "A picture is still coming in: send it again in a moment"; return cx.notify(); }
  view.error = "";
  view.say.set_value(""); view.drafts.delete(key); view.remember();
  view.draftGone?.(key);
  view.sent = view.sent.filter((x) => !(x.key === key && x.state === "failed" && x.back && wordsBack(x) === text && samePics(x.pics, pics)));
  view.attach?.delete(key);
  view.toNewest();
  view.deliver({ ...newSent(key, [text, ...pics].filter(Boolean).join("\n"), pics, view.heldEndOf(key)), words: text }, cx);
}

async function fileEnd(path, machine) {
  const r = await exec("sh", ["-c", 'wc -c < "$1"', "sh", path], { on: machine ?? null, timeout: 15000 }).catch(() => null);
  const n = Number(String(r?.stdout ?? "").trim());
  return r?.code === 0 && Number.isFinite(n) ? n : null;
}

async function stampAtSend(s, deps) {
  const its = () => { const c = deps.held(); return c && (!s.who?.sid || sidOf(c.path) === s.who.sid) ? c : null; };
  let h = its();
  if (!h) {
    const got = await deps.readFirst().catch(() => null);
    h = its();
    if (!h && got?.error === "no-transcript" && s.who?.sid) { s.born = s.who.sid; return s; }
    h ??= deps.held();
  }
  if (!h) return s;
  const end = await deps.fileEnd(h.path).catch(() => null);
  s.path = h.path;
  s.after = end ?? h.end;
  return s;
}

export { fileEnd, presser, samePics, sendFromBox, sendLine, stampAtSend, wordsBack };
