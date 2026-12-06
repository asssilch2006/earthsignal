import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  NavigationType,
  useLocation,
  useNavigate,
  useNavigationType,
  useSearchParams,
} from "react-router";
import {
  DEFAULT_DRAFT,
  useDraftStore,
  type DraftSelection,
} from "@/features/investigation/draftStore";
import {
  ANALYSIS_PERIOD,
  SUBREGION_IDS,
  type MechanismSlug,
  type RegionId,
  type VariableId,
} from "@/lib/constants";

export type SubregionId = Exclude<RegionId, "sahel">;

export interface ParsedAppliedState {
  applied: DraftSelection;
  mech: MechanismSlug;
  appliedRegions: SubregionId[] | null;
  wasAdjusted: boolean;
}

const VALID_REGIONS: ReadonlySet<string> = new Set([
  "sahel",
  "western",
  "central",
  "eastern",
]);
const VALID_SUBREGIONS: ReadonlySet<string> = new Set(["western", "central", "eastern"]);
const VALID_MECHS: ReadonlySet<string> = new Set(["moisture", "convection", "dust"]);

export function canonicalizeSubregions(ids: SubregionId[]): SubregionId[] {
  const set = new Set(ids);
  return SUBREGION_IDS.filter((id) => set.has(id));
}

export function parseAppliedSearchParams(searchParams: URLSearchParams): ParsedAppliedState {
  let wasAdjusted = false;

  const rawVar = searchParams.get("variable");
  let variable: VariableId = DEFAULT_DRAFT.variable;
  if (rawVar !== null) {
    if (rawVar === "precipitation") {
      variable = "precipitation";
    } else {
      wasAdjusted = true;
    }
  }

  const rawRegion = searchParams.get("region");
  let regionId: RegionId = DEFAULT_DRAFT.regionId;
  if (rawRegion !== null) {
    if (VALID_REGIONS.has(rawRegion)) {
      regionId = rawRegion as RegionId;
    } else {
      wasAdjusted = true;
    }
  }

  const rawStart = searchParams.get("start");
  const rawEnd = searchParams.get("end");
  let startYear: number = ANALYSIS_PERIOD.startYear;
  let endYear: number = ANALYSIS_PERIOD.endYear;

  if (rawStart !== null) {
    const parsed = Number.parseInt(rawStart, 10);
    if (
      Number.isNaN(parsed) ||
      String(parsed) !== rawStart.trim() ||
      parsed < ANALYSIS_PERIOD.startYear ||
      parsed > ANALYSIS_PERIOD.endYear
    ) {
      wasAdjusted = true;
    } else {
      startYear = parsed;
    }
  }

  if (rawEnd !== null) {
    const parsed = Number.parseInt(rawEnd, 10);
    if (
      Number.isNaN(parsed) ||
      String(parsed) !== rawEnd.trim() ||
      parsed < ANALYSIS_PERIOD.startYear ||
      parsed > ANALYSIS_PERIOD.endYear
    ) {
      wasAdjusted = true;
    } else {
      endYear = parsed;
    }
  }

  if (endYear < startYear) {
    wasAdjusted = true;
    startYear = ANALYSIS_PERIOD.startYear;
    endYear = ANALYSIS_PERIOD.endYear;
  }

  const rawMech = searchParams.get("mech");
  let mech: MechanismSlug = "moisture";
  if (rawMech !== null) {
    if (VALID_MECHS.has(rawMech)) {
      mech = rawMech as MechanismSlug;
    } else {
      wasAdjusted = true;
    }
  }

  const rawRegionsParam = searchParams.get("regions");
  let appliedRegions: SubregionId[] | null = null;
  if (rawRegionsParam !== null) {
    const tokens = rawRegionsParam
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const validTokens: SubregionId[] = [];
    for (const token of tokens) {
      if (VALID_SUBREGIONS.has(token)) {
        validTokens.push(token as SubregionId);
      } else {
        wasAdjusted = true;
      }
    }
    const deduped = canonicalizeSubregions(validTokens);
    if (deduped.length >= 2) {
      appliedRegions = deduped;
    } else {
      wasAdjusted = true;
      appliedRegions = [...SUBREGION_IDS];
    }
  }

  return {
    applied: {
      variable,
      regionId,
      startYear,
      endYear,
    },
    mech,
    appliedRegions,
    wasAdjusted,
  };
}

export function useSyncDraftWithUrl(): void {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigationType = useNavigationType();
  const syncDraftFromApplied = useDraftStore((s) => s.syncDraftFromApplied);
  const setSelectedSubregions = useDraftStore((s) => s.setSelectedSubregions);

  const { applied, appliedRegions } = useMemo(
    () => parseAppliedSearchParams(searchParams),
    [searchParams]
  );
  const appliedKey = `${applied.variable}|${applied.regionId}|${applied.startYear}|${applied.endYear}`;
  const regionsKey = appliedRegions ? appliedRegions.join(",") : "";
  const prevAppliedKeyRef = useRef<string | null>(null);
  const prevRegionsKeyRef = useRef<string | null>(null);
  const prevLocationKeyRef = useRef<string | null>(null);

  // Sync draft from applied on initial load, applied param changes, or browser Back/Forward (POP).
  // Navigating to /report (which carries no query params) preserves an unapplied workspace draft.
  useEffect(() => {
    const isReportRoute = location.pathname.startsWith("/report");
    if (isReportRoute) {
      prevLocationKeyRef.current = location.key;
      return;
    }

    const locationChanged = prevLocationKeyRef.current !== location.key;
    const appliedChanged = prevAppliedKeyRef.current !== appliedKey;
    const regionsChanged = prevRegionsKeyRef.current !== regionsKey;
    const isPop = locationChanged && navigationType === NavigationType.Pop;

    if (appliedChanged || isPop) {
      syncDraftFromApplied(applied);
    }

    if (regionsChanged || isPop) {
      if (appliedRegions) {
        setSelectedSubregions(appliedRegions);
      } else if (isPop) {
        setSelectedSubregions([...SUBREGION_IDS]);
      }
    }

    prevAppliedKeyRef.current = appliedKey;
    prevRegionsKeyRef.current = regionsKey;
    prevLocationKeyRef.current = location.key;
  }, [
    applied,
    appliedKey,
    appliedRegions,
    location.key,
    location.pathname,
    navigationType,
    regionsKey,
    setSelectedSubregions,
    syncDraftFromApplied,
  ]);
}

