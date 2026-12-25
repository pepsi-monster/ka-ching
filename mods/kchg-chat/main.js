// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { View, div, image, svg } from 'gpui-kit';
import { v_flex, h_flex, Textarea, TextView, InputState, TextareaState } from 'gpui-base';
import { shared, nextCommand, layout, exec, setShared, run, theme, settings, home, machines, agents, terminals, panes, spaces } from 'herdr';
import { sessionStatuses } from './tree.js';
import { keynavInit, keynavFocus, keynavKeys, keynavBegin, keynavPress, keynavGap, keynavMark, keynavScroll, keynavBoxFocus, keynavBoxBlur, keynavGive as keynavGive$1 } from './keynav.js';
import { tabKeysInit, tabKeys, panelHead, headTool, panelBar, stepTab } from './panelhead.js';
import { PANEL_SIZE, smallButton, jumpPill } from './panel.js';
import { jumpKeysInit, jumpTo, jumpActions } from './jump.js';
import { filterBox } from './filterbox.js';
import { iconButton } from './button.js';
import { note, sectionHead, HEAD_H } from './heading.js';
import { took, stamp, dayLabel, clock } from './time.js';
import { agentFace, face, OWNER_KEY, ownerFace, markStack, faceMap, STACK_ROOMY, STACK_TIGHT } from './faces.js';
import { statusLight, FACE_SIZE, statusColor, BIG_COL, askSprite } from './marks.js';
import { loadProfile, ownerName, openProfile } from './profile.js';
import { heldRows, listTabOf, linesBack, passOn, chatOnScreen, capMap, RELAY, RELAY_MS, RELAY_DONE, byRecent, retryWait, slimItem, chatKeyRoute, winStart, LIST_TABS, pagedAfter, winPrepend, holdRows, winArrive, PINNED, sendOutcome, reveals, revealPlan, revealSteps, talkIsFor, revealEvery, takesRelay, endedNow, realEndLive, roomRecord, leftRoom, seesTurn, pocketMode, twoPanes, STICKERS, unreadCount, findHint, inListTab, rankRooms, stickerPath, readError, stickerLine, newSent, picturesInText, talkNote, belowFrom, onItsWay, bubbleStage, fromTopOf, workingSplit, winRange, winUp, winDown, rowsHeight, fromBottomOf, winEdge, revealShown, opensLink, maxFromBottom, wheel, readingAfterBelow, bubbleCaps, picsToShow, pictureBox, SENT_LABEL, wordsBeside, statePlace, stepLine, apartOne, stickerOf as stickerOf$1, cached, hardBreaks, plainHeadings, loneTildes, mdParts, bubbleWidth, plainLinks, picPaths } from './logic.js';
export { namesForAddresses, withoutPicPaths } from './logic.js';
import { SEND_DIR, fromPath, pictureOf, thumbSize, fromTranscript } from './images.js';
import { livePingsNow, askStands, askFile, clearPing, pings } from './pings.js';
import { livePings } from './pingdata.js';
import { awayOf, onAway } from './away.js';
import { loadState, saveState } from './state.js';
import { sendFromBox, wordsBack, samePics, stampAtSend, sendLine, presser, fileEnd } from './sending.js';
import { questionLine, screenQuestion, promptHeld, questionShape, pressAnswer, permissionOf, filedQuestion, pressPermission } from './question.js';
import { whoFrom, guardCall, sidOf, sameWho, changedWords } from './sessionguard.js';
import { READER, HERE } from './ours.js';
import { startViewTask, redraw, sleepOn } from './viewtask.js';
import { heldEnd, readTalks, roomOpened, tailFor, heldTalk, readOlder, readTalk, NOT_ITS, roomSettled, waitTalk, forgetEnded, sweepTalk, LIST_TURNS } from './transcript.js';
import { tailDraws, settle } from './talk.js';
import { actionMenuInit, actionMenuKey, drawActionMenu, toggleActionMenu } from './actionmenu.js';
import { copyText } from './clipboard.js';
import { afterDraw } from './afterdraw.js';
import { guarded, drawLap } from './drawguard.js';
import { card } from './card.js';
import { FADE, edgeFade } from './fade.js';
import { expandContent, draftContent, mentionRows, atQuery, mentionKey, mentionStep, mentionTop, putMention, MENTION_ROWS, shortMentions, mentionSpans, tokenAddress } from './mention.js';
import { onAccentFill, kbFill } from './tokens.js';
import { READ } from './reader.js';

