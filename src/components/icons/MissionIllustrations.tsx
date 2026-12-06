import type { SVGProps } from "react";

export function EarthSignalLogo({ className = "h-8 w-8", ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <circle cx="20" cy="20" r="12" stroke="#5C8A94" strokeWidth="1.75" />
      <ellipse
        cx="20"
        cy="20"
        rx="17"
        ry="7.5"
        transform="rotate(-24 20 20)"
        stroke="#00B8FF"
        strokeWidth="1.75"
      />
      <path
        d="M11 22 H15 L18 14 L22 26 L25 19.5 H29"
        stroke="#F2F5F7"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="33" cy="13.5" r="2.5" fill="#2DFFD0" />
    </svg>
  );
}

interface HeroGlobeSvgProps {
  rotationDeg?: number;
  paused?: boolean;
  activeSubregion?: "sahel" | "western" | "central" | "eastern" | null;
  onSelectSubregion?: (id: "sahel" | "western" | "central" | "eastern") => void;
}

export function HeroGraticuleGlobeSvg({
  rotationDeg = 0,
  activeSubregion,
  onSelectSubregion,
}: HeroGlobeSvgProps) {
  return (
    <svg
      viewBox="0 0 420 420"
      fill="none"
      className="h-full w-full select-none"
      role="img"
      aria-label="Vector Earth globe highlighting the Sahel study area and observation satellite orbit"
    >
      <defs>
        <clipPath id="esGlobeClip">
          <circle cx="210" cy="210" r="142" />
        </clipPath>
      </defs>

      {/* Subtle starfield points */}
      <g fill="#8FA8AF">
        <circle cx="44" cy="68" r="1.5" />
        <circle cx="92" cy="42" r="1.2" />
        <circle cx="352" cy="58" r="1.5" />
        <circle cx="386" cy="144" r="1.2" />
        <circle cx="38" cy="288" r="1.2" />
        <circle cx="368" cy="336" r="1.5" />
        <circle cx="118" cy="382" r="1.2" />
        <circle cx="298" cy="390" r="1.2" />
      </g>

      {/* Outer orbital track (flat vector, no unapproved continuous ambient animation) */}
      <g>
        <ellipse
          cx="210"
          cy="210"
          rx="186"
          ry="74"
          transform="rotate(-22 210 210)"
          stroke="#5C8A94"
          strokeWidth="1.25"
          strokeDasharray="5 5"
        />
        <g transform="translate(379 141)">
          <rect x="-5" y="-3" width="10" height="6" rx="1" fill="#00B8FF" />
          <line x1="-11" y1="0" x2="-5" y2="0" stroke="#F2F5F7" strokeWidth="1.5" />
          <line x1="5" y1="0" x2="11" y2="0" stroke="#F2F5F7" strokeWidth="1.5" />
        </g>
      </g>

      {/* Flat Globe body (zero radial gradient) */}
      <circle
        cx="210"
        cy="210"
        r="142"
        fill="#0B2228"
        stroke="#5C8A94"
        strokeWidth="1.5"
      />

      {/* Graticules & stylized landmass silhouettes clipped to globe */}
      <g clipPath="url(#esGlobeClip)">
        <g transform={`translate(${(rotationDeg % 60) - 30} 0)`}>
          {/* Latitude rings */}
          <ellipse cx="210" cy="135" rx="122" ry="20" stroke="#3E6B75" strokeWidth="1" />
          <ellipse cx="210" cy="175" rx="137" ry="22" stroke="#3E6B75" strokeWidth="1" />
          <ellipse cx="210" cy="215" rx="141" ry="24" stroke="#3E6B75" strokeWidth="1" />
          <ellipse cx="210" cy="255" rx="134" ry="22" stroke="#3E6B75" strokeWidth="1" />
          <ellipse cx="210" cy="295" rx="116" ry="18" stroke="#3E6B75" strokeWidth="1" />

          {/* Longitude meridians */}
          <ellipse cx="210" cy="210" rx="34" ry="142" stroke="#3E6B75" strokeWidth="1" />
          <ellipse cx="210" cy="210" rx="78" ry="142" stroke="#3E6B75" strokeWidth="1" />
          <ellipse cx="210" cy="210" rx="118" ry="142" stroke="#3E6B75" strokeWidth="1" />

          {/* Stylized Africa & Mediterranean landmass outline */}
          <path
            d="M145 124 L232 118 L272 146 L296 184 L286 226 L264 268 L238 320 L212 318 L198 272 L182 232 L138 206 L124 166 Z"
            fill="#04161A"
            stroke="#5C8A94"
            strokeWidth="1.25"
          />

          {/* Provisional Full study area outline */}
          <g>
            <rect
              x="140"
              y="182"
              width="138"
              height="32"
              rx="4"
              fill="#00B8FF"
              fillOpacity="0.16"
              stroke="#00B8FF"
              strokeWidth="2"
            />
            <rect
              x="140"
              y="182"
              width="46"
              height="32"
              fill="#00B8FF"
              fillOpacity={activeSubregion === "western" ? 0.35 : 0}
              stroke="#F2F5F7"
              strokeOpacity="0.6"
              strokeDasharray="3 2"
              className={onSelectSubregion ? "cursor-pointer" : undefined}
              onClick={() => onSelectSubregion?.("western")}
            />
            <rect
              x="186"
              y="182"
              width="46"
              height="32"
              fill="#00B8FF"
              fillOpacity={activeSubregion === "central" ? 0.35 : 0}
              stroke="#F2F5F7"
              strokeOpacity="0.6"
              strokeDasharray="3 2"
              className={onSelectSubregion ? "cursor-pointer" : undefined}
              onClick={() => onSelectSubregion?.("central")}
            />
            <rect
              x="232"
              y="182"
              width="46"
              height="32"
              fill="#00B8FF"
              fillOpacity={activeSubregion === "eastern" ? 0.35 : 0}
              stroke="#F2F5F7"
              strokeOpacity="0.6"
              strokeDasharray="3 2"
              className={onSelectSubregion ? "cursor-pointer" : undefined}
              onClick={() => onSelectSubregion?.("eastern")}
            />
          </g>
        </g>
      </g>

      {/* Callout badge inside SVG (minimum 12px text) */}
      <g transform="translate(122 148)">
        <rect x="0" y="0" width="176" height="24" rx="4" fill="#04161A" stroke="#00B8FF" strokeWidth="1" />
        <text
          x="88"
          y="16"
          textAnchor="middle"
          fill="#F2F5F7"
          fontSize="12"
          fontFamily="Inter Variable, Inter, sans-serif"
          fontWeight="600"
        >
          Full study area (10°N–20°N)
        </text>
      </g>
    </svg>
  );
}

