"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { DRILL_DEFAULT, CHAIR_DEFAULT } from "./defaults";
import { computeLevers, sortLevers, summarize } from "./model";
import { stateFromHash } from "./share";
import { ESSENTIAL_INPUT_KEYS, markEdited } from "./readiness";
import type {
  Action,
  Confidence,
  DecisionMeta,
  Factors,
  Gates,
  LeverComputation,
  ModelParams,
  OverlayState,
  Package,
  ProductInputs,
  Provenance,
  StudioState,
  Summary,
  BomComponent,
} from "./types";

export type PresetId = "drill" | "chair";

const STORAGE_KEY = "circularity-studio-state-v1";

/** Fill any fields missing from older saved states / share links with current defaults. */
function mergeState(prev: StudioState, incoming: Partial<StudioState>): StudioState {
  return {
    ...prev,
    ...incoming,
    inputs: {
      ...prev.inputs,
      ...incoming.inputs,
      bom: incoming.inputs?.bom ?? prev.inputs.bom,
      displayCurrency: incoming.inputs?.displayCurrency ?? prev.inputs.displayCurrency ?? "EUR",
    },
    params: { ...prev.params, ...incoming.params },
    gates: { ...prev.gates, ...incoming.gates },
    costs: { ...prev.costs, ...incoming.costs },
    basis: { ...prev.basis, ...incoming.basis },
    confidence: { ...prev.confidence, ...incoming.confidence },
    overrides: { ...prev.overrides, ...incoming.overrides },
    provenance: { ...prev.provenance, ...incoming.provenance },
    overlay: {
      ...prev.overlay,
      ...incoming.overlay,
      items: incoming.overlay?.items ?? prev.overlay.items,
    },
    scenarios: incoming.scenarios ?? prev.scenarios,
    packages: incoming.packages ?? prev.packages,
    activePackageId: incoming.activePackageId ?? prev.activePackageId,
    decision: { ...prev.decision, ...incoming.decision },
    actions: incoming.actions ?? prev.actions,
  };
}

export interface StudioContextValue {
  state: StudioState;
  factors: Factors;
  levers: LeverComputation[];
  sorted: LeverComputation[];
  summary: Summary;
  /** true once a saved session has been restored from localStorage */
  restored: boolean;
  resetToDrillExample: () => void;
  loadPreset: (id: PresetId) => void;
  preset: PresetId;
  setInput: <K extends keyof ProductInputs>(key: K, value: ProductInputs[K]) => void;
  setParam: <K extends keyof ModelParams>(key: K, value: number) => void;
  setGate: (code: string, gateIndex: 0 | 1 | 2, value: boolean) => void;
  setCost: (code: string, value: number) => void;
  setOverride: (code: string, value: number | null) => void;
  setBasis: (code: string, value: string) => void;
  setConfidence: (code: string, value: Confidence) => void;
  setProvenance: (key: string, value: Provenance) => void;
  setOverlay: (overlay: OverlayState) => void;
  packages: Package[];
  activePackageId: string | null;
  addPackage: () => void;
  duplicatePackage: (id: string) => void;
  renamePackage: (id: string, name: string) => void;
  setPackageLevers: (id: string, codes: string[]) => void;
  setPackageNote: (id: string, note: string) => void;
  deletePackage: (id: string) => void;
  setActivePackage: (id: string) => void;
  decision: DecisionMeta;
  actions: Action[];
  setDecision: (patch: Partial<DecisionMeta>) => void;
  addAction: (action?: Partial<Action>) => void;
  updateAction: (id: string, patch: Partial<Action>) => void;
  deleteAction: (id: string) => void;
  createActionsFromPackage: (packageId: string) => void;
  setBomRow: (index: number, field: keyof BomComponent, value: string | number | null) => void;
  addBomRow: () => void;
  removeBomRow: (index: number) => void;
  touched: boolean;
  setStateDirect: (s: StudioState) => void;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StudioState>(() => DRILL_DEFAULT);
  const [restored, setRestored] = useState(false);
  const [touched, setTouched] = useState(false);
  const [preset, setPreset] = useState<PresetId>("drill");

