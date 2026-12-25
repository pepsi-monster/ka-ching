// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const SMALL = 720, WIDE = 960;

function modeFor(win, pocket) {
  if (!(win > 0)) return { to: null };
  if (!pocket && win < SMALL) return { to: "pocket" };
  if (pocket && win > WIDE) return { to: "ka-ching" };
  return { to: null };
}

const POCKET_MIN = 400, PANEL_PX = 320;

const fitsBeside = (win, base, ids, pxOf) => win >= base + ids.reduce((sum, id) => sum + 1 + pxOf(id), 0);

function newestThatFit(win, base, want, pxOf) {
  for (let n = want.length; n > 0; n--) {
    const show = want.slice(-n);
    if (fitsBeside(win, base, show, pxOf)) return show;
  }
  return want.length ? null : [];
}

const TERMINAL_MIN = 320;
function kachingPlan(win, sidebar, want, pxOf) {
  return newestThatFit(win, sidebar + TERMINAL_MIN, want, pxOf) ?? want.slice(-1);
}

function pocketPlan(win, want, pxOf) {
  const show = newestThatFit(win, POCKET_MIN, want, pxOf);
  return show ? { show, alone: false } : { show: want.slice(-1), alone: true };
}

function pocketSettled(win, shown, mainHidden, stretched, pxOf) {
  const { show, alone } = pocketPlan(win, shown, pxOf);
  if (show.length !== shown.length) return false;
  return alone ? mainHidden && stretched(show[0]) : !mainHidden && show.every((id) => !stretched(id));
}

function chatReturns(win, shown, mainHidden, pxOf) {
  return Boolean(mainHidden) && !pocketPlan(win, shown, pxOf).alone;
}

function nextRecent(recent, shown) {
  const kept = (recent ?? []).filter((id) => shown.includes(id));
  return [...kept, ...shown.filter((id) => !kept.includes(id))];
}

function kachingMayAct(prev, now) {
  if (!prev) return false;
  if (now.shown.some((id) => !prev.shown.includes(id))) return true;
  return Boolean(now.settled) && now.zoom === prev.zoom && now.sidebar === prev.sidebar && now.win < prev.win;
}

function kachingDecide(prev, recent0, now, pxOf) {
  const recent = nextRecent(recent0, now.shown);
  const state = { ...now, win: now.settled || !prev ? now.win : prev.win, zoom: now.settled || !prev ? now.zoom : prev.zoom, sidebar: now.settled || !prev ? now.sidebar : prev.sidebar };
  if (!kachingMayAct(prev, now)) return { state, recent, hide: [] };
  const keep = kachingPlan(now.win, now.sidebar, recent, pxOf);
  return { state, recent: keep, hide: recent.filter((id) => !keep.includes(id)) };
}

function foldDecide(prev, recent, now, pxOf) {
  const fits = (side) => fitsBeside(now.win, side + TERMINAL_MIN, recent, pxOf), as = (o = {}) => ({ side: null, folded: Boolean(now.folded), hide: [], ...o });
  if (!prev) return as();
  if (now.sidebar > 0) {
    if (!recent.length || fits(now.sidebar)) return as({ folded: false });
    if (prev.sidebar === 0) {
      const keep = newestThatFit(now.win, now.sidebar + TERMINAL_MIN, recent, pxOf) ?? [];
      return now.settled ? as({ folded: false, hide: recent.filter((id) => !keep.includes(id)) }) : as();
    }
    return kachingMayAct(prev, now) ? as({ side: "hide", folded: true }) : as({ folded: false });
  }
  const closed = prev.shown.some((id) => !now.shown.includes(id));
  return now.folded && (now.settled || closed) && fits(now.side) ? as({ side: "show", folded: false }) : as();
}

const startedFrom = (was, now) => (was > now.win ? { ...now, win: was } : null);
const cameBack = (saved, now) => ({ ...now, win: saved?.win ?? Infinity, settled: true });

const panelWidth = (size, remembered) => size?.px ?? remembered ?? PANEL_PX;

const windowWidth = (raw, zoom, pocket, sidebar) => Math.round(raw / (zoom || 1) + (pocket ? 0 : sidebar));

function askStep(mod, s, seen, { limit = 20, fresh = false, ignore = [] } = {}) {
  const tries = s.tries + 1;
  if (seen.focus === mod) return { act: "done", s: { ...s, tries } };
  if (tries > limit + 1) return { act: "stop", s: { ...s, tries } };
  if (seen.focus && seen.focus !== s.from && !ignore.includes(seen.focus)) return { act: "stop", s: { ...s, tries } };
  let upAt = s.upAt;
  if (upAt !== null && !seen.shown) return { act: "stop", s: { ...s, tries } };
  if (upAt === null && seen.shown) upAt = tries === 1 && !fresh ? -1 : tries;
  return { act: upAt !== null && tries > upAt + 1 ? "ask" : "wait", s: { ...s, tries, upAt } };
}

