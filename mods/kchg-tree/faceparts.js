// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const PAINT = "$", BEARD = "beard";

function hashOf(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h;
}
function dice(seed) {
  let a = hashOf(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const variants = (data, id) => (id === "skin" ? [] : Object.keys(data.shapes[id]));
const catalogue = (data) => data.rows.map((r) => ({ id: r.id, variants: variants(data, r.id), colors: r.colors, optional: r.odds !== undefined }));

function roll(data, seed) {
  const next = dice(seed), pick = (list) => list[Math.floor(next() * list.length)], parts = {};
  for (const r of data.rows) {
    const on = r.odds === undefined || next() * 100 < r.odds;
    if (r.id !== "skin") parts[r.id] = on ? pick(variants(data, r.id)) : null;
    if (r.colors.length) parts[`${r.id}Color`] = pick(r.colors);
  }
  return parts;
}
function check(data, parts) {
  const out = {};
  for (const r of data.rows) {
    if (r.id !== "skin") {
      const v = parts?.[r.id] ?? null;
      if (v === null ? r.odds === undefined : !variants(data, r.id).includes(v)) return null;
      out[r.id] = v;
    }
    if (r.colors.length) {
      const c = parts?.[`${r.id}Color`];
      if (!r.colors.includes(c)) return null;
      out[`${r.id}Color`] = c;
    }
  }
  return out;
}
const sigOf = (parts) => [parts.hair, parts.hairColor, parts.clothesColor, parts.skinColor].join("|");

const rgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
const hexOf = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;

function laid(data, parts) {
  const at = new Array(256).fill(null);
  for (const id of data.order) {
    const shape = data.shapes[id][id === "skin" ? "skin" : parts[id]];
    if (!shape) continue;
    const own = rgb(parts[id === BEARD ? "hairColor" : `${id}Color`]);
    for (const [paint, opacity, top, rows] of shape) {
      const beard = paint === BEARD, colour = beard ? own.map((v) => v * 0.7 + 255 * 0.3) : paint === PAINT ? own : rgb(paint);
      const a = beard ? opacity * (own[0] * 0.2125 + own[1] * 0.7154 + own[2] * 0.0721) / 255 : opacity;
      for (let y = 0; y * 4 < rows.length; y++) {
        const bits = Number.parseInt(rows.slice(y * 4, y * 4 + 4), 16);
        for (let x = 0; x < 16; x++) {
          if (!(bits & (32768 >> x))) continue;
          const i = (top + y) * 16 + x, under = at[i], b = under ? under.a * (1 - a) : 0;
          at[i] = { c: colour.map((v, k) => (under ? (v * a + under.c[k] * b) / (a + b) : v)), a: a + b };
        }
      }
    }
  }
  return at;
}
function bars(at) {
  const out = [];
  for (let i = 0; i < 256; i++) {
    const s = at[i];
    if (!s) continue;
    const c = hexOf(s.c), o = Math.round(s.a * 1000) / 1000;
    let w = 1;
    for (let n = at[i + 1]; (i + w) % 16 && n && hexOf(n.c) === c && Math.round(n.a * 1000) / 1000 === o; n = at[i + w]) w++;
    out.push([i % 16, i >> 4, w, c, o]);
    i += w - 1;
  }
  return out;
}

const SHADOW = `<filter id="sh" x="0" y="0" width="16" height="16" filterUnits="userSpaceOnUse"><feOffset in="SourceAlpha" dx="1" dy="1" result="o"/>`
  + `<feFlood flood-color="#05060a" flood-opacity="0.4"/><feComposite in2="o" operator="in" result="s"/>`
  + `<feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
function faceSvg(data, parts, kind = "face") {
  const at = laid(data, parts), mark = /-mark$/.test(kind), prog = data.programs[kind.replace(/-mark$/, "")];
  if (prog) {
    const [colours, rows] = mark ? prog.mark : prog.dot, x0 = 16 - rows[0].length, y0 = 16 - rows.length, on = [];
    rows.forEach((row, y) => [...row].forEach((q, x) => { if (q !== ".") on.push([x0 + x, y0 + y, colours["abc".indexOf(q)]]); }));
    for (const [x, y] of on) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (x + dx < 16 && y + dy < 16) at[(y + dy) * 16 + x + dx] = null;
    for (const [x, y, c] of on) at[y * 16 + x] = { c: rgb(c), a: 1 };
  }
  const body = bars(at).map(([x, y, w, c, o]) => `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${c}"${o < 1 ? ` fill-opacity="${o}"` : ""}/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 16 16" shape-rendering="crispEdges"><defs>${SHADOW}</defs><g filter="url(#sh)">${body}</g></svg>`;
}

export { catalogue, check, faceSvg, hashOf, roll, sigOf };