  // restore saved session after mount (SSR renders drill defaults → consistent hydration)
  useEffect(() => {
    function restore() {
      try {
        // A share link wins over the locally autosaved session.
        const shared = stateFromHash();
        if (shared) {
          setState((prev) => mergeState(prev, shared));
          setTouched(true);
        } else {
          const raw = window.localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as Partial<StudioState>;
            setState((prev) => mergeState(prev, parsed));
            setTouched(true);
          }
        }
      } catch {
        window.localStorage.removeItem(STORAGE_KEY);
      } finally {
        setRestored(true);
      }
    }
    restore();
  }, []);

  // persist on change
  useEffect(() => {
    if (!restored) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full / private mode — non-fatal */
    }
  }, [state, restored]);

  const mark = useCallback(() => setTouched(true), []);

  const resetToDrillExample = useCallback(() => {
    setState(DRILL_DEFAULT);
    setPreset("drill");
    window.localStorage.removeItem(STORAGE_KEY);
    setTouched(false);
  }, []);

  const loadPreset = useCallback((id: PresetId) => {
    setState(id === "chair" ? CHAIR_DEFAULT : DRILL_DEFAULT);
    setPreset(id);
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(id === "chair" ? CHAIR_DEFAULT : DRILL_DEFAULT)); } catch {}
    mark();
  }, [mark]);

  const setInput = useCallback(<K extends keyof ProductInputs>(key: K, value: ProductInputs[K]) => {
    setState((s) => {
      const pk = `inputs.${String(key)}`;
      const autoMark = (ESSENTIAL_INPUT_KEYS as readonly string[]).includes(String(key))
        ? { [pk]: markEdited(s.provenance[pk]) }
        : {};
      return { ...s, inputs: { ...s.inputs, [key]: value }, provenance: { ...s.provenance, ...autoMark } };
    });
    mark();
  }, [mark]);

  const setParam = useCallback(<K extends keyof ModelParams>(key: K, value: number) => {
    setState((s) => ({ ...s, params: { ...s.params, [key]: value } }));
    mark();
  }, [mark]);

  const setGate = useCallback((code: string, gateIndex: 0 | 1 | 2, value: boolean) => {
    setState((s) => {
      const current = s.gates[code] ?? [true, true, true];
      const next = [...current] as Gates;
      next[gateIndex] = value;
      return { ...s, gates: { ...s.gates, [code]: next } };
    });
    mark();
  }, [mark]);

  const setCost = useCallback((code: string, value: number) => {
    setState((s) => {
      const pk = `costs.${code}`;
      return {
        ...s,
        costs: { ...s.costs, [code]: value },
        provenance: { ...s.provenance, [pk]: markEdited(s.provenance[pk]) },
      };
    });
    mark();
  }, [mark]);

  const setOverride = useCallback((code: string, value: number | null) => {
    setState((s) => ({ ...s, overrides: { ...s.overrides, [code]: value } }));
    mark();
  }, [mark]);

  const setBasis = useCallback((code: string, value: string) => {
    setState((s) => ({ ...s, basis: { ...s.basis, [code]: value } }));
    mark();
  }, [mark]);

  const setConfidence = useCallback((code: string, value: Confidence) => {
    setState((s) => ({ ...s, confidence: { ...s.confidence, [code]: value } }));
    mark();
  }, [mark]);

  const setProvenance = useCallback((key: string, value: Provenance) => {
    setState((s) => ({ ...s, provenance: { ...s.provenance, [key]: value } }));
    mark();
  }, [mark]);

  const setOverlay = useCallback((overlay: OverlayState) => {
    setState((s) => ({ ...s, overlay }));
    mark();
  }, [mark]);

  const newPackageId = () => `pkg-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;

  const updatePackage = useCallback((id: string, patch: Partial<Package>) => {
    setState((s) => ({
      ...s,
      packages: s.packages.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
    mark();
  }, [mark]);

  const addPackage = useCallback(() => {
    setState((s) => {
      const id = newPackageId();
      return {
        ...s,
        packages: [...s.packages, { id, name: "New package", leverCodes: [], note: "" }],
        activePackageId: id,
      };
    });
    mark();
  }, [mark]);

  const duplicatePackage = useCallback((id: string) => {
    setState((s) => {
      const source = s.packages.find((p) => p.id === id);
      if (!source) return s;
      const copyId = newPackageId();
      return {
        ...s,
        packages: [...s.packages, { ...source, id: copyId, name: `${source.name} (copy)`, leverCodes: [...source.leverCodes] }],
        activePackageId: copyId,
      };
    });
    mark();
  }, [mark]);

  const deletePackage = useCallback((id: string) => {
    setState((s) => {
      const packages = s.packages.filter((p) => p.id !== id);
      return {
        ...s,
        packages,
        activePackageId: s.activePackageId === id ? (packages[0]?.id ?? null) : s.activePackageId,
      };
    });
    mark();
  }, [mark]);

  const setActivePackage = useCallback((id: string) => {
    setState((s) => ({ ...s, activePackageId: id }));
    mark();
  }, [mark]);

  const renamePackage = useCallback((id: string, name: string) => updatePackage(id, { name }), [updatePackage]);
  const setPackageLevers = useCallback((id: string, leverCodes: string[]) => updatePackage(id, { leverCodes }), [updatePackage]);
  const setPackageNote = useCallback((id: string, note: string) => updatePackage(id, { note }), [updatePackage]);

  const newActionId = () => `a${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;

  const setDecision = useCallback((patch: Partial<DecisionMeta>) => {
    setState((s) => ({ ...s, decision: { ...s.decision, ...patch } }));
    mark();
  }, [mark]);

  const addAction = useCallback((action: Partial<Action> = {}) => {
    setState((s) => ({
      ...s,
      actions: [...s.actions, {
        id: newActionId(), title: "New action", owner: "", dueDate: "",
        status: "todo" as const, note: "", ...action,
      }],
    }));
    mark();
  }, [mark]);

  const updateAction = useCallback((id: string, patch: Partial<Action>) => {
    setState((s) => ({
      ...s,
      actions: s.actions.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
    mark();
  }, [mark]);

  const deleteAction = useCallback((id: string) => {
    setState((s) => ({ ...s, actions: s.actions.filter((a) => a.id !== id) }));
    mark();
  }, [mark]);

  const createActionsFromPackage = useCallback((packageId: string) => {
    setState((s) => {
      const pkg = s.packages.find((p) => p.id === packageId);
      if (!pkg) return s;
      const { levers } = computeLevers(s);
      const byCode = new Map(levers.map((l) => [l.code, l]));
      const already = new Set(s.actions.filter((a) => a.packageId === packageId).map((a) => a.leverCode));
      const additions: Action[] = pkg.leverCodes
        .filter((code) => byCode.get(code)?.included && !already.has(code))
        .map((code) => ({
          id: `${newActionId()}-${code}`,
          title: `${code} ${byCode.get(code)!.name} — implement`,
          packageId, leverCode: code, owner: "", dueDate: "", status: "todo", note: "",
        }));
      return additions.length ? { ...s, actions: [...s.actions, ...additions] } : s;
    });
    mark();
  }, [mark]);

  const setBomRow = useCallback((index: number, field: keyof BomComponent, value: string | number | null) => {
    setState((s) => {
      const bom = s.inputs.bom.map((row, i) => {
        if (i !== index) return row;
        const next = { ...row, [field]: value };
        if (field === "massKg" || field === "virginShare") next.provenance = markEdited(row.provenance);
        return next;
      });
      return { ...s, inputs: { ...s.inputs, bom } };
    });
    mark();
  }, [mark]);

  const addBomRow = useCallback(() => {
    setState((s) => ({
      ...s,
      inputs: {
        ...s.inputs,
        bom: [...s.inputs.bom, { component: "", family: "", massKg: 0, virginShare: null, provenance: "estimated" as Provenance }],
      },
    }));
    mark();
  }, [mark]);

  const removeBomRow = useCallback((index: number) => {
    setState((s) => ({
      ...s,
      inputs: { ...s.inputs, bom: s.inputs.bom.filter((_, i) => i !== index) },
    }));
    mark();
  }, [mark]);

  const setStateDirect = useCallback((s: StudioState) => {
    setState((prev) => mergeState(prev, s));
    mark();
  }, [mark]);

  const { factors, levers } = useMemo(() => computeLevers(state), [state]);
  const sorted = useMemo(() => sortLevers(levers), [levers]);
  const summary = useMemo(() => summarize(levers), [levers]);

  const value: StudioContextValue = {
    state, factors, levers, sorted, summary, restored,
    resetToDrillExample, loadPreset, preset, setInput, setParam, setGate, setCost,
    setOverride, setBasis, setConfidence, setProvenance, setOverlay, setBomRow, addBomRow, removeBomRow, touched, setStateDirect,
    packages: state.packages, activePackageId: state.activePackageId,
    addPackage, duplicatePackage, deletePackage, setActivePackage,
    renamePackage, setPackageLevers, setPackageNote,
    decision: state.decision, actions: state.actions,
    setDecision, addAction, updateAction, deleteAction, createActionsFromPackage,
  };

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error("useStudio must be used inside <StudioProvider>");
  return ctx;
}
