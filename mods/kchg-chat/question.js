// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const QUESTION_LINES = 400;
function pendingQuestion(lines) {
  const answered = new Set();
  for (let i = (lines?.length ?? 0) - 1, n = 0; i >= 0 && n < QUESTION_LINES; i--, n++) {
    const l = lines[i];
    if (typeof l !== "string" || !l.startsWith("{")) continue;
    let d;
    try { d = JSON.parse(l); } catch (_e) { continue; }
    if (d.type === "attachment" && d.attachment?.type === "queued_command") return null;
    if (d.type === "tool-result") { for (const x of Array.isArray(d.ids) ? d.ids : []) answered.add(x); continue; }
    if (d.type === "user") {
      const c = d.message?.content;
      if (Array.isArray(c) && c.some((x) => x?.type === "tool_result")) { for (const x of c) if (x?.type === "tool_result") answered.add(x.tool_use_id); continue; }
      if (d.isMeta) continue;
      return null;
    }
    if (d.type !== "assistant" || d.isSidechain || d.isApiErrorMessage) continue;
    const c = Array.isArray(d.message?.content) ? d.message.content : [];
    const ask = [...c].reverse().find((x) => x?.type === "tool_use");
    if (ask?.name === "AskUserQuestion" && typeof ask.id === "string" && Array.isArray(ask.input?.questions)) {
      if (answered.has(ask.id)) return null;
      return { id: ask.id, questions: ask.input.questions, ts: Date.parse(d.timestamp ?? "") || 0 };
    }
    if (c.some((x) => x?.type === "tool_use" || (x?.type === "text" && x.text?.trim()))) return null;
  }
  return null;
}

function questionLine(q) {
  const qs = Array.isArray(q?.questions) ? q.questions : [];
  const one = qs[0];
  if (!one) return "";
  const labels = (Array.isArray(one.options) ? one.options : []).map((o) => String(o?.label ?? "").trim()).filter(Boolean);
  const more = qs.length > 1 ? ` (+${qs.length - 1} more)` : "";
  return `${String(one.question ?? "").trim()}${labels.length ? ` (${labels.join(" · ")})` : ""}${more}`.replace(/\s+/g, " ").trim();
}

const UNSEEN = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u2028-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0]|\udb40[\udc00-\udfff]/;
const PLAIN_KEYS = new Set(["label", "description"]);
function questionShape(q) {
  const qs = q?.questions;
  if (!Array.isArray(qs) || qs.length !== 1) return "terminal";
  const one = qs[0];
  if (!one || typeof one.question !== "string" || one.multiSelect) return "terminal";
  const opts = one.options;
  if (!Array.isArray(opts) || opts.length < 2 || opts.length > 4) return "terminal";
  const plain = opts.every((o) => o && typeof o.label === "string" && o.label.trim() && !/[\r\n]/.test(o.label) && Object.keys(o).every((k) => PLAIN_KEYS.has(k))
    && (o.description == null || typeof o.description === "string"));
  return plain && ![one.question, ...opts.flatMap((o) => [o.label, o.description ?? ""])].some((x) => UNSEEN.test(x)) ? "one" : "terminal";
}

function answerSteps(q, choice) {
  if (questionShape(q) !== "one" || !choice) return null;
  const n = q.questions[0].options.length;
  if (choice.cancel) return [{ keys: ["esc"] }];
  if (Number.isInteger(choice.pick)) return choice.pick >= 0 && choice.pick < n ? [{ keys: [String(choice.pick + 1)] }] : null;
  const text = typeof choice.text === "string" ? choice.text.trim() : "";
  if (!text || /[\r\n]/.test(text)) return null;
  return [{ keys: [String(n + 1)] }, { paste: text }];
}

const questionShows = (q) => ({ text: q.questions[0].question, options: q.questions[0].options.map((o, i) => ({ n: i + 1, label: o.label })) });

async function pressAnswer({ id, q, choice, who, path }, press) {
  const steps = answerSteps(q, choice);
  if (!steps || !id || !who || !path) return { outcome: "none" };
  const own = steps.find((s) => s.paste)?.paste;
  if (q.screen) {
    if (!q.screen.sure || own) return { outcome: "none" };
    return pressed(await press({ who: q.screen.who, path: q.screen.path, kind: "question", msg: q.screen.msg, since: q.screen.since, block: q.screen.block, shows: questionShows(q), keys: steps[0].keys }));
  }
  const f = q.seen;
  if (!f?.sure || f.id !== id) return { outcome: "none" };
  return pressed(await press({ who: f.who, path: f.path, call: id, kind: "question", msg: f.msg, since: f.since, block: f.block, shows: questionShows(q), keys: steps[0].keys, ...(own ? { own } : {}) }));
}
const pressed = (r) => (["sent", "changed", "unsure"].includes(r?.outcome) ? r : { outcome: "unsure", why: r?.why });

