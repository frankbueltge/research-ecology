/**
 * The map page (tools/current-map.mjs, briefings/MAP.md). It has to show the newest checked briefing's
 * thirteen lines, touch nothing outside its markers, and name every field the way its reading list does.
 */
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { currentMap, END, FIELD_NAMES, newestChecked, START, withCurrentMap, type BriefingData } from "../../tools/current-map.mjs";

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../briefings");
const page = readFileSync(path.join(dir, "MAP.md"), "utf8");
const briefings = readdirSync(dir)
  .filter((f) => /^after-cycle-\d{3}\.json$/.test(f))
  .map((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")) as BriefingData);

const line = (field: string) => ({
  field,
  state: "A state | with a bar.",
  as_of: "2026",
  direction: "worse",
  signals: 1580,
  sources: [{ label: "The agency", url: "https://example.org/a", kind: "primary" }]
});
const briefing = (id: string, checked: string | null): BriefingData => ({
  id,
  written: "2026-12-24",
  checked: checked ? { on: checked } : null,
  map: Object.keys(FIELD_NAMES).map(line)
});

describe("current-map: which briefing", () => {
  it("takes the newest one a second session has checked", () => {
    const b = [briefing("after-cycle-022", "2026-12-23"), briefing("after-cycle-024", null), briefing("after-cycle-023", "2026-12-24")];
    expect(newestChecked(b)?.id).toBe("after-cycle-023");
  });

  it("takes none that has no map", () => {
    expect(newestChecked([{ ...briefing("after-cycle-011", "2026-11-01"), map: undefined }])).toBeNull();
  });
});

describe("current-map: the page", () => {
  it("shows the newest checked briefing's map", () => {
    expect(withCurrentMap(page, currentMap(newestChecked(briefings)!)), "run: node tools/current-map.mjs").toBe(page);
  });

  it("names each field as its reading list does, in the order of the map", () => {
    const headings = [...page.matchAll(/^### (.+)$/gm)].map((m) => m[1]);
    expect(headings).toEqual(Object.values(FIELD_NAMES));
  });

  it("replaces what stands between the markers and nothing else", () => {
    const next = withCurrentMap(`before\n${START}\nold\n${END}\nafter\n`, currentMap(briefing("after-cycle-023", "2026-12-24")));
    expect(next.startsWith(`before\n${START}\n`)).toBe(true);
    expect(next.endsWith(`${END}\nafter\n`)).toBe(true);
    expect(next).not.toContain("old");
    expect(next).toContain("| War and violence | A state \\| with a bar. [1](https://example.org/a) | 2026 | worse | 1,580 |");
  });

  it("refuses a page without its markers, and a field it cannot name", () => {
    expect(() => withCurrentMap("no markers", "x")).toThrow(/markers/);
    expect(() => currentMap({ ...briefing("after-cycle-023", "2026-12-24"), map: [line("weather")] })).toThrow(/weather/);
  });
});
