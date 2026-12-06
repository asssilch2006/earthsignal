import { Menu } from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "react-router";
import { MockBadge } from "@/components/domain/MockBadge";
import { EarthSignalLogo } from "@/components/icons/MissionIllustrations";
import { Sidebar } from "@/components/layout/Sidebar";
import { Sheet } from "@/components/ui/Sheet";
import type { Dataset } from "@/types/api";

interface TopBarProps {
  datasets: Dataset[];
}

export function TopBar({ datasets }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#3E6B75] bg-[#04161A]">
      <div className="flex min-h-16 w-full flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-6">
        {/* Left: Wordmark + Vector Orbit Mark */}
        <Link
          to="/"
          aria-label="EarthSignal home"
          className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-[8px] pr-2 text-[#F2F5F7] no-underline whitespace-nowrap shrink-0"
        >
          <EarthSignalLogo className="h-8 w-8 shrink-0" />
          <span className="font-display text-lg font-bold tracking-tight text-[#F2F5F7]">
            EarthSignal
          </span>
        </Link>

        {/* Right: Always-visible MockBadge (when VITE_USE_MOCK === "true") + Mobile (<768px) 44x44 Menu Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <MockBadge />

          <button
            ref={menuButtonRef}
            type="button"
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[8px] border border-[#5C8A94] bg-[#0B2228] text-[#F2F5F7] hover:border-[#00B8FF] md:hidden"
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mobile full-screen dialog (< 768px) with exactly 3 nav items + dataset status block */}
      <Sheet
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        title="EarthSignal Navigation"
        variant="fullscreen"
        returnFocusRef={menuButtonRef}
      >
        <Sidebar
          datasets={datasets}
          onNavigate={() => setMobileOpen(false)}
          className="w-full border-r-0 bg-transparent p-0"
        />
      </Sheet>
    </header>
  );
}