const FOOT = "  ↑/↓ to navigate · enter to select · esc to cancel", OWN = "Type something else";
const NARROW = /^[\u0020-\u007e\u00a0-\u00ac\u00ae-\u024f\u2010-\u2015\u2018-\u201f\u2022\u2026\u20ac\u2190-\u2193]$/, WIDE = /^[\u1100-\u115e\u3001-\u3029\u3041-\u3096\u30a1-\u30fa\u30fc\u4e00-\u9fff\uac00-\ud7a3\uff01-\uff60]$/;
function columns(s) {
  let n = 0;
  for (const c of s) { if (NARROW.test(c)) n++; else if (WIDE.test(c)) n += 2; else return NaN; }
  return n;
}
function unwrapped(lines, width) {
  let all = lines[0];
  if (lines.some((l) => !l || l !== l.trim() || !(columns(l) <= width))) return null;
  for (let i = 1; i < lines.length; i++) {
    const last = lines[i - 1].split(" ").pop(), next = lines[i].split(" ")[0];
    if (columns(lines[i - 1]) + 1 + columns(next) <= width || columns(last) + columns(next) > width) return null;
    all += ` ${lines[i]}`;
  }
  return all;
}
function partsOf(screen) {
  const all = String(screen ?? "").split("\n").map((l) => l.trimEnd());
  while (all.length && !all[all.length - 1]) all.pop();
  let top = all.length - 1;
  while (top >= 0 && !/^\u2500{20,}$/.test(all[top])) top--;
  if (top < 0) return null;
  const cols = all[top].length - 2, l = all.slice(top + 1);
  const head = l[0]?.match(/^ {2}Ask · (\S.*)$/)?.[1];
  if (!head || l[1] !== "" || l.pop() !== FOOT || l.pop() !== "") return null;
  let i = 2;
  const asked = [], options = [];
  if (/^ {2}│ /.test(l[i] ?? "")) while (/^ {2}│ /.test(l[i] ?? "")) asked.push(l[i++].slice(4));
  else if (/^ {2}\S/.test(l[i] ?? "")) asked.push(l[i++].slice(2));
  if (!asked.length) return null;
  for (; i < l.length;) {
    const m = l[i++].match(/^ {2}(?:❯| ) (\d)\. (\S.*)$/);
    if (!m || Number(m[1]) !== options.length + 1) return null;
    const under = [];
    while (/^ {7}\S/.test(l[i] ?? "")) under.push(l[i++].slice(7));
    options.push({ label: m[2], under });
  }
  const own = options.pop();
  if (own?.label !== OWN || own.under.length || options.length < 2 || options.length > 4) return null;
  return { header: head, asked, options, cols };
}
function dialogOf(screen) {
  const d = partsOf(screen), question = d ? unwrapped(d.asked, d.cols - (d.asked.length > 1 ? 4 : 2)) : null;
  return question ? { header: d.header, question, options: d.options, width: d.cols - 7 } : null;
}
const letters = (...parts) => parts.flat().join("").replace(/\s+/g, "");
function filedQuestion(look, path) {
  if (look?.outcome !== "ok" || look.state !== "blocked" || look.kind !== "question" || look.app !== "claude-code") return null;
  const asks = (Array.isArray(look.open) ? look.open : []).filter((x) => x?.name === "AskUserQuestion");
  if (!asks.length) return null;
  const call = asks.length === 1 ? asks[0] : null, one = questionShape(call?.input) === "one" ? call.input.questions[0] : null, d = one ? partsOf(look.screen) : null;
  const who = look.sid ? { app: look.app, sid: look.sid } : null;
  const shown = Boolean(d) && letters(d.asked) === letters(one.question) && d.options.length === one.options.length
    && d.options.every((o, i) => letters(o.label, o.under) === letters(one.options[i].label, one.options[i].description ?? ""));
  return { id: call?.id ?? null, sure: Boolean(shown && who && path && look.block && typeof look.msg === "string" && Number.isFinite(look.since)),
    msg: look.msg, since: look.since ?? null, block: look.block ?? null, who, path: path ?? null };
}
function optionsOf(d, msg) {
  let from = `answer: ${d.question} (`;
  if (!msg.startsWith(from)) return null;
  const out = [];
  for (const [n, o] of d.options.entries()) {
    const end = n === d.options.length - 1 ? ")" : " · ", fits = [];
    for (let k = 0; k <= o.under.length; k++) {
      const label = unwrapped([o.label, ...o.under.slice(0, k)], d.width);
      if (label && (end === ")" ? msg === `${from}${label})` : msg.startsWith(`${from}${label}${end}`))) fits.push([label, k]);
    }
    if (fits.length !== 1) return null;
    const [label, k] = fits[0], rest = o.under.slice(k), description = rest.length ? unwrapped(rest, d.width) : "";
    if (description == null || !(columns(label) > 0)) return null;
    out.push({ label, description }); from += `${label}${end}`;
  }
  return out;
}
function screenQuestion(look, path) {
  if (look?.outcome !== "ok" || look.state !== "blocked" || look.kind !== "question" || look.app !== "claude-code" || typeof look.msg !== "string") return null;
  if ((Array.isArray(look.open) ? look.open : []).some((x) => x?.name === "AskUserQuestion")) return null;
  const d = dialogOf(look.screen), options = d ? optionsOf(d, look.msg) : null, who = look.sid ? { app: look.app, sid: look.sid } : null;
  const sure = Boolean(options && who && path && look.block && Number.isFinite(look.since));
  const words = look.msg.replace(/^answer: /, "").trim();
  return { id: `screen ${look.sid ?? ""} ${look.since ?? ""}`, ts: Number(look.since) || 0, words,
    questions: [sure ? { question: d.question, header: d.header, options } : { question: words.length > WHAT_MAX ? `${words.slice(0, WHAT_MAX)}…` : words, header: "", options: [] }],
    screen: { msg: look.msg, since: look.since ?? null, block: look.block ?? null, who, path: path ?? null, sure } };
}