export function SatelliteConstellationIllustration({
  className = "h-28 w-full",
}: {
  className?: string;
}) {
  return (
    <svg viewBox="0 0 360 110" fill="none" aria-hidden="true" className={className}>
      <path d="M20 92 Q180 62 340 92" stroke="#5C8A94" strokeWidth="1.5" />
      <rect x="78" y="75" width="204" height="10" rx="2" fill="#00B8FF" fillOpacity="0.18" stroke="#00B8FF" strokeWidth="1.2" />
      <path d="M40 30 Q180 6 320 38" stroke="#8FA8AF" strokeDasharray="4 4" strokeWidth="1.25" />
      <path d="M60 48 Q180 22 305 52" stroke="#00B8FF" strokeWidth="1.5" />
      <g transform="translate(105 26)">
        <rect x="-6" y="-4" width="12" height="8" rx="1.5" fill="#00B8FF" />
        <line x1="-14" y1="0" x2="-6" y2="0" stroke="#F2F5F7" strokeWidth="2" />
        <line x1="6" y1="0" x2="14" y2="0" stroke="#F2F5F7" strokeWidth="2" />
        <path d="M0 6 L-12 49 M0 6 L12 49" stroke="#00B8FF" strokeOpacity="0.5" strokeDasharray="2 3" />
      </g>
      <g transform="translate(245 36)">
        <rect x="-6" y="-4" width="12" height="8" rx="1.5" fill="#FFD166" />
        <line x1="-13" y1="0" x2="-6" y2="0" stroke="#B5C8CE" strokeWidth="2" />
        <line x1="6" y1="0" x2="13" y2="0" stroke="#B5C8CE" strokeWidth="2" />
        <line x1="0" y1="6" x2="0" y2="41" stroke="#F2F5F7" strokeOpacity="0.6" strokeDasharray="2 2" />
      </g>
    </svg>
  );
}

