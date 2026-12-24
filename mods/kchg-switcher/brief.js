// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const NOISE = /^(…|❯\s*|⏵⏵.*|⏱.*|.*auto mode on.*|.*shift\+tab to cycle.*|[─━\-_ …▁▂▃▄▅▆▇█]+|.*until auto-compact.*|.*Restart to update.*|.*Auto-update failed.*)$/;

const RULE = /^─{20,}/;
const CHROME = /^(Compacted |Worked for |How is Claude doing|new task\?|.*\/clear to save|.*Update installed|.*Restart to update|\d: Bad|Esc to )/;
const TOOL = /^(?:[A-Z][A-Za-z]+\(|Ran\b|Edited\b|Explored\b|Read\b|Wrote\b|Updated\b|Searched\b|Called\b|Running\b|Reading\b|Listed\b|Waited\b|Deleted\b|Added\b|Fetch|Web)/;
function brief(text) {
  let L = String(text).split("\n").map((l) => l.replace(/\s+$/, ""));
  const rules = L.map((l, i) => (RULE.test(l.trim()) ? i : -1)).filter((i) => i >= 0);
  if (rules.length >= 2) L = L.slice(0, rules[rules.length - 2]);
  else {
    const k = L.slice(-4).findIndex((l) => /^›/.test(l.trim()));
    if (k >= 0) L = L.slice(0, L.length - 4 + k);
  }
  let pi = -1, prompt = null;
  for (let i = L.length - 1; i >= 0; i--) {
    const m = L[i].match(/^\s*[❯›]\s+(.*)$/);
    if (m && m[1].trim() && !m[1].trim().startsWith("/")) { pi = i; prompt = m[1].trim(); break; }
  }
  if (prompt) prompt = prompt.replace(/^<hc from="([^"]+)">/, "hc · $1: ").replace(/<\/hc>$/, "");
  let reply = null;
  for (let i = L.length - 1; i > pi; i--) {
    const m = L[i].match(/^[⏺●•]\s+(.*)$/);
    if (!m || TOOL.test(m[1]) || CHROME.test(m[1])) continue;
    const parts = [m[1].trim()];
    for (let j = i + 1; j < L.length && parts.join(" ").length < 260; j++) {
      const l = L[j];
      if (/^[⏺●•❯›✻]/.test(l) || /^\s*[⎿└┌│├╭╰]/.test(l) || CHROME.test(l.trim())) break;
      if (l.trim()) parts.push(l.trim());
    }
    reply = parts.join(" ").replace(/\s+/g, " ");
    break;
  }
  return { prompt, reply };
}

export { NOISE, brief };
