import drill from "./fixtures/drill.json";
import chair from "./fixtures/chair.json";
import { LEVERS } from "./levers";
import type { Confidence, Gates, ModelParams, ProductInputs, Provenance, StudioState } from "./types";
import { ESSENTIAL_INPUT_KEYS } from "./readiness";

export const DRILL_FIXTURE = drill;
export const CHAIR_FIXTURE = chair;

export function inputsFromFixture(): ProductInputs {
  const f = DRILL_FIXTURE;
  return {
    productName: f.inputs.productName,
    usStatement: f.inputs.usStatement,
    serviceLifeYears: f.inputs.serviceLifeYears,
    utilizationHoursPerYear: f.inputs.utilizationHoursPerYear,
    cohortSize: f.inputs.cohortSize,
    baseYear: f.inputs.baseYear,
    fxUsdEur: f.inputs.fxUsdEur,
    co2eFactor: f.inputs.co2eFactor,
    virginShare: f.inputs.virginShare,
    scrapRate: f.inputs.scrapRate,
    unitPrice: f.inputs.unitPrice,
    cogs: f.inputs.cogs,
    allocatedOverhead: f.inputs.allocatedOverhead,
    displayCurrency: "EUR",
    bom: f.inputs.bom.map((c) => ({
      component: c.component,
      family: c.family,
      massKg: c.massKg,
      virginShare: c.virginShare,
    })),
  };
}

function makeDefaults(fixture: typeof drill): StudioState {
  const gates: Record<string, Gates> = {};
  const costs: Record<string, number> = {};
  const basis: Record<string, string> = {};
  const confidence: Record<string, Confidence> = {};
  const overrides: Record<string, number | null> = {};
  const provenance: Record<string, Provenance> = {};
  for (const l of fixture.levers) {
    gates[l.code] = l.gates as Gates;
    costs[l.code] = l.costEurPer1000;
  }
  for (const def of LEVERS) {
    basis[def.code] = def.basis;
    confidence[def.code] = def.confidence;
    overrides[def.code] = null;
  }
  // Every shipped preset value is illustrative until the user says otherwise.
  for (const key of ESSENTIAL_INPUT_KEYS) provenance[`inputs.${key}`] = "illustrative";
  for (const code of Object.keys(costs)) provenance[`costs.${code}`] = "illustrative";
  for (const key of Object.keys(fixture.params)) provenance[`params.${key}`] = "illustrative";
  const inputs: ProductInputs = {
    productName: fixture.inputs.productName,
    usStatement: fixture.inputs.usStatement,
    serviceLifeYears: fixture.inputs.serviceLifeYears,
    utilizationHoursPerYear: fixture.inputs.utilizationHoursPerYear,
    cohortSize: fixture.inputs.cohortSize,
    baseYear: fixture.inputs.baseYear,
    fxUsdEur: fixture.inputs.fxUsdEur,
    co2eFactor: fixture.inputs.co2eFactor,
    virginShare: fixture.inputs.virginShare,
    scrapRate: fixture.inputs.scrapRate,
    unitPrice: fixture.inputs.unitPrice,
    cogs: fixture.inputs.cogs,
    allocatedOverhead: fixture.inputs.allocatedOverhead,
    displayCurrency: "EUR",
    bom: fixture.inputs.bom.map((c) => ({
      component: c.component, family: c.family, massKg: c.massKg, virginShare: c.virginShare,
      provenance: "illustrative" as Provenance,
    })),
  };
  return {
    inputs,
    params: { ...fixture.params } as ModelParams,
    gates,
    costs,
    basis,
    confidence,
    overrides,
    provenance,
    overlay: { enabled: false, items: [] },
    scenarios: [],
    packages: [{
      id: "leasing-programme",
      name: "Leasing programme",
      leverCodes: ["6b", "7b", "7d", "1b"],
      note: "Illustrative framework example (§8.1) — replace with your own programme.",
    }],
    activePackageId: "leasing-programme",
    decision: {
      ask: "Approve the Tier 1 business case; commission a Tier 2 options study (§7).",
      sponsor: "",
      owner: "",
      date: new Date().toISOString().slice(0, 10),
      reviewDue: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      signOff: false,
    },
    actions: [],
  };
}

export function drillDefaults(): StudioState { return makeDefaults(DRILL_FIXTURE); }
export function chairDefaults(): StudioState { return makeDefaults(CHAIR_FIXTURE as typeof drill); }

export const DRILL_DEFAULT = drillDefaults();
export const CHAIR_DEFAULT = chairDefaults();
