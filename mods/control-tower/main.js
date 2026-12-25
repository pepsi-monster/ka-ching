// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { FACE_SIZE, statusLight, statusColor } from './marks.js';
import { spaceTile } from './spacetile.js';
import { keycap, keyHint } from './keycap.js';
import { dialogHead } from './dialog.js';
import { cardFoot, card } from './card.js';
import { View, PathBuilder, div, svg } from 'gpui-kit';
import { h_flex, v_flex } from 'gpui-base';
import { props, closeOverlay, terminals, panes, spaces, machines, settings, run, agents, notify, theme } from 'herdr';
import { sessionStatuses } from './tree.js';
import { awayOf, onAway } from './away.js';
import { copyText } from './clipboard.js';
import { ago } from './time.js';
import { agentFace, lists } from './faces.js';
import { bySpace, dotRadius, circleRadius, turnStats, lineGroups, nameWidth, placeNames } from './scene.js';
import { sessionMark } from './program.js';
import { links, collect } from './collect.js';
import { inPocket } from './mode.js';
import { guard } from './drawguard.js';

const ICON = (n) => `mods/kchg-icons/${n}.svg`;
const SPIN = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
const PALETTE = ["ansi6", "ansi4", "ansi5"];
const SIDE = 300;
const APP = { "claude-code": "Claude Code", codex: "Codex", antigravity: "Antigravity", pi: "pi" };
const modelName = (m) => { const p = m.replace(/^claude-/, "").replace(/-\d{8}$/, "").split("-"); return p[0][0].toUpperCase() + p[0].slice(1) + (p.length > 1 ? " " + p.slice(1).join(".") : ""); };
const tokens = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));

const nameOf = (n) => (!n.tab || /^\d+$/.test(n.tab) ? n.title : n.tab);
const bare = (s) => (s ?? "").replace(/\s*\(\d+\)\s*$/, "").trim().toLowerCase();
const family = (space) => (space ?? "").split("|")[0].trim().toLowerCase();
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

const byName = () => Object.create(null);

class ControlTower extends View {
  init(_props, cx) {
    if (inPocket()) { this.off = true; if (props()?.overlay) closeOverlay(props().overlay); return; }
    this.data = null;
    this.map = { links: [] };
    this.err = null;
    this.loading = false;
    this.sel = null;
    this.hover = null;
    this.pos = {};
    this.alpha = 0;
    this.cam = { x: 0, y: 0, zoom: 1 };
    this.fitted = false;
    this.BW = 900; this.BH = 500;
    this.drag = null;
    this.h = cx.focus_handle();
    this.h.focus();
    this.refresh(cx);
  }

  animate(cx) {
    if (this.ticking || this.alpha < 0.02) return;
    this.ticking = cx.timer.every(33, (cx) => {
      if (this.alpha < 0.02) { this.ticking?.cancel(); this.ticking = null; return; }
      const nodes = this.nodes(), edges = this.edges(nodes);
      for (let i = 0; i < 2; i++) this.step(nodes, edges);
      cx.notify();
    });
  }

  refresh(cx) {
    if (this.loading) return;
    this.loading = true;
    cx.notify();
    cx.spawn(async (cx) => {
      try { this.map = { links: await links() }; } catch (e) { this.err = String(e?.message ?? e); }
      try { this.data = await collect(); this.err = null; this.place(); await this.settleAll(cx); }
      catch (e) { this.err = String(e?.message ?? e); }
      this.loading = false;
      cx.notify();
    });
  }

  nodes() {
    const terms = terminals(), ps = panes();
    const byTab = sessionStatuses({ spaces: spaces(), panes: ps, terminals: terms });
    const tabOf = new Map(ps.filter((p) => p.terminal).map((p) => [p.terminal, p.tab]));
    const changedAt = new Map(spaces().flatMap((s) => (s.tabs ?? []).map((c) => [c.id, c.changed_at ?? null])));
    const word = (x) => (typeof x?.status === "string" ? x.status : x?.status?.state) ?? null;
    const live = new Map(terms.filter((x) => (x.state ?? "live") === "live").map((x) => [x.address, word(x)]));
    const away = awayOf(machines());
    return (this.data?.nodes ?? []).filter((n) => tabOf.has(n.address) || live.has(n.address)).map((n) => {
      const tab = tabOf.get(n.address);
      if (tab) return { ...n, status: byTab.get(tab) ?? null, since: changedAt.get(tab) ?? null };
      const w = onAway(away, n.address) ? null : live.get(n.address);
      return { ...n, status: w === "working" || w === "blocked" ? w : null };
    });
  }

  edges(nodes) {
    const ids = new Set(nodes.map((n) => n.id)), pairs = new Map(), out = [];
    for (const e of this.data?.edges ?? []) {
      if (!ids.has(e.from) || !ids.has(e.to) || e.from === e.to) continue;
      const k = [e.from, e.to].sort().join(" ");
      const p = pairs.get(k) ?? { kind: "msg", a: e.from, b: e.to, count: 0, last: 0 };
      p.count += e.count ?? 1; p.last = Math.max(p.last, e.last ?? 0);
      pairs.set(k, p);
    }
    out.push(...pairs.values());
    for (const n of nodes) if (n.parent && ids.has(n.parent)) out.push({ kind: "parent", a: n.parent, b: n.id });
    const named = (s) => nodes.filter((n) => bare(n.title) === bare(s) || bare(n.tab) === bare(s));
    for (const l of this.map.links ?? []) for (const a of named(l.from)) for (const b of named(l.to)) if (a.id !== b.id) out.push({ kind: "map", a: a.id, b: b.id, label: l.label });
    return out;
  }

