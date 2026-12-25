// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "worktree" (Apache License 2.0), changed.
import { View, svg, div } from 'gpui-kit';
import { InputState, h_flex, v_flex } from 'gpui-base';
import { props, home, exec, spaces, closeOverlay, run, panes, theme } from 'herdr';
import { jumpKeysInit, jumpBox } from './jump.js';
import { dialogText, PAD, textBox, dialogHead, dialogError, dialogFoot, dialogFrame, dialogButton, dialogBody } from './dialog.js';
import { stopsInit, stopsEnd, onStop, focusRoot } from './focus.js';
import { note } from './heading.js';
import { step, scrollList } from './list.js';
import { ago } from './time.js';
import { root, place, repoOf, losses, checkouts, slug, git, riskLines, changed, names, spaceOf, tilde, worktreeText } from './git.js';
import { guard } from './drawguard.js';

const ROW = 44;
const ICON = "mods/kchg-icons/git-branch.svg";

class Worktree extends View {
  init(_props, cx) {
    jumpKeysInit(cx);
    stopsInit(this, cx, "modal");
    const p = props() ?? {};
    this.action = p.action ?? "new";
    this.on = this.space()?.machine ?? null;
    this.userHome = this.on ? null : home();
    this.text = p.branch ?? "";
    this.list = undefined;
    this.at = 0;
    this.busy = false;
    this.error = "";
    this.repo = undefined;
    this.risk = null;
    this.name = this.space()?.name ?? "";
    this.input = InputState.new({ value: this.text, placeholder: this.action === "open" ? "Filter worktrees" : "Branch name" });
    this.input.on("change", (_e, cx) => { this.text = this.input.value(); this.error = ""; this.at = 0; cx.notify(); });
    this.input.on("submit", (_e, cx) => (this.action === "open" ? this.open(this.shown()[this.at]) : this.go(cx)));
    this.handle = cx.focus_handle();
    this.handle.focus();
    const box = () => { if (this.action !== "remove" && !this.done) this.input.focus(); };
    box();
    cx.timer.after(600, box);
    cx.spawn(async (cx) => {
      try {
        if (this.on) {
          const r = await exec("sh", ["-c", 'printf %s "$HOME"'], { on: this.on }).catch(() => null);
          if (!r || r.code !== 0 || !r.stdout.trim()) throw new Error("Couldn't find the home folder there.");
          this.userHome = r.stdout.trim();
        }
        if (this.action === "new") this.root = await root(this.userHome);
        this.folder = p.folder || place(this.space()) || this.userHome;
        const repo = await repoOf(this.folder, this.on);
        if (repo?.linked && this.action === "remove") {
          try { this.risk = await losses(repo, this.on); if (this.risk.main) repo.linked = false; }
          catch (error) { this.error = `Couldn't check what would be lost, so it can't be removed here: ${error?.message ?? error}`; }
        }
        if (repo && this.action === "open") this.list = await checkouts(repo, this.on);
        this.repo = repo;
        cx.notify();
        this.handle.focus();
        cx.timer.after(100, box);
        if (p.branch && this.action === "new") await this.work(cx);
      } catch (error) { this.repo = null; this.error = String(error?.message ?? error); cx.notify(); }
    });
  }

  space() {
    const p = props() ?? {};
    return spaces().find((s) => s.id === p.space) ?? (p.folder ? { folder: p.folder, machine: p.machine ?? null, name: "" } : undefined);
  }

  shut() {
    this.done = true;
    const id = props()?.overlay;
    if (id) closeOverlay(id); else run("overlay.close");
  }

  leave() { if (!this.busy) this.shut(); }

  async close() {
    stopsEnd(this);
    const back = props()?.back;
    if (back) run(`kchg-heading.show:${back}`);
  }

  ready() {
    const r = this.repo;
    if (!r || this.busy) return false;
    if (this.action === "remove") return r.linked && this.risk !== null && this.risk.locked === null;
    return this.action === "new" && Boolean(this.text.trim());
  }

  go(cx) {
    if (!this.ready()) return;
    cx.spawn(async (cx) => this.work(cx));
  }

  async work(cx) {
    if (this.busy || !this.repo) return;
    this.busy = true;
    this.error = "";
    cx.notify();
    try { this.error = this.action === "remove" ? await this.remove(cx) : await this.create(); }
    catch (error) { this.error = String(error?.message ?? error); }
    this.busy = false;
    if (!this.error) this.shut();
    cx.notify();
  }

