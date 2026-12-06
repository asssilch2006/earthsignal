/*
 * ILLUSTRATIVE MOCK DATA. NOT NASA OR ESA OUTPUT. Values are synthetic and exist only to test the interface.
 */

import type { MechanismAssessment } from "@/types/api";

/**
 * Five MechanismAssessment fixtures: three in_mvp (atmospheric_moisture, organized_convection,
 * dust_aerosol) and two out-of-MVP (west_african_monsoon_itcz, soil_moisture_energy).
 * Confidence is set to "inconclusive" across all entries while the evidence rubric is pending.
 */
export const MOCK_MECHANISMS: MechanismAssessment[] = [
  {
    id: "mech-moisture",
    mechanism_key: "atmospheric_moisture",
    slug: "moisture",
    name: "Atmospheric Moisture (Clausius–Clapeyron & TQV)",
    description:
      "Evaluates whether total-column water vapour (TQV) and low-level monsoon moisture co-vary with seasonal Sahel precipitation across 1998–2025.",
    proposed_mechanism:
      "Warmer air can hold more water vapour at saturation (Clausius–Clapeyron, approximately 7% per kelvin). Actual rainfall also depends on circulation, moisture supply, instability, and storm dynamics.",
    supporting_observation_template:
      "Total-column water vapour (TQV) trend: [value] [unit] per decade, MERRA-2, p = [p-value].",
    contradictory_evidence:
      "If rainfall decreases while TQV increases, the moisture mechanism is incomplete for this region.",
    expected_observations: [
      "Co-variability between total-column water vapour (TQV) and JJAS rainfall anomalies.",
      "Consistency checked across Western, Central, and Eastern Sahel subregions.",
    ],
    supporting_evidence_ids: ["ev-ana-sahel-1998-2025-moisture"],
    contradictory_evidence_ids: [],
    alternative_explanations: [
      "Local soil-moisture recycling and surface evaporation feedback may alter moisture anomalies without external inflow changes.",
    ],
    interpretation:
      "Synthetic illustrative MERRA-2 total-column water vapour comparison against JJAS rainfall across 1998–2025. Confidence remains inconclusive while the evidence rubric is pending; correlation does not establish physical causation.",
    interpretation_source: "template",
    confidence: "inconclusive",
    limitations: [
      "MERRA-2 is a reanalysis, not a direct measurement. Results describe statistical association.",
      "Reanalysis moisture budget closure contains residual uncertainties across sparse ground sounding networks.",
    ],
    references: [{ label: "[reference to verify]", url: null }],
    in_mvp: true,
  },
  {
    id: "mech-convection",
    mechanism_key: "organized_convection",
    slug: "convection",
    name: "Organized Mesoscale Convection",
    description:
      "Examines co-variability between organized deep convective cloud systems and JJAS seasonal rainfall totals across 1998–2025.",
    proposed_mechanism:
      "Deeper, more organized mesoscale convective systems can produce higher rainfall rates per event across the Sahel. Actual storm frequency and rainfall also depend on vertical wind shear, moisture convergence, and surface heat contrast.",
    supporting_observation_template:
      "Organized convective core index trend: [value] [unit] per decade, GPM IMERG, p = [p-value].",
    contradictory_evidence:
      "If seasonal rainfall increases without a rise in convective core frequency or storm-top height, non-convective or stratiform processes may be more relevant.",
    expected_observations: [
      "Co-variability between seasonal convective core activity and JJAS total precipitation.",
      "Cross-era consistency checked around the 2014 TRMM-to-GPM satellite transition.",
    ],
    supporting_evidence_ids: ["ev-ana-sahel-1998-2025-convection"],
    contradictory_evidence_ids: [],
    alternative_explanations: [
      "Changes in storm propagation speed or spatial footprint may alter satellite grid averages independently of storm intensity.",
    ],
    interpretation:
      "Synthetic illustrative convective core index comparison against JJAS precipitation across 1998–2025. Confidence remains inconclusive while the evidence rubric is pending.",
    interpretation_source: "template",
    confidence: "inconclusive",
    limitations: [
      "Daily extreme indices (Rx1day, R95p) remain disabled until verified daily gridded precipitation records are ingested.",
      "Satellite precipitation retrievals carry cross-sensor transition uncertainty around 2014. Results describe statistical association.",
    ],
    references: [{ label: "[reference to verify]", url: null }],
    in_mvp: true,
  },
  {
    id: "mech-dust",
    mechanism_key: "dust_aerosol",
    slug: "dust",
    name: "Dust–radiation interaction (candidate mechanism)",
    description:
      "Tracks candidate Saharan mineral dust optical depth records for future co-variability testing against Sahel rainfall variability.",
    proposed_mechanism:
      "Elevated Saharan mineral dust layers absorb and scatter solar radiation, modifying lower-tropospheric heating profiles and atmospheric stability. Regional precipitation responses also depend on monsoon circulation and surface albedo.",
    supporting_observation_template:
      "Dust aerosol optical depth (550 nm) trend: [value] [unit] per decade, MODIS Terra/Aqua L3, p = [p-value].",
    contradictory_evidence:
      "If seasonal rainfall shifts occur while regional dust optical depth remains steady or changes in an inconsistent direction, the dust–radiation mechanism is incomplete for this region.",
    expected_observations: [
      "Seasonal dust optical depth anomalies compared against JJAS rainfall once cross-calibration is verified.",
    ],
    supporting_evidence_ids: [],
    contradictory_evidence_ids: [],
    alternative_explanations: [
      "Vegetation cover changes and wind-erosion variability can co-vary with dust emissions independently of precipitation shifts.",
    ],
    interpretation:
      "MODIS Terra/Aqua L3 dust optical depth remains a candidate dataset ([version to verify]) and statistical comparison against JJAS rainfall has not yet been computed. Confidence remains inconclusive while the evidence rubric is pending.",
    interpretation_source: "template",
    confidence: "inconclusive",
    limitations: [
      "Candidate dataset lacks verified 1998–2025 calibration; pre-2000 MODIS observations are absent.",
      "MODIS aerosol retrievals over bright surfaces contain retrieval uncertainties. Results describe statistical association.",
    ],
    references: [{ label: "[reference to verify]", url: null }],
    in_mvp: true,
  },
  {
    id: "mech-monsoon-itcz",
    mechanism_key: "west_african_monsoon_itcz",
    slug: null,
    name: "West African Monsoon / ITCZ Shift",
    description:
      "Out-of-scope candidate meridional rain-belt shift indicator scheduled for post-MVP phase.",
    expected_observations: [],
    supporting_evidence_ids: [],
    contradictory_evidence_ids: [],
    alternative_explanations: [],
    interpretation: "Excluded from MVP scope.",
    interpretation_source: "template",
    confidence: "inconclusive",
    limitations: ["Post-MVP scope."],
    references: [{ label: "[reference to verify]", url: null }],
    in_mvp: false,
  },
  {
    id: "mech-soil-moisture",
    mechanism_key: "soil_moisture_energy",
    slug: null,
    name: "Soil Moisture & Surface Energy Coupling",
    description:
      "Out-of-scope land-surface energy coupling indicator scheduled for post-MVP phase.",
    expected_observations: [],
    supporting_evidence_ids: [],
    contradictory_evidence_ids: [],
    alternative_explanations: [],
    interpretation: "Excluded from MVP scope.",
    interpretation_source: "template",
    confidence: "inconclusive",
    limitations: ["Post-MVP scope."],
    references: [{ label: "[reference to verify]", url: null }],
    in_mvp: false,
  },
];
