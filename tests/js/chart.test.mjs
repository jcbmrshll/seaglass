import { test } from "node:test";
import assert from "node:assert/strict";
import { lineChart } from "../../seaglass/static/chart.js";

// the least of a document lineChart builds with: elements that keep their attributes
// and children, so a test can read back what was drawn
class El {
  constructor(tag) {
    this.tag = tag;
    this.attrs = {};
    this.children = [];
    this.textContent = "";
  }
  setAttribute(k, v) {
    this.attrs[k] = String(v);
  }
  addEventListener() {}
  append(...cs) {
    this.children.push(...cs);
  }
}
globalThis.Node ??= El;
globalThis.document ??= { createElementNS: (_, tag) => new El(tag), createElement: (tag) => new El(tag), createTextNode: (t) => t };

const W = 400;
const xTicks = (svg) => svg.children.filter((c) => c.tag === "text" && c.attrs["text-anchor"] === "middle").map((t) => t.textContent);
const line = (svg) => svg.children.find((c) => c.tag === "path" && c.attrs.class === "line").attrs.d;
const drawn = (svg) => [...line(svg).matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
const even = (vs) => vs.slice(2).every((v, i) => Math.abs(v - vs[i + 1] - (vs[1] - vs[0])) < 0.2);

test("a log step axis spaces decades evenly and leaves out step 0", () => {
  const points = [0, 1, 10, 100, 1000].map((s) => [s, 1]);
  const { el } = lineChart([{ name: "a", color: "red", points }], W, { logX: true });
  const xs = drawn(el).map((p) => p[0]);
  assert.equal(xs.length, 4);
  assert.ok(even(xs), `decades evenly apart: ${xs}`);
  assert.deepEqual(xTicks(el), ["1", "10", "100", "1000"]);
});

test("the step axis is linear unless asked", () => {
  const points = [0, 1, 10, 100, 1000].map((s) => [s, 1]);
  const { el } = lineChart([{ name: "a", color: "red", points }], W);
  const xs = drawn(el).map((p) => p[0]);
  assert.equal(xs.length, 5);
  assert.ok(xs[2] - xs[0] < (xs[4] - xs[0]) / 50, "steps 0 and 10 sit together");
});

test("a power law on both log axes is a straight line", () => {
  const points = [[1, 0.1], [10, 1], [100, 10]];
  const { el } = lineChart([{ name: "a", color: "red", points }], W, { log: true, logX: true });
  const pts = drawn(el);
  assert.equal(pts.length, 3);
  assert.ok(even(pts.map((p) => p[0])) && even(pts.map((p) => p[1])), `straight: ${JSON.stringify(pts)}`);
});

test("nothing past step 0 on a log step axis draws an empty chart", () => {
  const { el } = lineChart([{ name: "a", color: "red", points: [[0, 1]] }], W, { logX: true });
  assert.equal(el.children.length, 0);
});
