function ok(test, message) {
  if (!test) throw new Error(message);
}
function label(value, field) {
  ok(
    typeof value === "string" &&
      value.trim() === value &&
      value.length > 0 &&
      value.length <= 120 &&
      !/[|\u0000-\u001f]/.test(value),
    field + " must be a nonblank label of at most 120 characters, without edge spaces or pipes",
  );
}
function whole(value, field, min = 0, max = 1000000) {
  ok(
    Number.isSafeInteger(value) && value >= min && value <= max,
    field + " must be a whole number between " + min + " and " + max,
  );
}
function rows(data, table, fields, max, min = 0) {
  ok(
    Array.isArray(data) && data.length >= min && data.length <= max,
    table + " requires " + min + " to " + max + " rows",
  );
  let seen = new Set();
  for (const line of data) {
    for (const name of fields) label(line[name], table + "." + name);
    const id = fields.map((f) => line[f]).join("|");
    ok(!seen.has(id), "Duplicate " + table + " key " + id);
    seen.add(id);
  }
}

export const example = {
  stock: [
    { item: "Folding table", onHand: 1 },
    { item: "Display stand", onHand: 0 },
    { item: "Crate", onHand: 2 },
  ],
  lines: [
    { order: "Library", item: "Folding table", quantity: 1, pickup: 1, back: 2 },
    { order: "Library", item: "Display stand", quantity: 1, pickup: 1, back: 2 },
    { order: "Club", item: "Folding table", quantity: 1, pickup: 1, back: 2 },
    { order: "School", item: "Display stand", quantity: 1, pickup: 2, back: 4 },
    { order: "School", item: "Crate", quantity: 2, pickup: 2, back: 4 },
  ],
};
export function analyze({ stock, lines }) {
  rows(stock, "stock", ["item"], 100, 1);
  rows(lines, "lines", ["order", "item"], 10000, 1);
  const initial = new Map(),
    ordersById = new Map();
  for (const s of stock) {
    whole(s.onHand, "onHand");
    initial.set(s.item, s.onHand);
  }
  for (const x of lines) {
    ok(initial.has(x.item), "Unknown item " + x.item);
    whole(x.quantity, "quantity", 1);
    whole(x.pickup, "pickup");
    whole(x.back, "back", x.pickup + 1);
    if (!ordersById.has(x.order))
      ordersById.set(x.order, { order: x.order, pickup: x.pickup, back: x.back, lines: [] });
    const order = ordersById.get(x.order);
    ok(order.pickup === x.pickup && order.back === x.back, "Conflicting dates for " + x.order);
    order.lines.push(x);
  }
  ok(ordersById.size <= 500, "At most 500 orders");
  const queue = [...ordersById.values()].sort((a, b) => a.pickup - b.pickup);
  const returns = [...queue].sort((a, b) => a.back - b.back);
  function replay(extra, baseline) {
    const units = new Map(initial);
    if (extra) units.set(extra, units.get(extra) + 1);
    const supplied = new Set(),
      records = [];
    let cursor = 0;
    function adjust(order, sign) {
      for (const x of order.lines) units.set(x.item, units.get(x.item) + sign * x.quantity);
    }
    for (const q of queue) {
      while (cursor < returns.length && returns[cursor].back <= q.pickup) {
        const due = returns[cursor++];
        if (supplied.has(due)) adjust(due, 1);
      }
      const short = q.lines.filter((x) => x.quantity > units.get(x.item));
      // A repeated failure never enters the change list. Avoid generating
      // identical shortage descriptions for every stock trial.
      const describe = !baseline || baseline[records.length].complete;
      if (!short.length) {
        adjust(q, -1);
        supplied.add(q);
      }
      records.push({
        order: q.order,
        pickup: q.pickup,
        back: q.back,
        complete: !short.length,
        missing: describe
          ? short.map((x) => x.item + " × " + (x.quantity - units.get(x.item))).join(" | ")
          : "",
      });
    }
    return records;
  }
  const orders = replay(""),
    changes = [],
    replacements = [];
  for (const { item } of stock) {
    const scenario = replay(item, orders);
    let gained = 0,
      lost = 0;
    scenario.forEach((s, i) => {
      if (s.complete === orders[i].complete) return;
      if (s.complete) gained++;
      else lost++;
      changes.push({
        item,
        order: s.order,
        change: s.complete ? "Recovered" : "Displaced",
        before: orders[i].missing,
        after: s.missing,
      });
    });
    replacements.push({ item, added: 1, gained, lost, net: gained - lost });
  }
  replacements.sort((a, b) => b.net - a.net);
  const cautions = replacements
    .filter((r) => !r.gained || r.lost)
    .map((r) => ({
      item: r.item,
      reason: !r.gained
        ? "One more unit restores no order alone"
        : "Restoring earlier orders displaces others",
      displaced: changes
        .filter((c) => c.item === r.item && c.change === "Displaced")
        .map((c) => (/[",]/.test(c.order) ? '"' + c.order.replaceAll('"', '""') + '"' : c.order))
        .join(", "),
    }));
  // Evaluate the entire order book, including every currently declined order.
  // Summing a day's events implements return-before-pickup without transient peaks.
  const events = new Map(stock.map(({ item }) => [item, new Map()]));
  for (const { item, pickup, back, quantity } of lines) {
    const changes = events.get(item);
    changes.set(pickup, (changes.get(pickup) ?? 0) + quantity);
    changes.set(back, (changes.get(back) ?? 0) - quantity);
  }
  const jointStock = stock.map(({ item, onHand }) => {
    let current = 0,
      peak = 0,
      firstPeakDay = "",
      firstShortDay = "";
    for (const [day, change] of [...events.get(item)].sort((a, b) => a[0] - b[0])) {
      current += change;
      if (current > peak) {
        peak = current;
        firstPeakDay = day;
      }
      if (current > onHand && firstShortDay === "") firstShortDay = day;
    }
    return { item, onHand, peak, firstPeakDay, firstShortDay, extraForAllOrders: Math.max(0, peak - onHand) };
  });
  const firstPeak = new Map(jointStock.map((r) => [r.item, r.firstPeakDay]));
  const peakOrders = [];
  for (const [i, q] of queue.entries()) {
    for (const l of q.lines) {
      const day = firstPeak.get(l.item);
      if (q.pickup <= day && day < q.back)
        peakOrders.push({
          item: l.item,
          firstPeakDay: day,
          order: q.order,
          quantity: l.quantity,
          pickup: q.pickup,
          back: q.back,
          suppliedNow: orders[i].complete,
        });
    }
  }
  return { replacements, orders, changes, cautions, jointStock, peakOrders };
}