export function AtmosphereCrossSectionIllustration({
  className = "h-44 w-full",
}: {
  className?: string;
}) {
  return (
    <svg viewBox="0 0 420 180" fill="none" aria-hidden="true" className={className}>
      <rect x="16" y="16" width="388" height="36" rx="4" fill="#04161A" stroke="#3E6B75" />
      <rect x="16" y="56" width="388" height="44" rx="4" fill="#0B2228" stroke="#3E6B75" />
      <rect x="16" y="104" width="388" height="40" rx="4" fill="#04161A" stroke="#5C8A94" />
      <path d="M16 154 H404" stroke="#00B8FF" strokeWidth="2" />
      <line x1="210" y1="8" x2="210" y2="154" stroke="#FFD166" strokeWidth="2" strokeDasharray="4 3" />
      <rect x="196" y="4" width="28" height="10" rx="2" fill="#00B8FF" />
      <ellipse cx="145" cy="78" rx="44" ry="12" fill="#F2F5F7" fillOpacity="0.16" stroke="#F2F5F7" strokeWidth="1.2" />
      <ellipse cx="275" cy="122" rx="56" ry="11" fill="#FFD166" fillOpacity="0.16" stroke="#FFD166" strokeDasharray="3 2" />
      <text x="26" y="38" fill="#B5C8CE" fontSize="12" fontFamily="Inter Variable, Inter, sans-serif">
        Upper troposphere (10–15 km) · Ice cloud top
      </text>
      <text x="26" y="82" fill="#F2F5F7" fontSize="12" fontFamily="Inter Variable, Inter, sans-serif">
        Mid troposphere (4–10 km) · Deep convection &amp; anvil
      </text>
      <text x="26" y="128" fill="#FFD166" fontSize="12" fontFamily="Inter Variable, Inter, sans-serif">
        Boundary layer (0–4 km) · Moisture flux &amp; dust plume
      </text>
    </svg>
  );
}

export function RegionalTileGridIllustration({ className = "h-24 w-full" }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 90" fill="none" aria-hidden="true" className={className}>
      <rect x="16" y="16" width="84" height="58" rx="6" fill="#0B2228" stroke="#00B8FF" strokeWidth="1.75" />
      <rect x="108" y="16" width="84" height="58" rx="6" fill="#0B2228" stroke="#FFD166" strokeWidth="1.75" />
      <rect x="200" y="16" width="84" height="58" rx="6" fill="#0B2228" stroke="#F2F5F7" strokeWidth="1.75" />
      <text x="58" y="49" textAnchor="middle" fill="#00B8FF" fontSize="12" fontFamily="Inter Variable, Inter, sans-serif" fontWeight="600">
        Western
      </text>
      <text x="150" y="49" textAnchor="middle" fill="#FFD166" fontSize="12" fontFamily="Inter Variable, Inter, sans-serif" fontWeight="600">
        Central
      </text>
      <text x="242" y="49" textAnchor="middle" fill="#F2F5F7" fontSize="12" fontFamily="Inter Variable, Inter, sans-serif" fontWeight="600">
        Eastern
      </text>
    </svg>
  );
}