function arrangeAsk({ back, ownerGoes, alone, lone, loneMod, callerAsks }) {
  if (callerAsks || !(back || ownerGoes)) return null;
  return alone ? (loneMod ? { mod: loneMod, id: lone } : null) : { mod: "kchg-chat", id: MAIN };
}

function pocketCheckDecide({ win, ids, recent0, mainHidden, stretched, pxOf }) {
  const recent = nextRecent(recent0, ids);
  return { recent, arrange: !pocketSettled(win, recent, mainHidden, stretched, pxOf) };
}

const chatButton = (mainHidden) => ({ lit: !mainHidden, click: mainHidden ? "bring" : "focus" });

const MAIN = "chat-panel", BRAND = "pocket-brand", BAR = "kchg-panel-bar";
const NARROW_HIDE = ["sidebar", "main-col", "tabs"];

function wideOf(find, cols) {
  const px = (n) => (n?.size?.px > 0 ? n.size.px : null);
  return { sidebar: Boolean(find("sidebar") && !find("sidebar").hidden), bar: px(find(BAR)),
    cols: Object.fromEntries(cols.filter((id) => find(id)).map((id) => [id, { hidden: Boolean(find(id).hidden), px: px(find(id)) }])) };
}

const savedFits = (saved, cols) => Boolean(saved?.cols && typeof saved.sidebar === "boolean"
  && cols.every((id) => saved.cols[id] && saved.cols[id].px > 0));

const narrowNow = (find) => Boolean(find(BRAND) && !find(BRAND).hidden);

function narrowCalls(find, cols, alone = null) {
  if (alone && (!find(alone) || alone === MAIN || !cols.includes(alone))) alone = null;
  const calls = [], hide = (id) => { if (find(id) && !find(id).hidden) calls.push(["layout.hide", { id }]); };
  NARROW_HIDE.forEach(hide);
  if (find(BRAND)?.hidden) calls.push(["layout.show", { id: BRAND }]);
  if (find(BAR) && !find(BAR).size?.weight) calls.push(["layout.resize", { id: BAR, weight: 1 }]);
  cols.filter((id) => id !== MAIN && id !== alone).forEach(hide);
  if (find(MAIN) && !find(MAIN).size?.weight) calls.push(["layout.resize", { id: MAIN, weight: 1 }]);
  if (alone) {
    if (!find(alone).size?.weight) calls.push(["layout.resize", { id: alone, weight: 1 }]);
    if (find(alone).hidden) calls.push(["layout.show", { id: alone }]);
    hide(MAIN);
  } else if (find(MAIN)?.hidden) calls.push(["layout.show", { id: MAIN }]);
  return calls;
}

function wideCalls(find, saved, cols) {
  const calls = [], vis = (id, on) => { if (!find(id)) return; if (on && find(id).hidden) calls.push(["layout.show", { id }]); if (!on && !find(id).hidden) calls.push(["layout.hide", { id }]); };
  const size = (id, px) => { const n = find(id); if (n && px > 0 && (n.size?.weight || n.size?.px !== px)) calls.push(["layout.resize", { id, px }]); };
  vis(BRAND, false);
  size(BAR, saved.bar);
  for (const id of cols) { const c = saved.cols?.[id]; if (!c) continue; size(id, c.px); vis(id, !c.hidden); }
  vis("tabs", true);
  vis("main-col", true);
  vis("sidebar", saved.sidebar);
  return calls;
}

function roomTerminal({ room, alone, chatShown, agents, spaces }) {
  if (alone || !chatShown || !room?.key || String(room.key).startsWith("g:")) return null;
  if (!Array.isArray(room.members) || room.members.length !== 1 || room.members[0] !== room.key) return null;
  const ag = (agents ?? []).find((a) => a.address === room.key);
  if (!ag?.space || !ag?.tab) return null;
  const here = (spaces ?? []).some((s) => s.id === ag.space && (s.tabs ?? []).some((t) => t.id === ag.tab));
  return here ? { address: ag.address, space: ag.space, tab: ag.tab } : null;
}

const wideBack = (back, term) => (term && back?.cols?.[MAIN]
  ? { ...back, cols: { ...back.cols, [MAIN]: { ...back.cols[MAIN], hidden: true } } } : back);

function savedWide(now, chatWas) {
  if (typeof chatWas !== "boolean" || !now?.cols?.[MAIN]?.hidden) return now;
  return { ...now, cols: { ...now.cols, [MAIN]: { ...now.cols[MAIN], hidden: chatWas } } };
}

export { BAR, BRAND, MAIN, NARROW_HIDE, PANEL_PX, POCKET_MIN, SMALL, TERMINAL_MIN, WIDE, arrangeAsk, askStep, cameBack, chatButton, chatReturns, fitsBeside, foldDecide, kachingDecide, kachingMayAct, kachingPlan, modeFor, narrowCalls, narrowNow, newestThatFit, nextRecent, panelWidth, pocketCheckDecide, pocketPlan, pocketSettled, roomTerminal, savedFits, savedWide, startedFrom, wideBack, wideCalls, wideOf, windowWidth };
