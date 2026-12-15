# Crate Promise

Community operations · Product report · Version 0.2.0 · 15 December 2026

**Identify which upcoming tool-library group orders a missing component will disrupt and which single restock would restore the most complete orders.**

## Who would open it

A tool-library coordinator finds one item missing before a busy weekend. Two groups need the same crate on consecutive days. Replacing a single missing component can restore both orders if the first group returns it in time for the second pickup.

## Size stock for every order

An order needing two absent components never comes back in any single-unit trial. A coordinator could read a row of zero net gains and overlook a modest combined purchase. Crate Promise also shows that restoring an early order can displace a later one, making individual gains unreliable when combined.

Added a joint inventory requirement calculated from all requested pickups and returns, including currently declined orders.

Select `jointStock` in **Results**. Read extraForAllOrders across all items together. The first short day tells you when each addition is needed, and firstPeakDay marks the first highest simultaneous demand.

**Worked example** — One extra folding table and one display stand cover all three orders. Delaying the Library return until day 3 raises peak display stand demand to two.

## Research and comparison

* [Brunswick Tool Library · Booking guidance](https://www.brunswicktoollibrary.org/faq) — Borrowers can request several items in a cart and are encouraged to book ahead for availability and volunteer review. Simultaneous orders compete for the same reusable stock.

* [OnRent Events · Viewing and resolving shortages](https://help.current-rms.com/en/articles/660532-view-and-deal-with-shortages) — The rental system flags shortages across upcoming orders and reservations and describes obtaining extra units from another supplier. A coordinator needs the quantity and timing of the gap as well as an order count.

Single-item replay estimates the effect of one intervention under pickup priority. A separate inventory calculation can answer what it would take to honor every submitted order, including ones omitted by every affordable-looking individual trial.

## Design and verification for version 0.2

Produce a joint stock requirement by component with the peak quantity needed, first day of that peak, units on hand and additional starting units required. Indicate the first short day so a coordinator can prioritize follow-up.

Include every requested line in dated demand changes. Add quantities on pickup day and subtract them on the return day before new pickups. Aggregate by item and day and sweep chronologically. Peak simultaneous demand minus stock, floored at zero, is the necessary and sufficient addition for that item when returns are punctual. Sorting events costs at most O(lines log lines).

**Check this case** — The supplied orders require two folding tables, one display stand and two crates at peak. Add one table and one stand to fulfill all three. If Library keeps the stand until day 3, demand on day 2 requires two stands. Equal return and pickup days require just one.

The result sizes stock for all requests. It does not choose among partial budgets, account for different replacement prices or model late and damaged returns.

**Implementation limits** — The calculation assumes full returns before same-day pickups and does not rank purchases under a spending limit.

## Follow-up review

Added the orders and quantities behind each item’s first peak, including orders the current stock cannot fill.

Filter peakOrders by item and compare quantity with peak in jointStock. The suppliedNow flag separates current commitments from declined orders.

**Regression case** — At a day-two peak of four stands, the open orders contribute one, two and one. A stand returned that morning contributes nothing.

The first peak is one point in time. Later days with equally high demand may involve different orders.

## Alternate example · A second folding table arrives

Raise folding table stock to two. Adding one display stand would now restore Library and School without displacing Club, a net gain of two orders.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `replacements` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Check displaced orders as well as recoveries. One extra item can let an earlier order use stock that was available to a later group.

## Why build a separate tool

Replay dated quantities and returns with all-or-none multi-item orders, then rerun the queue once per potential replacement and show changes by order.

Try that task with [molemantis/dowel](https://github.com/molemantis/dowel) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`tool library reservation stars:>=1000`](https://github.com/search?type=repositories&q=tool+library+reservation+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`tool library reservation in:name,description,topics stars:1..999`](https://github.com/search?type=repositories&q=tool+library+reservation+in%3Aname%2Cdescription%2Ctopics+stars%3A1..999) returned 5 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`stock`** — Use a unique item code and onHand, the usable whole units available before the first pickup, including zero for missing stock.

* **`lines`** — Use one row per order and item pair. Enter an order code, item linked to stock, quantity in positive units, pickup day and back day as whole day numbers. All lines in an order share dates. Stock returns before pickups on back day, which must follow pickup.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Replay orders by pickup day then first appearance, crediting returns first. Reserve all lines only when every item fits. Repeat with one extra starting unit of each item. Rank replacements by net complete orders gained and report both gains and losses. Limit to 100 items and 500 orders.

## What to do with the result

Consult orders for current shortages, replacements for ranked options and changes for individual orders affected. Check the first promised return and move its back day later to test delays.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`stock`** — `item` (string), `onHand` (number)

* **`lines`** — `order` (string), `item` (string), `quantity` (number), `pickup` (number), `back` (number)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`replacements`** · 3 → 3 rows. `item`, `added`, `gained`, `lost`, `net`.

* **`orders`** · 3 → 3 rows. `order`, `pickup`, `back`, `complete`, `missing`.

* **`changes`** · 3 → 2 rows. `item`, `order`, `change`, `before`, `after`.

* **`cautions`** · 3 → 2 rows. `item`, `reason`, `displaced`.

* **`jointStock`** · 3 → 3 rows. `item`, `onHand`, `peak`, `firstPeakDay`, `firstShortDay`, `extraForAllOrders`.

* **`peakOrders`** · 4 → 4 rows. `item`, `firstPeakDay`, `order`, `quantity`, `pickup`, `back`, `suppliedNow`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

An earlier restored order can displace a later one. The plan assumes equivalent units and punctual returns. It cannot infer damaged or unsuitable equipment.

## Acceptance cases

An unavailable item blocks the entire order without consuming other stock. One extra unit can serve two nonoverlapping loans, but only one of two concurrent loans.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Restocking one missing stand gains two, displaces one
* A late stand return blocks the second loan
* Partial orders reserve nothing
* Inconsistent order dates fail
* Replaying an exported workspace preserves the original rows and result
* Distinguish purchases that restore nothing from those that displace an order
* Joint stock includes declined orders and makes every full order possible
* A slower return changes the peak without changing the first short day
* Independent day counts handle half-open intervals, day zero and unused stock
* First peak lists overlapping orders and excludes returns due that morning
* Displaced codes containing commas and quotes stay distinguishable
* A large declined order keeps one shortage list across unchanged unit trials

## Pilot before broader release

Replay a recent shortage and compare complete orders recovered per replacement with the coordinator’s original response.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