export function MoistureIllustration({ className = "h-16 w-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 64" fill="none" aria-hidden="true" className={className}>
      <path d="M12 46 Q34 36 52 46 T86 42" stroke="#00B8FF" strokeWidth="2.25" strokeLinecap="round" />
      <path d="M16 30 Q38 20 56 30 T84 26" stroke="#F2F5F7" strokeWidth="1.75" strokeDasharray="4 3" strokeLinecap="round" />
      <path d="M74 20 L84 26 L76 33" stroke="#F2F5F7" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ConvectionIllustration({ className = "h-16 w-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 64" fill="none" aria-hidden="true" className={className}>
      <path
        d="M22 44 C16 44 14 34 22 32 C24 22 38 18 46 24 C52 14 70 16 74 28 C82 30 82 44 72 44 Z"
        fill="#0B2228"
        stroke="#F2F5F7"
        strokeWidth="1.75"
      />
      <line x1="36" y1="50" x2="32" y2="58" stroke="#00B8FF" strokeWidth="1.75" strokeLinecap="round" />
      <line x1="48" y1="50" x2="44" y2="58" stroke="#00B8FF" strokeWidth="1.75" strokeLinecap="round" />
      <line x1="60" y1="50" x2="56" y2="58" stroke="#00B8FF" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

export function DustIllustration({ className = "h-16 w-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 64" fill="none" aria-hidden="true" className={className}>
      <line x1="16" y1="50" x2="80" y2="50" stroke="#5C8A94" strokeWidth="1.75" />
      <circle cx="30" cy="36" r="3" fill="#FFD166" />
      <circle cx="44" cy="28" r="2.5" fill="#F2F5F7" />
      <circle cx="58" cy="35" r="3" fill="#FFD166" />
      <circle cx="70" cy="24" r="2" fill="#8FA8AF" />
      <circle cx="48" cy="40" r="2" fill="#8FA8AF" />
      <path d="M24 14 L38 28" stroke="#FFD166" strokeWidth="1.75" strokeDasharray="3 2" />
    </svg>
  );
}

export function DetectIllustration({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
      <rect x="4" y="6" width="32" height="28" rx="4" fill="#04161A" stroke="#5C8A94" />
      <path d="M9 26 L16 21 L22 23 L31 13" stroke="#00B8FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="9" y1="28" x2="31" y2="16" stroke="#FFD166" strokeDasharray="3 2" strokeWidth="1.5" />
    </svg>
  );
}

export function InvestigateIllustration({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
      <rect x="4" y="6" width="32" height="28" rx="4" fill="#04161A" stroke="#5C8A94" />
      <circle cx="18" cy="19" r="7" stroke="#00B8FF" strokeWidth="1.75" />
      <line x1="23" y1="24" x2="30" y2="30" stroke="#F2F5F7" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function ExplainIllustration({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
      <rect x="4" y="6" width="32" height="28" rx="4" fill="#04161A" stroke="#5C8A94" />
      <rect x="9" y="13" width="9" height="14" rx="2" stroke="#F2F5F7" strokeWidth="1.6" />
      <rect x="22" y="13" width="9" height="14" rx="2" stroke="#FFD166" strokeWidth="1.8" />
    </svg>
  );
}

export function ReportIllustration({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
      <rect x="4" y="6" width="32" height="28" rx="4" fill="#04161A" stroke="#5C8A94" />
      <line x1="11" y1="14" x2="29" y2="14" stroke="#00B8FF" strokeWidth="2" strokeLinecap="round" />
      <line x1="11" y1="20" x2="29" y2="20" stroke="#F2F5F7" strokeWidth="1.75" strokeLinecap="round" />
      <line x1="11" y1="26" x2="23" y2="26" stroke="#8FA8AF" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}
