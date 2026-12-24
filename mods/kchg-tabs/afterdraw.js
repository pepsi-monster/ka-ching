// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "tabs" (Apache License 2.0), changed.
function afterDraw(cx, fn) {
  if (fn?.[Symbol.toStringTag] !== "AsyncFunction") {
    return cx.timer.after(0, (tcx) => {
      try {
        const r = fn(tcx ?? cx);
        if (r && typeof r.then === "function") r.then(undefined, () => {});
      } catch (_e) { }
    });
  }
  return cx.spawn(async (cx) => {
    await new Promise((done) => cx.timer.after(0, () => done()));
    await fn(cx);
  });
}

export { afterDraw };
