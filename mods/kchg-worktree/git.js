// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "worktree" (Apache License 2.0), changed.
import { readTextFile, appHome, panes, exec } from 'herdr';

function place(s, all = panes()) {
  if (!s) return null;
  const tabs = new Set((s.tabs ?? []).map((c) => c.id));
  return all.find((p) => tabs.has(p.tab) && p.cwd)?.cwd || s.folder || null;
}

async function root(userHome) {
  const raw = await readTextFile(`${appHome()}/settings.json`).catch(() => null);
  const directory = (raw === null ? {} : JSON.parse(raw))?.worktrees?.directory ?? "~/.herdr/worktrees";
  if (typeof directory !== "string" || !directory.trim()) throw new Error("worktrees.directory must be a non-empty path.");
  let path = directory.replace(/\\/g, "/");
  if (path === "~" || path.startsWith("~/")) path = userHome.replace(/\\/g, "/").replace(/\/$/, "") + path.slice(1);
  if (!path.startsWith("/") && !/^[A-Za-z]:\//.test(path)) throw new Error("worktrees.directory must be an absolute path or start with ~/.");
  return path.replace(/\/+$/, "");
}

const tilde = (path, userHome) => {
  if (!path) return "";
  const [p, h] = [path, userHome ?? ""].map((s) => s.replace(/\\/g, "/"));
  return h && p.startsWith(h) ? `~${p.slice(h.length)}` : path;
};

const slug = (branch) => {
  const normalized = branch.normalize("NFC");
  const name = normalized.replace(/[^\p{L}\p{M}\p{N}._-]+/gu, "-").replace(/^-+|-+$/g, "");
  if (name) return name;
  let hash = 2166136261;
  for (const char of normalized) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
  return `branch-${(hash >>> 0).toString(16).padStart(8, "0")}`;
};

async function git(cwd, args, on, timeout) {
  const r = await exec("git", args, { cwd, on, ...(timeout === undefined ? {} : { timeout }) });
  return { ok: r.code === 0, out: (r.stdout ?? "").trim(), err: (r.stderr ?? r.stdout ?? "").trim() };
}

const OUTPUT_MAX = 7_000_000;
async function read(cwd, cmd, args, on, none) {
  const opts = { cwd, on, timeout: 120_000 };
  const r = await (cmd === "sh" ? exec("sh", args, opts) : exec("git", args, opts)), err = (r.stderr ?? "").trim();
  if (r.code === none) return "";
  if (r.code !== 0 || /^(warning|error|fatal):/m.test(err)) throw new Error(err || `${cmd} failed (${r.code}).`);
  if (r.stdout.length > OUTPUT_MAX) throw new Error("There are too many files to check.");
  return r.stdout;
}

function parseCheckouts(list, refs) {
  const when = new Map(String(refs ?? "").split("\n").map((l) => l.split("\t")).map(([b, at]) => [b, (Number(at) || 0) * 1000]));
  const out = [];
  for (const block of String(list ?? "").split(/\n\n+/)) {
    const lines = block.split("\n");
    const path = lines.find((l) => l.startsWith("worktree "))?.slice(9);
    if (!path || lines.some((l) => l === "bare" || l.startsWith("prunable"))) continue;
    const branch = lines.find((l) => l.startsWith("branch "))?.slice(7).replace(/^refs\/heads\//, "") ?? null;
    out.push({ path, branch, main: out.length === 0, at: branch ? (when.get(branch) ?? 0) : 0 });
  }
  return out.sort((a, b) => Number(b.main) - Number(a.main) || b.at - a.at);
}

async function checkouts(repo, on) {
  const list = await git(repo.main, ["worktree", "list", "--porcelain"], on);
  if (!list.ok) return [];
  const refs = await git(repo.main, ["for-each-ref", "--format=%(refname:short)%09%(committerdate:unix)", "refs/heads"], on);
  return parseCheckouts(list.out, refs.out);
}

function spaceOf(path, all, on, spaceList, paneList) {
  const inside = (p, dir) => p === dir || p.startsWith(dir + "/");
  return spaceList.find((s) => (s.machine ?? null) === (on ?? null) && (() => {
    const at = place(s, paneList)?.replace(/\\/g, "/");
    if (!at || !inside(at, path)) return false;
    return !all.some((c) => c.path !== path && c.path.length > path.length && inside(at, c.path));
  })());
}

async function modules(gitDir, config, on, out = [], parent = "", under = "") {
  const keys = await read(gitDir, "git", ["--git-dir", gitDir, "config", ...config, "-z", "--get-regexp", "^submodule\\..*\\.path$"], on, 1);
  for (const record of keys.split("\0").filter(Boolean)) {
    const at = record.indexOf("\n");
    const name = record.slice("submodule.".length, at - ".path".length);
    const dir = `${gitDir}/modules/${name}`;
    if (!(await git(gitDir, ["--git-dir", dir, "rev-parse", "--git-dir"], on)).ok) continue;
    const pinned = await git(gitDir, ["--git-dir", gitDir, "rev-parse", `HEAD:${record.slice(at + 1)}`], on);
    out.push({ name: parent + name, dir, path: under + record.slice(at + 1), pinned: pinned.ok ? pinned.out : "" });
    if ((await git(gitDir, ["--git-dir", dir, "cat-file", "-e", "HEAD:.gitmodules"], on)).ok) await modules(dir, ["--blob", "HEAD:.gitmodules"], on, out, `${parent + name}/`, `${under + record.slice(at + 1)}/`);
  }
  return out;
}

async function submodules(top, on) {
  const gitDir = await git(top, ["rev-parse", "--absolute-git-dir"], on);
  if (!gitDir.ok) throw new Error(gitDir.err || "git rev-parse failed.");
  const mods = await modules(gitDir.out, ["--file", `${top}/.gitmodules`], on);
  const unpushed = [];
  for (const m of mods) {
    const local = await git(gitDir.out, ["--git-dir", m.dir, "rev-list", "-n1", "--all", "--not", "--remotes", ...(m.pinned ? [m.pinned] : [])], on);
    if (!local.ok) throw new Error(local.err || `Couldn't check submodule ${m.name}.`);
    if (local.out) unpushed.push(m.name);
  }
  const kept = await read(top, "sh", ["-c", 'if [ -d "$1/modules" ]; then find "$1/modules" -type d -name objects -prune -print; fi', "sh", gitDir.out], on);
  const stray = kept.split("\n").filter(Boolean).map((d) => d.slice(0, -"/objects".length)).filter((d) => !mods.some((m) => m.dir === d));
  if (stray.length) throw new Error(`Git keeps a submodule for it that the checkout doesn't name (${stray.map((d) => d.split("/").pop()).join(", ")}).`);
  return { mods, unpushed };
}

const MADE = ["node_modules", "__pycache__", ".venv", "venv", ".DS_Store", ".next", ".nuxt", ".svelte-kit", ".turbo", ".parcel-cache", ".gradle", ".tox", ".pytest_cache", ".mypy_cache", ".ruff_cache", ".eslintcache"];
const last = (p) => p.replace(/\/$/, "").split("/").pop();
const made = (p) => MADE.includes(last(p)) || /\.(pyc|tsbuildinfo)$/.test(p);
const rank = (p) => (/(^|\/)\.env|secret|credential|\.(pem|key|p12|sqlite3?|db)$/i.test(p) ? 0 : /^(dist|build|out|target|coverage|tmp|\.cache|logs?)$|\.(log|tmp)$/i.test(last(p)) ? 2 : 1);

async function uncommitted(top, on, at) {
  const out = await read(top, "git", ["--no-optional-locks", "-c", "core.fsmonitor=false", "status", "--porcelain=v1", "-z", "--no-renames",
    "--untracked-files=normal", "--ignored=matching", "--ignore-submodules=dirty"], on);
  const rows = out.split("\0").filter(Boolean).map((l) => [l.slice(0, 2), at + l.slice(3)]);
  return { dirty: rows.filter(([c]) => c !== "!!").map(([, p]) => p), ignored: rows.filter(([c]) => c === "!!").map(([, p]) => p) };
}

async function losses(repo, on) {
  const blocks = (await read(repo.main, "git", ["worktree", "list", "--porcelain"], on)).split(/\n\n+/).map((b) => b.split("\n"));
  const at = blocks.findIndex((b) => b[0] === `worktree ${repo.top}`), lock = blocks[at]?.find((l) => /^locked( |$)/.test(l));
  if (at < 0) throw new Error("Git doesn't list this folder as a worktree.");
  const { mods, unpushed } = await submodules(repo.top, on);
  const all = await uncommitted(repo.top, on, "");
  const links = await read(repo.top, "sh", ["-c", 'l=$(git -c core.quotePath=false ls-files --stage) || exit 1; printf "%s\\n" "$l" | sed -n "s/^160000 [^\t]*\t//p"'], on);
  const odd = links.split("\n").find((p) => p.startsWith('"'));
  if (odd) throw new Error(`The name of a repo inside it can't be read: ${odd}`);
  const known = mods.map((m) => m.path), paths = [...new Set([...known, ...links.split("\n").filter(Boolean)])];
  const here = paths.length ? await read(repo.top, "sh", ["-c", 'for p; do if [ -e "$p/.git" ]; then printf "%s\\0" "$p"; fi; done', "sh", ...paths.map((p) => `./${p}`)], on) : "";
  const linked = here.split("\0").filter(Boolean).map((p) => p.slice(2));
  for (const p of linked) {
    if (!known.includes(p)) { all.dirty.push(`${p}/`); continue; }
    const inner = await uncommitted(`${repo.top}/${p}`, on, `${p}/`);
    all.dirty.push(...inner.dirty);
    all.ignored.push(...inner.ignored);
  }
  const loose = blocks[at].includes("detached") && (await read(repo.top, "git", ["rev-list", "-n1", "HEAD", "--not", "--branches", "--remotes", "--tags"], on)).trim() !== "";
  const ignored = all.ignored.filter((p) => !made(p)).sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : 1));
  const dirs = [...all.dirty, ...ignored].filter((p) => p.endsWith("/")), sums = {};
  if (dirs.length) {
    const out = await read(repo.top, "sh", ["-c", `for d; do l=$(find "$d." \\( ${MADE.map((n) => `-name ${n}`).join(" -o ")} \\) -prune -o -print) || exit 1; printf "%s\\n" "$l" | LC_ALL=C sort | cksum; done`, "sh", ...dirs.map((d) => `./${d}`)], on);
    out.trim().split("\n").forEach((sum, i) => { sums[dirs[i]] = sum; });
  }
  return { main: at === 0, locked: lock === undefined ? null : lock.slice("locked ".length), dirty: all.dirty, ignored, made: all.ignored.filter(made), unpushed, loose, mods: mods.map((m) => m.name), sums };
}

