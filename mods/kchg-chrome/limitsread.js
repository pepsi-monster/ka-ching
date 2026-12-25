// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { LIMITS, ASK_AGY } from './ours.js';

const json = (s) => { try { return s ? JSON.parse(s) : null; } catch (_e) { return null; } };
const FAILED = Symbol("failed");

const CODEX = 'for f in $(ls -t "$HOME"/.codex/sessions/*/*/*/*.jsonl 2>/dev/null | head -5); do '
  + 'l=$(tail -c 400000 "$f" | grep \'"rate_limits"\' | grep \'"primary"\' | tail -1); [ -n "$l" ] && { echo "$l"; break; }; done';

const CODEX_ASK = [
  ...(['[ -d "$HOME/.codex/sessions" ] || exit 127']),
  'c=$(command -v codex || echo "$HOME/.local/bin/codex"); [ -x "$c" ] || exit 127',
  'd=$(mktemp -d) || exit 1; trap \'rm -rf "$d"\' EXIT; mkfifo "$d/in" || exit 1',
  'cd "$HOME" && "$c" app-server < "$d/in" 2>/dev/null | {',
  '  exec 3> "$d/in"',
  `  printf '%s\\n' '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"clientInfo":{"name":"kchg","version":"1.0.0"}}}' >&3`,
  '  while IFS= read -r -t 15 line; do',
  '    case "$line" in',
  `      *'"id":1'*) printf '%s\\n%s\\n' '{"jsonrpc":"2.0","method":"initialized","params":{}}' '{"jsonrpc":"2.0","id":2,"method":"account/rateLimits/read","params":{}}' >&3 ;;`,
  `      *'"id":2'*) printf '%s\\n' "$line"; break ;;`,
  '    esac',
  '  done',
  '  exec 3>&-',
  '}',
].join("\n");
const CODEX_GAP = { busy: 5 * 60, idle: 30 * 60 };
const CODEX_CACHE = new Map();

function codexReading(text, now) {
  for (const line of String(text ?? "").split("\n")) {
    const rl = line.trim().startsWith("{") ? json(line)?.result?.rateLimits : null;
    if (!rl || typeof rl !== "object") continue;
    const out = { h5: null, h5_reset: null, wk: null, wk_reset: null, at: now, asof: now };
    [rl.primary, rl.secondary].forEach((w, i) => {
      if (!w || !Number.isFinite(w.usedPercent)) return;
      const mins = Number.isFinite(w.windowDurationMins) ? w.windowDurationMins : (i ? 10080 : 300);
      const k = mins <= 600 ? "h5" : "wk";
      out[k] = w.usedPercent;
      out[`${k}_reset`] = w.usedPercent > 0 && Number.isFinite(w.resetsAt) ? w.resetsAt : null;
    });
    return out.h5 == null && out.wk == null ? null : out;
  }
  return null;
}

async function askedWhenDue(cache, key, gap, fileAt, now, ask) {
  const c = cache.get(key);
  const busy = c != null && fileAt != null && fileAt > c.at;
  if (!c || now >= (c.until ?? c.at + (busy ? gap.busy : gap.idle))) {
    const got = await ask();
    const wait = got && got.wait ? got.wait : null;
    cache.set(key, { at: now, reading: (wait ? null : got) ?? c?.reading ?? null, ...(wait ? { until: now + wait } : {}) });
  }
  return cache.get(key).reading;
}

async function codexLive(io, on, fileAt, now) {
  return askedWhenDue(io.cache ?? CODEX_CACHE, `codex:${on ?? "local"}`, CODEX_GAP, fileAt, now, async () => {
    const r = await io.exec("bash", ["-c", CODEX_ASK], { ...(on ? { on } : {}), timeout: 30000 }).catch(() => null);
    return r && r.code === 0 ? codexReading(r.stdout, now) : null;
  });
}

