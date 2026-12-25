// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "machine-add" (Apache License 2.0), changed.
import { readTextFile, home, hc, exec } from 'herdr';

const shellArg = (target) => (/^[a-z0-9_@%+=:,./-]+$/i.test(target) ? target : "'" + target.replace(/'/g, "'\\''") + "'");

async function includeFiles(value) {
  const paths = (value.match(/"[^"]*"|\S+/g) ?? [])
    .map((p) => p.replace(/^"|"$/g, ""))
    .map((p) => (p.startsWith("~/") ? `${home()}/${p.slice(2)}` : p.startsWith("/") ? p : `${home()}/.ssh/${p}`));
  const files = [];
  for (const p of paths) {
    if (!/[*?[]/.test(p)) { files.push(p); continue; }
    const r = await exec("sh", ["-c", 'IFS=; for p in "$@"; do for f in $p; do [ -f "$f" ] && printf "%s\\n" "$f"; done; done', "sh", p]).catch(() => null);
    files.push(...(r?.stdout ?? "").split("\n").filter(Boolean));
  }
  return files;
}

async function parseConfig(text, { read = (f) => readTextFile(f).catch(() => null), include = includeFiles } = {}, hosts = [], depth = 0, seen = new Set()) {
  let cur = null;
  for (const raw of (text ?? "").split("\n")) {
    const m = raw.trim().match(/^([^\s#=]+)\s*=?\s*(.*)$/);
    if (!m) continue;
    const [key, value] = [m[1].toLowerCase(), m[2].trim()];
    if (key === "host" || key === "match") {
      const names = key === "host" ? value.split(/\s+/).filter((h) => h && !/[*?!]/.test(h) && !hosts.some((x) => x.alias === h || x.aliases.includes(h))) : [];
      cur = names.length ? { alias: names[0], aliases: names.slice(1), hostname: null, user: null } : null;
      if (cur) hosts.push(cur);
    } else if (key === "include" && depth < 16) {
      for (const f of await include(value)) {
        if (seen.has(f)) continue;
        seen.add(f);
        await parseConfig(await read(f), { read, include }, hosts, depth + 1, seen);
      }
    } else if (cur && key === "hostname") cur.hostname = value;
    else if (cur && key === "user") cur.user = value;
  }
  return hosts;
}

const readHosts = () => readTextFile(`${home()}/.ssh/config`).catch(() => null).then((text) => parseConfig(text));

async function addedMachines() {
  const r = await hc(["machine", "ls", "--json"]).catch(() => null);
  try { return r?.code === 0 ? (JSON.parse(r.stdout).machines ?? []).filter((m) => !m.temporary) : []; } catch { return []; }
}

async function addMachine(target) {
  const r = await hc(["machine", "add", target, "--json"]).catch((e) => ({ code: 1, stderr: String(e), stdout: "" }));
  if (r.code === 0) return null;
  let why;
  try { why = JSON.parse(r.stdout || r.stderr).error ?? { message: (r.stderr || r.stdout).trim() }; }
  catch { why = { message: (r.stderr || r.stdout || "it didn't answer").trim() }; }
  return whyNot(target, why);
}

function whyNot(target, why) {
  const asks = ["hc_missing", "incompatible", "login_needed", "auth_failed", "host_key"].includes(why?.kind)
    || /password|passphrase|host key|permission denied|login/i.test(why?.message ?? "");
  if (asks) return { ask: true, message: `It needs you to answer something first (a password, a new host key, or herdr-core installed there). Run this in a terminal:` };
  return { message: why?.message || "It didn't work." };
}

async function macOf(m) {
  if (!m) return null;
  const r = await exec("sh", ["-c", 'uname; command -v herdr-core || echo "$HOME/.local/bin/herdr-core"'], { on: m.name }).catch(() => null);
  const [os, core] = (r?.stdout ?? "").trim().split("\n");
  return os === "Darwin" ? { name: m.name, core: core ?? "~/.local/bin/herdr-core" } : null;
}

const openMacSetting = (name) => exec("open", ["x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles"], { on: name }).catch(() => null);

export { addMachine, addedMachines, macOf, openMacSetting, parseConfig, readHosts, shellArg, whyNot };
