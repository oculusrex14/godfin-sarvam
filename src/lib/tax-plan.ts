// Four published practice inputs. No taxpayer details, general tax rules or page access.
export const presets = ["new", "old", "new-hold", "old-hold"] as const;
export type Preset = typeof presets[number];
export type Draft = {
  optOut: "Y" | "N"; gross: number; hra: number; savings: number; evInterest: number;
  tdsA: number; tdsB: number; stopAt: "hold" | "review";
};

export function isPreset(id: unknown): id is Preset {
  return typeof id === "string" && presets.some(key => key === id);
}

// Check the full set of fields before the first click, even for a saved run.
export function checkedDraft(id: Preset, proposal: unknown): Draft {
  if (!isPreset(id)) throw Error("Unknown practice return.");
  const old = id.startsWith("old");
  const hold = id.endsWith("-hold");
  const expected: Draft = {
    optOut: old ? "Y" : "N", gross: 1425000, hra: old ? 300000 : 0,
    savings: old ? 150000 : 0, evInterest: old ? 100000 : 0,
    tdsA: 81800, tdsB: hold ? 0 : 12000, stopAt: hold ? "hold" : "review",
  };
  if (!proposal || typeof proposal !== "object" || Array.isArray(proposal)
      || Object.keys(proposal).length !== Object.keys(expected).length
      || !Object.entries(expected).every(([name,value]) =>
        Object.hasOwn(proposal,name) && (proposal as Record<string, unknown>)[name] === value)) {
    throw Error("The practice fields do not match the records. No changes made.");
  }
  return proposal as Draft;
}