async function readLimitsWith(io, on = null) {
  let reached = false;
  const read = async (path, where) => {
    const reading = io.readTextFile(path, where ? { on: where } : undefined).then((t) => t, () => FAILED);
    const got = await (io.sleep ? Promise.race([reading, io.sleep(20000).then(() => FAILED)]) : reading);
    if (got === FAILED) return null;
    reached = true;
    return got;
  };
  const out = {};
  const now = io.now ? io.now() : Date.now() / 1000;
  for (const key of ["claude"]) {
    const c = json(await read(`${io.home()}/${LIMITS}/${key}.json`, on)), r = c?.rate_limits;
    let file = null;
    if (r) {
      const h = r.five_hour ?? {}, w = r.seven_day ?? {};
      file = { h5: h.used_percentage, h5_reset: h.resets_at, wk: w.used_percentage, wk_reset: w.resets_at, at: c.at, asof: c.asof ?? null };
    }
    {
      if (file) out[key] = file;
      else if (await io.there(`${io.home()}/.claude/projects`)) out[key] = { note: c ? "wait" : "link" };
      continue;
    }
  }
  const r = await io.exec("sh", ["-c", CODEX], { ...(on ? { on } : {}), timeout: 20000 }).catch(() => null);
  if (r && r.code === 0) reached = true;
  if (!reached) return null;
  const line = json(r?.stdout?.trim()), rl = line?.payload?.rate_limits;
  let file = null;
  if (rl?.primary) {
    const p = rl.primary, s = rl.secondary ?? {};
    file = { h5: p.used_percent, h5_reset: p.resets_at, wk: s.used_percent, wk_reset: s.resets_at,
      at: line.timestamp ? Date.parse(line.timestamp) / 1000 : Date.now() / 1000 };
  }
  const live = await codexLive(io, on, file?.at ?? null, now);
  const codex = live && file ? (file.at > live.at ? file : live) : (live ?? file);
  if (codex) out.codex = codex;
  return out;
}

const STOP = "stop";
const AGY = 'cd "$HOME" && a=$(command -v agy || echo "$HOME/.local/bin/agy") && [ -x "$a" ] || exit 127; '
  + ASK_AGY;

function agyReading(text, now) {
  for (const line of String(text ?? "").split("\n")) {
    const j = line.trim().startsWith("{") ? json(line) : null;
    if (!j) continue;
    const groups = j.status === "SUCCESS" && j.command?.name === "usage" ? j.command.data?.groups : null;
    if (!Array.isArray(groups)) {
      if (j.num_turns > 0 || j.conversation_id) return STOP;
      continue;
    }
    const out = {};
    for (const g of groups) {
      const bs = (Array.isArray(g?.buckets) ? g.buckets : []).filter((b) => b && b.disabled !== true && Number.isFinite(b.remaining_fraction));
      const h = bs.find((b) => b.window === "5h"), w = bs.find((b) => b.window === "weekly");
      const key = String((w ?? h)?.id ?? "").replace(/-(weekly|5h)$/, "");
      if (!key) continue;
      const used = (b) => (b ? Math.min(100, Math.max(0, (1 - b.remaining_fraction) * 100)) : null);
      const reset = (b) => {
        const t = b && b.remaining_fraction < 1 ? Date.parse(b.reset_time) / 1000 : NaN;
        return Number.isFinite(t) ? t : null;
      };
      out[key] = { h5: used(h), h5_reset: reset(h), wk: used(w), wk_reset: reset(w), at: now, asof: now };
    }
    return out;
  }
  return null;
}

async function readAgyWith(io, now = Date.now() / 1000) {
  const r = await io.exec("sh", ["-c", AGY], { timeout: 40000 }).catch(() => null);
  if (!r) return null;
  const got = agyReading(r.stdout, now);
  if (got) return got;
  return /authentication required|not (logged|signed) in/i.test(String(r.stderr ?? "")) ? STOP : null;
}

export { CODEX_GAP, STOP, agyReading, codexLive, codexReading, readAgyWith, readLimitsWith };
