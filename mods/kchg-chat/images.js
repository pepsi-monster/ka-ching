// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { exec, appHome } from 'herdr';
import * as fs from 'fs/promises';
import { KEEP, HERE } from './ours.js';

const CAP_KB = 300 * 1024;
const DIR = () => `${appHome()}/data/kchg-chat/images`;
const SEND_DIR = `${KEEP}/chat-images`;
const known = new Map();
const KNOWN_CAP = 500;
let listed = null, fills = 0;

function hash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}

async function list() {
  if (listed) return listed;
  const all = new Map();
  for (const n of await fs.readdir(DIR()).catch(() => [])) {
    const m = n.match(/^([0-9a-f]{8})-(\d+)x(\d+)s(\d)\./);
    if (m) all.set(m[1], { name: n, w: Number(m[2]), h: Number(m[3]), scale: Number(m[4]) });
  }
  return (listed ??= all);
}

function pictureOf(key) { return known.get(key) ?? null; }

async function copyPicture(key, fill, ext = "png") {
  if (known.has(key)) return known.get(key);
  const id = hash(key), have = (await list()).get(id);
  const done = (name, w, h, scale = 1) => {
    const p = { rel: `data/kchg-chat/images/${name}`, abs: `${DIR()}/${name}`, w, h, scale };
    known.set(key, p);
    while (known.size > KNOWN_CAP) known.delete(known.keys().next().value);
    return p;
  };
  if (have) return done(have.name, have.w, have.h, have.scale);
  await fs.mkdir(DIR(), { recursive: true }).catch(() => {});
  const tmp = `${DIR()}/${id}-${Date.now().toString(36)}${++fills}.tmp.${ext}`;
  if (!(await fill(tmp).catch(() => false))) { await fs.unlink(tmp).catch(() => {}); return null; }
  const r = await exec("sh", ["-c", `s=$(sips -g pixelWidth -g pixelHeight -g dpiWidth "$1" 2>/dev/null) || { rm -f "$1"; exit 1; }
    w=$(printf '%s' "$s" | sed -n 's/.*pixelWidth: //p'); h=$(printf '%s' "$s" | sed -n 's/.*pixelHeight: //p')
    d=$(printf '%s' "$s" | sed -n 's/.*dpiWidth: \\([0-9]*\\).*/\\1/p')
    [ -n "$w" ] && [ -n "$h" ] || { rm -f "$1"; exit 1; }
    k=1; case "$5" in *@2x*) k=2;; esac; [ "\${d:-72}" -ge 140 ] && k=2
    mv -f "$1" "$2/$3-\${w}x\${h}s\${k}.$4" && echo "$w $h $k"`, "sh", tmp, DIR(), id, ext, key]).catch(() => null);
  const [w, h, scale] = (r?.code === 0 ? r.stdout.trim() : "").split(" ").map(Number);
  if (!w || !h) return null;
  const name = `${id}-${w}x${h}s${scale || 1}.${ext}`;
  (await list()).set(id, { name, w, h, scale: scale || 1 });
  trim();
  return done(name, w, h, scale || 1);
}

function trim() {
  listed = null;
  exec("sh", ["-c", `for d in "$1" "$HOME/${SEND_DIR}"; do [ -d "$d" ] || continue; cd "$d" || continue
    find . -maxdepth 1 -type f -name '*.tmp.*' -mmin +30 -delete
    while [ "$(du -sk . | cut -f1)" -gt ${CAP_KB} ]; do f=$(ls -tr | grep -v -F .tmp. | head -1); [ -n "$f" ] || break; rm -f -- "$f" || break; done
  done`, "sh", DIR()]).then(() => { listed = null; }).catch(() => {});
}

const extOf = (p) => (p.match(/\.(png|jpe?g|gif|webp|heic|tiff?)$/i)?.[1] ?? "png").toLowerCase();

const PIC_MAX = 20 * 1024 * 1024;
const TAKE = `f=$(realpath "$1") && [ -f "$f" ] || exit 1
  if [ -n "$2" ]; then d=$(realpath "$2") || exit 1; case "$f" in "$d"/*) ;; *) exit 1;; esac; fi
  n=$(stat -f %z "$f") && [ "$n" -gt 0 ] && [ "$n" -le ${PIC_MAX} ] || exit 1
  head -c ${PIC_MAX} "$f"`;
function fromPath(path, machine = null, folder = null) {
  return copyPicture(`${machine ?? HERE}:${path}`, async (dest) => {
    const r = machine
      ? await exec("sh", ["-c", 'hc exec --on "$1" -- sh -c "$2 | base64" sh "$3" "$4" | base64 -D > "$5" && [ -s "$5" ]', "sh", machine, TAKE, path, folder ?? "", dest], { timeout: 60000 })
      : await exec("sh", ["-c", `( ${TAKE} ) > "$3" && [ -s "$3" ]`, "sh", path, folder ?? "", dest], { timeout: 20000 });
    return r.code === 0;
  }, extOf(path));
}

function fromTranscript(file, at, n, media, machine, script) {
  const ext = (media ?? "image/png").split("/")[1]?.replace("jpeg", "jpg") ?? "png";
  return copyPicture(`${machine ?? HERE}:${file}@${at}#${n}`, async (dest) => {
    const run = machine
      ? 'hc exec --on "$1" -- perl -e "$2" "$3" image "$4" "$5" | base64 -D > "$6"'
      : 'perl -e "$2" "$3" image "$4" "$5" | base64 -D > "$6"';
    const r = await exec("sh", ["-c", run, "sh", machine ?? "", script, file, String(at), String(n), dest]);
    return r.code === 0;
  }, ext);
}

function thumbSize(p, max = 240) {
  const k = Math.min(1, max / p.w, max / p.h);
  return { w: Math.max(1, Math.round(p.w * k)), h: Math.max(1, Math.round(p.h * k)) };
}

export { KNOWN_CAP, PIC_MAX, SEND_DIR, copyPicture, fromPath, fromTranscript, pictureOf, thumbSize };