const PANEL = "chat-panel";
const ICON = (n) => `mods/kchg-icons/${n}.svg`;
const ROW_H = 64;
const PICK_H = 40;
const keynavGive = (view, box) => { keynavGive$1(view, box); };
const ROOM_APPS = new Set(["claude-code", "codex", "antigravity"]);
const POCKET_TWO = 720;
const WIDE_LIST = 320;
const START_MS = 800;
const HELD_MS = 400;
const ASKED_CAP = 500;
const PICS_ROOM = 300;
const PICS_AT_ONCE = 4;
const PIC_TRIES = 3;
const BUBBLE = 280;
const BUBBLE_WIDE = 520;
const RUN_GAP = 24;
const LINE_GAP = 8;
const READERS = 4;
const SETTLE = 1500;
const readKey = (ag) => (ag.away ? "away" : ag.status === "working" ? "working" : `${ag.status}:${ag.seq ?? ""}`);
function readLists() {
  const ms = machines() ?? [], away = awayOf(ms), ags = agents();
  return { spaces: spaces(), panes: panes(), terminals: terminals(), machines: ms, faces: faceMap(),
    agents: away.size ? ags.map((a) => (onAway(away, a.address) ? { ...a, status: null, away: true } : a)) : ags };
}
const answerWords = (x) => {
  const q = x.question ? `“${x.question}”` : "its question";
  return x.declined ? `You declined ${q}` : `You answered ${q}: ${String(x.text ?? "").replace(/\s+/g, " ")}`;
};
const askOptions = (ask) => (Array.isArray(ask?.options) ? ask.options.filter((o) => typeof o === "string" && o.trim()).slice(0, 4).map((o) => o.trim().slice(0, 60)) : []);
const dismissAsk = (cx, address, at) => cx.spawn(async () => { await clearPing(address, at).catch(() => {}); });
const PIC_HINT = /(^|\n)\s*['"]?(\/|~\/)[^\n]*\.(png|jpe?g|gif|webp|heic)['"]?\s*($|\n)/i;
const machineOf = (address) => (String(address).includes("/") ? String(address).split("/")[0] : null);
const farName = (address) => { const m = machineOf(address); return m; };
const oneLine = (s) => String(s ?? "").replace(/```[\s\S]*?```/g, "[code]").replace(/[*_`#>|]/g, "").replace(/\s+/g, " ").trim();
const KC_MARK = "[Ka-Chat!] ";
const KC_HINT = `(${READER} is reading this in Ka-Chat!, a chat panel: answer in a few short lines, the point first, plain words, no tables or long reports.) `;

const mdReady = cached((text) => hardBreaks(plainHeadings(loneTildes(shortMentions(text)))));
const partsOf = cached((text) => mdParts(text));
const widthOf = cached((text) => bubbleWidth(text));
const linksPlain = cached((text) => plainLinks(text));
const picsIn = cached((text) => picPaths(text));
const stickerOf = (text) => (stickerOf$1(text) );
const tick = (cx) => () => new Promise((go) => cx.timer.after(0, () => go()));
const itemKey = (x) => `${x.ts}:${x.who}:${x.pending ? "p" : ""}${String(x.text ?? "").length}`;

const MENTION_REBIND_MS = 10 * 60 * 1000;
function mentionKeysInit(cx, now = Date.now()) {
  if (now - (globalThis.kchgMentionKeysAt ?? -MENTION_REBIND_MS) < MENTION_REBIND_MS) return false;
  try {
    cx.bind_keys(["up", "down", "tab", "enter", "escape"].map((k) => ({ keystroke: k, action: `kc_mention_${k}`, context: "KcMention > Input" })));
  } catch (_e) {
    return false;
  }
  globalThis.kchgMentionKeysAt = now;
  return true;
}

class Chat extends View {
  init(_props, cx) {
    keynavInit(this, cx, "kchg-chat", { commands: false, pointer: true });
    tabKeysInit(cx);
    this.listTab = "all";
    loadProfile().catch(() => {});
    this.fades = { bottom: false };
    this.seen = {};
    this.since = Date.now();
    this.rooms = new Map();
    this.workFrom = new Map(); this.firstDraw = true;
    this.queue = []; this.reading = 0;
    this.open = null;
    this.mode = "list";
    this.talk = null;
    this.talkFor = null;
    this.sent = [];
    this.drafts = new Map();
    this.fromBottom = 0;
    this.viewH = 0; this.contentH = 0; this.pagedOlder = false;
    this.newBelow = 0;
    this.busy = false; this.error = "";
    const box = (placeholder) => {
      const st = InputState.new({ placeholder });
      st.on("change", (_e, cx) => cx.notify());
      st.on("focus", (_e, cx) => { this.findFocused = true; keynavBoxFocus(this, cx); });
      st.on("blur", (_e, cx) => { this.findFocused = false; keynavBoxBlur(this, cx); });
      return st;
    };
    const message = (placeholder) => {
      const st = TextareaState.new({ placeholder });
      st.set_auto_grow(2, 8);
      st.on("change", (_e, cx) => {
        if (this.cleared && !st.value().trim()) { this.cleared = false; if (st.value()) st.set_value(""); }
        if (st === this.say && this.mode === "room") this.keepDraft();
        if (st === this.say && this.mode === "room" && PIC_HINT.test(st.value())) this.pathsToChips(st, cx);
        if (st === this.say) this.mentionUpdate(cx);
        cx.notify();
      });
      st.on("focus", (_e, cx) => { this.sayFocused = true; keynavBoxFocus(this, cx); saveState({ sayKb: true }); });
      st.on("blur", (_e, cx) => { this.sayFocused = false; keynavBoxBlur(this, cx); saveState({ sayKb: false }); });
      st.on("paste_other", (_e, cx) => this.pasteImage(cx));
      st.on("submit", (e, cx) => {
        if (e?.shift && !e?.secondary) return;
        const v = st.value(), at = st.selected_range?.()?.start ?? v.length;
        if (v[at - 1] === "\n") st.set_value(v.slice(0, at - 1) + v.slice(at));
        if (this.mention || (this.mentionAte && Date.now() - this.mentionAte < 600)) {
          this.mentionAte = 0;
          if (this.mention) this.mentionAct("enter", cx);
          return;
        }
        this.cleared = true;
        if (this.mode === "room") this.send(cx);
      });
      return st;
    };
    this.says = { one: message("Message") };
    this.finds = { chats: box("Find a chat"), new: box("Find a session") };
    for (const f of Object.values(this.finds)) f.on("submit", (_e, cx) => this.findSubmit(cx));
    this.finds.chats.on("change", (_e, cx) => { this.cur = 0; this.top = 0; cx.notify(); });
    actionMenuInit(this, () => this.roomActions(), cx);
    startViewTask(this, cx);
    mentionKeysInit(cx);
    jumpKeysInit(cx, "KcMention");
    jumpKeysInit(cx);
    cx.timer.every(1000, (cx) => {
      if (this.stateDirty) { this.stateDirty = false; this.remember(); }
      if (this.bubbleShown?.until && Date.now() >= this.bubbleShown.until) { cx.notify(); return; }
      if (!this.workingShown || !Number.isFinite(this.workingSince)) return;
      const label = took(this.workingSince);
      if (label !== this.workingLabel) cx.notify();
    });
    this.bornAt = Date.now();
    {
      const held = heldRows(shared("kchg-chat.rows"));
      this.rooms = held.rooms; this.seen = held.seen;
      if (held.since) this.since = held.since;
    }
    const was0 = shared("kchg-chat.room")?.key , was = was0 && !String(was0).startsWith("g:") ? was0 : null, last = was ? shared("kchg-chat.last") : null;
    if (was) this.reopen = { key: was, focus: false };
    if (last?.key === was && was && Array.isArray(last.items)) {
      this.mode = "room"; this.open = was; this.prefilled = was; this.enteredAt = Date.now();
      this.talk = { address: was, items: last.items, prefilled: true };
    } else if (was) { this.starting = Date.now(); cx.timer.after(START_MS, (cx) => { this.starting = null; cx.notify(); }); }
    cx.spawn(async (cx) => {
      const st = await loadState().catch(() => ({}));
      this.seen = { ...(st.seen ?? {}), ...this.seen };
      this.since = Number(st.since) || this.since;
      if (!st.since) saveState({ since: this.since });
      this.hinted = { ...(st.hinted ?? {}), ...(this.hinted ?? {}) };
      if (!this.listTabSet) this.listTab = listTabOf(st.listTab);
      for (const [k, v] of Object.entries(st.drafts ?? {})) if (!this.drafts.has(k)) this.drafts.set(k, v);
      for (const [k, v] of Object.entries(st.places ?? {})) if (!(this.places ??= new Map()).has(k)) this.places.set(k, Number(v) || 0);
      this.sent = [...linesBack(st.lines, Date.now()).filter((x) => !this.sent.some((y) => y.key === x.key && y.ts === x.ts)), ...this.sent];
      if (st.open && !String(st.open).startsWith("g:") && this.mode === "list") this.reopen = { key: this.reopen?.key ?? st.open, focus: Boolean(st.sayKb) };
      cx.notify();
    });
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (passOn({ command: c, onScreen: chatOnScreen(layout()) })) { this.handOn(c, cx); continue; }
        try { this.command(c, cx); } catch (e) { this.commandError(c, String(e?.stack ?? e)); }
      }
    });
  }

  heldEndOf(key) { return heldEnd(key); }

  whoOf(key) {
    const ag = this.agentAt(key), talk = this.talk?.address === key ? this.talk : null;
    return ag ? whoFrom(ag.app, talk?.path ?? null, this.whos?.get(key) ?? null) : null;
  }
  readWho(key, cx) {
    cx.spawn(async () => {
      const r = await guardCall(exec, "who", { address: key }, { machine: machineOf(key) });
      if (r.outcome === "ok") capMap((this.whos ??= new Map()).set(key, { app: r.app ?? null, pid: r.pid, sid: r.sid ?? null }), 50);
      else this.whos?.delete(key);
    });
  }

  commandError(c, error) {
  }
  handOn(c, cx) {
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    setShared(RELAY, { id, c, at: Date.now() });
    cx.timer.after(RELAY_MS + 200, () => {
      if (shared(RELAY_DONE)?.id !== id) this.commandError(c, "no Ka-Chat! copy on screen took it (handed on from a copy that isn't shown)");
    });
  }
  command(c, cx) {
    if (!this.ctx) this.ctx = readLists();
    if (c === "back" && this.mode !== "list") this.toList(cx);
    if (c === "focus") { if (this.mode === "room") keynavGive(this, this.say); else keynavFocus(this); cx.notify(); }
    if (typeof c === "string" && c.startsWith("room:")) {
      const it = this.roomList()[Number(c.slice(5)) - 1];
      if (it) this.enter(it.key, cx);
    }
  }

  get say() { return this.says.one; }
  get find() { return this.mode === "new" ? this.finds.new : this.finds.chats; }

  nameOf(ag) {
    for (const s of this.ctx.spaces) for (const tab of s.tabs ?? []) if (tab.id === ag.tab) return tab.named ? tab.name : (ag.title || tab.name);
    return ag.title || ag.address;
  }
  agentAt(address) { return this.ctx.agents.find((a) => a.address === address) ?? null; }
  senderName(address) { const ag = this.agentAt(address); return ag ? this.nameOf(ag) : address; }
  statusOfTab(tab) { return this.statuses.get(tab) ?? null; }

  roomList() {
    const tabs = new Map();
    for (const s of this.ctx.spaces) for (const tab of s.tabs ?? []) tabs.set(tab.id, { tab, space: s });
    const ones = this.ctx.agents.filter((a) => (ROOM_APPS.has(a.app) ) && (true )).map((ag) => {
      const at = tabs.get(ag.tab), r = this.rooms.get(ag.address);
      return { kind: "one", key: ag.address, ag, name: this.nameOf(ag), where: at?.space?.name ?? ag.space_name, machine: machineOf(ag.address),
        room: r, last: r?.last ?? null, at: r?.at ?? 0, seq: ag.seq };
    });
    const same = new Map();
    for (const x of ones) { const k = `${x.name}\n${x.where}\n${x.machine}`; same.set(k, (same.get(k) ?? 0) + 1); }
    for (const x of ones) if (same.get(`${x.name}\n${x.where}\n${x.machine}`) > 1) x.where = `${x.where ?? ""} · ${x.key.split("/").pop()}`;
    return ones.sort(byRecent);
  }

  want(it, cx) {
    if (it.ag.away) return;
    const r = this.rooms.get(it.ag.address);
    if (r && r.for === readKey(it.ag)) {
      if (!r.error || r.error === "codex") return;
      const wait = (r.errorAt ?? 0) + retryWait(r.tries) - Date.now();
      if (wait > 0) {
        if (!(this.retrying ??= new Set()).has(it.ag.address)) {
          this.retrying.add(it.ag.address);
          cx.timer.after(wait + 50, (cx) => { this.retrying.delete(it.ag.address); cx.notify(); });
        }
        return;
      }
      if (this.queue.some((ag) => ag.address === it.ag.address)) return;
    }
    this.rooms.set(it.ag.address, { ...(r ?? {}), for: readKey(it.ag) });
    if (!r || r.held) { (this.firstReads ??= []).push(it.ag); return; }
    this.queue.push(it.ag);
    this.pump(cx);
    if (r && (it.ag.status === "done" || it.ag.status === "idle")) cx.timer.after(SETTLE, (cx) => { this.queue.push(it.ag); this.pump(cx); });
  }
  readFirst(cx) {
    const ags = this.firstReads ?? [];
    this.firstReads = [];
    const byMachine = new Map();
    for (const ag of ags) { const m = machineOf(ag.address); byMachine.set(m, [...(byMachine.get(m) ?? []), ag.address]); }
    for (const [machine, addresses] of byMachine) cx.spawn(async (cx) => {
      const got = await readTalks(addresses, machine, LIST_TURNS, tick(cx)).catch(() => new Map());
      for (const a of addresses) this.took(a, got.get(a) ?? { error: "unreadable" });
      cx.notify();
      for (const ag of ags) if (machineOf(ag.address) === machine && await this.askOnScreen(ag)) cx.notify();
    });
  }
  took(address, got) {
    got = got ?? { error: "read" };
    const r = this.rooms.get(address) ?? {};
    const last = got.items?.[got.items.length - 1];
    const ask = [...(got.items ?? [])].reverse().find((x) => x.who !== "it") ?? r.ask ?? null;
    const tries = got.error ? (r.tries ?? 0) + 1 : 0;
    const question = got.error ? r.question ?? null : got.question ? { id: got.question.id, text: questionLine(got.question).slice(0, 600), at: got.question.ts }
      : r.question?.for && r.question.for === r.for ? r.question : null;
    this.rooms.set(address, { ...r, held: false, error: got.error ?? null, last: slimItem(last) ?? r.last ?? null, at: last?.ts ?? r.at ?? 0, ask: slimItem(ask),
      question, tries, errorAt: got.error ? Date.now() : null });
    this.shareRows();
  }

  pump(cx) {
    while (this.reading < READERS && this.queue.length) {
      const ag = this.queue.shift();
      this.reading++;
      cx.spawn(async (cx) => {
        const got = (await readTalks([ag.address], machineOf(ag.address), LIST_TURNS, tick(cx)).catch(() => new Map())).get(ag.address) ?? { error: "unreadable" };
        this.reading--;
        this.took(ag.address, got);
        this.pump(cx);
        cx.notify();
        if (await this.askOnScreen(ag)) cx.notify();
      });
    }
  }

  async askOnScreen(ag) {
    const r = this.rooms.get(ag.address), path = heldEnd(ag.address)?.path;
    if (ag.status !== "blocked" || ag.app !== "claude-code" || machineOf(ag.address) || !path || !r || r.error || r.question) return false;
    const q = screenQuestion(await guardCall(exec, "look", { address: ag.address, path }).catch(() => null), null), now = this.rooms.get(ag.address);
    if (!q || !now || now.question || now.for !== r.for) return false;
    this.rooms.set(ag.address, { ...now, question: { id: q.id, text: q.words.slice(0, 600), at: q.ts, for: r.for } });
    return true;
  }

  unread(it) {
    return this.statusOfTab(it.ag.tab) === "done";
  }

  seeTurns(addresses, turn = Infinity) {
    const live = new Map(this.ctx.terminals.filter((k) => k.state === "live").map((k) => [k.address, addresses.includes(k.address) ? Math.min(turn, k.turn ?? 0) : k.turn ?? 0]));
    const was = shared("kchg-chat.seen") ?? {}, next = {};
    for (const [a, turn] of Object.entries(was)) if (live.has(a)) next[a] = turn;
    for (const a of addresses) if (live.has(a)) next[a] = Math.max(next[a] ?? -1, live.get(a));
    if (JSON.stringify(next) !== JSON.stringify(was)) Promise.resolve().then(() => setShared("kchg-chat.seen", next));
  }

  routeKey(e, cx) {
    const m = e.modifiers ?? {}, plain = !m.platform && !m.control && !m.alt;
    const route = chatKeyRoute({ key: e.key, plain, cmdF: e.key === "f" && m.platform && !m.control && !m.alt && !m.shift,
      mode: this.mode, two: Boolean(this.wide), find: Boolean(this.findFocused), say: Boolean(this.sayFocused),
      panel: Boolean(this.keys.is_focused()), findText: Boolean(this.find.value()) });
    if (route === "find-clear") { cx.stop_propagation(); this.find.set_value(""); this.cur = 0; return cx.notify(); }
    if (route === "find-leave") {
      cx.stop_propagation(); this.cur = 0;
      if (this.mode === "room") keynavGive(this, this.say); else this.keys.focus();
      return cx.notify();
    }
    if (route === "find-move") {
      cx.stop_propagation();
      const n = this.nav.length;
      if (!n) return;
      this.cur = e.key === "down" ? (this.cur >= n - 1 ? 0 : this.cur + 1) : (this.cur <= 0 ? n - 1 : this.cur - 1);
      this.follow = true;
      return cx.notify();
    }
    if (route === "back") { cx.stop_propagation(); return this.back(cx); }
    if (route === "clear") { cx.stop_propagation(); this.find.set_value(""); this.keys.focus(); return cx.notify(); }
    if (route === "to-find") { cx.stop_propagation(); keynavGive(this, this.find); return cx.notify(); }
    if (route === "list") keynavKeys(this, e, cx);
  }
  findJump(where, cx) {
    const route = chatKeyRoute({ key: null, jump: where, mode: this.mode, two: Boolean(this.wide), find: Boolean(this.findFocused) });
    const n = this.nav.length;
    if (route !== "find-jump" || !n) return;
    this.cur = where === "first" ? 0 : n - 1;
    this.follow = true;
    cx.notify();
  }
  findSubmit(cx) {
    const lit = this.mode === "list" || (this.wide && this.mode === "room") ? this.nav[this.cur] : null;
    if (lit?.key && lit.key === this.open && this.mode === "room") { this.cur = 0; keynavGive(this, this.say); return cx.notify(); }
    if (lit?.enter) return lit.enter(cx);
    this.keys.focus(); this.cur = 0; this.follow = true; cx.notify();
  }

  sayText() {
    try { return !this.tokensOff ? expandContent(this.say.content()) : this.say.value(); } catch (_e) { return this.say.value(); }
  }
  setSay(text) {
    const s = String(text ?? "");
    if (!this.tokensOff && s.includes("@")) {
      try {
        const c = draftContent(s);
        if (c.tokens.length) { this.say.set_value(c); return; }
      } catch (_e) { this.tokensOff = true; }
    }
    this.say.set_value(s);
  }
  mentionRowsNow() {
    const q = this.mention;
    if (!q || this.mode !== "room" || !this.open) return [];
    const list = this.roomList(), self = list.find((x) => x.key === this.open);
    return mentionRows(list.map((x) => ({ address: x.key, name: x.name, space: x.where ?? null, at: x.at ?? 0, it: x })), q.query,
      { self: this.open, space: self?.where ?? null });
  }
  mentionUpdate(cx) {
    try {
      if (this.mode !== "room" || !this.open) { this.mention = null; return; }
      const v = this.say.value(), caret = this.say.selected_range?.()?.end ?? v.length;
      const typed = v[caret - 1];
      if (this.mention && (typed === "\t" || typed === "\n") && v.length === (this.mentionLen ?? -1) + 1) {
        this.say.set_value(v.slice(0, caret - 1) + v.slice(caret));
        this.say.set_selected_range?.({ start: caret - 1, end: caret - 1 });
        if (typed === "\n") this.mentionAte = Date.now();
        this.mentionAct(typed === "\t" ? "tab" : "enter", cx);
        return;
      }
      let skip = [];
      try { skip = (this.say.tokens?.() ?? []).map((x) => x.range); } catch (_e) { skip = []; }
      const q = atQuery(v, caret, skip);
      if (!q) { this.mention = null; this.mentionShut = null; return; }
      if (this.mentionShut === q.start) { this.mention = null; return; }
      const was = this.mention?.start === q.start ? this.mention : null;
      this.mention = { ...q, at: was && was.query === q.query ? was.at : 0, top: was && was.query === q.query ? was.top : 0 };
      this.mentionLen = v.length;
      if (!this.mentionRowsNow().length) this.mention = null;
    } catch (_e) { this.mention = null; }
  }
  mentionAct(key, cx) {
    try {
      const q = this.mention;
      if (!q) {
        if (key === "enter" && this.mode === "room") { this.send(cx); return true; }
        return false;
      }
      const rows = this.mentionRowsNow(), what = mentionKey({ key, open: true, rows: rows.length });
      if (what === "up" || what === "down" || what === "first" || what === "last") {
        const at = what === "first" ? 0 : what === "last" ? rows.length - 1 : mentionStep(Math.min(q.at, rows.length - 1), what, rows.length);
        this.mention = { ...q, at, top: mentionTop(q.top, at, rows.length) };
        cx.notify();
        return true;
      }
      if (what === "pick") { this.mentionPick(rows[Math.min(q.at, rows.length - 1)], cx); return true; }
      if (what === "close") { this.mentionShut = q.start; this.mention = null; cx.notify(); return true; }
      return false;
    } catch (_e) { this.mention = null; cx.notify(); return false; }
  }
  mentionPick(row, cx) {
    const q = this.mention;
    this.mention = null;
    if (!q || !row) return cx.notify();
    const v = this.say.value(), now = atQuery(v, this.say.selected_range?.()?.end ?? v.length) ?? q;
    const put = putMention(this.sayText(), now, row);
    let done = false;
    if (!this.tokensOff) {
      try {
        const c = draftContent(put.text);
        this.say.set_value(c);
        done = (this.say.tokens?.() ?? []).length === c.tokens.length && expandContent(this.say.content()) === put.text;
        if (!done) this.tokensOff = true;
      } catch (_e) { this.tokensOff = true; }
    }
    if (!done) this.say.set_value(put.text);
    try { this.say.set_selected_range({ start: done ? this.caretAfter(put) : put.caret, end: done ? this.caretAfter(put) : put.caret }); } catch (_e) { }
    this.mentionShut = null;
    this.keepDraft();
    cx.notify();
  }
  caretAfter(put) {
    try { return Math.max(0, this.say.value().length - (put.text.length - put.caret)); } catch (_e) { return put.caret; }
  }
  mentionCard(t) {
    try {
      const q = this.mention, rows = this.mentionRowsNow();
      if (!q || !rows.length) return null;
      const at = Math.min(q.at, rows.length - 1), most = Math.max(0, rows.length - MENTION_ROWS);
      const top = Math.max(0, Math.min(q.top ?? 0, most)), shown = rows.slice(top, top + MENTION_ROWS);
      return div().flex_none().px(PANEL_SIZE.side).pb(4).child(card(v_flex().id("kc-mention").p(4).overflow_hidden(), t)
        .on_scroll_wheel((e, cx) => {
          cx.stop_propagation();
          const dy = e.delta?.y ?? 0;
          if (!this.mention || !dy) return;
          this.mention = { ...this.mention, top: Math.max(0, Math.min((this.mention.top ?? 0) + (dy < 0 ? 1 : -1), most)) };
          cx.notify();
        })
        .children(shown.map((r, k) => {
          const i = top + k, st = this.statusOfTab(r.it.ag.tab), light = st ? statusLight(st, 1, this.doneSince(r.it)) : null;
          return h_flex().id(`kc-mn-${i}`).h(28).flex_none().px(8).gap(8).items_center().rounded(6).cursor_pointer()
            .when(i === at, (d) => d.bg(t.selected)).hover((d) => d.bg(t.hover))
            .on_click((_e, cx) => this.mentionPick(r, cx))
            .child(div().size(FACE_SIZE.sm).flex_none().child(agentFace(r.it.ag, FACE_SIZE.sm, this.ctx) ?? div()))
            .child(div().min_w(0).flex_shrink(1).truncate().text_size(13).text_color(t.foreground).child(r.name))
            .when(Boolean(light), (el) => el.child(div().flex_shrink_0().child(light)))
            .child(div().min_w(0).flex_1().truncate().text_size(12).text_color(t.dim).child(r.space ?? ""))
            .when(r.showAddress, (el) => el.child(div().flex_none().text_size(11).text_color(t.dim).child(r.address)));
        })));
    } catch (_e) { return null; }
  }

  enter(key, cx, focus = true) {
    this.keepDraft();
    if (this.mode === "room" && this.open) (this.places ??= new Map()).set(this.open, this.fromBottom ?? 0);
    const place = this.places?.get(key) ?? 0;
    if (this.open !== key) this.leaving();
    if (this.listTab === "unread") { (this.unreadKeep ??= new Set()).add(key); if (this.unreadKeep.size > 50) this.unreadKeep.delete(this.unreadKeep.values().next().value); }
    this.open = key; this.mode = "room"; this.openSeen = false; this.starting = null;
    this.whos?.delete(key); this.asked1 = null; this.asked?.clear();
    roomOpened(key, () => this.readingBack());
    this.enteredAt = Date.now(); cx.timer.after(HELD_MS + 20, (cx) => cx.notify());
    this.win = winStart(); this.winWhole = false; this.rowH = new Map(); this.fixRows = null;
    const tail = tailFor(key);
    const kept = this.prefilled === key && this.talk?.address === key ? this.talk
      : tailDraws(tail) ? { address: key, items: tail.items, cut: tail.cut, path: tail.path, size: tail.size, end: tail.end, tail: true } : null;
    this.prefilled = null;
    this.actions = null; this.talk = kept; this.talkFor = null; this.error = "";
    this.fromBottom = place; this.fromTop = null; this.newBelow = 0; this.pagedOlder = false;
    this.contentH = 0; this.belowItems = 0; this.belowH = null;
    this.listTop = this.top;
    this.mention = null; this.mentionShut = null;
    this.setSay(this.drafts.get(key) ?? "");
    this.wantBox = focus ? key : null;
    this.remember();
    cx.notify();
  }
  remember() {
    if (this.mode === "room" && this.open) (this.places ??= new Map()).set(this.open, this.fromBottom ?? 0);
    return saveState({ open: this.mode === "room" && this.open ? this.open : "", drafts: Object.fromEntries(this.drafts),
      places: Object.fromEntries(this.places ?? []) });
  }
  keepDraft() {
    if (this.mode !== "room" || !this.open) return;
    const v = this.sayText();
    if (v.trim()) this.drafts.set(this.open, v); else this.drafts.delete(this.open);
    this.stateDirty = true;
  }
  async close() { if (this.stateDirty && true) { this.stateDirty = false; await this.remember(); } }
  back(cx) { this.toList(cx); }
  toList(cx) {
    this.keepDraft();
    this.mention = null; this.mentionShut = null;
    this.leaving();
    this.mode = "list"; this.remember();
    this.unreadKeep = null;
    this.open = null; this.mode = "list"; this.talk = null; this.actions = null; this.top = this.listTop ?? 0; this.error = "";
    this.keys.focus();
    cx.notify();
  }
  setListTab(tab, cx) {
    if (!LIST_TABS.includes(tab) || tab === this.listTab) return;
    this.listTab = tab; this.listTabSet = true; this.unreadKeep = null; this.cur = 0; this.top = 0;
    saveState({ listTab: tab });
    cx.notify();
  }
  newChat(cx) {
    this.mode = "new"; this.error = ""; this.listTop = this.top; this.top = 0; this.cur = 0;
    this.find.set_value("");
    keynavGive(this, this.find);
    cx.notify();
  }

  load(ag, cx, older = false) {
    const address = ag.address;
    const at = readKey(ag), turn = this.ctx?.terminals.find((k) => k.address === address)?.turn ?? 0;
    cx.spawn(async (cx) => {
      if (!older && (this.talk?.address !== address || this.talk?.tail)) {
        const was = await heldTalk(address, tick(cx)).catch(() => null);
        if (was && this.open === address && this.talk?.address !== address && tailDraws(was)) { this.show(address, was); cx.notify(); }
      }
      if (older) this.olderReading = true;
      const got = await (older ? readOlder : readTalk)(ag, machineOf(address), undefined, tick(cx)).catch(() => ({ error: "unreadable" }));
      if (older) this.olderReading = false;
      this.took(address, got);
      if (this.open !== address) return;
      if (!got?.path && !(got?.error === "codex" && this.whos?.has(address))) this.readWho(address, cx);
      if (got?.path && !got.stale && !older) { this.reads = this.reads?.at === at && this.reads.address === address ? { ...this.reads, n: this.reads.n + 1 } : { address, at, turn, n: 1 }; }
      const had = this.talk?.items?.length ?? 0;
      this.show(address, got, older);
      if (pagedAfter(older, had, this.talk?.items?.length ?? 0)) {
        this.pagedOlder = true;
        this.win = winPrepend(this.win, (this.talk?.items?.length ?? 0) - had);
        this.winMove("up");
      }
      cx.notify();
      if (got?.error !== "codex" && (got?.error || !got) && !this.talk?.items?.length) {
        this.retryIn = Math.min(60000, (this.retryIn ?? 2500) * 2);
        cx.timer.after(this.retryIn, (cx) => { if (this.open === address && !this.talk?.items?.length) this.load(ag, cx); });
      } else this.retryIn = null;
      const now = this.agentAt(address);
      if (now?.status === "blocked" && this.blockedRead !== this.blockedMark(now)) this.readBlocked(now, cx);
    });
  }
  show(address, got, older = false) {
    got = got ?? { error: "read" };
    const before = this.talk?.items?.length ?? 0;
    if (got.error && !NOT_ITS.has(got.error) && this.talk?.items?.length) { this.talk = { ...this.talk, stale: got.error }; return; }
    this.talk = { address, ...got };
    const now = sidOf(got.path);
    if (now) this.sent = this.sent.filter((s) => !(s.key === address && s.who?.sid && s.who.sid !== now && ["delivered", "queued", "sent"].includes(s.state)));
    const items = got.items ?? [];
    this.shareLast(address);
    this.settleSent(address, items, got.path ?? null, got.size ?? null);
    if (items.length !== before && !older) this.landed(Math.max(1, items.length - before), before === 0);
  }

  shareRows() {
    if (this.rowsQueued) return;
    this.rowsQueued = true;
    Promise.resolve().then(() => {
      this.rowsQueued = false;
      const live = this.ctx ? new Set(this.ctx.agents.map((ag) => ag.address)) : null;
      const rooms = live ? [...this.rooms].filter(([a]) => live.has(a)) : this.rooms;
      const rows = holdRows({ rooms, seen: this.seen, since: this.since });
      const json = JSON.stringify(rows);
      if (json !== this.rowsShared && json !== JSON.stringify(shared("kchg-chat.rows") ?? null)) setShared("kchg-chat.rows", rows);
      this.rowsShared = json;
    });
  }

  shareLast(address) {
    if (address !== this.open) return;
    let tail = (this.talk?.address === address ? this.talk.items ?? [] : []).slice(-20);
    while (tail.length > 1 && JSON.stringify(tail).length > 40000) tail = tail.slice(1);
    const last = { key: address, items: tail };
    if (JSON.stringify(shared("kchg-chat.last") ?? null) !== JSON.stringify(last)) setShared("kchg-chat.last", last);
  }

  settleSent(address, items, path = this.talk?.address === address ? this.talk.path : null, size = this.talk?.address === address ? this.talk.size : null) {
    const marks = (this.marks ??= new Map());
    const { sent, readTs, mark, arrived } = settle(this.sent, address, items, { path, mark: marks.get(address), size });
    this.sent = sent;
    marks.set(address, mark);
    for (const s of arrived) if (s.state === "failed") this.takeBack(s);
    if (arrived.length) this.keepSent();
    if (readTs != null) (this.readTs ??= new Map()).set(address, readTs);
  }

  landed(n, first = false) {
    const total = this.winTotal();
    if (total != null) this.win = winArrive(this.win, total - n, total, !first && this.fromBottom > PINNED);
    if (first || this.fromBottom <= PINNED) return;
    this.newBelow += n;
    this.belowItems = (this.belowItems ?? 0) + n;
  }
  toNewest() {
    this.fromBottom = 0; this.fromTop = null; this.newBelow = 0; this.pagedOlder = false; this.belowItems = 0; this.win = winStart(); this.fixRows = null;
    this.settle();
  }
  settle() { if (this.open && true) roomSettled(this.open).catch(() => {}); }
  readingBack() { return this.fromBottom > PINNED || this.win?.to != null; }
  leaving() {
    const key = this.mode === "room" ? this.open : null;
    this.reveal = null;
    if (!key) return;
    roomSettled(key, true).catch(() => {});
  }

  followTalk(ag, cx) {
    const address = ag.address, machine = machineOf(address);
    if ((this.follows ??= new Map()).has(address)) return;
    const token = {};
    this.follows.set(address, token);
    cx.spawn(async (cx) => {
      const on = () => this.follows.get(address) === token && this.mode === "room" && this.open === address
        && this.ctx?.agents.find((a) => a.address === address)?.status === "working" && this.talk?.path;
      const pause = (ms) => new Promise((done) => cx.timer.after(ms, done));
      const watching = (w) => { if (w) (this.watches ??= new Map()).set(address, w); else this.watches?.delete(address); };
      while (on()) {
        const got = await waitTalk(ag, machine, { still: on, pause, watching }).catch(() => ({ error: "unreachable" }));
        if (!got || !on()) break;
        if (got.idle) { await pause(2000); continue; }
        this.took(address, got);
        this.show(address, got);
        cx.notify();
        if (got.error) await pause(5000);
      }
      if (this.follows.get(address) === token) this.follows.delete(address);
      cx.notify();
    });
  }

  stopFollow(keep = null) {
    for (const [address, w] of this.watches ?? []) {
      if (address === keep) continue;
      try { w.cancel?.(); } catch (_e) { }
      this.watches.delete(address);
    }
  }

  firstOfDay(address) {
    const day = new Date().toDateString();
    const seen = (this.hinted ??= {});
    if (seen[address] === day) return false;
    for (const k of Object.keys(seen)) if (seen[k] !== day) delete seen[k];
    seen[address] = day;
    saveState({ hinted: seen });
    return true;
  }

  send(cx) { if (!this.answerFromBox(cx) && !this.heldByPrompt(this.open, cx)) sendFromBox(this, cx); }
  heldByPrompt(key, cx) {
    const why = key ? promptHeld(this.agentAt(key)) ?? (this.whoOf(key) ? null : this.agentAt(key) ? "Still opening: send it again in a moment" : "Its agent isn't running there now") : null;
    if (!why) return false;
    this.error = why;
    cx.notify();
    return true;
  }

  giveBack(s) {
    const words = wordsBack(s), here = this.open === s.key && this.mode === "room";
    if ((here ? this.sayText() : this.drafts.get(s.key) ?? "").trim() || this.attachFor(s.key).length) return false;
    if (here) { this.setSay(words); keynavGive(this, this.say); } else if (words) { this.drafts.set(s.key, words); this.remember(); }
    if (s.pics?.length) (this.attach ??= new Map()).set(s.key, [...s.pics]);
    s.back = true;
    return true;
  }
  takeBack(s) {
    if (!s.back) return;
    s.back = false;
    const here = this.open === s.key && this.mode === "room", now = here ? this.sayText() : this.drafts.get(s.key) ?? "";
    if (now.trim() !== wordsBack(s) || !samePics(this.attachFor(s.key), s.pics)) return;
    if (here) this.say.set_value("");
    this.drafts.delete(s.key); this.attach?.delete(s.key); this.draftGone(s.key); this.remember();
  }
  draftOf(key) { return this.draftNos?.get(key) ?? 0; }
  draftGone(key) { (this.draftNos ??= new Map()).set(key, this.draftOf(key) + 1); }
  retry(s, cx) {
    if (s.state !== "failed" || !this.sent.includes(s) || this.heldByPrompt(s.key, cx)) return;
    if (!sameWho(s.who, this.whoOf(s.key))) {
      if (s.answers != null || s.back || this.giveBack(s)) { this.sent = this.sent.filter((x) => x !== s); this.keepSent(); }
      this.error = s.answers != null ? "Another conversation may be open here now: the answer was for the one before"
        : s.who ? "Another conversation is open here now: the words are for the one before. Send them from the box if they still fit"
        : "Not known which conversation the words were for: send them from the box if they fit this one";
      return cx.notify();
    }
    this.takeBack(s);
    this.sent = this.sent.filter((x) => x !== s);
    this.error = "";
    this.toNewest();
    this.deliver({ ...s, to: undefined, ask: s.answers, ts: Date.now(), state: "sending", why: "", back: false }, cx);
  }
  keepSent() {
    saveState({ lines: this.sent.filter((x) => ["sending", "unconfirmed", "unsure", "failed"].includes(x.state)).slice(-20)
      .map(({ key, text, words, pics, there, ts, state, why, after, path, born, who, back, answers }) => ({ key, text, words, pics, there, ts, state, why, after, path, born, who, back, answers })) });
  }

  deliver(s, cx) {
    s.who ??= this.whoOf(s.key);
    s.ask ??= s.answers ?? livePingsNow()[s.key]?.at;
    this.sent.push(s);
    this.keepSent();
    cx.notify();
    const lanes = (this.lanes ??= new Map()), before = lanes.get(s.key) ?? Promise.resolve();
    let end;
    const mine = new Promise((done) => { end = done; });
    lanes.set(s.key, mine);
    cx.spawn(async (cx) => {
      try { await before; await this.put(s, cx); }
      catch (_e) { if (s.state === "sending") s.state = "unconfirmed"; }
      finally { end(); if (lanes.get(s.key) === mine) lanes.delete(s.key); this.keepSent(); cx.notify(); }
    });
  }
  async put(s, cx) {
    const busy = this.agentAt(s.key)?.status === "working";
    const ag = this.agentAt(s.key), machine = machineOf(s.key);
    await stampAtSend(s, { held: () => heldEnd(s.key), readFirst: () => (ag ? readTalk(ag, machine, undefined, tick(cx)) : Promise.resolve()),
      fileEnd: (path) => fileEnd(path, machine) });
    let words = s.text;
    if (s.pics?.length && machineOf(s.key)) {
      const there = await this.copyPics(s.pics, machineOf(s.key)).catch((e) => ({ error: String(e?.message ?? e) }));
      if (there.error) {
        s.state = "failed"; s.why = there.error;
        this.giveBack(s);
        cx.notify(); return;
      }
      words = [wordsBack(s), ...there.paths].filter(Boolean).join("\n");
      s.there = there.paths;
    }
    if (s.answers != null && !(await askStands(s.key, s.answers))) return this.askGone(s, changedWords("ask"), cx);
    const first = this.firstOfDay(s.key);
    const r = await sendLine(s.to ?? s.key, s.who, `${KC_MARK}${first ? KC_HINT : ""}${words}`, machineOf(s.key), s.answers != null && !machineOf(s.key) ? { file: askFile(s.key), at: s.answers } : null);
    s.state = sendOutcome(r, busy);
    if (s.state === "failed") {
      s.why = (r.stderr || r.stdout || "").trim().split("\n")[0];
      if (first && this.hinted) delete this.hinted[s.key];
      if (r.ask) return this.askGone(s, s.why, cx);
      if (r.other && this.open === s.key) {
        this.error = s.why;
        this.whos?.delete(s.key);
        const now = this.agentAt(s.key);
        if (now) this.load(now, cx);
      }
      if (this.sent.includes(s) && s.answers == null) this.giveBack(s);
    } else if (s.state !== "unconfirmed") {
      if (s.ask != null && true) clearPing(s.key, s.ask).catch(() => {});
    }
    cx.notify();
  }
  askGone(s, why, cx) {
    this.sent = this.sent.filter((x) => x !== s);
    this.keepSent();
    if (this.open === s.key) this.error = why;
    cx.notify();
  }

  revealView() {
    const open = this.mode === "room" ? this.open : null;
    return { open, onScreen: chatOnScreen(layout()), atNewest: (this.fromBottom ?? 0) <= PINNED && this.win?.to == null };
  }
  newestReply(all) {
    for (let i = (all?.length ?? 0) - 1; i >= 0; i--) if (all[i].who === "it" && !all[i].pending) return all[i];
    return null;
  }
  arrival(all) {
    const { open, onScreen, atNewest } = this.revealView(), x = this.newestReply(all);
    if (!x || this.reveal?.target === "reply") return null;
    const key = itemKey(x), was = this.replySeen?.room === open ? this.replySeen.key : null;
    if (!reveals({ onScreen, atNewest, was, now: key, sameRoom: was != null }) || stickerOf(x.text) || x.pics?.length || this.namedPics(x).length) return null;
    const plan = revealPlan(x.text);
    return plan ? { x, key, plan } : null;
  }
  lineArrival(room, line, kind) {
    const { open, onScreen, atNewest } = this.revealView();
    const was = this.lineSeen?.room === open ? this.lineSeen.line : null;
    if (room !== open || kind !== "words" || !line || !was || line === was || !onScreen || !atNewest || this.reveal?.target === "reply") return null;
    const steps = revealSteps(line, 6);
    return steps.length > 1 ? steps : null;
  }
  watchReveal() {
    const { open, onScreen, atNewest } = this.revealView(), ag = open ? this.agentAt(open) : null;
    if (this.reveal && (this.reveal.room !== open || !onScreen || !atNewest)) { this.reveal = null; redraw(this); }
    const all = ag && talkIsFor(this.talk, open) ? this.oneItems(ag).all : null;
    const a = all ? this.arrival(all) : null, b = this.bubbleShown;
    const steps = b && !a ? this.lineArrival(b.room, b.line, b.kind) : null;
    this.replySeen = all ? { room: open, key: this.newestReply(all) ? itemKey(this.newestReply(all)) : null } : null;
    this.lineSeen = { room: open, line: b?.room === open && b.kind === "words" ? b.line : null };
    if (a) this.startReveal({ target: "reply", room: open, key: a.key, plan: a.plan, k: 0, n: a.plan.steps.length });
    else if (steps) this.startReveal({ target: "step", room: open, text: b.line, steps, k: 0, n: steps.length });
  }
  startReveal(r) {
    this.reveal = r;
    const every = revealEvery(r.n);
    const step = () => {
      if (this.reveal !== r) return;
      r.k++;
      if (r.k >= r.n - 1) this.reveal = null;
      redraw(this);
      if (this.reveal === r) sleepOn(this, every).then(step).catch(() => { this.reveal = null; });
    };
    sleepOn(this, every).then(step).catch(() => { this.reveal = null; });
  }

  goTerminal(ag) {
    const now = this.agentAt(ag.address) ?? ag;
    run("space.select", { id: now.space });
    run("tab.select", { id: now.tab });
    run("pane.focus", now.pane ? { pane: now.pane } : { terminal: now.address });
  }

  react(cx) {
    if (!this.ctx) return;
    try { this.watchReveal(); } catch (_e) { this.reveal = null; }
    {
      const relay = shared(RELAY);
      if (relay && chatOnScreen(layout()) && takesRelay(relay, { done: shared(RELAY_DONE), taken: this.relayTaken, bornAt: this.bornAt ?? 0 })) {
        this.relayTaken = relay.id;
        setShared(RELAY_DONE, { id: relay.id, at: Date.now() });
        try { this.command(relay.c, cx); } catch (e) { this.commandError(relay.c, String(e?.stack ?? e)); }
      }
    }
    {
      const live = new Set(this.ctx.agents.map((ag) => ag.address));
      const { gone, since } = endedNow(this.rooms.keys(), live, this.goneSince ?? new Map(), Date.now());
      this.goneSince = since;
      if (gone.length) {
        for (const a of gone) { this.rooms.delete(a); this.marks?.delete(a); this.readTs?.delete(a); this.workFrom?.delete(a); }
        forgetEnded(gone);
        this.shareRows();
      }
      const now = Date.now();
      const alive = new Set([...live, ...this.ctx.terminals.filter((x) => x.state === "live").map((x) => x.address)]);
      const ready = new Set(this.ctx.machines.filter((m) => m.layout === "ready").map((m) => m.name ?? null));
      const keys = new Set([...Object.keys(this.seen), ...this.drafts.keys(), ...(this.places?.keys() ?? []),
        ...Object.keys(this.hinted ?? {}), ...this.sent.map((x) => x.key), ...(this.attach?.keys() ?? [])]);
      const ended = endedNow(keys, realEndLive(keys, { alive, machineOf, ready }), this.endedSince ?? new Map(), now);
      this.endedSince = ended.since;
      if (ended.gone.length) {
        const out = new Set(ended.gone);
        for (const k of out) { delete this.seen[k]; this.drafts.delete(k); this.places?.delete(k); this.attach?.delete(k); if (this.hinted) delete this.hinted[k]; }
        this.sent = this.sent.filter((x) => !out.has(x.key));
        saveState({ seen: this.seen, hinted: this.hinted ?? {}, drafts: Object.fromEntries(this.drafts), places: Object.fromEntries(this.places ?? []) });
        this.shareRows();
      }
      if (!this.talkSwept && now - (this.bornAt ?? now) >= 60000) {
        this.talkSwept = true;
        cx.spawn(async () => { await sweepTalk(alive, { ready }).catch(() => {}); });
      }
    }
    if (this.wantBox) {
      const drawn = this.mode === "room" && this.wantBox === this.open && this.roomList().some((x) => x.key === this.open);
      if (drawn) { this.wantBox = null; keynavGive(this, this.say); cx.notify(); }
      else if (this.wantBox !== this.open || this.mode !== "room") this.wantBox = null;
    }
    for (const ag of this.ctx.agents) {
      if (ag.status === "working") { if (!this.workFrom.has(ag.address)) this.workFrom.set(ag.address, this.firstDraw ? Infinity : Date.now()); }
      else this.workFrom.delete(ag.address);
    }
    this.firstDraw = false;
    const want = shared("kchg-chat.open");
    if (want && want.at > (this.tookOpen ?? 0) && Date.now() - want.at < 5000) {
      this.tookOpen = want.at;
      if (want.key && !String(want.key).startsWith("g:")) this.enter(want.key, cx);
      else if (want.nth) this.command(`room:${want.nth}`, cx);
    }
    const list = this.roomList();
    if (this.reopen && (this.mode === "list" || this.prefilled === this.reopen.key)) {
      const re = this.reopen;
      if (list.some((x) => x.key === re.key)) { this.reopen = null; this.enter(re.key, cx, re.focus); }
      else if ((this.reopenTries = (this.reopenTries ?? 0) + 1) > 20) this.reopen = null;
    } else this.reopen = null;
    const shownRoom = this.mode === "room" ? list.find((x) => x.key === this.open) : null;
    const room = roomRecord(shownRoom, (tab) => this.ctx.spaces.find((sp) => (sp.tabs ?? []).some((x) => x.id === tab))?.id);
    if (room) room.watched = (this.fromBottom ?? 0) <= PINNED && !this.talk?.error && !this.talk?.stale;
    if (JSON.stringify(shared("kchg-chat.room") ?? null) !== JSON.stringify(room)) setShared("kchg-chat.room", room);
    for (const it of list) this.want(it, cx);
    if (this.firstReads?.length) this.readFirst(cx);
    let shown = this.mode === "room" ? list.find((x) => x.key === this.open) ?? null : null;
    if (shown) this.openSeen = true;
    if (this.mode === "room" && !shown && this.openSeen) {
      this.openGoneAt ??= Date.now();
      if (Date.now() - this.openGoneAt > 2000) {
        const key = this.open;
        this.openGoneAt = null; this.mode = "list"; this.open = null; this.talk = null;
        this.sent = leftRoom(this.sent, key);
        this.remember();
      }
      else cx.timer.after(2100, (cx) => cx.notify());
    } else this.openGoneAt = null;
    const following = shown && shown.ag.status === "working" && this.mode === "room" ? shown.ag.address : null;
    if (this.watches?.size) this.stopFollow(following);
    if (following && this.talk?.path && !this.follows?.has(following)) this.followTalk(shown.ag, cx);
    if (shown && this.talkFor !== readKey(shown.ag)) {
      const was = this.talkFor;
      this.talkFor = readKey(shown.ag);
      if (!shown.ag.away || was === null) this.load(shown.ag, cx);
      if (shown.ag.status === "blocked") this.readBlocked(shown.ag, cx);
      if (was && was.split(":")[0] !== shown.ag.status && (shown.ag.status === "done" || shown.ag.status === "idle")) cx.timer.after(SETTLE, (cx) => { if (this.open === shown.ag.address) this.load(shown.ag, cx); });
    }
    shown = this.mode === "room" ? list.find((x) => x.key === this.open) ?? null : null;
    const heldHere = Boolean(shown) && talkIsFor(this.talk, shown.ag?.address);
    if (!shown?.ag.away && seesTurn({ held: heldHere, error: this.talk?.error, status: shown?.ag?.status, onScreen: chatOnScreen(layout()),
      stale: this.talk?.stale, atNewest: (this.fromBottom ?? 0) <= PINNED, last: this.talk?.items?.[this.talk.items.length - 1] ?? null,
      reads: shown && this.reads?.address === shown.ag.address && this.reads.at === readKey(shown.ag) ? this.reads.n : 0 })) this.seeTurns([shown.ag.address], this.reads.turn);
    const question = shown ? this.questionOf(shown) : null;
    const filed = shown?.ag.status === "blocked" && this.talk?.address === shown.ag.address ? this.talk.question : null;
    if (filed && this.seenAsk?.done && this.seenAsk.id !== filed.id && this.lookedFor !== filed.id) { this.lookedFor = filed.id; this.readBlocked(shown.ag, cx); }
    if (question && this.asked1?.id !== question.id) this.asked1 = { id: question.id, had: Boolean(this.sayText().trim()), at: Date.now() };
    if (heldHere) this.askPictures(cx, [...(this.talk.items ?? []), ...this.sent.filter((s) => s.key === shown.key).map((s) => ({ who: "you", text: s.text, pending: s }))]);
  }

  render(cx) {
    this.pocketNow = pocketMode(shared("kchg-heading.pocket"));
    return guarded(this, cx, this.pocketNow ? "kchg-chat pocket" : "kchg-chat", () => this.drawTimed(cx));
  }
  drawTimed(cx) {
    return this.draw(cx);
  }
  draw(cx) {
    this.ctx = readLists();
    drawLap(this, "lists");
    this.drawRows = null;
    this.workingShown = false;
    this.bubbleShown = null;
    this.statuses = sessionStatuses(this.ctx);
    if (!this.reactAsked) { this.reactAsked = true; afterDraw(cx, (cx) => { this.reactAsked = false; try { this.react(cx); } catch (_e) { } }); }
    const t = theme(), kb = keynavBegin(this), list = this.roomList();
    const shown = this.mode === "room" ? list.find((x) => x.key === this.open) ?? null : null;
    const pocket = this.pocketNow ?? pocketMode(shared("kchg-heading.pocket")), two = twoPanes(pocket, this.wideW, POCKET_TWO);
    const wide = two;
    this.wide = wide; this.pocket = pocket;
    const root = (two ? h_flex() : v_flex()).id("kchg-chat")
      .on_size_change((size, cx) => { const w = size.width / (Number(settings()?.zoom) || 1); if (Math.abs(w - (this.wideW ?? 0)) >= 1) { this.wideW = w; cx.notify(); } }).relative().size_full().min_h(0).overflow_hidden().bg(t.chrome).text_size(12).text_color(t.muted)
      .when(!pocket, (el) => el.border_l(1).border_color(t.border))
      .track_focus(this.keys).on_mouse_down("left", () => keynavPress(this))
      .when((this.mode === "list" || (two && this.mode === "room")) && Boolean(this.keys?.is_focused?.()), (el) => tabKeys(el, (back, cx) => this.setListTab(stepTab(LIST_TABS, this.listTab, back), cx)))
      .on_key_down((e, cx) => {
        if (actionMenuKey(this, e, cx)) return;
        if (this.stickerCard) {
          const n = STICKERS.length, at = this.stickerCard.at;
          const j = jumpTo(e, n);
          if (j >= 0) { cx.stop_propagation(); this.stickerCard = { at: j }; return cx.notify(); }
          const step = { left: -1, up: -1, right: 1, down: 1 }[e.key];
          if (step) { cx.stop_propagation(); this.stickerCard = { at: (at + step + n) % n }; return cx.notify(); }
          if (e.key === "enter") { cx.stop_propagation(); return this.sendSticker(STICKERS[at].id, cx); }
          if (e.key === "escape") { cx.stop_propagation(); this.stickerCard = null; return cx.notify(); }
        }
        const mm = e.modifiers ?? {};
        if (this.mention && !mm.platform && !mm.control && !mm.alt && !mm.shift && this.mentionAct(e.key, cx)) { cx.stop_propagation(); return; }
        this.routeKey(e, cx);
      });
    const listShows = this.mode === "list" || (wide && this.mode === "room");
    const unreadN = listShows ? unreadCount(list, { unread: (it) => this.unread(it), asking: (it) => this.askOf(it) }) : 0;
    const head = panelHead(t, { id: "kc", icon: ICON("message-square"), name: "KA-CHAT!", kb, live: true,
      tabs: listShows ? [{ id: "all", label: "all" }, { id: "unread", label: unreadN ? `unread ${unreadN}` : "unread" }] : [], tab: this.listTab,
      onTab: (id, cx) => this.setListTab(id, cx),
      tools: this.mode === "list" ? [headTool(t, "kc-opts", ICON("settings"), "Options (⌘K)", (_e, cx) => { toggleActionMenu(this); cx?.notify?.(); })] : [],
      closeIcon: ICON("x"), onClose: pocket ? null : () => run("layout.hide", { id: PANEL }) });
    const menu = (el) => el.when(Boolean(this.actions), (e2) => e2.child(drawActionMenu(t, this, () => (shown ? shown.name : "Ka-Chat!"),
      undefined, shown ? (card) => card.left(8).right(8).bottom(102) : undefined)));
    if (wide) {
      this.fades = { bottom: false };
      const left = this.mode === "new" ? this.picker(t, list, kb) : this.listView(t, list, kb);
      const right = shown ? this.timedRoom(t, shown)
        : v_flex().flex_1().items_center().justify_center().gap(8).text_color(t.dim)
          .child(image("mods/kchg-chat/logo.svg").size(48))
          .child(div().text_size(13).child(this.mode === "room" ? "Opening…" : "Pick a chat, or start a new one"));
      return root
        .child(v_flex().w(WIDE_LIST).flex_none().h_full().min_h(0).border_r(1).border_color(t.border).child(head).child(left))
        .child(menu(v_flex().relative().flex_1().min_w(0).h_full().min_h(0).child(right)));
    }
    if (this.starting && this.mode === "list") return root;
    if (!(pocket && this.mode !== "list")) root.child(head);
    this.fades = { bottom: false };
    if (this.mode === "new") return root.child(this.picker(t, list, kb));
    if (shown) return root.child(this.timedRoom(t, shown))
      .when(Boolean(this.actions), (el) => el.child(drawActionMenu(t, this, shown.name, undefined, (card) => card.left(8).right(8).bottom(102))));
    if (this.mode === "room") return root.child(note(t, "Opening…", { indent: PANEL_SIZE.side }));
    return root.child(this.listView(t, list, kb))
      .when(Boolean(this.actions), (el) => el.child(drawActionMenu(t, this, "Ka-Chat!")));
  }

  filterBox(t, underLine = false) {
    return filterBox(t, this.find, { focused: this.findFocused, keys: findHint({ two: this.wide, mode: this.mode, say: this.sayFocused }), underLine,
      onJump: (where, cx) => this.findJump(where, cx) });
  }

  listView(t, list, kb) {
    const q = this.find.value().trim().toLowerCase();
    const pingOf = (it) => this.askOf(it);
    const inTab = inListTab(list, this.listTab, { unread: (it) => this.unread(it), asking: pingOf, keep: this.unreadKeep });
    const ranked = rankRooms(inTab, q, (it) => `${this.lastLine(it)} ${it.where ?? ""} ${pingOf(it)?.text ?? ""}`);
    const asking = ranked.filter((it) => pingOf(it)).sort((a, b) => pingOf(b).at - pingOf(a).at);
    const shown = [...asking, ...ranked.filter((it) => !pingOf(it))];
    const lit = q && this.findFocused ? shown[Math.min(this.cur, shown.length - 1)]?.key : null;
    const rows = [];
    for (const it of shown) {
      if (it === asking[0]) {
        rows.push(sectionHead(t, { id: "kc-needs", name: "Needs you", count: asking.length, icon: ICON("hand-waving"), px: PANEL_SIZE.side, slot: 16,
          color: statusColor(t, "blocked", t.ansi1) }));
        keynavGap(this, HEAD_H);
      }
      if (asking.length && it === shown[asking.length]) { rows.push(div().h(12).flex_none()); keynavGap(this, 12); }
      const ask = pingOf(it);
      const unread = this.unread(it), st = this.statusOfTab(it.ag.tab);
      const light = st ? statusLight(st, 1, this.doneSince(it)) : null;
      rows.push(h_flex().id(`kc-${it.key}`).h(ROW_H).flex_none().px(PANEL_SIZE.side).gap(12).items_center().cursor_pointer()
        .hover((s) => s.bg(t.hover)).when(this.wide && it.key === this.open, (el) => el.bg(t.selected))
        .on_click((_e, cx) => this.enter(it.key, cx))
        .child(div().size(FACE_SIZE.lg).flex_none().child(agentFace(it.ag, FACE_SIZE.lg, this.ctx) ?? div()))
        .child(v_flex().flex_1().min_w(0).gap(4)
          .child(h_flex().h(16).gap(8).items_center()
            .child(div().min_w(0).flex_shrink(1).truncate().text_size(13).font_weight(unread ? 700 : 500).text_color(t.foreground).child(it.name))
            .when(Boolean(light), (el) => el.child(div().flex_shrink_0().child(light)))
            .child(div().flex_1().min_w(0))
            .child(div().flex_shrink_0().whitespace_nowrap().text_size(11).text_color(t.dim).child(ask ? stamp(ask.at) : it.at ? stamp(it.at) : "")))
          .child(h_flex().h(16).gap(8).items_center()
            .child(this.lastLineEl(t, it, ask, unread)))));
      if (it.key === lit) rows[rows.length - 1] = rows[rows.length - 1].bg(t.selected);
      keynavMark(this, rows, { key: it.key, enter: (cx) => this.enter(it.key, cx) }, kb && !lit, t, ROW_H);
    }
    if (!rows.length) { rows.push(note(t, q ? "No chats match" : this.listTab === "unread" ? "Nothing unread" : "No sessions running")); keynavGap(this, 36); }
    drawLap(this, "rows");
    this.drawRows = shown.length;
    return v_flex().flex_1().min_h(0)
      .child(this.filterBox(t))
      .child(keynavScroll(this, "kc-rooms", rows))
      .child(panelBar(t, "kc-new", ICON("square-pen"), "New chat", (_e, cx) => this.newChat(cx)));
  }

  askOf(it) { return this.pingsNow()[it.ag.address] ?? this.questionAsk(it); }
  pingsNow() {
    const c = this.ctx;
    if (!c) return livePingsNow();
    if (!c.pings) { const live = new Set((c.agents ?? []).filter((a) => !a.away).map((a) => a.address)); c.pings = livePings(pings(), (a) => live.has(a)); }
    return c.pings;
  }
  ownerNow() {
    const c = this.ctx ?? {};
    return (c.owner ??= { hasFace: Boolean(this.ownerFaceEl()), name: ownerName() });
  }
  ownerFaceEl() {
    const c = this.ctx ?? {};
    return c.faces ? face(OWNER_KEY, "face", FACE_SIZE.md, c.faces) : ownerFace(FACE_SIZE.md);
  }
  questionAsk(it) {
    const q = it.room?.question;
    return q && it.ag.status === "blocked" && it.ag.app === "claude-code" ? { at: q.at, text: q.text, question: true } : null;
  }
  lastLineEl(t, it, ask, unread) {
    const text = ask ? ask.text : this.lastLine(it) || " ", st = ask ? null : stickerOf(text);
    const color = ask ? t.foreground : unread ? t.muted : t.dim;
    if (!st) return div().flex_1().min_w(0).truncate().text_size(12).text_color(color).child(text);
    const who = text.match(/^([^:]+): \[sticker:/)?.[1];
    return h_flex().flex_1().min_w(0).gap(4).items_center().text_size(12).text_color(color)
      .when(Boolean(who), (el) => el.child(div().flex_none().child(`${who}:`)))
      .child(image(stickerPath(st.id, 16)).w(16).h(16).flex_none())
      .child(div().min_w(0).truncate().child(st.name));
  }

  lastLine(it) {
    const last = it.last;
    const r = it.room;
    if (r?.error === "codex") return "Codex: not readable yet";
    if (it.ag.away && !last) return `${farName(it.key)} is offline`;
    if (r?.error && !it.ag.away) return readError(r.error, farName(it.key));
    if (!last) return r && "last" in r ? "No messages yet" : "";
    if (last.who === "you") return `You: ${oneLine(shortMentions(last.text, { markdown: false }))}`;
    if (last.who === "answer") return answerWords(last);
    if (last.who === "hc") return `${this.senderName(last.from)}: ${oneLine(last.text)}`;
    return oneLine(shortMentions(last.text, { markdown: false }));
  }

  picker(t, list, kb) {
    const q = this.find.value().trim().toLowerCase();
    const ones = [...list].sort((a, b) => a.name.localeCompare(b.name));
    const shown = q ? ones.filter((it) => `${it.name} ${it.where ?? ""}`.toLowerCase().includes(q)) : ones;
    const rows = [];
    for (const it of shown) {
      rows.push(h_flex().id(`kc-p-${it.key}`).h(PICK_H).flex_none().px(PANEL_SIZE.side).gap(8).items_center().cursor_pointer()
        .hover((s) => s.bg(t.hover))
        .on_click((_e, cx) => this.enter(it.key, cx))
        .child(div().size(FACE_SIZE.md).flex_none().child(agentFace(it.ag, FACE_SIZE.md, this.ctx) ?? div()))
        .child(div().min_w(0).flex_shrink(1).truncate().text_size(13).text_color(t.foreground).child(it.name))
        .child(div().flex_1().min_w(0).truncate().text_size(11).text_color(t.dim).child(`${it.machine ? `${it.machine} · ` : ""}${it.where ?? ""}`)));
      keynavMark(this, rows, { enter: (cx) => this.enter(it.key, cx) }, kb, t, PICK_H);
    }
    if (!rows.length) { rows.push(note(t, q ? "No session matches" : "No sessions running")); keynavGap(this, 36); }
    const place = h_flex().h(32).flex_none().px(8).gap(6).items_center().border_b(1).border_color(t.border)
      .child(iconButton(t, "kc-back", ICON("chevron-left"), "Back (Esc)", (_e, cx) => this.back(cx), { size: "md", color: t.muted }))
      .child(div().flex_none().text_size(13).font_weight(600).text_color(t.foreground).child("New chat"));
    return v_flex().flex_1().min_h(0)
      .child(place)
      .child(this.filterBox(t, true))
      .child(keynavScroll(this, "kc-pick", rows))
      .when(Boolean(this.error), (el) => el.child(note(t, this.error, { indent: PANEL_SIZE.side, wrap: true })));
  }

  composer(t, placeholder, ready, fn, to, noLine = false) {
    !this.say.value(); const lit = ready;
    const faces = (to?.faces ?? []).map((ag) => agentFace(ag, FACE_SIZE.sm, this.ctx));
    const box = v_flex().relative().w_full().rounded(8).border(1).border_color(this.sayFocused ? t.accent : t.border).bg(t.background)
      .when(this.attachFor(this.open).length > 0, (el) => el.child(h_flex().px(PANEL_SIZE.side).pt(8).gap(8).flex_wrap()
        .children(this.attachFor(this.open).map((a, i) => this.attachChip(t, a, i)))))
      .child(div().id("kc-say").px(PANEL_SIZE.side).pt(8)
        .when(Boolean(this.mention), (el) => jumpActions(["up", "down", "tab", "enter", "escape"].reduce((d, k) => d.on_action(`kc_mention_${k}`, (_e, cx) => { this.mentionAct(k, cx); }), el.key_context("KcMention")), (where, cx) => { this.mentionAct(where, cx); }))
        .child(Textarea.new(this.say).w_full().text_size(13).line_height("20px").text_color(t.foreground).token((tk) => this.mentionChip(t, tk))))
      .child(h_flex().h(32).flex_none().pl(PANEL_SIZE.side).pr(4).gap(6).items_center()
        .when(faces.length > 0, (el) => el.child(markStack(faces, FACE_SIZE.sm, STACK_ROOMY) ?? div()))
        .child(div().flex_1().min_w(0).truncate().text_size(11).text_color(t.dim).child(to?.label ?? ""))
        .when(this.mode === "room", (el) => el
          .children([iconButton(t, "kc-sticker", ICON("smiley"), "Sticker", (_e, cx) => { this.stickerCard = this.stickerCard ? null : { at: 0 }; cx.notify(); }, { size: "bar", on: Boolean(this.stickerCard) })] )
          .children([iconButton(t, "kc-attach", ICON("image"), "Attach a picture", (_e, cx) => this.pickImage(cx), { size: "bar" })] ))
        .child(iconButton(t, "kc-send", ICON("send"), "Send (↵) · new line ⇧↵", (_e, cx) => fn(cx), { size: "bar", fill: { ready: lit } })));
    return div().flex_none().px(PANEL_SIZE.side).pb(PANEL_SIZE.side).pt(4).on_drop((e, cx) => this.dropImages(e.paths, cx)).child(box);
  }

  stickerPicker(t) {
    const at = this.stickerCard?.at ?? 0;
    return div().flex_none().px(PANEL_SIZE.side).pb(4).child(card(h_flex().p(8).gap(4).justify_center(), t)
      .children(STICKERS.map((st, i) => div().id(`kc-st-${st.id}`).size(40).flex_none().flex().items_center().justify_center().rounded(6).cursor_pointer()
        .when(i === at, (d) => d.bg(t.selected)).hover((d) => d.bg(t.hover)).tooltip(st.name)
        .on_click((_e, cx) => this.sendSticker(st.id, cx))
        .child(image(stickerPath(st.id, 32)).w(32).h(32)))));
  }
  sendSticker(id, cx) {
    const key = this.open, line = stickerLine(id) ;
    this.stickerCard = null;
    if (!key || !line) return cx.notify();
    if (this.heldByPrompt(key, cx)) return;
    this.toNewest();
    this.deliver(newSent(key, line, [], this.heldEndOf(key)), cx);
  }

  async copyPics(pics, machine) {
    const home = (this.homes ??= new Map()).get(machine)
      ?? (await exec("sh", ["-c", 'echo "$HOME"'], { on: machine }).catch(() => null))?.stdout?.trim();
    if (!home) return { error: `${machine} unreachable` };
    this.homes.set(machine, home);
    const paths = [];
    for (const p of pics) {
      const there = `${home}/${SEND_DIR}/${Date.now()}-${paths.length}-${p.split("/").pop()}`;
      const r = await exec("sh", ["-c", 'hc file write --on "$1" "$2" < "$3"', "sh", machine, there, p], { timeout: 60000 }).catch((e) => ({ code: 1, stderr: String(e) }));
      if (r.code !== 0) return { error: (r.stderr || "couldn't copy the picture").trim().split("\n")[0] };
      paths.push(there);
    }
    return { paths };
  }

  attachFor(key) { return (key && this.attach?.get(key)) || []; }
  addAttach(key, path, cx = null) {
    (this.attach ??= new Map()).set(key, [...this.attachFor(key).filter((p) => p !== path), path]);
    if (cx) cx.spawn(async (cx) => { await fromPath(path).catch(() => null); cx.notify(); });
  }
  pathsToChips(st, cx) {
    if (this.chipping) return;
    const key = this.open, draft = this.draftOf(key), { paths } = picturesInText(st.value());
    if (!paths.length) return;
    this.chipping = true;
    cx.spawn(async (cx) => {
      const full = (p) => (p.startsWith("~/") ? `${home()}${p.slice(1)}` : p);
      const there = [];
      try {
        for (const p of paths) if ((await exec("test", ["-f", full(p)]).catch(() => null))?.code === 0) there.push(p);
      } catch (e) { }
      this.chipping = false;
      if (this.open !== key || this.draftOf(key) !== draft) return;
      const now = st.value(), still = new Set(picturesInText(now).paths);
      for (let i = there.length - 1; i >= 0; i--) if (!still.has(there[i])) there.splice(i, 1);
      if (!there.length) return;
      const kept = now.split("\n").filter((line) => { const one = picturesInText(line).paths[0]; return !(one && there.includes(one)); });
      st.set_value(kept.join("\n").replace(/^\n+|\n+$/g, ""));
      for (const p of there) this.addAttach(key, full(p), cx);
      cx.notify();
    });
  }

  pasteImage(cx) {
    const key = this.open, draft = this.draftOf(key);
    if (!key || this.mode !== "room") return;
    const coming = (this.picsComing ??= new Map());
    coming.set(key, (coming.get(key) ?? 0) + 1);
    cx.spawn(async (cx) => {
      const r = await exec("sh", ["-c", `d="$HOME/${SEND_DIR}"; mkdir -p "$d"; f="$d/paste-$(date +%Y%m%d-%H%M%S)-$$.png"
        osascript -e 'on run {p}' -e 'set fh to open for access (POSIX file p) with write permission' \
          -e 'try' -e 'write (the clipboard as «class PNGf») to fh' -e 'close access fh' -e 'on error' -e 'close access fh' -e 'error "none"' -e 'end try' \
          -e 'end run' "$f" >/dev/null 2>&1 && { echo "$f"; exit 0; }
        rm -f "$f"
        osascript -e 'POSIX path of (the clipboard as «class furl»)' 2>/dev/null`], { timeout: 20000 }).catch(() => null);
      if (coming.get(key) > 1) coming.set(key, coming.get(key) - 1); else coming.delete(key);
      const path = r?.code === 0 ? r.stdout.trim() : "";
      if (path && /\.(png|jpe?g|gif|webp|heic|tiff?)$/i.test(path)) this.addLate(key, draft, path, cx);
      cx.notify();
    });
  }
  addLate(key, draft, path, cx) {
    if (this.draftOf(key) === draft) return this.addAttach(key, path, cx);
    if (this.open === key) this.error = "That picture came after its line had gone: attach it again";
  }
  dropImages(paths, cx) {
    const key = this.open;
    if (!key || this.mode !== "room") return;
    for (const p of paths ?? []) if (/\.(png|jpe?g|gif|webp|heic|tiff?)$/i.test(p)) this.addAttach(key, p, cx);
    keynavGive(this, this.say);
    cx.notify();
  }

  pickImage(cx) {
    const key = this.open, draft = this.draftOf(key);
    if (!key) return;
    cx.spawn(async (cx) => {
      const r = await exec("osascript", ["-e", 'POSIX path of (choose file of type {"public.image"} with prompt "Attach a picture")']).catch(() => null);
      const path = r?.code === 0 ? r.stdout.trim() : "";
      if (path) { this.addLate(key, draft, path, cx); if (this.open === key) keynavGive(this, this.say); }
      cx.notify();
    });
  }
  attachChip(t, path, i) {
    const name = path.split("/").pop(), p = pictureOf(`air:${path}`), fit = p ? thumbSize(p, 28) : null;
    return h_flex().id(`kc-att-${i}`).h(40).max_w(240).pl(8).pr(8).gap(8).items_center().rounded(6).bg(t.raised).text_size(12).text_color(t.muted)
      .child(h_flex().size(28).flex_none().items_center().justify_center().rounded(4).overflow_hidden().bg(t.background)
        .child(p ? image(p.rel).w(fit.w).h(fit.h).rounded(4) : svg(ICON("image")).size(16).text_color(t.dim)))
      .child(div().min_w(0).truncate().child(name))
      .child(iconButton(t, `kc-att-x-${i}`, ICON("x"), "Remove", (_e, cx) => {
        this.attach.set(this.open, this.attachFor(this.open).filter((p) => p !== path)); cx.notify();
      }, { size: "sm" }));
  }

  room(t, it) {
    const talk = this.talk, items = talk?.items ?? [], st = this.statusOfTab(it.ag.tab), ask = this.pingsNow()[it.ag.address] ?? null, question = this.questionOf(it), perm = question ? null : this.permissionNow(it);
    const place = h_flex().h(32).flex_none().px(8).gap(6).items_center().border_b(1).border_color(t.border)
      .child(iconButton(t, "kc-back", ICON("chevron-left"), "Back (Esc)", (_e, cx) => this.back(cx), { size: "md", color: t.muted }))
      .child(div().flex_none().child(agentFace(it.ag, FACE_SIZE.sm, this.ctx) ?? div()))
      .child(div().min_w(0).flex_shrink(1).truncate().text_size(13).font_weight(600).text_color(t.foreground).child(it.name))
      .when(Boolean(st), (el) => el.child(div().flex_shrink_0().child(statusLight(st, 1, this.doneSince(it)))))
      .child(div().flex_1().min_w(0).truncate().text_size(11).text_color(t.dim).child(`${it.machine ? `${it.machine} · ` : ""}${it.where ?? ""}`))
      .child(iconButton(t, "kc-gear", ICON("settings"), "Options (⌘K)", (_e, cx) => { toggleActionMenu(this); cx.notify(); }, { size: "md" }));

    const msgs = [];
    const { working, askedAt, progress, all } = this.oneItems(it.ag);
    const { from, to } = this.winLines(all.length), following = to >= all.length;
    if (from > 0) msgs.push(this.morePages(t, "up"));
    else if (talk?.cut) msgs.push(h_flex().id("kc-more").w_full().flex_none().pt(12).justify_center()
      .child(smallButton(t, "kc-more-b", "Earlier messages", (_e, cx) => this.load(it.ag, cx, true))));
    const said = talkNote(talk, { items: items.length, sent: this.sent.some((s) => s.key === it.key), since: Date.now() - (this.enteredAt ?? 0), heldMs: HELD_MS });
    if (said) msgs.push(note(t, said === "reading" ? "Reading the conversation…" : said === "error" ? readError(talk.error, farName(this.open)) : "No messages yet", { indent: PANEL_SIZE.side }));
    const apart = apartOne;
    const below1 = belowFrom(all.length, this.belowItems);
    let arrive = null;
    try { arrive = this.arrival(all); } catch (_e) { arrive = null; }
    let split = null;
    all.slice(from, to).forEach((x, k) => {
      const i = from + k, prev = all[i - 1], next = all[i + 1], out = [];
      if (i === below1) split = msgs.length;
      if (!prev || i === from || dayLabel(prev.ts) !== dayLabel(x.ts)) out.push(this.dayPill(t, x.ts));
      const first = apart(prev, x), lastOfRun = apart(x, next);
      if (x.who === "answer") out.push(this.answerTrace(t, x, i));
      else if (x.who === "you") out.push(this.mine(t, x, first, lastOfRun, i));
      else {
        const other = x.who === "hc" ? this.agentAt(x.from) : null;
        const who = x.who === "hc" ? this.senderName(x.from) : it.name;
        const mark = x.who === "hc" ? (other ? agentFace(other, FACE_SIZE.md, this.ctx) : null) : agentFace(it.ag, FACE_SIZE.md, this.ctx);
        const tag = x.who === "hc" ? "via hc" : null;
        out.push(this.theirs(t, { who, mark, tag }, x, first, lastOfRun, i, arrive?.key === itemKey(x) ? arrive : null));
      }
      msgs.push(this.winRow(i, out, `${this.open}#${itemKey(x)}`));
    });
    if (!following) msgs.push(this.morePages(t, "down"));
    else if (it.ag.away && items.length) msgs.push(this.sysLine(t, `${farName(this.open)} is offline: these lines are from before.`));
    else if (talk?.stale && items.length) msgs.push(this.sysLine(t, `${talk.stale === "unreachable" ? `${farName(this.open)} didn't answer` : "This couldn't be read just now"}: these lines are from before.`));
    if (split == null) split = msgs.length;
    if (following) {
      let bubble = null;
      try {
        const tab = this.tabOf(it.ag), mine = this.sent.filter((x) => x.key === it.ag.address && onItsWay(x));
        const step = talk?.step ?? (progress ? { kind: "words", text: progress.text, ts: progress.ts } : null);
        const stage = bubbleStage({ working, pending: mine[mine.length - 1] ?? null, step, last: all[all.length - 1] ?? null,
          endedAt: tab && tab.status !== "working" ? tab.changed_at ?? null : null });
        if (stage) bubble = this.typing(t, it, stage, items[askedAt]?.ts ?? null, all[all.length - 1] ?? null);
      } catch (_e) {
        this.bubbleShown = null;
        bubble = working ? this.typingToday(t, [it.ag], items[askedAt]?.ts ?? null, progress?.text ?? null) : null;
      }
      if (bubble) msgs.push(bubble);
    }
    msgs.push(div().h(FADE.bottom).flex_none());
    drawLap(this, "bubbles");
    this.drawRows = msgs.length;
    const talkEl = this.talkArea(t, it, msgs, this.newBelow, (cx) => { this.toNewest(); cx.notify(); }, split);
    drawLap(this, "talk");
    return v_flex().flex_1().min_h(0)
      .child(place)
      .child(talkEl)
      .when(Boolean(question), (el) => { const c = this.questionCard(t, it, question); return c ? el.child(c) : el; })
      .when(!question && Boolean(perm), (el) => { const c = this.permissionCard(t, it, perm); return c ? el.child(c) : el; })
      .when(Boolean(ask) && !question && !perm, (el) => el.child(this.askCard(t, it, ask)))
      .when(Boolean(this.error), (el) => el.child(note(t, this.error, { indent: PANEL_SIZE.side, wrap: true })))
      .when(Boolean(this.stickerCard), (el) => el.child(this.stickerPicker(t)))
      .when(Boolean(this.mention) && !this.stickerCard, (el) => { const c = this.mentionCard(t); return c ? el.child(c) : el; })
      .child(this.composer(t, "Message", Boolean(this.say.value().trim()) || this.attachFor(it.key).length > 0, (cx) => this.send(cx), { faces: [it.ag],
        label: question && !question.screen ? (this.answerable(it, question) ? `to ${it.name} · your line answers the question` : `to ${it.name} · answer the question in its terminal`)
          : question || perm || it.ag.status === "blocked" ? `to ${it.name} · it waits on a prompt in its terminal` : ask ? `to ${it.name} · your line answers it` : it.ag.status === "working" ? `${it.name} is working: your line waits until it's free` : `to ${it.name}` }))
      .when(true, (el) => { drawLap(this, "cards"); return el; });
  }

  questionOf(it) {
    const talk = this.talk;
    if (!talk || talk.address !== it.ag.address || talk.error || talk.stale || it.ag.status !== "blocked" || it.ag.app !== "claude-code") return null;
    const now = (x) => (x && x.address === it.ag.address && x.key === readKey(it.ag) ? x : null), q = talk.question, f = now(this.seenAsk), s = now(this.screenAsk);
    if (!q) return s;
    if (f?.id === q.id) return { ...q, seen: f };
    const looking = !f?.done || this.lookedFor !== q.id;
    return looking && s?.screen.sure ? s : { ...q, seen: looking ? null : { sure: false, done: true } };
  }
  answerable(it, q) {
    if (questionShape(q) !== "one" || machineOf(it.ag.address)) return false;
    return Boolean((q.screen ?? q.seen)?.sure) && (true);
  }
  questionCard(t, it, q) {
    try {
      const qs = q.questions, one = qs[0] ?? {}, can = this.answerable(it, q);
      const st = this.answering?.id === q.id ? this.answering.phase : null, off = Boolean(st) && st !== "changed";
      const options = qs.length === 1 && Array.isArray(one.options) ? one.options : [];
      const rows = v_flex().gap(4).pt(6).children(options.map((o, i) => h_flex().gap(8).items_center().min_w(0)
        .child(can ? smallButton(t, `kc-q-opt-${i}`, String(o?.label ?? ""), (_e, cx) => this.answer(it, q, { pick: i }, cx), { disabled: off })
          : div().flex_none().text_size(12).font_weight(600).text_color(t.foreground).child(String(o?.label ?? "")))
        .child(div().flex_1().min_w(0).text_size(12).text_color(t.muted).child(String(o?.description ?? "")))));
      const words = st === "sending" ? "Answering…" : st === "changed" ? "It changed in the terminal: look again."
        : st === "unsure" ? "Not confirmed: if it still asks, answer in the terminal." : st === "sent" ? "Answered." : null;
      const terminal = !this.pocket ? smallButton(t, "kc-q-term", "Open its terminal", () => this.goTerminal(it.ag), { icon: ICON("terminal") }) : null;
      const buttons = can
        ? [smallButton(t, "kc-q-cancel", "Cancel", (_e, cx) => this.answer(it, q, { cancel: true }, cx), { disabled: off }), ...((st === "unsure" || q.screen) && terminal ? [terminal] : [])]
        : terminal ? [terminal] : [];
      const looking = !q.screen && !q.seen?.done && questionShape(q) === "one";
      const hint = can ? (off ? null : q.screen ? "Your own answer only there" : "Or type your own answer below") : looking ? null : "Answer in the terminal";
      const text = qs.length === 1 ? String(one.question ?? "") : qs.map((x) => String(x?.question ?? "")).join("\n");
      return div().flex_none().px(PANEL_SIZE.side).pb(4).child(this.needCard(t, { id: "kc-question", at: q.ts, label: String(one.header ?? "").trim() || "Question", text,
        after: v_flex().gap(4).child(rows).when(Boolean(words), (el) => el.child(div().pt(4).text_size(12).text_color(t.muted).child(words))),
        buttons, tail: hint ? div().text_size(11).text_color(t.dim).child(hint) : null }));
    } catch (_e) { return null; }
  }
  answerFromBox(cx) {
    const it = this.mode === "room" && this.open ? this.roomList().find((x) => x.key === this.open) : null;
    const q = it?.ag ? this.questionOf(it) : null;
    if (!q || q.screen || !this.answerable(it, q)) return false;
    const text = String(this.sayText()).trim();
    if (!text && !this.attachFor(this.open).length) return false;
    if (this.attachFor(this.open).length) { this.error = "An answer takes words only: take the pictures off, or answer in the terminal"; cx.notify(); return true; }
    if (/\n/.test(text)) { this.error = "An answer here is one line: for more, answer in the terminal"; cx.notify(); return true; }
    if (this.answering?.id === q.id && this.answering.phase !== "changed") return true;
    if (this.asked1?.id !== q.id) this.asked1 = { id: q.id, had: true };
    if (this.asked1.had && !this.asked1.told) {
      this.asked1.told = true;
      this.error = "This question came while you were writing. Enter again answers it with these words";
      cx.notify(); return true;
    }
    this.error = "";
    this.answer(it, q, { text }, cx);
    return true;
  }
  answer(it, q, choice, cx) {
    const address = it.ag.address, path = this.talk?.address === address ? this.talk.path : null, who = this.whoOf(address);
    if (!path || !who || !this.answerable(it, q) || (!q.screen && !q.seen?.sure) || (this.answering?.id === q.id && this.answering.phase !== "changed")) return;
    this.answering = { id: q.id, phase: "sending" };
    cx.notify();
    cx.spawn(async (cx) => {
      const r = await pressAnswer({ id: q.id, q, choice, who, path }, presser(address)).catch(() => ({ outcome: "unsure" }));
      const phase = r.outcome === "none" ? "changed" : r.outcome;
      this.answering = { id: q.id, phase };
      if (phase === "sent" && choice.text) {
        if (this.open === address && String(this.sayText()).trim() === choice.text) this.say.set_value("");
        if ((this.drafts.get(address) ?? "").trim() === choice.text) { this.drafts.delete(address); this.remember(); }
        this.draftGone(address);
      }
      cx.notify();
      const ag = this.agentAt(address);
      if (ag && this.open === address) { this.load(ag, cx); if (ag.status === "blocked") this.readBlocked(ag, cx); }
    });
  }

  blockedPath(address) { return (this.talk?.address === address ? this.talk.path : null) ?? heldEnd(address)?.path ?? null; }
  blockedMark(ag) { return `${ag.address} ${readKey(ag)} ${this.blockedPath(ag.address)}`; }
  readBlocked(ag, cx) {
    const address = ag.address, key = readKey(ag), path = this.blockedPath(address);
    if (!path || machineOf(address) || ag.app !== "claude-code") { this.blocked = null; this.screenAsk = null; this.seenAsk = { address, key, id: null, sure: false, done: Boolean(path) }; return; }
    const mark = this.blockedMark(ag);
    this.blockedRead = mark;
    this.seenAsk = { address, key, id: null, sure: false, done: false };
    cx.spawn(async (cx) => {
      for (let n = 0; n < 3; n++) {
        if (n) await sleepOn(this, 400);
        const look = await guardCall(exec, "look", { address, path }).catch(() => null);
        if (this.open !== address || this.blockedRead !== mark) return;
        const card = permissionOf(look, sidOf(path) === look?.sid ? path : null);
        this.blocked = card ? { ...card, address, key, at: this.blocked?.id && this.blocked.id === card.id ? this.blocked.at : Date.now() } : null;
        const its = sidOf(path) === look?.sid ? path : null, asked = card ? null : screenQuestion(look, its), filed = card || asked ? null : filedQuestion(look, its);
        const over = card ? card.sure || card.cut : asked ? asked.screen.sure : filed ? filed.sure : look?.outcome === "ok";
        this.seenAsk = { id: null, sure: false, ...filed, address, key, done: over || n === 2 };
        if (!filed) this.screenAsk = asked ? { ...asked, address, key } : null;
        else if (this.talk?.question?.id !== filed.id) this.load(ag, cx);
        cx.notify();
        if (over) break;
      }
    });
  }
  permissionNow(it) {
    const b = this.blocked;
    return b && b.address === it.ag.address && b.key === readKey(it.ag) && it.ag.status === "blocked" ? b : null;
  }
  permissionCard(t, it, b) {
    try {
      const st = b.id && this.answering?.id === b.id ? this.answering.phase : null, off = Boolean(st) && st !== "changed";
      const can = b.sure && (true) ;
      const words = st === "sending" ? "Answering…" : st === "changed" ? "It changed in the terminal: look again."
        : st === "unsure" ? "Not confirmed: if it still asks, answer in the terminal." : st === "sent" ? "Answered." : null;
      const terminal = !this.pocket ? smallButton(t, "kc-p-term", "Open its terminal", () => this.goTerminal(it.ag), { icon: ICON("terminal") }) : null;
      const buttons = can
        ? [smallButton(t, "kc-p-allow", "Allow once", (_e, cx) => this.permit(it, b, { allow: true }, cx), { disabled: off }),
          smallButton(t, "kc-p-deny", "Deny", (_e, cx) => this.permit(it, b, { deny: true }, cx), { disabled: off }), ...(st === "unsure" && terminal ? [terminal] : [])]
        : terminal ? [terminal] : [];
      const hint = can ? (off ? null : "Always allow only in the terminal") : b.cut ? "Too long to show whole: answer in the terminal" : "Answer in the terminal";
      return div().flex_none().px(PANEL_SIZE.side).pb(4).child(this.needCard(t, { id: "kc-permission", label: "Permission", text: b.what, at: b.at,
        after: words ? div().pt(4).text_size(12).text_color(t.muted).child(words) : null, buttons, tail: hint ? div().text_size(11).text_color(t.dim).child(hint) : null }));
    } catch (_e) { return null; }
  }
  permit(it, b, choice, cx) {
    const address = it.ag.address;
    if (!b.sure || (this.answering?.id === b.id && this.answering.phase !== "changed")) return;
    this.answering = { id: b.id, phase: "sending" };
    cx.notify();
    cx.spawn(async (cx) => {
      const r = await pressPermission(b, choice, presser(address)).catch(() => ({ outcome: "unsure" }));
      this.answering = { id: b.id, phase: r.outcome === "none" ? "changed" : r.outcome };
      cx.notify();
      const ag = this.agentAt(address);
      if (ag && this.open === address) { this.load(ag, cx); if (ag.status === "blocked") this.readBlocked(ag, cx); }
    });
  }

  askCard(t, it, ask) {
    const opts = askOptions(ask), pressed = this.askPressed === `${it.ag.address}@${ask.at}`;
    const buttons = opts.map((o, i) => smallButton(t, `kc-ask-opt-${i}`, o, (_e, cx) => this.answerAsk(it, ask, o, cx), { disabled: pressed }));
    return div().flex_none().px(PANEL_SIZE.side).pb(4).child(this.needCard(t, { id: "kc-ask", at: ask.at, label: "Needs you", text: ask.text,
      dismiss: (_e, cx) => { dismissAsk(cx, it.ag.address, ask.at); }, buttons }));
  }
  answerAsk(it, ask, text, cx) {
    const key = it.ag.address, once = `${key}@${ask.at}`;
    if (this.askPressed === once || !text) return;
    if (livePingsNow()[key]?.at !== ask.at) { this.error = changedWords("ask"); return cx.notify(); }
    if (this.heldByPrompt(key, cx)) return;
    this.askPressed = once;
    this.toNewest();
    this.deliver({ ...newSent(key, text, [], this.heldEndOf(key)), answers: ask.at }, cx);
  }
  needCard(t, { id, at, label, text, settled = false, dismiss = null, buttons = [], tail = null, after = null }) {
    const red = statusColor(t, "blocked", t.ansi1);
    return h_flex().id(id).w_full().p(10).gap(10).items_start().rounded(8).border(1).border_color(t.border).bg(t.background)
      .when(!settled, (el) => el.child(div().w(BIG_COL).flex_none().flex().items_center().justify_center().child(askSprite())))
      .child(v_flex().flex_1().min_w(0).gap(2)
        .child(h_flex().gap(8).items_center()
          .child(div().text_size(11).font_weight(700).text_color(settled ? t.muted : red).child(label))
          .child(div().text_size(11).text_color(t.dim).child(stamp(at)))
          .child(div().flex_1())
          .when(Boolean(dismiss), (el) => el.child(iconButton(t, `${id}-dismiss`, ICON("x"), "Dismiss", dismiss))))
        .child(div().text_size(13).line_height("20px").text_color(settled ? t.muted : t.foreground).child(text))
        .when(Boolean(after), (el) => el.child(after))
        .when(buttons.length > 0 || Boolean(tail), (el) => el.child(h_flex().flex_wrap().gap(6).pt(6).children(buttons).when(Boolean(tail), (r) => r.child(tail)))));
  }

  setPlace(fromBottom) {
    const was = this.fromBottom;
    this.fromBottom = fromBottom;
    if (was > PINNED && fromBottom <= PINNED && this.win?.to == null) this.settle();
    this.fromTop = fromBottom > PINNED ? fromTopOf(fromBottom, this.viewH, this.contentH) : null;
  }
  winTotal() {
    if (this.mode !== "room") return null;
    const ag = this.open ? this.agentAt(this.open) : null;
    return ag && this.talk?.address === this.open ? this.oneItems(ag).all.length : null;
  }
  winKeys() {
    const ag = this.open ? this.agentAt(this.open) : null, all = ag ? this.oneItems(ag).all : [];
    return (i) => (all[i] ? `${this.open}#${itemKey(all[i])}` : null);
  }
  oneItems(ag) {
    const talk = this.talk, items = talk?.items ?? [];
    const working = Boolean((ag.status === "working" || (false)) && talk && !talk.error);
    const asking = this.sent.some((x) => x.key === ag.address && onItsWay(x));
    const { askedAt, progress, shown } = workingSplit(items, working, asking);
    const all = [...shown, ...this.sent.filter((s) => s.key === ag.address).map((s) => ({ who: "you", text: s.text, ts: s.ts, pending: s }))];
    return { items, working, askedAt, progress, all };
  }

  winLines(total) { return this.winWhole ? { from: 0, to: total } : winRange(this.win, total); }
  winMove(dir) {
    const total = this.winTotal();
    if (total == null || this.winWhole) return false;
    const r = (dir === "up" ? winUp : winDown)(this.win, total);
    this.win = r.win;
    if (!r.added && !r.dropped) return false;
    const key = this.winKeys(), h = (i) => this.rowH?.get(key(i)) ?? null;
    if (this.fromTop != null) {
      const above = dir === "up" ? r.added : r.dropped, sign = dir === "up" ? 1 : -1, ha = rowsHeight(above, h);
      const hb = rowsHeight(dir === "up" ? r.dropped : r.added, h) ?? 0;
      if (ha != null) this.fromTop = Math.max(0, this.fromTop + sign * ha);
      else if (dir === "up") { this.fixRows = new Map(); for (let i = above[0]; i < above[1]; i++) this.fixRows.set(key(i), "top"); }
      this.contentH = Math.max(0, (this.contentH ?? 0) + sign * (ha ?? 0) + (dir === "up" ? -hb : hb));
      this.fromBottom = fromBottomOf(this.fromTop, this.viewH, this.contentH);
      this.belowItems = 0; this.belowH = null; this.stateDirty = true;
      return true;
    }
    const below = dir === "up" ? r.dropped : r.added, sign = dir === "up" ? -1 : 1, hb = rowsHeight(below, h);
    if (hb != null) {
      this.fromBottom = Math.max(0, (this.fromBottom ?? 0) + sign * hb);
      this.contentH = Math.max(0, (this.contentH ?? 0) + sign * hb);
    } else if (dir === "down") {
      this.fixRows = new Map();
      for (let i = below[0]; i < below[1]; i++) this.fixRows.set(key(i), "bottom");
    }
    if (dir === "down" && r.dropped) this.contentH = Math.max(0, (this.contentH ?? 0) - (rowsHeight(r.dropped, h) ?? 0));
    this.belowItems = 0; this.belowH = null;
    this.stateDirty = true;
    return true;
  }
  winOnScroll(dy, cx) {
    const total = this.winTotal();
    if (total == null || this.winWhole) return false;
    const { from, to } = winRange(this.win, total);
    const edge = winEdge({ fromBottom: this.fromBottom, dy, viewH: this.viewH, contentH: this.contentH, from: from || (this.talk?.cut ? 1 : 0), to, total });
    if (edge === "up" && from === 0) {
      const ag = this.agentAt(this.open);
      if (cx && ag && !this.olderReading) this.load(ag, cx, true);
      return false;
    }
    return edge ? this.winMove(edge) : false;
  }
  morePages(t, dir) {
    return h_flex().id(`kc-more-${dir}`).w_full().flex_none().pt(12).pb(dir === "down" ? 12 : 0).justify_center()
      .child(smallButton(t, `kc-more-${dir}-b`, dir === "up" ? "Earlier messages" : "Later messages", (_e, cx) => { this.winMove(dir); cx.notify(); }));
  }
  winRow(i, parts, k = `${this.open}#${i}`) {
    const zoom = Number(settings()?.zoom) || 1;
    return v_flex().id(`kc-row-${i}`).w_full().flex_none()
      .on_size_change((size, cx) => {
        const h = size.height / zoom, was = this.rowH?.get(k);
        if (was != null && Math.abs(was - h) < 0.5) return;
        (this.rowH ??= new Map()).set(k, h);
        if (this.fixRows?.has(k)) {
          const side = this.fixRows.get(k); this.fixRows.delete(k);
          if (side === "top" && this.fromTop != null) this.fromTop += h; else if (side === "bottom") this.fromBottom = (this.fromBottom ?? 0) + h;
          cx.notify();
        }
      })
      .children(parts);
  }
  timedRoom(t, it) {
    return this.room(t, it);
  }

  roomActions() {
    const list = this.roomActionsOf();
    if (this.actions?.page) return list;
    const mine = ownerFace(FACE_SIZE.sm);
    return [...list, { id: "profile", section: "You", icon: mine ? undefined : ICON("smiley"), lead: mine ? div().size(FACE_SIZE.sm).flex_none().child(mine) : undefined,
      label: "Your profile…", detail: ownerName() ?? "", run: () => openProfile() }];
  }
  roomActionsOf() {
    const one = this.mode === "room" && this.open ? this.roomList().find((x) => x.key === this.open) : null;
    if (!one) return [];
    return [
      ...(this.pocket ? [] : [{ id: "term", section: "Open", icon: ICON("terminal"), label: "Open its terminal", run: () => this.goTerminal(one.ag) }]),
      { id: "copy", section: "Copy", icon: ICON("copy"), label: "Copy conversation", run: () => this.copyTalk(one.name) },
    ];
  }

  copyTalk(name) {
    const lines = (this.talk?.items ?? []).map((x) => (x.who === "answer" ? `${answerWords(x)} · ${clock(x.ts)}`
      : `${x.who === "you" ? "You" : x.who === "it" ? name : x.from ?? ""} · ${clock(x.ts)}\n${x.text}`));
    copyText(lines.join("\n\n"), { title: "Conversation copied", body: name });
  }

  markdown(t, text, color, id) {
    const parts = partsOf(String(text ?? ""));
    if (parts.length === 1 && parts[0].kind === "md") return this.mdText(t, parts[0].text, color, id);
    return v_flex().gap(8).min_w(0).children(parts.map((p, k) => p.kind === "code"
      ? v_flex().min_w(0).overflow_hidden().px(8).py(6).rounded(6).bg(t.hover).font_family("JetBrains Mono goorm").text_size(12).line_height("18px").text_color(t.foreground)
        .children(p.text.split("\n").map((l) => div().min_w(0).child(l || " ")))
      : p.kind === "table" ? this.mdTable(t, p.rows, color)
      : this.mdText(t, p.text, color, `${id}-${k}`)));
  }
  replyBody(t, x, i, arrive = null) {
    try {
      const r = this.reveal?.target === "reply" && this.reveal.key === itemKey(x) ? this.reveal : arrive ? { plan: arrive.plan, k: 0 } : null;
      return r ? this.revealed(t, r, t.foreground, `kc-md-${i}`) : null;
    } catch (_e) { return null; }
  }
  revealed(t, r, color, id) {
    const parts = revealShown(r.plan, r.k);
    const one = (p, k, pid) => (p.kind === "code"
      ? v_flex().min_w(0).overflow_hidden().px(8).py(6).rounded(6).bg(t.hover).font_family("JetBrains Mono goorm").text_size(12).line_height("18px").text_color(t.foreground)
        .children(p.text.split("\n").map((l) => div().min_w(0).child(l || " ")))
      : p.kind === "table" ? this.mdTable(t, p.rows, color)
      : this.mdView(t, pid, p.text, color));
    if (r.plan.parts.length === 1 && parts.length === 1 && parts[0].kind === "md") return one(parts[0], 0, id);
    return v_flex().gap(8).min_w(0).children(parts.map((p, k) => one(p, k, `${id}-${k}`)));
  }
  mdText(t, text, color, id) {
    return this.mdView(t, id, mdReady(String(text ?? "")), color);
  }
  mdView(t, id, md, color) {
    let v = TextView.markdown(id, md).selectable(true).text_color(color).on_link_click((url, cx) => this.openLink(url, cx));
    const fill = color === t.background ? onAccentFill(t) : kbFill(t);
    for (const [a, b] of mentionSpans(md)) v = v.highlight_range(a, b, fill);
    return v;
  }
  openLink(url, cx) {
    if (opensLink(url)) { exec("open", [url], { timeout: 10000 }).catch(() => {}); return; }
    this.error = "Only web links open from here";
    cx?.notify?.();
  }
  mentionChip(t, tk) {
    try {
      const lh = Math.floor(Number(tk.line_height) || 20), h = Math.max(12, lh - 2), w = Math.max(24, Math.floor(Number(tk.available_width) || 0));
      const ag = this.agentAt(tokenAddress(tk.token)), face = ag && h >= FACE_SIZE.sm ? agentFace(ag, FACE_SIZE.sm, this.ctx) : null;
      const label = String(tk.token?.label ?? tk.token?.text ?? "");
      if (!label) return null;
      return h_flex().h(h).max_w(w).min_w(0).flex_none().px(4).gap(4).items_center().rounded(4).overflow_hidden()
        .bg(tk.selected ? t.accent : kbFill(t)).text_size(12).text_color(tk.selected ? t.accent_foreground ?? t.background : t.foreground)
        .when(Boolean(face), (el) => el.child(div().size(FACE_SIZE.sm).flex_none().child(face)))
        .child(div().min_w(0).truncate().child(label));
    } catch (_e) { return null; }
  }
  mdTable(t, rows, color) {
    const plain = (c) => c.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1").trim();
    return v_flex().min_w(0).border(1).border_color(t.border).rounded(6).overflow_hidden().text_size(12).line_height("18px")
      .children(rows.map((r, j) => h_flex().min_w(0).items_start().when(j > 0, (el) => el.border_t(1).border_color(t.border))
        .children(r.map((c, k) => div().flex_1().min_w(0).px(6).py(4).when(k > 0, (el) => el.border_l(1).border_color(t.border))
          .when(j === 0, (el) => el.font_weight(700)).text_color(color).child(plain(c))))));
  }

  talkArea(t, it, msgs, fresh, toNewest, split = null) {
    const zoom = Number(settings()?.zoom) || 1, down = Math.min(this.fromBottom ?? 0, maxFromBottom(this.viewH, this.contentH));
    const back = this.fromTop != null, up = back ? Math.min(this.fromTop, maxFromBottom(this.viewH, this.contentH)) : 0;
    return v_flex().id(`kc-talk-${it.key}`).relative().flex_1().min_h(0).overflow_hidden().when(!back, (el) => el.justify_end())
      .on_drop((e, cx) => this.dropImages(e.paths, cx))
      .on_size_change((size, cx) => {
        const h = size.height / zoom, w = size.width / zoom;
        if (Math.abs(h - (this.viewH ?? 0)) >= 0.5 || Math.abs(w - (this.viewW ?? 0)) >= 1) {
          this.viewH = h; this.viewW = w;
          if (this.fromTop != null) this.fromBottom = fromBottomOf(this.fromTop, this.viewH, this.contentH);
          cx.notify();
        }
      })
      .on_scroll_wheel((e, cx) => {
        cx.stop_propagation();
        const next = wheel(this.fromBottom, (e.delta?.y ?? 0) / zoom, this.viewH, this.contentH);
        if (this.winOnScroll((e.delta?.y ?? 0) / zoom, cx)) cx.notify();
        if (next === this.fromBottom) return;
        this.setPlace(next);
        if (next <= PINNED) { this.newBelow = 0; this.belowItems = 0; }
        this.stateDirty = true;
        cx.notify();
      })
      .child(v_flex().id(`kc-talk-c-${it.key}`).relative().top(back ? -up : down).flex_none().w_full()
        .on_size_change((size, cx) => {
          const h = size.height / zoom, dh = h - (this.contentH ?? 0);
          if (Math.abs(dh) < 0.5) return;
          if (this.fromBottom <= PINNED) this.newBelow = 0;
          this.contentH = h;
          if (this.fromTop != null) this.fromBottom = fromBottomOf(this.fromTop, this.viewH, this.contentH);
          cx.notify();
        })
        .child(v_flex().w_full().flex_none().children(msgs.slice(0, split ?? Math.max(0, msgs.length - 2))))
        .child(v_flex().id(`kc-below-${it.key}`).w_full().flex_none()
          .on_size_change((size, cx) => {
            const h = size.height / zoom, d = h - (this.belowH ?? h);
            this.belowH = h;
            if (Math.abs(d) < 0.5 || this.fromTop != null) return;
            this.fromBottom = readingAfterBelow(this.fromBottom, d);
            if (this.fromBottom <= PINNED) this.newBelow = 0;
            cx.notify();
          })
          .children(msgs.slice(split ?? Math.max(0, msgs.length - 2)))))
      .child(edgeFade(t.chrome, "bottom", FADE.bottom))
      .child(this.newestButton(t, fresh, toNewest));
  }

  newestButton(t, n, fn) {
    if (!(n > 0) && this.fromBottom <= PINNED) return div();
    return div().absolute().right(PANEL_SIZE.side).bottom(8).child(jumpPill(t, "kc-newest", n > 0 ? `${n} new ↓` : "↓", (_e, cx) => fn(cx)));
  }


  dayPill(t, ts) {
    return h_flex().w_full().flex_none().pt(20).pb(4).justify_center()
      .child(div().px(10).h(20).flex().items_center().rounded_full().bg(t.raised).text_size(11).text_color(t.dim).child(dayLabel(ts)));
  }

  answerTrace(t, x, i) {
    return h_flex().id(`kc-qa-${i}`).w_full().flex_none().mt(RUN_GAP).px(PANEL_SIZE.side).h(PANEL_SIZE.line).gap(6).items_center()
      .child(div().w(FACE_SIZE.md).flex_none().flex().justify_center().text_size(12).text_color(t.dim).child("↳"))
      .child(div().min_w(0).flex_1().truncate().text_size(12).text_color(t.dim).child(answerWords(x)))
      .child(div().flex_none().text_size(11).text_color(t.dim).child(clock(x.ts)));
  }

  sysLine(t, text) {
    return h_flex().w_full().flex_none().px(PANEL_SIZE.side).pt(16).justify_center()
      .child(div().min_w(0).max_w(bubbleCaps(this.viewW).note).text_size(11).line_height("16px").text_color(t.dim).child(text));
  }

  bubble(t, text, bg, color, id, tail = null, body = null, cap = null) {
    const most = cap ?? bubbleCaps(this.viewW).theirs;
    const r = (corner) => (tail === corner ? 0 : 12);
    return div().relative().min_w(0).max_w(most).overflow_hidden().px(12).py(8).bg(bg).line_height("20px").text_size(13).text_color(color)
      .rounded_tl(r("left")).rounded_tr(r("right")).rounded_bl(12).rounded_br(12)
      .child(body ?? this.markdown(t, text, color, id));
  }

  namedPics(x) {
    if (!picsIn(String(x.text ?? "")).length) return [];
    const far = this.open && !x.pending ? machineOf(this.open) : null;
    return picsToShow(x.text, { mine: x.who === "you", folder: this.folderOf(this.open), home: far ? null : home() });
  }
  folderOf(address) { return this.ctx?.panes?.find((p) => p.terminal && p.terminal === address)?.cwd ?? null; }
  pictureRefs(x, i) {
    const machine = this.open ? machineOf(this.open) : null;
    const refs = [];
    for (const [j, p] of (x.pics ?? []).entries()) if (this.talk?.path) refs.push({ id: `${i}-t${j}`, key: `${machine ?? HERE}:${this.talk.path}@${p.at}#${p.n}`,
      make: () => fromTranscript(this.talk.path, p.at, p.n, p.media, machine, READ) });
    const at = x.pending ? null : machine;
    const folder = x.who === "you" ? null : this.folderOf(this.open);
    for (const [j, { full }] of this.namedPics(x).entries()) refs.push({ id: `${i}-p${j}`, key: `${at ?? HERE}:${full}`,
      make: () => fromPath(full, at, folder) });
    return refs;
  }
  askPictures(cx, items) {
    let seen = 0;
    for (let i = items.length - 1; i >= 0 && seen < PICS_ROOM; i--) {
      for (const r of this.pictureRefs(items[i], i)) {
        if (++seen > PICS_ROOM || (this.asking ?? 0) >= PICS_AT_ONCE) return;
        if (pictureOf(r.key)) continue;
        const was = (this.asked ??= new Map()).get(r.key);
        if (was && !was.done && !(was.failed && was.tries < PIC_TRIES && Date.now() - was.failed > 30000)) continue;
        const ask = { at: Date.now(), tries: was?.done ? 1 : (was?.tries ?? 0) + 1 };
        this.asking = (this.asking ?? 0) + 1;
        this.asked.delete(r.key);
        capMap(this.asked.set(r.key, ask), ASKED_CAP);
        cx.spawn(async (cx) => {
          const got = await r.make().catch(() => null);
          this.asking--;
          if (!got) ask.failed = Date.now(); else ask.done = true;
          cx.notify();
        });
      }
    }
  }
  pictures(t, x, i) {
    const refs = this.pictureRefs(x, i);
    if (!refs.length) return null;
    return h_flex().flex_wrap().gap(6).children(refs.map((r) => {
      const p = pictureOf(r.key);
      if (!p) {
        const failed = Boolean(this.asked?.get(r.key)?.failed);
        return v_flex().id(`kc-pic-${r.id}`).w(240).h(120).rounded(8).border(1).border_color(t.border).bg(t.raised).items_center().justify_center().gap(4)
          .child(svg(ICON("image")).size(16).text_color(t.dim))
          .child(div().text_size(11).text_color(t.dim).child(failed ? "Not shown" : "Loading…"));
      }
      const b = pictureBox(p.w, p.h, p.scale);
      return div().id(`kc-pic-${r.id}`).w(b.boxW).h(b.boxH).flex_none().flex().items_center().justify_center().rounded(8).overflow_hidden()
        .border(1).border_color(t.border).when(b.boxW > b.w || b.boxH > b.h, (d) => d.bg(t.raised)).cursor_pointer().tooltip("Open")
        .on_click(() => { exec("open", [p.abs], { timeout: 10000 }).catch(() => {}); })
        .child(image(p.rel).w(b.w).h(b.h));
    }));
  }

  mine(t, x, first, lastOfRun, i) {
    const p = x.pending, label = p ? SENT_LABEL[p.state]
      : x.ts === this.readTs?.get?.(this.open) ? `Read · ${clock(x.ts)}` : clock(x.ts);
    const state = p?.state === "unsure"
      ? h_flex().id(`kc-unsure-${i}`).flex_none().gap(6).items_center().text_size(11)
        .child(div().text_color(t.dim).child("Not confirmed"))
        .child(smallButton(t, `kc-copy-${i}`, "Copy", () => copyText(p.text, { title: "Copied", body: "Not confirmed: send it again if it didn't arrive" })))
      : p?.state === "failed"
      ? h_flex().id(`kc-retry-${i}`).flex_none().gap(6).items_center().text_size(11).when(Boolean(p.why), (el) => el.tooltip(p.why))
        .child(div().text_color(t.dim).child("Couldn't send"))
        .child(smallButton(t, `kc-retry-b-${i}`, "Retry", (_e, cx) => this.retry(p, cx)))
      : div().flex_none().text_size(11).text_color(t.dim).child(label);
    const pics = this.pictures(t, x, i), words = wordsBeside(x.text, this.namedPics(x));
    const failed = p?.state === "failed";
    const sticker = stickerOf(x.text);
    const showState = (lastOfRun || Boolean(p)) && !failed;
    const contentW = sticker ? 64 : Math.max(words.trim() ? widthOf(words) : 0, pics ? this.picturesWidth(x, i) : 0);
    const face = this.ownerNow().hasFace, cap = bubbleCaps(this.viewW, { face }).mine;
    const place = statePlace({ roomW: this.viewW ?? 376, face, bubbleMax: cap, contentW });
    const body = sticker
      ? image(stickerPath(sticker.id, 64)).w(64).h(64).flex_none().when(failed, (d) => d.opacity(0.6)).tooltip(sticker.name)
      : v_flex().min_w(0).items_end().gap(4)
        .when(Boolean(words.trim()), (el) => el.child(this.bubble(t, linksPlain(words), t.accent, t.background, `kc-md-${i}`, first ? "right" : null, null, cap)
          .when(failed, (d) => d.opacity(0.6))))
        .when(Boolean(pics), (el) => el.child(pics));
    if (failed || place === "under") return this.mineRow(t, i, first, v_flex().flex_1().min_w(0).items_end().gap(4)
      .child(body).when(showState || failed, (el) => el.child(state)));
    return this.mineRow(t, i, first, h_flex().flex_1().min_w(0).justify_end().items_end().gap(6)
      .when(showState, (el) => el.child(state)).child(body));
  }

  picturesWidth(x, i) {
    return Math.max(0, ...this.pictureRefs(x, i).map((r) => { const p = pictureOf(r.key); return p ? pictureBox(p.w, p.h, p.scale).boxW : 240; }));
  }

  mineRow(t, i, first, inner) {
    const has = this.ownerNow().hasFace, me = has && first ? this.ownerFaceEl() : null, name = first ? this.ownerNow().name : null;
    return h_flex().id(`kc-m-${i}`).w_full().flex_none().pl(40).pr(PANEL_SIZE.side).pt(first ? RUN_GAP : LINE_GAP).gap(8).items_start()
      .child(v_flex().flex_1().min_w(0).gap(4).items_end()
        .when(Boolean(name), (el) => el.child(div().max_w_full().min_w(0).truncate().text_size(12).text_color(t.muted).child(name)))
        .child(h_flex().w_full().min_w(0).justify_end().child(inner)))
      .when(has, (el) => el.child(div().w(FACE_SIZE.md).flex_none().when(Boolean(me), (d) => d.h(FACE_SIZE.md).child(me))));
  }

  theirs(t, { who, mark, tag }, x, first, lastOfRun, i, arrive = null) {
    const pics = this.pictures(t, x, i);
    const body = this.replyBody(t, x, i, arrive), words = wordsBeside(x.text, this.namedPics(x));
    return h_flex().id(`kc-m-${i}`).w_full().flex_none().pl(PANEL_SIZE.side).pr(PANEL_SIZE.side).pt(first ? RUN_GAP : LINE_GAP).gap(8).items_start()
      .child(div().w(FACE_SIZE.md).flex_none().when(first, (d) => d.h(FACE_SIZE.md).child(mark ?? div())))
      .child(v_flex().flex_1().min_w(0).gap(4).items_start()
        .when(first, (el) => el.child(h_flex().gap(6).items_center().min_w(0)
          .child(div().min_w(0).truncate().text_size(12).text_color(t.muted).child(who))
          .when(Boolean(tag), (h) => h.child(div().flex_shrink_0().text_size(11).text_color(t.dim).child(tag)))))
        .child(h_flex().w_full().gap(6).items_end()
          .child(stickerOf(x.text) ? image(stickerPath(stickerOf(x.text).id, 64)).w(64).h(64).flex_none()
            : v_flex().min_w(0).gap(4).items_start()
              .when(Boolean(words.trim()), (el) => el.child(this.bubble(t, words, t.raised, t.foreground, `kc-md-${i}`, first ? "left" : null, body)))
              .when(Boolean(pics), (el) => el.child(h_flex().items_end().gap(6).child(pics)
                .when(lastOfRun, (r2) => r2.child(div().flex_none().text_size(11).text_color(t.dim).child(clock(x.ts)))))))
          .when(lastOfRun && !pics, (el) => el.child(div().flex_none().text_size(11).text_color(t.dim).child(clock(x.ts))))));
  }

  typing(t, it, stage, asked = null, last = null) {
    const ag = it.ag, face = agentFace(ag, FACE_SIZE.md, this.ctx);
    const working = stage.word === "Working";
    const since = working ? this.tabOf(ag)?.working_since ?? (Number.isFinite(this.workFrom.get(ag.address)) ? this.workFrom.get(ag.address) : asked ?? Infinity) : Infinity;
    const line = stage.step ? stepLine(stage.step) : "";
    this.workingShown = working; this.workingSince = since; this.workingLabel = Number.isFinite(since) ? took(since) : null;
    this.bubbleShown = { room: ag.address, word: stage.word, line, kind: stage.step?.kind ?? null, until: stage.until };
    let shownLine = line;
    try {
      const r = this.reveal?.target === "step" && this.reveal.room === ag.address && this.reveal.text === line ? this.reveal : null;
      const steps = r ? null : this.lineArrival(ag.address, line, stage.step?.kind ?? null);
      shownLine = r ? line.slice(0, r.steps[r.k]) : steps ? line.slice(0, steps[0]) : line;
    } catch (_e) { shownLine = line; }
    const first = apartOne(last, { who: "it", ts: Date.now() });
    return h_flex().id("kc-typing").w_full().flex_none().pl(PANEL_SIZE.side).pr(PANEL_SIZE.side).pt(first ? RUN_GAP : LINE_GAP).gap(8).items_start()
      .child(div().w(FACE_SIZE.md).flex_none().when(first, (d) => d.h(FACE_SIZE.md).child(face ?? div())))
      .child(v_flex().flex_1().min_w(0).gap(4).items_start()
        .when(first, (el) => el.child(div().min_w(0).truncate().text_size(12).text_color(t.muted).child(it.name)))
        .child(v_flex().min_w(0).max_w(bubbleCaps(this.viewW).working).px(12).py(8).gap(2).rounded(12).rounded_tl(first ? 0 : 12).bg(t.raised).text_size(12).text_color(t.dim)
          .child(h_flex().min_w(0).gap(8).items_center()
            .child(div().min_w(0).truncate().child(stage.word))
            .child(h_flex().w(24).flex_none().justify_center().child(div().whitespace_nowrap().child("···").frames(["·", "··", "···", " "], 400)))
            .when(Number.isFinite(since), (el) => el.child(div().flex_none().child(took(since)))))
          .when(Boolean(shownLine), (el) => el.child(div().min_w(0).line_height("18px").text_color(t.muted).child(shownLine)))));
  }

  typingToday(t, ags, asked = null, progress = null) {
    const faces = ags.map((ag) => agentFace(ag, FACE_SIZE.md, this.ctx));
    const since = Math.min(...ags.map((ag) => this.tabOf(ag)?.working_since ?? (Number.isFinite(this.workFrom.get(ag.address)) ? this.workFrom.get(ag.address) : asked ?? Infinity)));
    this.workingShown = true; this.workingSince = since; this.workingLabel = Number.isFinite(since) ? took(since) : null;
    const who = ags.length === 1 ? "Working" : `${ags.map((ag) => this.nameOf(ag)).join(", ")} working`;
    return h_flex().id("kc-typing").w_full().flex_none().pl(PANEL_SIZE.side).pr(PANEL_SIZE.side).pt(RUN_GAP).gap(8).items_center()
      .child(ags.length === 1 ? div().w(FACE_SIZE.md).flex_none().child(faces[0] ?? div()) : markStack(faces, FACE_SIZE.md, STACK_TIGHT) ?? div())
      .child(v_flex().min_w(0).max_w(Math.min(this.wide ? BUBBLE_WIDE : BUBBLE, bubbleCaps(this.viewW).working)).px(12).py(8).gap(2).rounded(12).rounded_tl(0).bg(t.raised).text_size(12).text_color(t.dim)
        .child(h_flex().min_w(0).gap(8).items_center()
          .child(div().min_w(0).truncate().child(who))
          .child(h_flex().w(24).flex_none().justify_center().child(div().whitespace_nowrap().child("···").frames(["·", "··", "···", " "], 400)))
          .when(Number.isFinite(since), (el) => el.child(div().flex_none().child(took(since)))))
        .when(Boolean(progress), (el) => el.child(div().min_w(0).truncate().text_color(t.muted).child(oneLine(progress)))));
  }

  doneSince(it) {
    const tabs = [this.tabOf(it.ag)];
    const done = tabs.filter((tab) => tab?.status === "done" && tab.changed_at).map((tab) => tab.changed_at);
    return done.length ? Math.max(...done) : null;
  }

  tabOf(ag) {
    for (const s of this.ctx.spaces) for (const tab of s.tabs ?? []) if (tab.id === ag.tab) return tab;
    return null;
  }
}

export { Chat as default, mdParts, mentionKeysInit, picPaths, plainHeadings };
