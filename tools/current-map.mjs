#!/usr/bin/env node
// tools/current-map.mjs — writes the newest checked map into briefings/MAP.md.
//
// MAP.md is the page the site and the programme link when they say "the map". Until 2026-12-27 the first
// table a reader met there was the first edition, of 2026-11-01, while twelve briefings had re-read the
// thirteen fields since: a page called "where the world stands" stood eight weeks still. Nobody had
// forgotten to update it, nothing had ever said that it had to be. So the table is no longer written by
// hand. It is copied from the newest briefing whose data file says a second session checked it.
//
// Usage: node tools/current-map.mjs [--check]
//   --check   change nothing; exit 1 if MAP.md does not show the newest checked briefing's map
//
// It writes only between its two markers and leaves every other line alone. .github/workflows/current-map.yml
// runs it whenever a briefing lands on main. Node >= 22, no dependencies; tests/contract/current-map.test.ts.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const START = "<!-- current-map:start · written by tools/current-map.mjs, not by hand -->";
export const END = "<!-- current-map:end -->";

/** The fields by the names the reading list below the table gives them, in the order of the map. */
export const FIELD_NAMES = {
  war: "War and violence",
  hunger: "Hunger",
  poverty: "Poverty",
  economy: "Debt, work and cost of living",
  inequality: "Inequality",
  power: "Concentration of money and power",
  climate: "Climate and disasters",
  nature: "Nature, air and water",
  health: "Health and epidemics",
  displacement: "Displacement and humanitarian need",
  democracy: "Democracy and rights",
  information: "Information and manipulation",
  ai: "AI and its harms"
};

/** The newest briefing that a second session has checked and that opens with the map, or null. */
export function newestChecked(briefings) {
  return (
    briefings
      .filter((b) => b.checked?.on && Array.isArray(b.map) && b.map.length > 0)
      .sort((a, b) => a.id.localeCompare(b.id))
      .at(-1) ?? null
  );
}

const cell = (text) => String(text).replace(/\s+/g, " ").replaceAll("|", "\\|").trim();

/** The block between the markers: which briefing it is from, then its thirteen lines. */
export function currentMap(b) {
  const rows = b.map.map((l) => {
    const name = FIELD_NAMES[l.field];
    if (!name) throw new Error(`${b.id}: the map has a field this page does not name: ${l.field}`);
    const sources = l.sources.map((s, i) => `[${i + 1}](${s.url})`).join(" · ");
    return `| ${name} | ${cell(l.state)} ${sources} | ${l.as_of} | ${l.direction} | ${l.signals.toLocaleString("en-US")} |`;
  });
  return [
    START,
    `From the [briefing after cycle ${b.id.slice(-3)}](${b.id}.md), written ${b.written} and checked against its sources by a second`,
    `session on ${b.checked.on}. What each direction rests on is \`compared_with\` in [its data](${b.id}.json).`,
    "",
    "| Field | Where it stands | As of | Direction | Signals |",
    "|---|---|---|---|---:|",
    ...rows,
    END
  ].join("\n");
}

/** MAP.md with the block replaced. Both markers must stand exactly once. */
export function withCurrentMap(page, block) {
  const [before, rest, ...more] = page.split(START);
  const [, after, ...extra] = (rest ?? "").split(END);
  if (rest === undefined || after === undefined || more.length || extra.length) throw new Error("MAP.md must hold both markers once");
  return `${before}${block}${after}`;
}

function main() {
  const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../briefings");
  const briefings = readdirSync(dir)
    .filter((f) => /^after-cycle-\d{3}\.json$/.test(f))
    .map((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")));
  const newest = newestChecked(briefings);
  if (!newest) throw new Error("no checked briefing with a map");
  const file = path.join(dir, "MAP.md");
  const page = readFileSync(file, "utf8");
  const next = withCurrentMap(page, currentMap(newest));
  if (next === page) {
    console.log(`MAP.md shows ${newest.id}, checked ${newest.checked.on}.`);
  } else if (process.argv.includes("--check")) {
    console.error(`MAP.md does not show ${newest.id}, checked ${newest.checked.on}. Run: node tools/current-map.mjs`);
    process.exitCode = 1;
  } else {
    writeFileSync(file, next);
    console.log(`MAP.md now shows ${newest.id}, checked ${newest.checked.on}.`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
