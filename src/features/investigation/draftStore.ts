import { create } from "zustand";
import {
  ANALYSIS_PERIOD,
  SUBREGION_IDS,
  type MechanismSlug,
  type RegionId,
  type VariableId,
} from "@/lib/constants";

export interface DraftSelection {
  variable: VariableId;
  regionId: RegionId;
  startYear: number;
  endYear: number;
  mech?: MechanismSlug;
}

export type WorkspaceTabPath =
  | "/workspace/trend"
  | "/workspace/atmosphere"
  | "/workspace/regional";

export interface DraftStoreState {
  draft: DraftSelection;
  activeAnalysisId: string;
  computedTrendIds: string[];
  lastRunAt: string;
  hasComputedTrend: boolean;
  lastWorkspaceTab: WorkspaceTabPath;
  lastWorkspaceSearch: string;
  selectedYear: number;
  hoveredRegionId: RegionId | null;
  selectedSubregions: Array<Exclude<RegionId, "sahel">>;
  setDraft: (partial: Partial<DraftSelection>) => void;
  syncDraftFromApplied: (applied: DraftSelection) => void;
  setActiveAnalysisId: (analysisId: string) => void;
  markTrendComputed: (analysisId: string) => void;
  setLastRunAt: (isoTimestamp: string) => void;
  setHasComputedTrend: (computed: boolean) => void;
  setLastWorkspaceTab: (tab: WorkspaceTabPath, search?: string) => void;
  setSelectedYear: (year: number) => void;
  setHoveredRegionId: (regionId: RegionId | null) => void;
  toggleSubregion: (regionId: Exclude<RegionId, "sahel">) => void;
  setSelectedSubregions: (regions: Array<Exclude<RegionId, "sahel">>) => void;
}

export const DEFAULT_DRAFT: DraftSelection = {
  variable: "precipitation",
  regionId: "sahel",
  startYear: ANALYSIS_PERIOD.startYear,
  endYear: ANALYSIS_PERIOD.endYear,
};

export const useDraftStore = create<DraftStoreState>((set) => ({
  draft: { ...DEFAULT_DRAFT },
  activeAnalysisId: "ana-sahel-1998-2025",
  computedTrendIds: ["ana-sahel-1998-2025"],
  lastRunAt: "2026-10-04T12:00:00Z",
  hasComputedTrend: true,
  lastWorkspaceTab: "/workspace/trend",
  lastWorkspaceSearch: "",
  selectedYear: ANALYSIS_PERIOD.endYear,
  hoveredRegionId: null,
  selectedSubregions: [...SUBREGION_IDS],
  setDraft: (partial) =>
    set((state) => ({
      draft: { ...state.draft, ...partial },
    })),
  syncDraftFromApplied: (applied) =>
    set(() => ({
      draft: {
        variable: applied.variable,
        regionId: applied.regionId,
        startYear: applied.startYear,
        endYear: applied.endYear,
      },
    })),
  setActiveAnalysisId: (activeAnalysisId) => set({ activeAnalysisId }),
  markTrendComputed: (analysisId) =>
    set((state) => ({
      activeAnalysisId: analysisId,
      hasComputedTrend: true,
      computedTrendIds: state.computedTrendIds.includes(analysisId)
        ? state.computedTrendIds
        : [...state.computedTrendIds, analysisId],
    })),
  setLastRunAt: (lastRunAt) => set({ lastRunAt }),
  setHasComputedTrend: (hasComputedTrend) => set({ hasComputedTrend }),
  setLastWorkspaceTab: (lastWorkspaceTab, lastWorkspaceSearch) =>
    set((state) => ({
      lastWorkspaceTab,
      lastWorkspaceSearch:
        lastWorkspaceSearch !== undefined ? lastWorkspaceSearch : state.lastWorkspaceSearch,
    })),
  setSelectedYear: (selectedYear) => set({ selectedYear }),
  setHoveredRegionId: (hoveredRegionId) => set({ hoveredRegionId }),
  toggleSubregion: (regionId) =>
    set((state) => {
      const exists = state.selectedSubregions.includes(regionId);
      const next = exists
        ? state.selectedSubregions.filter((r) => r !== regionId)
        : [...state.selectedSubregions, regionId];
      return { selectedSubregions: next };
    }),
  setSelectedSubregions: (selectedSubregions) => set({ selectedSubregions }),
}));

export const useInvestigationStore = useDraftStore;