  place() {
    const nodes = this.nodes(), spaces = [...new Set(nodes.map((n) => n.space))];
    const seen = byName();
    for (const n of nodes) if (this.pos[n.id]) (seen[n.space] ??= []).push(this.pos[n.id]);
    let fresh = 0;
    for (const n of nodes) {
      if (this.pos[n.id]) continue;
      fresh++;
      const near = seen[n.space]?.[0];
      const i = spaces.indexOf(n.space), a = (i / Math.max(1, spaces.length)) * Math.PI * 2, j = hash(n.id);
      const x = near ? near.x : Math.cos(a) * 320, y = near ? near.y : Math.sin(a) * 240;
      this.pos[n.id] = { x: x + ((j % 60) - 30), y: y + (((j >> 8) % 60) - 30), vx: 0, vy: 0 };
      (seen[n.space] ??= []).push(this.pos[n.id]);
    }
    const keep = new Set(nodes.map((n) => n.id));
    for (const id of Object.keys(this.pos)) if (!keep.has(id)) delete this.pos[id];
    if (!this.fitted) { this.alpha = 1; this.settling = { steps: 0 }; }
    else if (fresh) this.alpha = Math.max(this.alpha, 0.5);
  }

  settle(ms) {
    const s = this.settling;
    if (!s) return true;
    const t0 = Date.now(), nodes = this.nodes(), edges = this.edges(nodes);
    while (s.steps < 500 && this.alpha >= 0.01 && Date.now() - t0 < ms) { this.step(nodes, edges); s.steps++; }
    if (s.steps < 500 && this.alpha >= 0.01) return false;
    this.alpha = 0.15;
    this.fit();
    this.fitted = true;
    this.settling = null;
    return true;
  }

  async settleAll(cx, done) {
    for (;;) {
      const t0 = Date.now(), over = this.settle(25);
      done?.(Date.now() - t0);
      if (over) break;
      await new Promise((go) => cx.timer.after(0, () => go()));
    }
    cx.notify();
    this.animate(cx);
  }

