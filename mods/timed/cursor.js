// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
function keyOf(e) {
  if (!e) return undefined;
  if (e.key !== undefined) return e.key;
  if (e.msg) return `m:${e.msg.uid}`;
  if (e.task) return `t:${e.task.id}`;
  if (e.done) return `d:${e.done.id}`;
  if (e.conv) return `c:${e.conv.id}`;
  if (e.feed) return `f:${e.feed.channel ?? e.feed.conv ?? ""}:${e.feed.ts}`;
  return undefined;
}

function anchor(keys, curKey, cur) {
  const n = keys.length;
  if (!n) return 0;
  if (curKey !== undefined) { const i = keys.indexOf(curKey); if (i >= 0) return i; }
  return Math.max(0, Math.min(cur ?? 0, n - 1));
}

export { anchor, keyOf };
