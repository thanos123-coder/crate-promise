import { test } from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";

test("restocking one missing stand gains two, displaces one", () => {
  const r = analyze(example);
  assert.deepEqual(r.replacements[0], { item: "Display stand", added: 1, gained: 2, lost: 1, net: 1 });
  assert.equal(r.orders[1].complete, true);
  assert.equal(r.changes.find((x) => x.change === "Displaced").order, "Club");
});
test("a late stand return blocks the second loan", () => {
  const x = structuredClone(example);
  for (const l of x.lines) if (l.order === "Library") l.back = 3;
  assert.equal(analyze(x).replacements.find((x) => x.item === "Display stand").gained, 1);
});
test("partial orders reserve nothing", () => {
  const r = analyze(example);
  assert.equal(r.orders[0].missing, "Display stand × 1");
  assert.equal(r.orders[1].missing, "");
});
test("inconsistent order dates fail", () => {
  const x = structuredClone(example);
  x.lines[0].back = 3;
  assert.throws(() => analyze(x), /dates/);
});

test("replaying an exported workspace preserves the original rows and result", () => {
  const copy = structuredClone(example);
  const first = analyze(copy);
  assert.deepEqual(copy, example);
  assert.deepEqual(analyze(JSON.parse(JSON.stringify(copy))), JSON.parse(JSON.stringify(first)));
});

test("Distinguish purchases that restore nothing from those that displace an order", () => {
  const x = structuredClone(example);
  const r = analyze(x);
  assert.equal(r.cautions.find((v) => v.item === "Display stand").displaced, "Club");
  assert.match(r.cautions.find((v) => v.item === "Crate").reason, /no order/);
  x.stock[0].onHand++;
  assert.equal(
    analyze(x).cautions.some((v) => v.item === "Display stand"),
    false,
  );
});

test("Joint stock includes declined orders and makes every full order possible", () => {
  const x = structuredClone(example),
    r = analyze(x);
  assert.deepEqual(
    r.jointStock.map((s) => [s.peak, s.extraForAllOrders]),
    [
      [2, 1],
      [1, 1],
      [2, 0],
    ],
  );
  x.stock.forEach((s, i) => (s.onHand += r.jointStock[i].extraForAllOrders));
  assert.ok(analyze(x).orders.every((o) => o.complete));
});
test("A slower return changes the peak without changing the first short day", () => {
  const x = structuredClone(example);
  for (const l of x.lines) if (l.order === "Library") l.back = 3;
  const r = analyze(x).jointStock[1];
  assert.deepEqual([r.firstShortDay, r.firstPeakDay, r.peak], [1, 2, 2]);
});
test("Independent day counts handle half-open intervals, day zero and unused stock", () => {
  const stock = [
    { item: "A", onHand: 1 },
    { item: "B", onHand: 5 },
  ];
  const lines = [
    [0, 2, 2],
    [2, 4, 3],
    [1, 3, 2],
    [3, 4, 2],
  ].map(([pickup, back, quantity], i) => ({ order: "O" + i, item: "A", pickup, back, quantity }));
  const days = [0, 1, 2, 3, 4].map((t) =>
    lines.reduce((n, x) => n + (x.pickup <= t && t < x.back ? x.quantity : 0), 0),
  );
  const [a, b] = analyze({ stock, lines }).jointStock;
  assert.deepEqual(
    [a.peak, a.firstPeakDay, a.firstShortDay],
    [Math.max(...days), days.indexOf(Math.max(...days)), 0],
  );
  assert.deepEqual([b.peak, b.firstPeakDay, b.firstShortDay], [0, "", ""]);
});

test("First peak lists overlapping orders and excludes returns due that morning", () => {
  const stock = [{ item: "Stand", onHand: 2 }];
  const lines = [
    ["Old", 0, 2, 1],
    ["Club, East", 1, 3, 1],
    ["Group", 2, 4, 2],
    ["Other", 2, 3, 1],
  ].map(([order, pickup, back, quantity]) => ({ order, item: "Stand", quantity, pickup, back }));
  const r = analyze({ stock, lines });
  assert.deepEqual(
    r.peakOrders.map((x) => [x.order, x.quantity, x.suppliedNow]),
    [
      ["Club, East", 1, true],
      ["Group", 2, false],
      ["Other", 1, true],
    ],
  );
  assert.equal(
    r.peakOrders.reduce((s, x) => s + x.quantity, 0),
    r.jointStock[0].peak,
  );
  assert.equal(r.peakOrders[0].firstPeakDay, 2);
});

test("Displaced codes containing commas and quotes stay distinguishable", () => {
  const x = structuredClone(example);
  x.lines[2].order = 'Club, "East"';
  const r = analyze(x);
  assert.equal(r.cautions.find((t) => t.item === "Display stand").displaced, '"Club, ""East"""');
  assert.equal(r.changes.find((t) => t.change === "Displaced").order, 'Club, "East"');
});
test("A large declined order keeps one shortage list across unchanged unit trials", () => {
  const stock = Array.from({ length: 100 }, (_, i) => ({ item: String(i).padEnd(120, "X"), onHand: 0 }));
  const lines = stock.map(({ item }) => ({ item, order: "All", pickup: 1, back: 2, quantity: 2 }));
  const r = analyze({ stock, lines });
  assert.equal(r.orders[0].missing.split(" | ").length, 100);
  assert.equal(r.changes.length, 0);
  assert.ok(r.replacements.every((t) => !t.gained && !t.lost));
  assert.throws(() => analyze({ stock: [{ ...stock[0], item: "X".repeat(121) }], lines }), /at most 120/);
});
