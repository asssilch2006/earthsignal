import {
  REGION_BOUNDARIES,
  STUDY_BOX_LABEL,
  SUBREGION_COLORS,
  SUBREGION_ILLUSTRATIVE_LABEL,
  formatRegionBounds,
} from "./boundaries";

export interface MapLegendProps {
  /** Include the provisional study boundary entry (shown on StudyAreaMap). */
  showStudyBox?: boolean;
  /** Include the three illustrative subregion swatches. */
  showSubregions?: boolean;
  className?: string;
}

const SUBREGION_SWATCH_CLASSES: Record<"western" | "central" | "eastern", string> = {
  western: "border-[#00B8FF] bg-[#00B8FF]/20",
  central: "border-[#FFD166] bg-[#FFD166]/20",
  eastern: "border-[#F2F5F7] bg-[#F2F5F7]/20",
};

/**
 * HTML map legend rendered beside the map canvas (never inside the WebGL canvas).
 * Pairs Bioluminescence swatches with region labels and explicit boundary caveats.
 */
export function MapLegend({
  showStudyBox = true,
  showSubregions = true,
  className = "",
}: MapLegendProps) {
  return (
    <div
      aria-label="Map legend"
      className={`flex flex-col gap-3 rounded-[10px] border border-[#3E6B75] bg-[#04161A] p-3 text-xs text-[#B5C8CE] ${className}`}
    >
      <div className="font-display text-xs font-bold uppercase tracking-wider text-[#F2F5F7]">
        Map legend
      </div>

      <ul className="flex flex-col gap-2">
        {showStudyBox && (
          <li className="flex items-start gap-2.5">
            <span
              className="mt-0.5 inline-block h-3.5 w-4 shrink-0 rounded-[2px] border-2 border-[#00B8FF] bg-[#00B8FF]/10"
              aria-hidden="true"
            />
            <div className="flex flex-col">
              <span className="font-medium text-[#F2F5F7]">{STUDY_BOX_LABEL}</span>
              <span className="text-[#8FA8AF] tabular-nums">
                {formatRegionBounds(REGION_BOUNDARIES.sahel.bounds)}
              </span>
            </div>
          </li>
        )}

        {showSubregions &&
          (["western", "central", "eastern"] as const).map((id) => {
            const region = REGION_BOUNDARIES[id];
            return (
              <li key={id} className="flex items-start gap-2.5">
                <span
                  data-swatch-color={SUBREGION_COLORS[id]}
                  className={`mt-0.5 inline-block h-3.5 w-4 shrink-0 rounded-[2px] border-2 ${SUBREGION_SWATCH_CLASSES[id]}`}
                  aria-hidden="true"
                />
                <div className="flex flex-col">
                  <span className="font-medium text-[#F2F5F7]">{region.name}</span>
                  <span className="text-[#8FA8AF] tabular-nums">
                    {formatRegionBounds(region.bounds)}
                  </span>
                </div>
              </li>
            );
          })}
      </ul>

      {showSubregions && (
        <p className="border-t border-[#3E6B75] pt-2 text-xs leading-snug text-[#FFD166]">
          {SUBREGION_ILLUSTRATIVE_LABEL}
        </p>
      )}
    </div>
  );
}