const WHAT_MAX = 600, WHAT_LINES = 12;
const fold = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const SHOWN_KEYS = new Set(["command", "description", "timeout", "run_in_background", "dangerouslyDisableSandbox"]);
function permissionOf(look, path) {
  if (look?.outcome !== "ok" || look.state !== "blocked" || look.kind !== "permission" || look.app !== "claude-code" || typeof look.msg !== "string") return null;
  const open = Array.isArray(look.open) ? look.open : [], asked = look.msg.match(/^approve Bash: ([\s\S]+)$/)?.[1];
  const like = asked ? open.filter((x) => x?.name === "Bash" && typeof x.input?.command === "string" && fold(x.input.command) === fold(asked)) : [];
  const call = like.length === 1 ? like[0] : null;
  const input = (call ?? (open.length === 1 && open[0]?.name === "Bash" ? open[0] : null))?.input;
  const command = typeof input?.command === "string" ? input.command.trim() : null;
  const more = command == null ? "" : `${input.run_in_background ? "\n(in the background)" : ""}${input.dangerouslyDisableSandbox ? "\n(outside the sandbox)" : ""}`;
  const cut = command != null && (command.length > WHAT_MAX || command.split("\n").length > WHAT_LINES);
  const words = command == null ? (look.msg.match(/^approve (\S[\s\S]*)$/)?.[1] ?? look.msg).trim()
    : `Bash: ${cut ? `${command.split("\n").slice(0, WHAT_LINES).join("\n").slice(0, WHAT_MAX)}…` : command}${more}`;
  const who = look.sid ? { app: look.app, sid: look.sid } : null;
  const sure = Boolean(call && who && path && look.block && !cut && !UNSEEN.test(command) && Object.keys(input).every((k) => SHOWN_KEYS.has(k)) && yesOnScreen(look.screen));
  return { msg: look.msg, what: words.length > WHAT_MAX + 100 ? `${words.slice(0, WHAT_MAX)}…` : words, cut, id: call?.id ?? null, sure, who, path: path ?? null, since: look.since ?? null, block: look.block ?? null };
}
function yesOnScreen(screen) {
  const lines = String(screen ?? "").split("\n").map((l) => l.trim());
  const one = lines.filter((l) => /^(?:❯\s*)?1\.\s/.test(l));
  return one.length === 1 && /^(?:❯\s*)?1\.\s+Yes$/.test(one[0]) && lines.some((l) => /^Do you want to proceed\?$/.test(l));
}
async function pressPermission(card, choice, press) {
  const keys = choice?.allow ? ["1"] : choice?.deny ? ["esc"] : null;
  if (!keys || !card?.sure) return { outcome: "none" };
  return pressed(await press({ who: card.who, path: card.path, call: card.id, kind: "permission", msg: card.msg, since: card.since, block: card.block, keys }));
}

const PROMPT_HELD = "It waits on a prompt in its terminal: answer it there or on the card above first";
const promptHeld = (ag) => (ag?.status === "blocked" ? PROMPT_HELD : null);

export { PROMPT_HELD, WHAT_LINES, WHAT_MAX, answerSteps, dialogOf, filedQuestion, pendingQuestion, permissionOf, pressAnswer, pressPermission, promptHeld, questionLine, questionShape, questionShows, screenQuestion, yesOnScreen };
