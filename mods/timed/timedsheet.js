// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const wants = (ok, words) => { if (!ok) throw new Error(words); };
const NOTE = /^\s+\(.*\)\s*$/, HOLE = /<[^<>]+>/g, DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

function split(text) {
  const [top, ...parts] = text.replace(/\r\n/g, "\n").split(/^## /m);
  return { lines: top.split("\n").filter((l) => l.trim() && !NOTE.test(l)), parts: parts.map((p) => { const [name, ...said] = p.split("\n"); return [name.trim(), said.join("\n").trim()]; }) };
}
const pair = (l) => { const i = l.indexOf(":"); return i < 0 ? [l, ""] : [l.slice(0, i), l.slice(i + 1).trim()]; };
const start = (l) => JSON.stringify([...l].slice(0, 40).join(""));
const empty = (said, blank) => !said || (blank.match(HOLE) ?? []).some((h) => said.includes(h));

function held(blank, text, id) {
  const form = split(blank), s = split(text), order = form.parts.map(([p]) => p), f = {};
  wants(s.lines[0]?.trim() === `# Timed job: ${id}`, `its first line is "# Timed job: ${id}", with the name of its file`);
  for (const [i, line] of form.lines.entries()) {
    if (!i) continue;
    const [label, was] = pair(line);
    wants(i < s.lines.length, `the line "${label}:" is missing`);
    const [name, said] = pair(s.lines[i]);
    wants(name === label, `"${label}:" comes here, not ${start(s.lines[i])} (every line stays, in the form's order, each on one line)`);
    wants(!empty(said, was), `"${label}" isn't filled in${said ? "" : ' (nothing: "-")'}`);
    f[label] = said === "-" ? null : said;
  }
  wants(s.lines.length === form.lines.length, `after "${pair(form.lines.at(-1))[0]}:" come the parts, not ${start(s.lines[form.lines.length] ?? "")}`);
  wants(f.Do === "wake" || f.Do === "tell", '"Do" is wake or tell');
  if (f.Do === "tell") { wants(!s.parts.length, "a tell has no parts: what its check prints is what the user gets"); return { f, parts: [] }; }
  for (const [i, [name, was]] of form.parts.entries()) {
    wants(s.parts[i]?.[0] === name, `"## ${name}" comes ${i ? `after "## ${order[i - 1]}"` : "first"}: the parts are ${order.join(", ")}`);
    wants(!empty(s.parts[i][1], was), `"## ${name}" isn't filled in`);
  }
  wants(s.parts.length === order.length, `"## ${s.parts[order.length]?.[0]}" is one too many: the parts are ${order.join(", ")}`);
  return { f, parts: s.parts };
}

function days(v) {
  const out = new Set();
  for (const p of v.toLowerCase().split(",")) {
    const [a, b = a, more] = p.trim().split("-").map((d) => DAYS.indexOf(d));
    wants(a >= 0 && b >= 0 && more === undefined, '"Days" takes mon-fri or mon,wed');
    for (let d = a; ; d = (d + 1) % 7) { out.add(d); if (d === b) break; }
  }
  return [...out].sort();
}

function readSheet(blank, text, id) {
  wants(/^[a-z0-9][a-z0-9-]{1,39}$/.test(id ?? ""), "a job's name is its file's: small letters, digits and -, 2 to 40 long");
  const { f, parts } = held(blank, text, id), prompt = parts.map(([p, said]) => `## ${p}\n${said}`).join("\n\n");
  const words = (k, max) => { wants(f[k] && [...f[k]].length <= max, `"${k}" is 1 to ${max} characters`); return f[k]; };
  const minutes = (k, or = "") => { const m = /^(\d{1,4})\s*(m|h)?$/.exec(f[k] ?? ""); wants(m && Number(m[1]), `"${k}" takes 30m${or}`); return Number(m[1]) * (m[2] === "h" ? 60 : 1); };
  const count = (k, d, max) => { const n = Number((f[k] ?? String(d)).replace(/(\d)\s*s$/, "$1")); wants(Number.isInteger(n) && n >= 1 && n <= max, `"${k}" is 1 to ${max}`); return n; };
  const title = words("Title", 40), when = words("When", 80);
  wants(/^[^\s:][^:]{0,11}: \S/.test(title), '"Title" is "<whose>: <what>", like "Shop: low stock" (whose: the project, 12 characters at most)');
  wants(f.Check === "yes" || f.Check === "no", '"Check" is yes or no');
  const check = f.Check === "yes", at = /^(\d{1,2}):([0-5]\d)$/.exec(f.Every ?? ""), h = /^(\d{1,2})-(\d{1,2})$/.exec(f.Hours ?? "");
  const every = at && Number(at[1]) < 24 ? null : minutes("Every", ", 2h or a time of the day, 09:00");
  wants(!every || every >= (check ? 5 : 60), check ? '"Every" is 5m at least' : '"Every" is 1h at least, or a time of the day, when "Check" is no');
  wants(!every || every <= 7 * 24 * 60, '"Every" is a week at most');
  wants(!f.Hours || every, '"Hours" goes with an "Every" of minutes or hours');
  wants(!f.Hours || (h && Number(h[1]) < 24 && Number(h[2]) <= 24 && Number(h[1]) !== Number(h[2])), '"Hours" takes 09-19');
  wants(check || !f.Timeout, '"Timeout" is for a check');
  wants(prompt.length <= 2000, `the four parts are ${prompt.length} characters; 2000 at most`);
  return {
    id, title, when, then: f.Do === "tell" && !f.Then ? null : words("Then", 80), do: f.Do, every, at: every ? null : `${at[1].padStart(2, "0")}:${at[2]}`,
    hours: h ? { from: Number(h[1]), to: Number(h[2]) } : null, days: f.Days ? days(f.Days) : null, check, limit: count("Timeout", 60, 300),
    remind: f.Remind ? minutes("Remind", " or 6h") : null, max_per_day: count("Max per day", 6, 48), prompt,
  };
}

export { readSheet };