  async create() {
    const branch = this.text.trim();
    if (!branch) return "Type a branch name.";
    const path = `${this.root}/${this.repo.name}/${slug(branch)}`;
    const exists = (await git(this.repo.main, ["show-ref", "--verify", "--quiet", `refs/heads/${branch}`], this.on)).ok;
    const add = exists ? ["worktree", "add", path, branch] : ["worktree", "add", "-b", branch, path, "HEAD"];
    const r = await git(this.repo.top, add, this.on, 600_000);
    if (!r.ok) return r.err || "git worktree add failed.";
    const p = props() ?? {};
    run("space.new", { folder: path, machine: this.on ?? "", tab: p.tab, argv: p.argv });
    return "";
  }

  risks() { return this.repo?.linked ? riskLines(this.risk) : []; }

  async again() {
    let now;
    try { now = await losses(this.repo, this.on); }
    catch (error) { return `Couldn't check what would be lost, so nothing was deleted: ${error?.message ?? error}`; }
    const fresh = changed(this.risk, now);
    this.risk = now;
    if (now.locked !== null) return riskLines(now)[0].text;
    if (!fresh) return "";
    return `${fresh.length ? `New since this card opened: ${names(fresh)}.` : "What goes with it changed since this card opened."} Remove again deletes what it says now.`;
  }

  async remove(cx) {
    if (!this.repo.linked || !this.risk || this.risk.locked !== null) return "It can't be removed here.";
    const stop = await this.again();
    if (stop) return stop;
    const id = this.space()?.id;
    if (id) {
      run("space.close", { id, confirmed: true });
      for (let i = 0; i < 50 && spaces().some((s) => s.id === id); i++) await new Promise((go) => cx.timer.after(100, () => go()));
      if (spaces().some((s) => s.id === id)) return "The space didn't close, so nothing was deleted.";
      this.closed = true;
      const late = await this.again();
      if (late) return `The space is closed; the folder is still there. ${late}`;
    }
    const force = this.risk.dirty.length > 0 || this.risk.mods.length > 0;
    const r = await git(this.repo.main, ["worktree", "remove", ...(force ? ["--force"] : []), this.repo.top], this.on, 600_000);
    return r.ok ? "" : r.err || "git worktree remove failed.";
  }

  shown() {
    const f = this.text.trim().toLowerCase();
    return (this.list ?? []).filter((c) => !f || `${c.branch ?? ""} ${c.path}`.toLowerCase().includes(f));
  }

  open(c) {
    if (!c) return;
    const s = spaceOf(c.path, this.list, this.on, spaces(), panes());
    this.shut();
    if (s) run("space.select", { id: s.id });
    else run("space.new", { folder: c.path, machine: this.on ?? "" });
  }

  key(e, cx) {
    if (this.action === "open") {
      const n = this.shown().length, to = step(e, this.at, n);
      if (to < 0) return;
      this.at = to;
      cx.stop_propagation();
      cx.notify();
    } else if (this.action === "remove" && e.key === "enter" && !e.modifiers?.platform && !onStop(this)) {
      cx.stop_propagation();
      this.go(cx);
    }
  }

  title() {
    const r = this.repo;
    if (this.action === "remove") return `Remove worktree${this.name ? ` ${this.name}` : ""}?`;
    return `${this.action === "open" ? "Open" : "New"} worktree${r ? ` of ${r.name}` : ""}`;
  }

  row(t, c, i, all, spaceList, paneList) {
    const on = i === this.at, there = spaceOf(c.path, all, this.on, spaceList, paneList);
    const tag = c.main ? ["main checkout", t.dim] : there ? ["open", t.accent] : c.at > 0 ? [ago(c.at), t.dim] : null;
    return h_flex().id(`wt-${i}`).h(ROW).px(8).gap(8).rounded(6).items_center().cursor_pointer()
      .role("button").accessibility_label(c.branch ?? "detached")
      .when(on, (el) => el.bg(t.selected))
      .on_hover((over, cx) => { if (over && this.at !== i) { this.at = i; cx.notify(); } })
      .on_click(() => this.open(c))
      .child(svg(ICON).size(14).flex_none().text_color(on ? t.foreground : t.muted))
      .child(v_flex().flex_1().min_w(0)
        .child(h_flex().min_w(0).gap(8).items_center()
          .child(div().flex_1().min_w(0).truncate().text_color(t.foreground).child(c.branch ?? "detached"))
          .when(Boolean(tag), (el) => el.child(div().flex_none().text_size(12).text_color(tag[1]).child(tag[0]))))
        .child(div().min_w(0).truncate().text_size(12).line_height("16px").text_color(t.dim).child(tilde(c.path, this.userHome))));
  }

