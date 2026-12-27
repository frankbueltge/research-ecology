export interface MapSource {
  label: string;
  url: string;
  kind: string;
}
export interface MapLine {
  field: string;
  state: string;
  as_of: string;
  direction: string;
  signals: number;
  sources: MapSource[];
}
export interface BriefingData {
  id: string;
  written: string;
  checked?: { on: string } | null;
  map?: MapLine[];
}
export const START: string;
export const END: string;
export const FIELD_NAMES: Record<string, string>;
export function newestChecked<T extends BriefingData>(briefings: T[]): T | null;
export function currentMap(briefing: BriefingData): string;
export function withCurrentMap(page: string, block: string): string;