export function useAppliedParams() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const draft = useDraftStore((s) => s.draft);
  const selectedSubregions = useDraftStore((s) => s.selectedSubregions);
  const syncDraftFromApplied = useDraftStore((s) => s.syncDraftFromApplied);
  const setSelectedSubregions = useDraftStore((s) => s.setSelectedSubregions);
  const setLastRunAt = useDraftStore((s) => s.setLastRunAt);

  const parsed = useMemo(() => parseAppliedSearchParams(searchParams), [searchParams]);
  const { applied, mech, appliedRegions, wasAdjusted } = parsed;

  const isStale =
    draft.variable !== applied.variable ||
    draft.regionId !== applied.regionId ||
    draft.startYear !== applied.startYear ||
    draft.endYear !== applied.endYear;

  const isGlobalControlsStale =
    draft.variable !== applied.variable ||
    draft.startYear !== applied.startYear ||
    draft.endYear !== applied.endYear;

  const isRegionsStale = useMemo(() => {
    if (!appliedRegions) return false;
    const draftCanonical = canonicalizeSubregions(selectedSubregions).join(",");
    const appliedCanonical = canonicalizeSubregions(appliedRegions).join(",");
    return draftCanonical !== appliedCanonical;
  }, [appliedRegions, selectedSubregions]);

  const isFeaturedDefault =
    applied.variable === DEFAULT_DRAFT.variable &&
    applied.regionId === DEFAULT_DRAFT.regionId &&
    applied.startYear === DEFAULT_DRAFT.startYear &&
    applied.endYear === DEFAULT_DRAFT.endYear;

  const applyDraft = useCallback(
    (override?: DraftSelection) => {
      const target = override ?? draft;
      const start = Math.max(
        ANALYSIS_PERIOD.startYear,
        Math.min(target.startYear, target.endYear)
      );
      const end = Math.min(
        ANALYSIS_PERIOD.endYear,
        Math.max(target.startYear, target.endYear)
      );

      const next = new URLSearchParams(searchParams);
      next.set("variable", target.variable);
      next.set("region", target.regionId);
      next.set("start", String(start));
      next.set("end", String(end));

      syncDraftFromApplied({
        variable: target.variable,
        regionId: target.regionId,
        startYear: start,
        endYear: end,
      });
      setLastRunAt(new Date().toISOString());

      void navigate({
        pathname: location.pathname,
        search: `?${next.toString()}`,
      });
    },
    [draft, location.pathname, navigate, searchParams, setLastRunAt, syncDraftFromApplied]
  );

  const applyRegionalDraft = useCallback(
    (regionsOverride?: SubregionId[]) => {
      const targetRegions = canonicalizeSubregions(regionsOverride ?? selectedSubregions);
      if (targetRegions.length < 2) return;

      const start = Math.max(
        ANALYSIS_PERIOD.startYear,
        Math.min(draft.startYear, draft.endYear)
      );
      const end = Math.min(
        ANALYSIS_PERIOD.endYear,
        Math.max(draft.startYear, draft.endYear)
      );

      const next = new URLSearchParams(searchParams);
      next.set("variable", draft.variable);
      next.set("region", applied.regionId);
      next.set("start", String(start));
      next.set("end", String(end));
      next.set("regions", targetRegions.join(","));

      syncDraftFromApplied({
        variable: draft.variable,
        regionId: applied.regionId,
        startYear: start,
        endYear: end,
      });
      setSelectedSubregions(targetRegions);
      setLastRunAt(new Date().toISOString());

      void navigate({
        pathname: location.pathname,
        search: `?${next.toString()}`,
      });
    },
    [
      applied.regionId,
      draft.endYear,
      draft.startYear,
      draft.variable,
      location.pathname,
      navigate,
      searchParams,
      selectedSubregions,
      setLastRunAt,
      setSelectedSubregions,
      syncDraftFromApplied,
    ]
  );

  const setMechanism = useCallback(
    (nextMech: MechanismSlug) => {
      const next = new URLSearchParams(searchParams);
      next.set("mech", nextMech);
      void navigate(
        {
          pathname: location.pathname,
          search: `?${next.toString()}`,
        },
        { replace: true }
      );
    },
    [location.pathname, navigate, searchParams]
  );

  return {
    applied,
    mech,
    appliedRegions,
    isStale,
    isGlobalControlsStale,
    isRegionsStale,
    wasAdjusted,
    isFeaturedDefault,
    applyDraft,
    applyRegionalDraft,
    setMechanism,
  };
}
