export type Confidence = "High" | "Medium" | "Low" | "—";

/** How a value was obtained — drives the data-readiness chip and "verify first" flags. */
export type Provenance = "illustrative" | "estimated" | "measured" | "sourced";

export type Currency = "EUR" | "USD";

export interface BomComponent {
  component: string;
  family: string;
  massKg: number;
  virginShare: number | null; // null = use global virgin share
  provenance?: Provenance;
}

export interface ProductInputs {
  productName: string;
  usStatement: string;
  serviceLifeYears: number;
  utilizationHoursPerYear: number;
  cohortSize: number;
  baseYear: number;
  fxUsdEur: number;
  co2eFactor: number;
  virginShare: number;
  scrapRate: number;
  unitPrice: number;
  cogs: number;
  allocatedOverhead: number;
  bom: BomComponent[];
  displayCurrency?: Currency;
}

/** Same keys as fixtures/drill.json params */
export interface ModelParams {
  scrap_pp: number;
  recycled_uplift: number;
  return_rate: number;
  closed_loop_yield: number;
  recyc_design_uplift: number;
  reman_units: number;
  reman_yield: number;
  valorized_share: number;
  mass_reduction: number;
  leasing_uplift: number;
  reuse_share: number;
  refurb_share: number;
  life_ext_repair: number;
  life_ext_durability: number;
  life_ext_care: number;
  unsold_units: number;
}

/** Y = true, N = false. Order: Allowed? / Measurable? / In scope? */
export type Gates = [boolean, boolean, boolean];

/** Revenue upside, deliberately outside the base curve (framework §5.7). */
export interface OverlayItem {
  id: string;
  label: string;
  /** EUR per cohort-year per lever it applies to; positive = revenue gained or cost avoided. */
  amountEurPer1000: number;
  appliesTo: string[];
  basis: string;
}

export interface OverlayState {
  enabled: boolean;
  items: OverlayItem[];
}

/** A named set of parameter overrides from framework §6.4. */
export interface Scenario {
  id: string;
  name: string;
  description: string;
  params: Partial<ModelParams>;
}

/** A mutually exclusive programme of levers (framework §8.1). */
export interface Package {
  id: string;
  name: string;
  leverCodes: string[];
  note: string;
}

export interface PackageConflict {
  codes: string[];
  reason: string;
  severity: "warning" | "blocked";
}

export interface PackageAdjustment {
  label: string;
  deltaKg: number;
  reason: string;
}

export interface PackageResult {
  kg: number;
  costEurPer1000: number;
  co2eKg: number;
  conflicts: PackageConflict[];
  adjustments: PackageAdjustment[];
}

/** Sponsor-facing decision record (framework §7 briefing / §8.4 annual review). */
export interface DecisionMeta {
  ask: string;
  sponsor: string;
  owner: string;
  date: string;
  reviewDue: string;
  signOff: boolean;
}

export interface Action {
  id: string;
  title: string;
  packageId?: string;
  leverCode?: string;
  owner: string;
  dueDate: string;
  status: "todo" | "doing" | "done";
  note: string;
}

export interface StudioState {
  inputs: ProductInputs;
  params: ModelParams;
  gates: Record<string, Gates>;
  costs: Record<string, number>;
  overrides: Record<string, number | null>;
  basis: Record<string, string>;
  confidence: Record<string, Confidence>;
  /** Keys: `inputs.<field>`, `costs.<code>`, `params.<key>`. BOM rows carry their own field. */
  provenance: Record<string, Provenance>;
  overlay: OverlayState;
  /** User-saved scenarios; the four built-ins live in `lib/scenarios.ts`. */
  scenarios: Scenario[];
  packages: Package[];
  activePackageId: string | null;
  decision: DecisionMeta;
  actions: Action[];
}

export interface Factors {
  mass: number;
  scrap: number;
  tm: number;
  vmProduct: number;
  vmScrap: number;
  vm: number;
  circulated: number;
  ratio1: number;
  ratio2: number;
  ratio3: number;
  vmUsPerYear: number;
  vmUsCohort: number;
  cohortVm: number;
  cohortTm: number;
  ebitUnit: number;
  ebitCohort: number;
  identityResidual: number;
}

export type Tier = "T1" | "T2" | "T3" | null;

export interface LeverComputation {
  code: string;
  name: string;
  group: string;
  factor: string;
  included: boolean;
  gates: Gates;
  reason: string;
  modelKg: number;
  overrideKg: number | null;
  kg: number;
  costEurPer1000: number;
  eurPerKg: number | null;
  usdPerKg: number | null;
  co2eKg: number;
  shareOfCohortVirgin: number;
  tier: Tier;
  basis: string;
  confidence: Confidence;
}

export interface Summary {
  includedKg: number;
  includedCostEur: number;
  includedCo2eKg: number;
  includedCount: number;
  excludedCount: number;
  tier1Kg: number;
  tier1SavingsEur: number;
  tier2CostsEur: number;
  tier1Count: number;
  tier2Count: number;
  tier3Count: number;
}