  renderOpen(t, frame) {
    const r = this.repo, rows = this.shown(), all = this.list ?? [];
    const spaceList = spaces(), paneList = panes();
    const count = rows.length === all.length ? `${all.length}` : `${rows.length} of ${all.length}`;
    const body = r === undefined || (r && this.list === undefined)
      ? div().flex_1().child(note(t, "Reading the worktrees…", { indent: PAD }))
      : r === null
        ? div().flex_1().child(dialogText(t, worktreeText("open", { repo: r, folder: this.folder, userHome: this.userHome })))
        : v_flex().flex_1().min_h(0)
          .child(div().flex_none().px(PAD).pb(8).child(jumpBox(textBox(t, this.input, { id: "wt-filter" }), (where, cx) => {
            if (!rows.length) return;
            this.at = where === "first" ? 0 : rows.length - 1;
            cx.notify();
          })))
          .child(rows.length
            ? div().flex_1().min_h(0).px(8).child(scrollList(this, "wt-list", { count: rows.length, row: ROW, at: this.at,
              draw: (i) => this.row(t, rows[i], i, all, spaceList, paneList),
              wheeled: (keep, cx) => { if (keep >= 0) { this.at = keep; cx.notify(); } } }).size_full())
            : div().flex_1().child(note(t, "No matching worktrees", { indent: PAD })));
    return frame.h_full()
      .child(dialogHead(t, this, { mark: ICON, title: this.title(), onClose: () => this.leave(),
        tail: r && this.list ? [div().flex_none().text_size(12).text_color(t.dim).child(count)] : [] }))
      .child(body)
      .when(Boolean(this.error), (el) => el.child(dialogError(t, this.error)))
      .child(dialogFoot(t, { hint: [["↵"], "to open"] }));
  }

  render() {
    const t = theme(), r = this.repo, remove = this.action === "remove";
    const frame = dialogFrame(t, { id: "worktree-card", onEscape: () => this.leave(), onSubmit: (cx) => (this.action === "open" ? this.open(this.shown()[this.at]) : this.go(cx)) });
    let card;
    if (this.action === "open") card = this.renderOpen(t, frame);
    else {
      const usable = r && (!remove || (r.linked && this.risk?.locked === null));
      const say = worktreeText(this.action, { repo: r, folder: this.folder, root: this.root, space: this.space(), userHome: this.userHome, closed: this.closed, loose: this.risk?.loose });
      const buttons = !usable
        ? [dialogButton(t, this, { id: "wt-close", label: "Close", onClick: () => this.shut() })]
        : [dialogButton(t, this, { id: "wt-cancel", label: "Cancel", enabled: !this.busy, onClick: () => this.leave() }),
          remove
            ? dialogButton(t, this, { id: "wt-remove", label: this.busy ? "Removing…" : "Remove", kind: "danger", enabled: this.ready(), onClick: (_e, cx) => this.go(cx) })
            : dialogButton(t, this, { id: "wt-create", label: this.busy ? "Creating…" : "Create", kind: "primary", enabled: this.ready(), onClick: (_e, cx) => this.go(cx) })];
      card = frame
        .child(dialogHead(t, this, { mark: ICON, title: this.title(), onClose: () => this.leave() }))
        .child(dialogText(t, say))
        .children(remove ? this.risks().filter((l) => l.text !== this.error).map((l) => (l.bad ? dialogError(t, l.text) : dialogText(t, l.text))) : [])
        .when(!remove && Boolean(usable), (el) => el.child(dialogBody().child(textBox(t, this.input, { id: "wt-branch" }))))
        .when(Boolean(this.error), (el) => el.child(dialogError(t, this.error)))
        .child(dialogFoot(t, { hint: usable ? [["↵"], remove ? "to remove" : "to create"] : null, buttons }));
    }
    return focusRoot(this, v_flex().id("worktree").size_full().track_focus(this.handle)
      .on_key_down((e, cx) => this.key(e, cx)).child(card));
  }
}

guard(Worktree, "kchg-worktree");

export { Worktree as default };