const parts = (l) => new Map([
  ...["dirty", "ignored", "made", "unpushed", "mods"].flatMap((k) => l[k].map((p) => [`${k}:${p}`, p])),
  ...(l.loose ? [["loose", "commits on no branch"]] : []),
  ...Object.entries(l.sums).map(([p, sum]) => [`in:${p}:${sum}`, p]),
]);
function changed(shown, now) {
  const before = parts(shown), after = parts(now);
  const named = new Set([...shown.dirty, ...shown.ignored]);
  const fresh = [...after].filter(([k]) => !before.has(k)).map(([k, name]) => (k.startsWith("in:") && named.has(name) ? `something in ${name}` : name));
  return fresh.length || after.size !== before.size ? [...new Set(fresh)] : null;
}

const NAMES = 8;
const names = (list) => (list.length > NAMES ? `${list.slice(0, NAMES).join(", ")} and ${list.length - NAMES} more` : list.join(", "));
function riskLines(l) {
  if (!l) return [];
  if (l.locked !== null) return [{ bad: true, text: `It's locked${l.locked ? ` (${l.locked})` : ""}: unlock it first with git worktree unlock.` }];
  const again = new Map();
  for (const p of l.made) { const n = last(p) + (p.endsWith("/") ? "/" : ""); again.set(n, (again.get(n) ?? 0) + 1); }
  return [
    l.dirty.length && { bad: true, text: `Not committed, will be lost: ${names(l.dirty)}` },
    l.ignored.length && { bad: true, text: `Ignored by git, deleted too: ${names(l.ignored)}` },
    l.unpushed.length && { bad: true, text: `Submodule ${l.unpushed.join(", ")} has commits that aren't pushed anywhere: they will be lost.` },
    l.loose && { bad: true, text: "Its last commits are on no branch: they will be lost." },
    l.mods.length && { bad: false, text: `Submodules that go with it: ${names(l.mods)}` },
    l.made.length && { bad: false, text: `Also deleted, can be made again: ${names([...again].map(([n, k]) => (k > 1 ? `${n} (${k})` : n)))}` },
  ].filter(Boolean);
}