  step(nodes, edges) {
    const P = this.pos, al = this.alpha;
    const list = nodes.filter((n) => P[n.id]);
    const fx = byName(), fy = byName();
    for (const n of list) { fx[n.id] = 0; fy[n.id] = 0; }
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j], pa = P[a.id], pb = P[b.id];
      let dx = pa.x - pb.x, dy = pa.y - pb.y;
      if (!dx && !dy) { dx = (hash(a.id) % 7) - 3 || 1; dy = 1; }
      const d2 = Math.max(dx * dx + dy * dy, 36), d = Math.sqrt(d2);
      const f = (a.space === b.space ? 4500 : 6000) / d2;
      fx[a.id] += (dx / d) * f; fy[a.id] += (dy / d) * f;
      fx[b.id] -= (dx / d) * f; fy[b.id] -= (dy / d) * f;
    }
    const spaceOf = Object.fromEntries(list.map((n) => [n.id, n.space]));
    for (const e of edges) {
      const pa = P[e.a], pb = P[e.b];
      if (!pa || !pb) continue;
      const same = spaceOf[e.a] === spaceOf[e.b];
      const dx = pb.x - pa.x, dy = pb.y - pa.y, d = Math.max(1, Math.hypot(dx, dy));
      const L = same ? 80 : 220;
      let k = e.kind === "msg" ? 0.012 * Math.min(3, 1 + Math.log2(e.count)) : e.kind === "parent" ? 0.05 : 0.008;
      if (!same) k *= 0.3;
      const f = (d - L) * k;
      fx[e.a] += (dx / d) * f; fy[e.a] += (dy / d) * f;
      fx[e.b] -= (dx / d) * f; fy[e.b] -= (dy / d) * f;
    }
    const mid = byName();
    for (const n of list) { const m = (mid[n.space] ??= { x: 0, y: 0, n: 0 }); m.x += P[n.id].x; m.y += P[n.id].y; m.n++; }
    for (const m of Object.values(mid)) { m.x /= m.n; m.y /= m.n; }
    for (const [space, members] of bySpace(list)) { const m = mid[space]; m.r = this.spaceRadius(members, m.x, m.y); }
    for (const n of list) {
      const p = P[n.id], m = mid[n.space];
      fx[n.id] += (m.x - p.x) * 0.04 - p.x * 0.004;
      fy[n.id] += (m.y - p.y) * 0.04 - p.y * 0.004;
    }
    const ks = Object.keys(mid);
    for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
      const A = mid[ks[i]], B = mid[ks[j]];
      let dx = B.x - A.x, dy = B.y - A.y;
      const d = Math.max(1, Math.hypot(dx, dy)), want = A.r + B.r + 36;
      if (d >= want) continue;
      const f = (want - d) * 0.25;
      dx /= d; dy /= d;
      for (const n of list) {
        if (n.space === ks[i]) { fx[n.id] -= dx * f; fy[n.id] -= dy * f; }
        else if (n.space === ks[j]) { fx[n.id] += dx * f; fy[n.id] += dy * f; }
      }
    }
    for (const n of list) {
      const p = P[n.id];
      if (this.drag?.id === n.id) { p.vx = p.vy = 0; continue; }
      p.vx = (p.vx + fx[n.id] * al) * 0.6; p.vy = (p.vy + fy[n.id] * al) * 0.6;
      const v = Math.hypot(p.vx, p.vy);
      if (v > 30) { p.vx *= 30 / v; p.vy *= 30 / v; }
      p.x += p.vx; p.y += p.vy;
    }
    this.alpha *= 0.985;
    this.posGen = (this.posGen ?? 0) + 1;
  }

  fit() {
    const ps = Object.values(this.pos);
    if (!ps.length) return;
    const xs = ps.map((p) => p.x), ys = ps.map((p) => p.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const zoom = Math.max(0.3, Math.min(1.6, (this.BW - 80) / (x1 - x0 + 160), (this.BH - 60) / (y1 - y0 + 140)));
    this.cam = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, zoom };
  }

  zoomBy(f, at) {
    const s = at ?? { x: this.BW / 2, y: this.BH / 2 }, g = this.toGraph(s);
    const zoom = Math.max(0.25, Math.min(3, this.cam.zoom * f));
    this.cam = { zoom, x: g.x - (s.x - this.BW / 2) / zoom, y: g.y - (s.y - this.BH / 2) / zoom };
    this.moved = true;
  }

  toScreen(p) { const c = this.cam; return { x: (p.x - c.x) * c.zoom + this.BW / 2, y: (p.y - c.y) * c.zoom + this.BH / 2 }; }
  toGraph(s) { const c = this.cam; return { x: (s.x - this.BW / 2) / c.zoom + c.x, y: (s.y - this.BH / 2) / c.zoom + c.y }; }
  local(e) { const z = Number(settings()?.zoom) || 1, l = e.local_position; return l ? { x: l.x / z, y: l.y / z } : null; }

  maxTurns() { return this.stats().maxTurns; }
  radius(n) { return dotRadius(n.turns, this.maxTurns()); }
  spaceRadius(list, mx, my) { return circleRadius(list, this.pos, mx, my, this.stats()); }
  stats() {
    if (this.statsOf !== this.data) { this.statsOf = this.data; this.turnSums = turnStats(this.data?.nodes ?? []); }
    return this.turnSums;
  }

  scene(t, nodes) {
    const c = this.cam, z = c.zoom;
    const key = [this.data?.generated, this.posGen ?? 0, c.x, c.y, z, this.BW, this.BH, t.foreground, nodes.map((n) => n.id).join(" ")].join("|");
    if (this.sceneMemo?.key === key) return this.sceneMemo;
    const edges = this.edges(nodes), degree = byName();
    for (const e of edges) { degree[e.a] = (degree[e.a] ?? 0) + 1; degree[e.b] = (degree[e.b] ?? 0) + 1; }
    const hubs = new Set(Object.entries(degree).filter(([, d]) => d >= 8).map(([id]) => id));
    const pt = {}, size = {};
    for (const n of nodes) {
      pt[n.id] = this.toScreen(this.pos[n.id]);
      size[n.id] = this.radius(n) * Math.max(0.7, z) * 2 >= 26 ? FACE_SIZE.md : FACE_SIZE.sm;
    }
    const circles = [];
    for (const [space, list] of bySpace(nodes)) {
      let mx = 0, my = 0;
      for (const n of list) { mx += this.pos[n.id].x; my += this.pos[n.id].y; }
      mx /= list.length; my /= list.length;
      const at = this.toScreen({ x: mx, y: my });
      circles.push({ space, ids: new Set(list.map((n) => n.id)), x: at.x, y: at.y, r: this.spaceRadius(list, mx, my) * z });
    }
    const width = (e) => (e.kind === "msg" ? Math.min(3, 0.8 + Math.log2(1 + e.count) * 0.5) : 1) * Math.max(0.6, Math.min(1.3, z));
    const lineColor = (e, lit) => (e.kind === "map" ? (t.ansi3 ?? t.accent) : lit ? t.accent : t.foreground);
    const at = (id) => pt[id];
    const built = (groups) => groups.map((g) => ({ color: g.color, path: this.path(g) }));
    const normal = built(lineGroups(edges, at, (e) => ({ color: lineColor(e, false) + (hubs.has(e.a) || hubs.has(e.b) ? "1c" : e.kind === "msg" ? "40" : "38"), width: width(e), dashed: e.kind !== "msg" })));
    let dim = null;
    const dimmed = () => (dim ??= built(lineGroups(edges, at, (e) => ({ color: lineColor(e, false) + "10", width: width(e), dashed: e.kind !== "msg" }))));
    this.sceneMemo = { key, edges, degree, pt, size, circles, normal, dimmed, width, lineColor, at };
    return this.sceneMemo;
  }

  path(g) {
    let pb = PathBuilder.stroke(g.width);
    for (const [x1, y1, x2, y2] of g.segs) pb = pb.move_to(x1, y1).line_to(x2, y2);
    if (g.dashed) pb = pb.dash_array([4, 4]);
    return pb.build();
  }

  shortName(text) {
    const memo = (this.names ??= new Map());
    let v = memo.get(text);
    if (!v) {
      const cut = [...text].length > 24 ? [...text].slice(0, 23).join("") + "…" : text;
      memo.set(text, (v = { text: cut, w: nameWidth(cut) }));
    }
    return v;
  }

  hit(s, nodes, degree) {
    let best = null, bd = Infinity;
    for (const n of nodes) {
      const p = this.pos[n.id];
      if (!p) continue;
      const q = this.toScreen(p), d = Math.hypot(q.x - s.x, q.y - s.y);
      if (d < this.radius(n) * this.cam.zoom + 7 && d < bd) { best = n; bd = d; }
    }
    return best;
  }

  go(n) {
    closeOverlay(props().overlay);
    if (n.herdr_space && n.herdr_tab) { run("space.select", { id: n.herdr_space }); run("tab.select", { id: n.herdr_tab }); return; }
    const ags = agents(), terms = terminals();
    const a = ags.find((x) => x.address === n.address);
    if (a) { run("space.select", { id: a.space }); run("tab.select", { id: a.tab }); return; }
    let k = terms.find((x) => x.address === n.address), hops = 0, home = null;
    while (k?.parent && !home && hops++ < 8) { home = ags.find((x) => x.address === k.parent); k = terms.find((x) => x.address === k.parent); }
    if (home) { run("space.select", { id: home.space }); run("tab.select", { id: home.tab }); run("terminal.peek", { terminal: n.address }); }
    else notify({ title: "Not found", body: `${n.address} isn't in a Herdr space here`, level: "warning" });
  }

  copy(text, what) {
    copyText(text, { body: what });
  }

  status(t, st, since = null) {
    const dot = statusLight(st, 1, since);
    return dot ? div().w(12).flex_none().flex().items_center().justify_center().child(dot) : null;
  }

  icon(n, size = FACE_SIZE.sm) {
    const px = size >= FACE_SIZE.md ? FACE_SIZE.md : FACE_SIZE.sm;
    const f = n.address ? agentFace({ address: n.address, app: n.agent }, px, this.faceCtx ?? null) : null;
    if (f) return f;
    return sessionMark(n.program ?? (n.agent ? { name: n.agent } : null), px);
  }

  button(t, id, label, fn, key, icon) {
    return h_flex().id(id).h(22).px(6).gap(6).items_center().rounded(6).flex_none().cursor_pointer().text_size(12).text_color(t.muted)
      .hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click(fn)
      .when(Boolean(icon), (el) => el.child(svg(icon).size(12).text_color(t.dim)))
      .when(Boolean(label), (el) => el.child(label))
      .when(Boolean(key), (el) => el.child(div().text_size(11).text_color(t.dim).child(key)));
  }

  section(t, title, note) {
    return h_flex().gap(6).items_baseline().pb(6)
      .child(div().text_size(11).font_weight(700).text_color(t.muted).child(title.toUpperCase()))
      .when(Boolean(note), (el) => el.child(div().text_size(11).text_color(t.dim).child(note)));
  }

  tile(t, value, label) {
    return v_flex().flex_1().min_w(0).px(10).py(8).gap(1).rounded(8).bg(t.raised)
      .child(div().text_size(20).font_weight(600).text_color(t.foreground).child(String(value)))
      .child(div().truncate().text_size(11).text_color(t.dim).child(label));
  }

  barRow(t, id, label, value, share, color, onClick, sub, lead = null) {
    const W = SIDE - 32;
    return div().id(id).relative().h(24).w_full() .rounded(6).overflow_hidden().when(Boolean(onClick), (el) => el.cursor_pointer()
      .hover((s) => s.bg(t.hover)).on_click(onClick))
      .child(div().absolute().left(0).top(0).h_full().w(Math.max(2, W * Math.min(1, share))).bg(t.hover))
      .child(h_flex().absolute().left(0).top(0).size_full().px(8).gap(6).items_center()
        .when(Boolean(lead), (el) => el.child(lead))
        .when(!lead && Boolean(color), (el) => el.child(div().size(8).flex_none().rounded(4).bg(color)))
        .child(div().min_w(0).truncate().text_size(12).text_color(t.foreground).child(label))
        .when(Boolean(sub), (el) => el.child(div().flex_none().text_size(11).text_color(t.dim).child(sub)))
        .child(div().flex_1())
        .child(div().flex_none().text_size(12).text_color(t.muted).child(value)));
  }

  overviewSums(nodes, edges) {
    const key = `${this.data?.generated}|${nodes.map((n) => n.id).join(" ")}|${edges.length}`;
    if (this.sumsMemo?.key === key) return this.sumsMemo;
    const spaces = byName();
    for (const n of nodes) { const s = (spaces[n.space] ??= { name: n.space, n: 0, turns: 0 }); s.n++; s.turns += n.turns ?? 0; }
    const sp = Object.values(spaces).sort((a, b) => b.turns - a.turns || b.n - a.n);
    const talks = edges.filter((e) => e.kind === "msg");
    const used = [...nodes].filter((n) => n.turns).sort((a, b) => b.turns - a.turns).slice(0, 6);
    const conn = byName();
    for (const e of talks) for (const id of [e.a, e.b]) { const c = (conn[id] ??= { peers: 0, msgs: 0 }); c.peers++; c.msgs += e.count; }
    const connected = nodes.filter((n) => conn[n.id]).sort((a, b) => conn[b.id].msgs - conn[a.id].msgs).slice(0, 5);
    const agents = byName(), models = byName();
    for (const n of nodes) {
      agents[n.agent] = (agents[n.agent] ?? 0) + 1;
      for (const [m, k] of Object.entries(n.models ?? {})) models[m] = (models[m] ?? 0) + k;
    }
    this.sumsMemo = { key, sp, talks, used, conn, connected, agents, models };
    return this.sumsMemo;
  }

  overview(t, nodes, edges, colorOf) {
    const { sp, talks, used, conn, connected, agents, models } = this.overviewSums(nodes, edges);
    const mtotal = Object.values(models).reduce((s, k) => s + k, 0) || 1;
    const mlist = Object.entries(models).sort((a, b) => b[1] - a[1]);
    const mcolor = (i) => t[PALETTE[(i + 2) % PALETTE.length]] ?? t.accent;
    const pick = (id) => (_e, cx) => { this.sel = id; cx.notify(); };
    const maxTurns = used[0]?.turns || 1, maxMsgs = connected[0] ? conn[connected[0].id].msgs : 1, maxSpace = sp[0]?.turns || 1;
    return v_flex().gap(18)
      .child(h_flex().gap(8)
        .child(this.tile(t, sp.length, sp.length === 1 ? "space" : "spaces"))
        .child(this.tile(t, nodes.length, nodes.length === 1 ? "session" : "sessions"))
        .child(this.tile(t, talks.length, talks.length === 1 ? "link" : "links")))
      .child(v_flex()
        .child(this.section(t, "Most used", "turns · 14 days"))
        .children(used.map((n) => this.barRow(t, `u:${n.id}`, nameOf(n), String(n.turns), n.turns / maxTurns, null, pick(n.id), null, this.icon(n))))
        .when(!used.length, (el) => el.child(div().text_size(12).text_color(t.dim).child("No turns yet"))))
      .child(v_flex()
        .child(this.section(t, "Most connected", "hc messages"))
        .children(connected.map((n) => this.barRow(t, `c:${n.id}`, nameOf(n), `${conn[n.id].msgs}`, conn[n.id].msgs / maxMsgs, null, pick(n.id), `${conn[n.id].peers} ${conn[n.id].peers === 1 ? "peer" : "peers"}`, this.icon(n)))))
      .child(v_flex()
        .child(this.section(t, "Spaces", "by turns"))
        .children(sp.map((s) => this.barRow(t, `s:${s.name}`, s.name, String(s.turns), s.turns / maxSpace, colorOf(s.name), null, `${s.n}`, ((sp) => sp ? spaceTile(t, sp) : null)(spaces().find((x) => x.name === s.name))))))
      .child(v_flex().gap(6)
        .child(this.section(t, "Agents"))
        .child(h_flex().gap(12).text_size(12).text_color(t.muted)
          .children(Object.entries(agents).sort((a, b) => b[1] - a[1]).map(([a, k]) => h_flex().gap(6).items_center()
            .child(div().text_color(t.foreground).child(APP[a] ?? a)).child(div().text_color(t.dim).child(String(k))))))
        .when(mlist.length > 0, (el) => el
          .child(h_flex().mt(4).h(6).w_full().rounded_full().overflow_hidden()
            .children(mlist.map(([m, k], i) => div().h_full().w((SIDE - 32) * (k / mtotal)).bg(mcolor(i)))))
          .children(mlist.map(([m, k], i) => h_flex().gap(8).items_center().text_size(12)
            .child(div().size(8).rounded(4).bg(mcolor(i)))
            .child(div().text_color(t.foreground).child(modelName(m)))
            .child(div().flex_1())
            .child(div().text_color(t.dim).child(`${Math.round((k / mtotal) * 100)}%`))))
          .child(div().text_size(11).text_color(t.dim).child("Share of replies, last 14 days"))));
  }

  session(t, n, nodes, edges) {
    const byId = new Map(nodes.map((m) => [m.id, m]));
    const mine = edges.filter((e) => e.a === n.id || e.b === n.id).map((e) => ({ e, other: byId.get(e.a === n.id ? e.b : e.a) })).filter((x) => x.other);
    mine.sort((x, y) => (y.e.count ?? 0) - (x.e.count ?? 0));
    const word = (e) => (e.kind === "msg" ? `${e.count} msg · ${ago(e.last)}` : e.kind === "parent" ? (e.a === n.id ? "started it" : "started by") : e.label ?? "linked");
    const st = this.status(t, n.status, n.since);
    const ms = Object.entries(n.models ?? {}).sort((a, b) => b[1] - a[1]);
    return v_flex().gap(16)
      .child(h_flex().id("back").gap(4).items_center().cursor_pointer().text_size(12).text_color(t.dim).hover((s) => s.text_color(t.foreground))
        .on_click((_e, cx) => { this.sel = null; cx.notify(); })
        .child(svg(ICON("chevron-left")).size(12).text_color(t.dim)).child("Overview").child(keycap(t, "esc")))
      .child(v_flex().gap(4)
        .child(h_flex().gap(8).items_center()
          .when(Boolean(this.icon(n)), (el) => el.child(this.icon(n, 14)))
          .child(div().min_w(0).truncate().text_size(14).font_weight(600).text_color(t.foreground).child(nameOf(n)))
          .when(Boolean(st), (el) => el.child(st)))
        .child(div().truncate().text_size(12).text_color(t.muted).child(n.space))
        .child(div().truncate().text_size(12).text_color(t.dim).child(`${n.address} · ${(n.cwd ?? "").replace(/^\/Users\/[^/]+/, "~")}`))
        .when(Boolean(n.msg), (el) => el.child(div().pt(4).text_size(12).text_color(t.muted).child(n.msg))))
      .child(h_flex().gap(8)
        .child(this.tile(t, n.turns ?? "—", "turns"))
        .child(this.tile(t, n.out ? tokens(n.out) : "—", "output"))
        .child(this.tile(t, mine.length, "linked")))
      .when(ms.length > 0, (el) => el.child(v_flex().gap(4)
        .child(this.section(t, "Models", "14 days"))
        .children(ms.map(([m, k]) => h_flex().gap(8).text_size(12).child(div().text_color(t.foreground).child(modelName(m))).child(div().flex_1()).child(div().text_color(t.dim).child(`${k} replies`))))))
      .child(v_flex()
        .child(this.section(t, "Talks with", mine.length ? null : "no one yet"))
        .children(mine.slice(0, 8).map(({ e, other }) => h_flex().id(`d:${other.id}`).h(26).px(8).gap(6).items_center().rounded(6).cursor_pointer()
          .hover((s) => s.bg(t.hover))
          .on_click((_e, cx) => { this.sel = other.id; cx.notify(); })
          .child(div().min_w(0).truncate().text_size(12).text_color(t.foreground).child(nameOf(other)))
          .child(div().flex_1())
          .child(div().flex_none().text_size(12).text_color(t.dim).child(word(e))))))
      .child(h_flex().gap(4)
        .child(this.button(t, "d-go", "Go to", () => this.go(n), "↵", ICON("arrow-square-out")))
        .child(this.button(t, "d-addr", "Copy address", () => this.copy(n.address, n.address))));
  }

  render() {
    return this.draw();
  }

  split(name) { return; }

  draw() {
    if (this.off) return div();
    const t = theme();
    const bg = t.background ?? t.chrome;
    const ready = Boolean(this.data) && Boolean(this.fitted);
    const nodes = ready ? this.nodes().filter((n) => this.pos[n.id]) : [];
    const sc = this.scene(t, nodes), edges = sc.edges, degree = sc.degree;
    const focus = this.hover ?? this.sel, z = this.cam.zoom;
    const mine = focus ? edges.filter((e) => e.a === focus || e.b === focus) : [];
    const near = new Set(focus ? [focus, ...mine.flatMap((e) => [e.a, e.b])] : []);
    const colorOf = (space) => t[PALETTE[hash(family(space)) % PALETTE.length]] ?? t.accent;
    this.faceCtx = lists();
    this.split("data");

    const circles = [], groupLabels = [];
    for (const c of sc.circles) {
      const col = colorOf(c.space), lit = Boolean(focus) && [...near].some((id) => c.ids.has(id));
      circles.push(div().absolute().left(c.x - c.r).top(c.y - c.r).size(c.r * 2).rounded(c.r).bg(col + (lit ? "14" : "0b")).border(1).border_color(col + (lit ? "40" : "24")));
      groupLabels.push({ text: c.space, x: c.x, y: c.y - c.r - 9, rank: -1, color: focus && !lit ? t.dim : t.muted, bold: true });
    }

    this.split("circles");
    const paint = (g) => div().absolute().left(0).top(0).size_full().child(globalThis.window.paint_path(g.path, g.color));
    const lines = (focus ? sc.dimmed() : sc.normal).map(paint);
    for (const g of lineGroups(mine, sc.at, (e) => ({ color: sc.lineColor(e, true) + "dd", width: sc.width(e), dashed: e.kind !== "msg" }))) lines.push(paint({ color: g.color, path: this.path(g) }));

    this.split("lines");
    const dots = [], want = [...groupLabels];
    const rankOf = (n) => n.id === focus ? 0 : near.has(n.id) ? 1 : n.status === "blocked" ? 2 : n.status === "working" ? 3 : 4;
    for (const n of nodes) {
      const p = sc.pt[n.id], S = sc.size[n.id];
      const on = n.id === focus, dim = Boolean(focus) && !near.has(n.id);
      dots.push(div().absolute().left(p.x - S / 2).top(p.y - S / 2).size(S).opacity(dim ? 0.25 : 1)
        .when(on || n.id === this.sel, (el) => el.child(div().absolute().left(-4).top(-4).size(S + 8).rounded(6).border(2).border_color(on ? t.foreground : t.muted)))
        .child(this.icon(n, S)));
      want.push({ text: nameOf(n), x: p.x, y: p.y + S / 2 + 12, fx: p.x + S / 2 + 3, fy: p.y - 4, rank: rankOf(n), turns: n.turns ?? 0, node: n, dim,
        color: on || n.id === this.sel ? t.foreground : t.muted, bold: on });
    }
    this.split("faces");
    want.sort((a, b) => a.rank - b.rank || (b.turns ?? 0) - (a.turns ?? 0));
    for (const l of want) {
      const cut = this.shortName(l.text);
      l.text = cut.text;
      l.st = l.node ? statusLight(l.node.status, 1, l.node.since) : null;
      l.w = cut.w + 12 + (l.st ? 14 : 0); l.h = 17;
    }
    const { shown, lights } = placeNames(want), names = [];
    for (const l of lights) if (l.st) names.push(div().absolute().left(l.fx).top(l.fy).opacity(l.dim ? 0.35 : 1).child(l.st));
    for (const l of shown) {
      names.push(h_flex().absolute().left(l.box.x0).top(l.box.y0).w(l.w).h(l.h).px(6).gap(6).items_center().justify_center().rounded(4)
        .bg(bg + "d9").opacity(l.dim ? 0.35 : 1)
        .child(div().min_w(0).truncate().text_size(11).text_color(l.color).font_weight(l.bold ? 700 : 400).child(l.text))
        .when(Boolean(l.st), (el) => el.child(l.st)));
    }

    this.split("names");
    const foot = cardFoot(t)
      .child(keyHint(t, "Open", ["↵"])).child(keyHint(t, "Zoom", ["+", "−"])).child(keyHint(t, "Fit", ["0"]))
      .child(keyHint(t, "Refresh", ["r"])).child(keyHint(t, "Close", ["esc"]))
      .child(div().flex_1())
      .child(h_flex().gap(12).items_center().text_size(11).text_color(t.dim)
        .child(div().child("bigger face = more turns, 14 days"))
        .child(h_flex().gap(6).items_center().child(div().w(16).h(1.5).bg(t.dim)).child("hc messages"))
        .child(h_flex().gap(6).items_center().child(div().w(16).h(0).border_t(1).border_color(t.dim)).child("started / linked")));
    const board = div().id("graph").relative().flex_1().min_w(0).h_full().overflow_hidden()
      .on_size_change((size, cx) => {
        const zz = Number(settings()?.zoom) || 1, w = Math.round(size.width / zz), h = Math.round(size.height / zz);
        if (w !== this.BW || h !== this.BH) {
          const big = Math.abs(w - this.BW) > 60 || Math.abs(h - this.BH) > 60;
          this.BW = w; this.BH = h;
          if (!this.sized || (big && !this.moved)) { this.sized = true; this.fit(); }
          cx.notify();
        }
      })
      .on_mouse_down("left", (e, cx) => {
        const s = this.local(e);
        if (!s) return;
        const n = this.hit(s, nodes, degree);
        if (n && e.click_count === 2) return this.go(n);
        if (!n && e.click_count === 2) { this.drag = null; this.zoomBy(e.modifiers.shift ? 1 / 1.6 : 1.6, s); return cx.notify(); }
        this.drag = n ? { id: n.id, from: s, moved: false } : { pan: true, from: s, cam: { ...this.cam }, moved: false };
        this.h.focus();
      })
      .on_mouse_move((e, cx) => {
        const s = this.local(e);
        if (!s) return;
        const d = this.drag;
        if (d) {
          if (Math.hypot(s.x - d.from.x, s.y - d.from.y) > 3) d.moved = true;
          if (!d.moved) return;
          this.moved = true;
          if (d.pan) this.cam = { ...d.cam, x: d.cam.x - (s.x - d.from.x) / z, y: d.cam.y - (s.y - d.from.y) / z };
          else { const g = this.toGraph(s), p = this.pos[d.id]; if (p) { p.x = g.x; p.y = g.y; this.posGen = (this.posGen ?? 0) + 1; } this.alpha = Math.max(this.alpha, 0.3); this.animate(cx); }
          return cx.notify();
        }
        const h = this.hit(s, nodes, degree)?.id ?? null;
        if (h !== this.hover) { this.hover = h; cx.notify(); }
      })
      .on_mouse_up("left", (_e, cx) => {
        const d = this.drag;
        this.drag = null;
        if (d && !d.moved) this.sel = d.id ?? null;
        cx.notify();
      })
      .on_scroll_wheel((e, cx) => {
        const s = this.local(e);
        if (!s) return;
        const zooming = e.modifiers.platform || e.modifiers.control || Boolean(e.delta_lines);
        if (!zooming) {
          this.cam = { ...this.cam, x: this.cam.x - (e.delta.x || 0) / z, y: this.cam.y - (e.delta.y || 0) / z };
        } else {
          const dy = e.delta_lines ? e.delta_lines.y * 20 : e.delta.y || 0;
          const g = this.toGraph(s), zoom = Math.max(0.25, Math.min(3, z * Math.exp(dy * 0.01)));
          this.cam = { zoom, x: g.x - (s.x - this.BW / 2) / zoom, y: g.y - (s.y - this.BH / 2) / zoom };
        }
        this.moved = true;
        cx.notify();
      })
      .on_pinch((e, cx) => {
        const s = this.local(e) ?? undefined, d = Number(e.delta) || 0;
        if (!d) return;
        this.zoomBy(Math.max(0.5, Math.min(1.5, 1 + d)), s);
        cx.notify();
      })
      .children(circles).children(lines).children(dots).children(names)
      .when(ready, (el) => el.child(h_flex().absolute().right(12).bottom(10).h(28).px(2).gap(0).items_center().rounded(8).border(1).border_color(t.border).bg(bg)
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .child(h_flex().id("zoom-out").size(24).items_center().justify_center().rounded(6).cursor_pointer().text_size(14).text_color(t.muted)
          .hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click((_e, cx) => { this.zoomBy(1 / 1.25); cx.notify(); }).child("−"))
        .child(h_flex().id("zoom-fit").h(24).w(46).items_center().justify_center().rounded(6).cursor_pointer().text_size(12).text_color(t.muted)
          .hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click((_e, cx) => { this.fit(); this.moved = false; cx.notify(); })
          .child(`${Math.round(z * 100)}%`))
        .child(h_flex().id("zoom-in").size(24).items_center().justify_center().rounded(6).cursor_pointer().text_size(14).text_color(t.muted)
          .hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click((_e, cx) => { this.zoomBy(1.25); cx.notify(); }).child("+"))))
      .when(!ready, (el) => el.child(h_flex().absolute().size_full().items_center().justify_center().gap(6).text_color(t.dim)
        .child(div().text_size(16).font_weight(700).text_color(statusColor(t, "working", t.accent)).frames(SPIN, 80)).child("Reading sessions…")));

    this.split("board");
    const all = this.nodes();
    const working = all.filter((n) => n.status === "working").length, blocked = all.filter((n) => n.status === "blocked").length;
    const head = dialogHead(t, this, { mark: ICON("layers"), title: "Session map", onClose: () => closeOverlay(props().overlay), tail: [
      h_flex().flex_none().gap(6).items_center().text_size(12).text_color(t.muted).child(`${all.length} ${all.length === 1 ? "session" : "sessions"} · ${sc.circles.length} ${sc.circles.length === 1 ? "space" : "spaces"}`),
      ...(working > 0 ? [h_flex().flex_none().gap(4).items_center().text_size(11).text_color(t.dim).child(this.status(t, "working")).child(`${working} working`)] : []),
      ...(blocked > 0 ? [h_flex().flex_none().gap(4).items_center().text_size(11).text_color(t.blocked ?? t.foreground).child(this.status(t, "blocked")).child(`${blocked} ${blocked === 1 ? "needs" : "need"} you`)] : []),
      h_flex().id("refresh").h(24).px(6).items_center().rounded(6).cursor_pointer().text_size(11).text_color(t.dim)
        .hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click((_e, cx) => this.refresh(cx))
        .child(this.loading ? "Updating…" : this.data ? (ago(this.data.generated) === "now" ? "Updated just now" : `Updated ${ago(this.data.generated)} ago`) : ""),
    ] }).border_b(1).border_color(t.border);

    const out = card(v_flex().id("tower").track_focus(this.h).size_full().bg(bg).text_size(12).overflow_hidden(), t)
      .on_key_down((e, cx) => {
        if (e.modifiers.platform || e.modifiers.control) return;
        if (e.key === "escape") {
          if (this.sel) { cx.stop_propagation(); this.sel = null; return cx.notify(); }
          cx.stop_propagation();
          return closeOverlay(props().overlay);
        }
        if (e.key === "r") { cx.stop_propagation(); return this.refresh(cx); }
        if (e.key === "=" || e.key === "+") { cx.stop_propagation(); this.zoomBy(1.25); return cx.notify(); }
        if (e.key === "-") { cx.stop_propagation(); this.zoomBy(1 / 1.25); return cx.notify(); }
        if (e.key === "0") { cx.stop_propagation(); this.fit(); this.moved = false; return cx.notify(); }
        if (e.key === "f") { cx.stop_propagation(); this.fit(); this.moved = false; return cx.notify(); }
        if (e.key === "enter" && this.sel) { cx.stop_propagation(); const n = nodes.find((x) => x.id === this.sel); if (n) this.go(n); }
      })
      .child(head)
      .when(Boolean(this.err), (el) => el.child(div().px(16).py(4).text_size(11).text_color(statusColor(t, "blocked", t.ansi1)).child(this.err)))
      .child(h_flex().flex_1().min_h(0)
        .child(board)
        .child(div().id("side").w(SIDE).flex_none().h_full().overflow_y_scroll().border_l(1).border_color(t.border)
          .child(div().px(16).py(12).child(!ready ? div() : this.sel && nodes.some((n) => n.id === this.sel)
            ? this.session(t, nodes.find((n) => n.id === this.sel), nodes, edges)
            : this.overview(t, nodes, edges, colorOf)))))
      .when(Boolean(this.data), (el) => el.child(foot));
    this.split("head+side");
    return out;
  }
}

guard(ControlTower, "control-tower");

export { ControlTower as default, modelName, nameOf };
