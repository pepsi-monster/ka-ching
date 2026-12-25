// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { View, div, svg, image } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import { props, checking, shared, nextCommand, setShared, layout, machines, exec, home, appHome, theme, spaces, settings, window, agents, terminals, run } from 'herdr';
import { TIMED_AT } from './ours.js';
import { ORDER_KEY } from './order.js';
import { FAR_EVERY, FAR_ARGS, FAR_TIMEOUT, readFar, afterFar } from './far.js';
import { copyText } from './clipboard.js';
import { startClock, timedTool, stopClock } from './timedtool.js';
import { checkSample } from './checksample.js';
import { tabKeysInit, tabKeys, panelHead, headTool, stepTab } from './panelhead.js';
import { PANEL_SIZE, smallButton, panelButton } from './panel.js';
import { note, SECTION_GAP, sectionHead, HEAD_H, subHead, SUB_H, NOTE_H } from './heading.js';
import { fadeScroll } from './fade.js';
import { faceMap, face, agentKey } from './faces.js';
import { FACE_SIZE } from './marks.js';
import { spaceTile } from './spacetile.js';
import { headLineUnder } from './mode.js';
import { keynavInit, keynavFocus, keynavBegin, keynavPress, keynavKeys, keynavScroll, keynavGap, keynavMark, clampCursor, keynavLight } from './keynav.js';
import { iconButton } from './button.js';
import { filterInit, filterLeave, filterKey, filterBox, filterWords, filterLit, filterJump } from './filterbox.js';
import { actionMenuInit, actionMenuKey, drawActionMenu, toggleActionMenu } from './actionmenu.js';
import { startViewTask, redraw } from './viewtask.js';
import { afterDraw } from './afterdraw.js';
import { windowShown } from './onscreen.js';
import { guard } from './drawguard.js';
import { TIMED_CMD, goodSort, sortJobs, byMachine, readDue, readAnswer, afterRead, afterReadSwitches, isOn, goodId, press, actArgs, actAnswer, settle, canPress, instructions, tilde, SORTS, shortTime, troubles, roomAt, PX_WORDS, findIn, bySpace, waiting, ONLY_WHILE, outcomeWord, TOLD, targetName, rowWho, workingText, rowWhere, lastFired, statusLine, condition, afterWords, whenLines, actions, plainOutcome, runWords, runTime, detailRows, machineName, wrapLines, houseJob, readArgs, NAME } from './logic.js';
import { readLog, logPage, LOG_TABS, logDays, logArgs } from './log.js';
import { faceIndex, faceKind } from './facelogic.js';

const PANEL = "timed-panel";
const ICON = "mods/kchg-icons/clock.svg", REFRESH = "mods/timed/refresh.svg", SORT = "mods/kchg-icons/sort-ascending.svg";
const I = (name) => `mods/kchg-icons/${name}.svg`;
const PICTURES = new Map([["disk-almost-full", "mods/timed/disk-almost-full.svg"]]);
const pictureOf = (j) => (houseJob(j) ? PICTURES.get(j.far ? j.id.slice(j.far.length + 1) : j.id) : undefined);
const TEXT_X = PANEL_SIZE.side + PANEL_SIZE.mark + PANEL_SIZE.markGap;
const LINE = 16, ROW_H = 72, FACE_GAP = 12, ROW_X = PANEL_SIZE.side + FACE_SIZE.lg + FACE_GAP, TEXT_LH = 16;
const FOLDS = ["checks", "details"];
const RECENT = 3, LOG_STEP = 72;
const TICK = 5000;
const SAMPLE_WORDS = "There is no job with that id, so nothing was turned on or off this time";
const findNode = (n, id) => n?.id === id ? n : (n?.children ?? []).reduce((h, c) => h ?? findNode(c, id), null);
const badColor = (t) => t.ansi1 ?? t.blocked ?? t.accent;
const warnColor = (t) => t.ansi3 ?? t.working ?? t.accent;

function rowLayout(s, room) {
  if (s?.state !== "refused") return { words: null, lines: 0, h: ROW_H };
  const lines = wrapLines(s.error, room);
  return { words: s.error, lines, h: ROW_H + lines * TEXT_LH + 4 };
}

const CHANGED = (j) => (j.state === "proposed" ? "Its check file changed: turning it on takes it as it is now" : "Its check file changed: it won't run until you turn it on again");
const checkMarks = (j) => [j.check?.model ? `Its check calls an AI (${j.check.model})` : null, j.check?.changed ? CHANGED(j) : null].filter(Boolean);

