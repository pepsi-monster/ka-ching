// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
function startViewTask(view, cx) {
  view.taskJobs ??= [];
  cx.spawn(async (cx) => {
    for (;;) {
      if (!view.taskJobs.length) await new Promise((wake) => { view.taskWake = wake; });
      view.taskWake = null;
      for (const job of view.taskJobs.splice(0)) {
        try { if (job.redraw) cx.notify(); else cx.timer.after(job.ms, () => job.done()); } catch (_) { }
      }
    }
  });
}
function queue(view, job) {
  (view.taskJobs ??= []).push(job);
  view.taskWake?.();
}
const sleepOn = (view, ms) => new Promise((done) => queue(view, { ms, done }));
function redraw(view) {
  if (view.taskJobs?.some((j) => j.redraw)) return;
  queue(view, { redraw: true });
}

export { redraw, sleepOn, startViewTask };