async function repoOf(folder, on) {
  const top = await git(folder, ["rev-parse", "--show-toplevel"], on);
  const common = await git(folder, ["rev-parse", "--path-format=absolute", "--git-common-dir"], on);
  if (!top.ok || !common.ok) return null;
  const main = common.out.endsWith("/.git") ? common.out.slice(0, -5) : common.out;
  return { top: top.out, main, name: main.split("/").pop(), linked: main !== top.out };
}

function worktreeText(action, { repo, folder, root: under, space, userHome, closed, loose }) {
  if (repo === undefined) return "Reading the repository…";
  if (repo === null) return `${folder ? tilde(folder, userHome) : "This folder"} is not in a git repository.`;
  if (action === "remove") return !repo.linked ? "This is the repository's main checkout, not a worktree."
    : `${closed ? "Deletes" : `Closes ${space?.name ? `the space ${space.name}` : "the space"} and deletes`} ${tilde(repo.top, userHome)}.${loose ? "" : " The branch stays."}`;
  return `A new space on a checkout in ${tilde(under ?? "", userHome)}/${repo.name}/. A branch that exists is checked out; a new one starts from here.`;
}

export { changed, checkouts, git, losses, names, parseCheckouts, place, repoOf, riskLines, root, slug, spaceOf, submodules, tilde, worktreeText };