class Timed extends View {
  init(_props, cx) {
    startViewTask(this, cx);
    if (props()?.engine) { this.engine = true; if (!checking()) startClock(this); return; }
    const own = null;
    this.cmd = Array.isArray(own) && own.length && own.every((x) => typeof x === "string") ? own : TIMED_CMD;
    this.w = 0;
    this.px = 0;
    this.counts = { draws: 0, closedDraws: 0, reads: 0, others: 0, acts: 0 };
    this.st = { data: null, at: 0, error: null, hint: null };
    this.sw = {};
    this.far = {};
    try { this.folded = JSON.parse(localStorage.getItem("folded") || "{}"); } catch (_e) { this.folded = {}; }
    this.peeked = {};
    this.openId = null;
    this.asking = null;
    this.pane = {};
    this.folds = {};
    this.log = null;
    this.reading = false;
    this.lastTry = 0;
    this.wasOpen = false;
    this.top = 0;
    this.fades = { top: true, bottom: false };
    keynavInit(this, cx, "timed", { commands: false, pointer: true });
    filterInit(this, cx, "Find a job");
    tabKeysInit(cx);
    this.sort = goodSort(shared("timed.sort"));
    actionMenuInit(this, () => (this.openId || !this.boxShown ? [] : SORTS.map(([id, label]) => ({ id: `sort-${id}`, section: "Sort", icon: SORT, label, on: id === this.sort, run: () => this.sortBy(id) }))
      .concat([{ id: "copy-how", section: "New", icon: I("copy"), label: "Copy instructions for a session", run: () => this.copyHow() }])), cx);
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (c === "focus") { keynavFocus(this); cx.notify(); }
        if (c === "refresh") this.readAll();
      }
    });
    if (checking()) {
      const c = checkSample();
      Object.assign(this, { st: c.st, sw: c.sw, far: c.far, peeked: c.peeked });
      return;
    }
    cx.spawn(async (cx) => {
      for (;;) {
        this.tick();
        await new Promise((done) => { this.wakeLoop = done; cx.timer.after(TICK, () => done()); });
        this.wakeLoop = null;
      }
    });
  }

  sortBy(id) { this.sort = goodSort(id); setShared("timed.sort", this.sort); this.top = 0; redraw(this); }
  sorted(d) {
    if (!d) return d;
    const min = Math.floor(Date.now() / 60000), by = this.order ??= new WeakMap(), o = by.get(d);
    if (o?.sort !== this.sort || o.min !== min) by.set(d, { sort: this.sort, min, data: { ...d, jobs: sortJobs(d.jobs, this.sort) } });
    return by.get(d).data;
  }
  byMachine() { return byMachine({ ...this.st, data: this.sorted(this.st.data) }, Object.fromEntries(Object.entries(this.far).map(([n, f]) => [n, { ...f, data: this.sorted(f.data) }])), Date.now(), shared(ORDER_KEY)); }

  job(id) { for (const d of [this.st.data, ...Object.values(this.far).map((f) => f.data)]) { const j = d?.jobs.find((x) => x.id === id); if (j) return j; } return null; }
  locked(j) { return Boolean(j.far) || this.away(); }
  away() { return false; }

  panelShown() { const n = findNode(layout(), PANEL); return Boolean(n && !n.hidden); }

  tick() {
    const open = windowShown() && this.panelShown();
    if (!open) { this.wasOpen = false; return; }
    if (!this.wasOpen) { this.wasOpen = true; this.lastTry = 0; }
    if (readDue({ open, reading: this.reading, lastTry: this.lastTry }, Date.now())) this.read();
    this.readOthers();
  }
  readAll() { this.read(); this.readOthers(); }

  readOthers() {
    const now = Date.now(), there = machines().filter((m) => m.name !== null && !Object.values(TIMED_AT).includes(m.name));
    for (const n of Object.keys(this.far)) if (!there.some((m) => m.name === n)) { delete this.far[n]; this.gone(); redraw(this); }
    for (const { name, layout } of there) {
      const f = this.far[name] ??= { tried: 0 };
      if (layout === "unavailable" && !f.reading) this.learn(name, { away: true }, f.tried);
      if (layout !== "ready" || f.reading || now - f.tried < FAR_EVERY) continue;
      Object.assign(f, { reading: true, tried: now });
      this.counts.others++;
      exec("sh", FAR_ARGS, { on: name, timeout: FAR_TIMEOUT }).catch(() => null).then((r) => { if (this.far[name] === f) this.learn(name, readFar(r, name, Date.now()), now); });
    }
  }
  learn(name, ans, tried) {
    const was = this.far[name], f = { ...afterFar(was, ans, Date.now()), tried, reading: false }, same = f.data === was.data && f.error === was.error;
    this.far[name] = f;
    if (!f.error) delete this.peeked[name];
    this.gone();
    if (!same) redraw(this);
  }
  gone() { if (this.openId && !this.job(this.openId)) this.back(); }

  async read() {
    if (this.reading) { this.readAgain = true; return; }
    this.reading = true;
    this.lastTry = Date.now();
    this.counts.reads++;
    redraw(this);
    let r = null;
    try { r = await timedTool(this.cmd, readArgs()); } catch (_e) { r = null; }
    const ans = readAnswer(r);
    this.st = afterRead(this.st, ans, Date.now());
    if (ans.data) {
      this.sw = afterReadSwitches(this.sw);
      for (const on of Object.keys(this.peeked)) if (!this.far[on]) delete this.peeked[on];
      this.gone();
      if (this.log) this.readLog();
    }
    this.reading = false;
    redraw(this);
    if (this.readAgain) { this.readAgain = false; this.read(); }
  }

  flip(job) { return this.act(job, isOn(job) ? "off" : "on"); }
  remove(job) { this.asking = null; return this.act(job, "rm"); }

  async act(job, want) {
    if (this.locked(job) || !goodId(job.id)) return;
    const { sw, go, act } = press(this.sw, job, want);
    if (!go) return;
    this.sw = sw;
    this.counts.acts++;
    redraw(this);
    let r = null;
    try { r = await timedTool(this.cmd, actArgs(act, job.id, job.seen)); } catch (_e) { r = null; }
    const ans = actAnswer(r), out = settle(this.sw, this.st.data, job.id, ans);
    this.sw = out.sw;
    this.st = { ...this.st, data: out.data };
    if (ans.ok && act === "rm" && this.openId === job.id) this.back();
    redraw(this);
    this.read();
  }

  open(id) {
    this.log = null;
    this.actions = null;
    if (this.findFocused) filterLeave(this);
    if (this.openId === null) { this.listTop = this.top; this.listCur = { cur: this.cur, key: this.curKey }; }
    this.openId = id;
    this.asking = null;
    this.pane = {};
    this.folds = {};
    this.cur = 0;
    redraw(this);
  }
  back() {
    if (this.openId === null) return;
    this.openId = null;
    this.log = null;
    this.asking = null;
    this.top = this.listTop ?? 0;
    this.cur = this.listCur?.cur ?? 0;
    this.curKey = this.listCur?.key;
    this.keySeen = this.curKey !== undefined;
    this.keys?.focus();
    redraw(this);
  }
  fold(name, open = !this.folds[name]) { this.folds = { ...this.folds, [name]: open }; redraw(this); }

  openLog() { const j = this.job(this.openId); if (!j || this.locked(j)) return; this.asking = null; this.log = { id: this.openId, tab: "all", rows: null, more: false, error: null, reading: false, page: 0, pane: {} }; redraw(this); this.readLog(); }
  closeLog() { this.log = null; redraw(this); }
  logTab(tab) { this.log = { ...this.log, tab, page: 0, pane: {} }; redraw(this); }
  logTurn(by) { this.log = { ...this.log, page: this.log.page + by, pane: {} }; redraw(this); }
  async readLog() {
    const id = this.log?.id;
    if (!id || this.log.reading) return;
    this.log.reading = true;
    let r = null;
    try { r = await timedTool(this.cmd, logArgs(id)); } catch (_e) { r = null; }
    if (this.log?.id !== id) return;
    const a = readLog(r);
    this.log = a.error ? { ...this.log, error: a.error, reading: false } : { ...this.log, rows: a.rows, more: a.more, error: null, reading: false };
    redraw(this);
  }
  logKey(e) {
    const p = this.log.pane, max = Math.max(0, (p.contentH ?? 0) - (p.viewH ?? 0)), top = p.scrollTop ?? 0, m = e.modifiers ?? {};
    const to = e.key === "home" || (e.key === "up" && m.platform) ? 0 : e.key === "end" || (e.key === "down" && m.platform) ? max : e.key === "down" ? top + LOG_STEP : e.key === "up" ? top - LOG_STEP : null;
    if (e.key === "escape" || e.key === "left") { this.closeLog(); return true; }
    if (to === null) return false;
    const at = logPage(this.log.rows ?? [], this.log.tab, this.log.page), plain = !m.platform;
    if (plain && e.key === "down" && at.older && p.viewH && top >= max - 1) { this.logTurn(1); return true; }
    if (plain && e.key === "up" && at.newer && top <= 1) { this.logTurn(-1); return true; }
    p.scrollTop = Math.max(0, Math.min(max, to));
    redraw(this);
    return true;
  }
  askRemove(id) { const j = this.job(id); if (!j || this.locked(j) || !canPress(this.sw[id])) return; this.asking = id; redraw(this); }
  cancelRemove() { this.asking = null; redraw(this); }

  copyHow() { copyText(instructions(tilde(`${appHome()}/mods/timed/SKILL.md`, home())), { body: "Paste it into a session and say what to watch" }); }

  async close() { if (this.engine) await stopClock(this); }

  render(cx) {
    if (this.engine) return div();
    const t = theme(), kb = keynavBegin(this);
    const pocket = shared("kchg-heading.pocket"), alone = shared("kchg-heading.alone"), room = shared("kchg-chat.room");
    const line = headLineUnder({ pocket, alone, room }), lonely = pocket === true && alone === PANEL;
    this.counts.draws++;
    if (!this.wasOpen) {
      this.counts.closedDraws++;
      const now = Date.now();
      if (now - (this.kickAt ?? 0) >= 1000) { this.kickAt = now; afterDraw(cx, () => this.tick()); }
    }
    const shown = this.openId ? this.job(this.openId) : null, trouble = this.trouble(t), m = this.byMachine(), open = spaces();
    this.boxShown = !shown && Boolean(m.waiting.length || m.groups.some((g) => g.jobs.length));
    this.fades = { top: this.boxShown || (!line && !trouble), bottom: false };
    const root = v_flex().id("timed").relative().size_full().min_h(0).overflow_hidden().bg(t.chrome).text_size(12).text_color(t.muted)
      .border_l(lonely ? 0 : 1).border_color(t.border)
      .track_focus(this.keys).on_mouse_down("left", () => keynavPress(this))
      .on_size_change((size, cx) => { const w = size.width / (Number(settings()?.zoom) || 1); if (Math.abs(w - this.w) >= 1) { this.w = w; cx.notify(); } })
      .on_key_down((e, cx) => {
        if (actionMenuKey(this, e, cx)) return;
        if (shown && this.log) { if (this.logKey(e)) cx.stop_propagation(); return; }
        if (shown && e.key === "escape") { cx.stop_propagation(); return this.asking ? this.cancelRemove() : this.back(); }
        if (!shown && this.boxShown && filterKey(this, e, cx)) return;
        keynavKeys(this, e, cx);
      })
      .when(Boolean(shown && this.log && kb), (el) => tabKeys(el, (back) => this.logTab(stepTab(LOG_TABS, this.log.tab, back))));
    root.child(panelHead(t, { id: "tj", icon: ICON, name: NAME.toUpperCase(), nameTip: `${NAME} · ${ONLY_WHILE}` , kb,
      tabs: shown && this.log ? LOG_TABS.map((id) => ({ id, label: id })) : [], tab: this.log?.tab, onTab: (id) => this.logTab(id),
      tools: [...(this.boxShown ? [headTool(t, "tj-sort", SORT, `Sort: ${SORTS.find(([id]) => id === this.sort)[1]} (⌘K)`, (_e, cx) => { toggleActionMenu(this); cx?.notify?.(); })] : []), headTool(t, "tj-refresh", REFRESH, this.reading ? "Reading…" : "Refresh", () => this.readAll())],
      live: true, closeIcon: I("x"), onClose: () => run("layout.hide", { id: PANEL }), lineUnder: line }));
    root.child(this.sample());
    if (this.boxShown) root.child(filterBox(t, this.finder, { focused: this.findFocused, underLine: line, onJump: (where, cx) => filterJump(this, where, cx) }));
    if (trouble) root.child(trouble);
    if (!this.st.data && !m.groups.length) {
      keynavScroll(this, "tj-rows", []);
      return root.child(this.st.error ? div() : note(t, "Reading the timed list…", { indent: TEXT_X }));
    }
    const mark = this.marks(t, this.boxShown || Boolean(shown), open);
    if (shown && this.log) {
      keynavScroll(this, "tj-rows", []);
      return root.child(this.logView(t, shown));
    }
    if (shown) return root.child(this.detail(t, shown, mark, kb, this.seenBy(shown)));
    return root.child(this.list(t, m, mark, kb, open))
      .when(Boolean(this.actions), (el) => el.child(drawActionMenu(t, this, "Jobs")));
  }

  seenBy(j) {
    const f = j.far ? this.far[j.far] : this.st, d = f.data, away = j.far ? Boolean(f.error) : this.away();
    return { dim: Boolean(f.error), at: away ? shortTime(new Date(f.at).toISOString()) : null, running: d.clock.running && d.near !== false, home: d.home };
  }
  nameOf(on) { return on ?? (window()?.platform === "macos" ? "This Mac" : "This computer"); }
  isOpen(g) { return g.stale ? this.peeked[g.on ?? ""] === true : this.folded[g.on ?? ""] !== true; }
  foldMachine(g, to) {
    const on = g.on ?? "", open = to ?? !this.isOpen(g);
    if (g.stale) this.peeked = { ...this.peeked, [on]: open };
    else { this.folded = { ...this.folded, [on]: !open }; try { localStorage.setItem("folded", JSON.stringify(this.folded)); } catch (_e) { } }
    redraw(this);
  }

  trouble(t) {
    const lines = this.away() ? [] : troubles(this.st).map((l) => [l, false]);
    if (this.st.error && true) {
      lines.push([this.st.error, false]);
      if (this.st.hint) lines.push([this.st.hint, true]);
      if (this.st.data && this.st.at) lines.push([`Showing the list as read at ${shortTime(new Date(this.st.at).toISOString())}`, true]);
    }
    if (!lines.length) return null;
    return h_flex().id("tj-trouble").flex_none().mx(PANEL_SIZE.side).mt(6).mb(6).px(8).py(6).gap(PANEL_SIZE.markGap).items_start().rounded(PANEL_SIZE.radius).bg(t.raised)
      .child(svg(I("triangle-alert")).size(PANEL_SIZE.icon).flex_none().mt(2).text_color(warnColor(t)))
      .child(v_flex().flex_1().min_w(0).gap(2).text_size(12).line_height("16px").text_color(t.muted)
        .children(lines.map(([l, small]) => div().min_w(0).when(small, (el) => el.text_size(11).text_color(t.dim)).child(String(l).replace(/\.$/, "")))));
  }

  sample() {
    return div().absolute().top(0).left(0).invisible()
      .child(div().absolute().top(0).left(0).flex_none().whitespace_nowrap().text_size(11).on_size_change((size, cx) => {
        const px = size.width / (Number(settings()?.zoom) || 1) / SAMPLE_WORDS.length;
        if (Math.abs(px - this.px) >= 0.05) { this.px = px; cx.notify(); }
      }).child(SAMPLE_WORDS));
  }

  marks(t, any, open) {
    const all = any ? agents() : [], terms = any ? terminals() : [], faces = any ? faceMap() : {}, index = faceIndex(all, terms), seats = new Map(), on = new Map(open.map((s) => [s.id, this.far[s.machine] ? s.machine : ""]));
    const plain = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
    for (const a of index.first.values()) { const k = `${on.get(a.space) ?? ""}\n${plain(a.space_name)} / ${plain(a.tab_name)}`; if (!seats.has(k)) seats.set(k, a); }
    return (j, size) => {
      const a = seats.get(`${j.far ?? ""}\n${plain(j.target)}`), own = a && face(agentKey(a, all, terms), faceKind(a.app, a.program), size, faces);
      if (own) return own;
      const picture = pictureOf(j), small = size === FACE_SIZE.sm;
      if (picture) return image(picture).w(size).h(size).flex_none();
      const icon = svg(I("terminal")).size(small ? PANEL_SIZE.icon : 20).flex_none().text_color(t.muted);
      return small ? icon : div().size(size).flex_none().rounded(8).bg(t.raised).flex().items_center().justify_center().child(icon);
    };
  }

  list(t, m, mark, kb, open) {
    const room = roomAt((this.w || 400) - ROW_X - PANEL_SIZE.side, this.px || PX_WORDS), rows = [], q = filterWords(this), found = findIn(m, q);
    const parts = found.groups.map((g) => ({ g, open: Boolean(q) || !m.heads || this.isOpen(g), list: bySpace(g.jobs, m.heads ? null : this.nameOf(g.on)) }));
    const lit = filterLit(this, [...found.waiting, ...parts.flatMap((p) => (p.open ? p.list.flatMap((s) => s.jobs) : []))].map((j) => j.id));
    const gap = () => { if (rows.length) { rows.push(div().h(SECTION_GAP).flex_none()); keynavGap(this, SECTION_GAP); } };
    const section = (s, g) => {
      const named = s.space === null ? [] : open.filter((x) => String(x.name ?? "").trim() === s.space.trim()), at = named.find((x) => (x.machine ?? null) === g.on) ?? (g?.far ? null : named[0]);
      if (g && m.heads) {
        if (s.name !== null) {
          rows.push(subHead(t, { name: s.name, count: s.jobs.length, indent: PANEL_SIZE.side, lead: this.slot(at ? spaceTile(t, at) : svg(I("folder")).size(12).flex_none().text_color(t.dim)) }));
          keynavGap(this, SUB_H);
        }
      } else {
        rows.push(sectionHead(t, { id: `tj-h-${s.key}`, name: s.name, count: s.jobs.length, open: null, px: PANEL_SIZE.side, slot: PANEL_SIZE.mark,
          lead: at ? spaceTile(t, at) : undefined, icon: s.space === null ? I("hand-waving") : I("folder"), color: s.space === null ? t.accent : undefined }));
        keynavGap(this, HEAD_H);
      }
      for (const j of s.jobs) {
        const sw = this.sw[j.id], lay = rowLayout(sw, room);
        const on = !m.heads ? null : g ? "" : j.machine ? machineName(j.machine) : this.nameOf(null).toUpperCase();
        rows.push(this.row(t, j, sw, lay, { who: mark(j, FACE_SIZE.lg), space: s.space, home: this.st.data?.home, on }, g ? g.stale || Boolean(this.st.error && !g.far) : Boolean(this.st.error)).when(j.id === lit, (el) => el.bg(t.selected)));
        keynavMark(this, rows, { key: j.id, job: j, enter: () => this.open(j.id) }, kb && !this.findFocused, t, lay.h);
      }
    };
    for (const s of waiting(found.waiting)) section(s, null);
    for (const { g, open: shown, list } of parts) {
      gap();
      if (m.heads) this.machineHead(t, rows, g, shown, kb, q);
      if (shown) list.forEach((s, i) => { if (i) gap(); section(s, g); });
    }
    if (!rows.length && q) {
      rows.push(note(t, "No job matches"));
      keynavGap(this, 36);
    } else if (!rows.length) {
      rows.push(div().flex_none().pl(TEXT_X).pr(PANEL_SIZE.side).py(4).text_size(12).line_height("16px").text_color(t.dim)
        .child("No timed jobs yet. Ask a session to watch something on a schedule."));
      keynavGap(this, 40);
    }
    if (!q && this.st.data) rows.push(v_flex().flex_none().pt(SECTION_GAP).pb(8).pl(TEXT_X).pr(PANEL_SIZE.side).gap(8).items_start()
      .child(div().min_w(0).text_size(11).line_height("16px").text_color(t.dim).child(ONLY_WHILE))
      .child(smallButton(t, "tj-copy-how", "Copy instructions for a session", () => this.copyHow(), { icon: I("copy") })));
    return keynavScroll(this, "tj-rows", rows);
  }

  machineHead(t, rows, g, open, kb, q) {
    const folds = g.jobs.length > 0, key = g.on ?? "";
    rows.push(sectionHead(t, { id: `tj-m-${key || "here"}`, name: this.nameOf(g.on), count: folds ? g.jobs.length : null, open: folds ? open : null, onToggle: folds ? () => this.foldMachine(g) : undefined,
      icon: I(g.on === null ? "monitor" : "server"), iconColor: g.stale ? t.dim : t.accent, color: g.stale ? t.dim : undefined, px: PANEL_SIZE.side, slot: PANEL_SIZE.mark }));
    if (folds && !q) keynavMark(this, rows, { key: `on:${key}`, enter: () => this.foldMachine(g), left: () => this.foldMachine(g, false), right: () => this.foldMachine(g, true) }, kb && !this.findFocused, t, HEAD_H);
    else keynavGap(this, HEAD_H);
    if (!g.line) return;
    rows.push(div().id(`tj-m-${key || "here"}-line`).flex_none().when(Boolean(g.tip), (el) => el.tooltip(g.tip)).child(note(t, g.line, { indent: TEXT_X })));
    keynavGap(this, NOTE_H);
  }

  row(t, j, s, lay, { who, space, home, on }, stale) {
    const out = outcomeWord(j), locked = this.locked(j), later = locked && j.state === "proposed", working = s?.state === "working", off = j.state === "off", at = () => h_flex().h(LINE).flex_none().gap(8).items_center().min_w(0);
    return v_flex().id(`tj-${j.id}`).h(lay.h).flex_none().cursor_pointer()
      .hover((st) => st.bg(t.hover)).when(stale, (el) => el.opacity(0.5))
      .on_click((_e, _cx) => this.open(j.id))
      .child(h_flex().h(ROW_H).flex_none().px(PANEL_SIZE.side).gap(FACE_GAP).items_center()
        .child(div().id(`tj-${j.id}-who`).size(FACE_SIZE.lg).flex_none().when(off, (el) => el.opacity(0.5))
          .tooltip(j.acts.includes("wake") ? `${j.acts.length > 1 ? `Tells you ${TOLD} and wakes` : "Wakes"} ${targetName(j)}` : `Added by ${targetName(j)}; ${j.far ? "shows a notice there" : `tells you ${TOLD} itself`}`).child(who))
        .child(v_flex().flex_1().min_w(0).gap(4)
          .child(at().child(div().id(`tj-${j.id}-title`).flex_1().min_w(0).truncate().when(Boolean(j.when), (el) => el.tooltip(j.when)).text_size(13).font_weight(600).text_color(off ? t.dim : t.foreground).child(j.title))
            .when(checkMarks(j).length > 0, (el) => el.child(div().id(`tj-${j.id}-changed`).flex_none().tooltip(checkMarks(j).join(". "))
              .child(svg(I("file-text")).size(PANEL_SIZE.icon).text_color(warnColor(t)))))
            .when(!later, (el) => el.child(!locked ? this.toggle(t, j, s) : div().id(`tj-${j.id}-state`).flex_none().text_size(11).text_color(t.dim).child(j.state === "on" ? "On" : "Off"))))
          .child(at().child(div().flex_1().min_w(0).truncate().text_size(12).text_color(off ? t.dim : t.muted).child(rowWho(j, space)))
            .when(working, (el) => el.child(div().flex_none().text_size(11).text_color(t.accent).child(workingText(s))))
            .when(!working && later, (el) => el.child(div().id(`tj-${j.id}-state`).flex_none().text_size(11).text_color(t.dim).child("Not on yet")))
            .when(!working && !later && Boolean(j.last_outcome), (el) => el.child(div().id(`tj-${j.id}-out`).flex_none().whitespace_nowrap().text_size(11)
              .text_color(out.bad && !off ? badColor(t) : t.dim).tooltip(out.tip).child(out.text))))
          .child(at().child(div().flex_1().min_w(0).truncate().text_size(11).text_color(t.dim).child(rowWhere(j, home, on))))))
      .when(Boolean(lay.words), (el) => el.child(div().h(lay.lines * TEXT_LH + 4).flex_none().pl(ROW_X).pr(PANEL_SIZE.side).min_w(0)
        .text_size(11).line_height(`${TEXT_LH}px`).text_color(badColor(t)).child(lay.words)));
  }

  toggle(t, j, s) {
    const working = s?.state === "working", on = working ? s.act === "on" : isOn(j), can = canPress(s);
    const tip = working ? workingText(s) : j.state === "proposed" ? (j.check ? `Turn on: it runs ${tilde(j.check.path, home())}` : "Turn on (your approval)") : on ? "Turn off" : "Turn on";
    return div().id(`tj-${j.id}-sw`).w(28).h(16).flex_none().rounded_full().p(2).flex().items_center()
      .bg(on ? t.accent : t.hover).when(on, (el) => el.justify_end())
      .when(!can, (el) => el.opacity(0.5))
      .when(can, (el) => el.cursor_pointer())
      .on_click((_e, cx) => { cx.stop_propagation(); if (can) this.flip(j); })
      .tooltip(tip)
      .child(div().size(12).rounded_full().bg(on ? t.background : t.muted));
  }

  detail(t, j, mark, kb, seen) {
    const top = v_flex().flex_none().w_full().on_size_change((size, cx) => this.measured("top", size, cx))
      .child(v_flex().flex_none().px(PANEL_SIZE.side).py(12).gap(12).child(this.about(t, j, seen)).child(this.flow(t, j, mark, seen.home)))
      .child(sectionHead(t, { id: "tj-h-runs", name: "Last runs", detail: lastFired(j), open: null, px: PANEL_SIZE.side, icon: ICON, slot: PANEL_SIZE.mark }))
      .when(j.recent.length > 0, (el) => el
        .children(j.recent.slice(0, RECENT).map((r, i) => this.run(t, j, r, i))));
    const folds = v_flex().flex_none().w_full().pb(SECTION_GAP), names = FOLDS.filter((n) => n !== "checks" || j.check || j.prompt);
    let y = this.pane.top ?? 0;
    if (j.recent.length && !this.locked(j)) {
      const rows = [this.allRuns(t)];
      this.y = y;
      keynavMark(this, rows, { key: "runs", enter: () => this.openLog(), right: () => this.openLog() }, kb, t, HEAD_H);
      folds.child(rows[0]);
      y += HEAD_H;
    }
    for (const name of names) {
      const open = this.folds[name] === true, rows = [this.foldHead(t, j, name, open)], i = this.nav.length;
      y += SECTION_GAP;
      this.y = y;
      keynavMark(this, rows, { key: `fold:${name}`, enter: () => { this.cur = i; this.fold(name); }, right: () => this.fold(name, true), left: () => this.fold(name, false) }, kb, t, HEAD_H);
      folds.child(div().h(SECTION_GAP).flex_none()).child(rows[0]);
      if (open) folds.child(this.opened(t, j, name));
      y += HEAD_H + (open ? this.pane[name] ?? 0 : 0);
    }
    this.landing = false;
    clampCursor(this);
    keynavLight(this);
    this.follow = this.follow && !this.showRow(this.nav[this.cur]);
    const body = v_flex().w_full().flex_none().when(seen.dim, (el) => el.opacity(0.5)).child(top).child(folds);
    return v_flex().flex_1().min_h(0).child(this.place(t, j, () => this.back()))
      .child(fadeScroll(this.pane, `tj-read-${j.id}`, body, t.chrome, { top: false, bottom: false }))
      .child(this.locked(j) ? this.lockedFoot(t, j, seen) : this.foot(t, j));
  }

  place(t, j, back) {
    return h_flex().h(32).flex_none().px(8).gap(6).items_center().border_b(1).border_color(t.border)
      .child(iconButton(t, "tj-back", I("chevron-left"), "Back (Esc)", (_e, _cx) => back(), { size: "md", color: t.muted }))
      .child(div().id("tj-title").flex_1().min_w(0).truncate().text_size(13).font_weight(600).text_color(t.foreground).tooltip(j.title).child(j.title));
  }
  allRuns(t) {
    return h_flex().id("tj-all-runs").h(HEAD_H).flex_none().pl(TEXT_X).pr(PANEL_SIZE.side).gap(8).items_center().cursor_pointer().hover((st) => st.bg(t.hover))
      .on_click((_e, _cx) => this.openLog())
      .child(div().flex_1().min_w(0).text_size(12).text_color(t.muted).child("All runs"))
      .child(svg(I("chevron-right")).size(PANEL_SIZE.icon).flex_none().text_color(t.dim));
  }

  logView(t, j) {
    const l = this.log, at = logPage(l.rows ?? [], l.tab, l.page), days = logDays(at.rows, j), list = v_flex().flex_none().w_full().pb(SECTION_GAP);
    if (l.error) list.child(div().pt(SECTION_GAP).flex_none().child(note(t, l.error, { indent: TEXT_X, wrap: true })));
    if (!l.rows && !l.error) list.child(div().pt(SECTION_GAP).flex_none().child(note(t, "Reading the log…", { indent: TEXT_X })));
    if (l.rows && !days.length) list.child(div().pt(SECTION_GAP).flex_none().child(note(t, l.tab === "fired" ? "Nothing has fired yet" : "No runs yet", { indent: TEXT_X })));
    const turn = (id, words, by) => h_flex().id(id).h(HEAD_H).mt(SECTION_GAP).flex_none().pl(TEXT_X).pr(PANEL_SIZE.side).items_center().cursor_pointer().hover((st) => st.bg(t.hover))
      .on_click((_e, _cx) => this.logTurn(by)).child(div().text_size(12).text_color(t.muted).child(words));
    if (at.newer) list.child(turn("tj-log-newer", "Newer runs", -1));
    for (const d of days) list.child(v_flex().flex_none().pt(SECTION_GAP).child(subHead(t, { name: d.day, indent: TEXT_X })).children(d.rows.map((r) => this.logRow(t, r))));
    if (at.older) list.child(turn("tj-log-older", "Older runs", 1));
    if (l.more && !at.older) list.child(div().pt(SECTION_GAP).flex_none().child(note(t, "Runs before these aren't shown", { indent: TEXT_X })));
    return v_flex().flex_1().min_h(0).child(this.place(t, j, () => this.closeLog()))
      .child(fadeScroll(l.pane, `tj-log-${j.id}-${l.tab}-${at.page}`, list, t.chrome, { top: false }));
  }
  logRow(t, r) {
    const color = r.tone === "bad" ? badColor(t) : r.tone === "fired" ? t.accent : t.muted, small = (words, c, px = 11) => div().min_w(0).text_size(px).line_height("16px").text_color(c).child(words);
    const quote = (l) => (l.words ? [v_flex().mt(2).pl(8).border_l(1).border_color(t.border).children(l.words.split("\n").map((w) => small(w, t.muted, 12)))] : l.gone ? [small("Words no longer kept", t.dim)] : []);
    return v_flex().id(`tj-log-${r.key}`).flex_none().pl(TEXT_X).pr(PANEL_SIZE.side).py(4).gap(2).when(Boolean(r.tip), (el) => el.tooltip(r.tip))
      .child(h_flex().gap(8).items_start().line_height("16px")
        .child(div().flex_1().min_w(0).text_size(12).text_color(color).child(r.text))
        .child(div().flex_none().whitespace_nowrap().text_size(11).text_color(t.dim).child(r.time)))
      .children(r.told ? [small(r.told.text, r.told.bad ? badColor(t) : t.dim), ...quote(r.told)] : [])
      .children(r.notes.map((n) => small(n.text, n.bad ? badColor(t) : t.dim)))
      .children(quote(r));
  }

  measured(part, size, cx) {
    const h = size.height / (Number(settings()?.zoom) || 1);
    if (Math.abs(h - (this.pane[part] ?? 0)) >= 1) { this.pane[part] = h; cx.notify(); }
  }
  showRow(row) {
    const seen = this.pane.viewH;
    if (!row || !seen || !this.pane.top) return false;
    this.pane.scrollTop = Math.max(0, Math.max(row.y + row.h + 8 - seen, Math.min(this.pane.scrollTop ?? 0, row.y)));
    return true;
  }

  about(t, j, seen) {
    const s = statusLine(j, Date.now(), seen.running, seen.at), bad = s.tone === "bad";
    const lead = bad ? svg(I("triangle-alert")).size(PANEL_SIZE.icon).flex_none().text_color(badColor(t))
      : div().size(6).flex_none().rounded_full().bg(s.tone === "wait" ? t.accent : s.tone === "on" ? t.muted : t.dim);
    return h_flex().id("tj-status").flex_none().gap(PANEL_SIZE.markGap).items_start().text_size(12).line_height("16px")
      .when(Boolean(j.last_outcome), (el) => el.tooltip(outcomeWord(j).tip))
      .child(this.slot(lead))
      .child(div().flex_1().min_w(0).text_color(bad ? badColor(t) : s.tone === "wait" ? t.accent : s.tone === "on" ? t.foreground : t.muted).child(s.text));
  }
  slot(mark) { return div().w(PANEL_SIZE.mark).h(16).flex_none().flex().items_center().justify_center().child(mark); }

  flow(t, j, mark, home) {
    const block = (id, name) => v_flex().id(id).flex_none().p(12).gap(8).rounded(PANEL_SIZE.radius).bg(t.raised).child(div().text_size(11).line_height("16px").font_weight(700).text_color(t.muted).child(name));
    const text = (words, c) => div().min_w(0).text_size(12).line_height("16px").text_color(c).child(words);
    const line = (lead, title, sub) => h_flex().items_start().gap(PANEL_SIZE.markGap).child(this.slot(lead))
      .child(v_flex().flex_1().min_w(0).gap(2).child(div().min_w(0).text_size(12).line_height("16px").font_weight(600).text_color(t.foreground).child(title)).when(Boolean(sub), (el) => el.child(text(sub, t.muted))));
    const icon = (name, c = t.muted) => svg(I(name)).size(14).flex_none().text_color(c), said = condition(j), after = afterWords(j);
    const when = block("tj-when", "WHEN").child(line(icon("clock"), ...whenLines(j, home)));
    if (said) when.child(h_flex().items_start().gap(PANEL_SIZE.markGap).child(div().pt(2).flex_none().child(this.slot(icon("search")))).child(div().flex_1().min_w(0).text_size(13).line_height("20px").text_color(t.foreground).child(said)));
    if (j.check?.model) when.child(h_flex().items_start().gap(PANEL_SIZE.markGap).child(this.slot(icon("triangle-alert", warnColor(t)))).child(div().flex_1().min_w(0).child(text(`Its check calls an AI: ${j.check.model}`, warnColor(t)))));
    if (j.check) when.child(this.file(t, j, icon));
    const then = block("tj-then", "THEN").children(actions(j).map((a) => line(a.kind === "wake" || pictureOf(j) ? mark(j, FACE_SIZE.sm) : icon("message-square"), a.title, a.sub)));
    if (after) then.child(div().h(1).flex_none().bg(t.border)).child(div().min_w(0).text_size(13).line_height("20px").text_color(j.then ? t.foreground : t.muted).child(after));
    return v_flex().flex_none().gap(4).child(when).child(h_flex().h(16).flex_none().justify_center().items_center().child(icon("arrow-down", t.dim))).child(then);
  }

  file(t, j, icon) {
    const words = (s, c) => div().min_w(0).text_size(12).line_height("16px").text_color(c).child(s);
    return h_flex().id("tj-check").items_start().gap(PANEL_SIZE.markGap).child(this.slot(icon("file-text")))
      .child(v_flex().flex_1().min_w(0).gap(2).child(words(tilde(j.check.path, home()), t.muted)).children(checkMarks(j).map((m) => words(m, warnColor(t)))))
      .children(j.far ? [] : [iconButton(t, "tj-check-copy", I("copy"), "Copy the path", () => copyText(j.check.path), { size: "sm" }),
        iconButton(t, "tj-check-open", I("arrow-square-out"), "Open the check as text", () => { exec("open", ["-t", j.check.path]).catch(() => {}); }, { size: "sm" })]);
  }

  run(t, j, r, i) {
    const p = plainOutcome(r.outcome), told = p.text === "woke" || p.text === "told you";
    return h_flex().id(`tj-run-${i}`).h(24).flex_none().pl(TEXT_X).pr(PANEL_SIZE.side).gap(8).items_center().tooltip(r.outcome)
      .child(div().flex_1().min_w(0).truncate().text_size(12).text_color(p.bad ? badColor(t) : told ? t.accent : t.muted).child(runWords(r.outcome, targetName(j), j)))
      .child(div().flex_none().text_size(11).text_color(t.dim).child(runTime(r.ts)));
  }

  foldHead(t, j, name, open) {
    const changed = !open && name === "checks" && j.check?.changed === true;
    return sectionHead(t, { id: `tj-fold-${name}`, name: name !== "checks" ? name : j.check ? "How it checks" : "Instructions", open, px: PANEL_SIZE.side, icon: I(name !== "checks" ? "settings" : j.check ? "file-text" : "note-pencil"), slot: PANEL_SIZE.mark,
      detail: changed ? "check file changed" : null, detailColor: warnColor(t),
      onToggle: () => { this.cur = this.nav.findIndex((r) => r.key === `fold:${name}`); this.fold(name); } });
  }
  opened(t, j, name) {
    const box = v_flex().flex_none().w_full().pl(TEXT_X).pr(PANEL_SIZE.side).py(4).gap(4).on_size_change((size, cx) => this.measured(name, size, cx));
    const row = (id, label, tip, ...words) => h_flex().id(id).items_start().gap(8).line_height("16px").when(Boolean(tip), (el) => el.tooltip(tip))
      .child(div().w(80).flex_none().text_size(11).text_color(t.dim).child(label)).child(v_flex().flex_1().min_w(0).text_size(12).text_color(t.muted).children(words));
    if (name === "details") return box.children(detailRows(j).map(([label, words, tip], i) => row(`tj-more-${i}`, label, tip, words)));
    if (j.check) box.child(row("tj-file", "Code file", j.check.path, div().min_w(0).child(j.check.path.split("/").pop() || j.check.path),
      ...checkMarks(j).map((m) => h_flex().gap(4).items_start().text_size(11).text_color(warnColor(t)).child(div().h(16).flex_none().flex().items_center().child(svg(I("triangle-alert")).size(PANEL_SIZE.icon).flex_none())).child(div().flex_1().min_w(0).child(m))),
      ...(j.check.looked === false ? [div().text_size(11).text_color(t.dim).child("Not looked at for AI")] : [])));
    if (j.prompt) box.child(j.check ? row("tj-prompt", "Instructions", null, div().min_w(0).child(j.prompt)) : div().id("tj-prompt").min_w(0).text_size(12).text_color(t.muted).child(j.prompt));
    return box;
  }

  lockedFoot(t, j, seen) {
    return h_flex().id("tj-locked").h(PANEL_SIZE.bar).flex_none().px(PANEL_SIZE.side).items_center().border_t(1).border_color(t.border).text_size(12).text_color(t.dim)
      .child(div().min_w(0).truncate().child(seen.at ? `Can't be reached · as seen at ${seen.at}` : `Turned on and off on ${machineName(j.machine)}`));
  }

  foot(t, j) {
    const s = this.sw[j.id], working = s?.state === "working", refused = s?.state === "refused";
    const bar = this.asking === j.id
      ? h_flex().id("tj-ask").h(PANEL_SIZE.bar).flex_none().px(PANEL_SIZE.side).gap(6).items_center().border_t(refused ? 0 : 1).border_color(t.border)
        .child(div().flex_1().min_w(0).truncate().text_size(12).text_color(t.foreground).child("Remove this job?"))
        .child(smallButton(t, "tj-no", "Cancel", () => this.cancelRemove()))
        .child(smallButton(t, "tj-yes", "Remove", () => this.remove(j), { primary: true }))
      : panelButton(t, "tj-flip", { label: working ? workingText(s) : isOn(j) ? "Turn off" : "Turn on", enabled: !working, quiet: isOn(j), line: !refused,
        onClick: () => this.flip(j), tail: iconButton(t, "tj-rm", I("trash"), "Remove", () => this.askRemove(j.id), { size: "lg" }) });
    if (!refused) return bar;
    return v_flex().flex_none().border_t(1).border_color(t.border)
      .child(div().min_w(0).px(PANEL_SIZE.side).pt(8).text_size(12).line_height("16px").text_color(badColor(t)).child(s.error)).child(bar);
  }
}

guard(Timed, "timed");

export { checkMarks, Timed as default, rowLayout };
