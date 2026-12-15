# Crate Promise

Identify which upcoming tool-library group orders a missing component will disrupt and which single restock would restore the most complete orders.

A tool-library coordinator finds one item missing before a busy weekend. Two groups need the same crate on consecutive days. Replacing a single missing component can restore both orders if the first group returns it in time for the second pickup.

## Size stock for every order

Added a joint inventory requirement calculated from all requested pickups and returns, including currently declined orders. One extra folding table and one display stand cover all three orders. Delaying the Library return until day 3 raises peak display stand demand to two.

Added the orders and quantities behind each item’s first peak, including orders the current stock cannot fill.

![Crate Promise offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `jointStock` in Results. Read extraForAllOrders across all items together. The first short day tells you when each addition is needed, and firstPeakDay marks the first highest simultaneous demand.

Filter peakOrders by item and compare quantity with peak in jointStock. The suppliedNow flag separates current commitments from declined orders.

The calculation assumes full returns before same-day pickups and does not rank purchases under a spending limit. The first peak is one point in time. Later days with equally high demand may involve different orders.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**A second folding table arrives** — Raise folding table stock to two. Adding one display stand would now restore Library and School without displacing Club, a net gain of two orders.

Choose **Compare examples** to load the second case and inspect `replacements`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Check displaced orders as well as recoveries. One extra item can let an earlier order use stock that was available to a later group.

## Input reference

- **`stock`** · Use a unique item code and onHand, the usable whole units available before the first pickup, including zero for missing stock.
  
  Headers — `item`, `onHand`
- **`lines`** · Use one row per order and item pair. Enter an order code, item linked to stock, quantity in positive units, pickup day and back day as whole day numbers. All lines in an order share dates. Stock returns before pickups on back day, which must follow pickup.
  
  Headers — `order`, `item`, `quantity`, `pickup`, `back`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `replacements` · 3 sample rows
- `orders` · 3 sample rows
- `changes` · 3 sample rows
- `cautions` · 3 sample rows
- `jointStock` · 3 sample rows
- `peakOrders` · 4 sample rows

First row of `jointStock` from the included example

```json
{
  "item": "Folding table",
  "onHand": 1,
  "peak": 2,
  "firstPeakDay": 1,
  "firstShortDay": 1,
  "extraForAllOrders": 1
}
```

Consult orders for current shortages, replacements for ranked options and changes for individual orders affected. Check the first promised return and move its back day later to test delays.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv jointStock
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace stock=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `crate-promise --demo`. Remove it with `npm uninstall --global crate-promise`.

## Method and limits

Replay orders by pickup day then first appearance, crediting returns first. Reserve all lines only when every item fits. Repeat with one extra starting unit of each item. Rank replacements by net complete orders gained and report both gains and losses. Limit to 100 items and 500 orders.

An earlier restored order can displace a later one. The plan assumes equivalent units and punctual returns. It cannot infer damaged or unsuitable equipment.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
