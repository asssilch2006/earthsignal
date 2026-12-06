import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Info } from "lucide-react";
import { useRef, useState } from "react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import {
  ConfidencePill,
  EmptyState,
  ErrorState,
  Expander,
  LoadingState,
  MockBadge,
  PeriodSelect,
  ProvenanceBar,
  StaleBanner,
  StateView,
  StatusBadge,
  Stepper,
  type ConfidenceLevel,
} from "@/components/domain";
import {
  Button,
  Card,
  Chip,
  InPageTabs,
  Modal,
  Pill,
  RouteTabs,
  Select,
  SkeletonLoader,
  Toggle,
  Tooltip,
} from "@/components/ui";
import type { DatasetStatus, Provenance } from "@/types/api";

const SAMPLE_PROVENANCE: Provenance = {
  dataset_id: "gpm-imerg-v07",
  dataset_name: "NASA GPM IMERG",
  version: "V07B",
  agency: "NASA / JAXA",
  variable: "precipitation",
  unit: "mm/season",
  region_id: "sahel",
  period: { start_year: 1998, end_year: 2025 },
  time_resolution: "seasonal",
  method: "Modified Mannâ€“Kendall + Theilâ€“Sen",
  quality_control: "Gauge-calibrated monthly merge with 2014 breakpoint audit.",
  limitations: ["Provisional subregion boxes.", "Trend analysis does not establish causation."],
  status: "verified",
  is_illustrative: true,
};

describe("SPEC-05 EarthSignal Component Library (All 22 Components)", () => {
  it("1. Button renders primary, secondary, ghost, download, loading, and disabled with aria-describedby reason", () => {
    render(
      <div>
        <Button variant="primary">Apply</Button>
        <Button variant="secondary">Reset</Button>
        <Button variant="ghost">Dismiss</Button>
        <Button variant="download">Download CSV</Button>
        <Button variant="primary" loading loadingText="Calculating analysis…">
          Apply
        </Button>
        <Button variant="secondary" disabled disabledReason="Dataset not verified">
          Compare
        </Button>
      </div>
    );

    expect(screen.getByRole("button", { name: "Apply" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dismiss" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download CSV" })).toBeInTheDocument();

    const loadingBtn = screen.getByRole("button", { name: "Calculating analysis…" });
    expect(loadingBtn).toBeDisabled();
    expect(loadingBtn).toHaveAttribute("aria-busy", "true");

    const disabledBtn = screen.getByRole("button", { name: "Compare" });
    expect(disabledBtn).toBeDisabled();
    const describedById = disabledBtn.getAttribute("aria-describedby");
    expect(describedById).toBeTruthy();
    expect(document.getElementById(describedById ?? "")).toHaveTextContent("Dataset not verified");
  });

  it("2. Card renders optional h3 default and custom headingLevel", () => {
    render(
      <div>
        <Card heading="Default Card Heading">Body A</Card>
        <Card heading="Section Card Heading" headingLevel="h2">
          Body B
        </Card>
      </div>
    );

    expect(screen.getByRole("heading", { level: 3, name: "Default Card Heading" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Section Card Heading" })).toBeInTheDocument();
  });

  it("3-4. Pill and Chip render visible text (and icon for Chip)", () => {
    render(
      <div>
        <Pill tone="brand">Featured</Pill>
        <Chip icon={<Info className="h-3.5 w-3.5" />} label="Verified moisture" tone="supporting" />
      </div>
    );

    expect(screen.getByText("Featured")).toBeInTheDocument();
    expect(screen.getByText("Verified moisture")).toBeInTheDocument();
  });

  it("5. StatusBadge renders icon + text for candidate, verified, acquired, and used", () => {
    const statuses: Array<[DatasetStatus, string]> = [
      ["candidate", "Candidate"],
      ["verified", "Verified"],
      ["acquired", "Acquired"],
      ["used", "Used"],
    ];

    render(
      <div>
        {statuses.map(([status]) => (
          <StatusBadge key={status} status={status} />
        ))}
      </div>
    );

    for (const [, label] of statuses) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it("6. ConfidencePill renders exact labels and aria-label for the 4 API confidence levels", () => {
    const cases: Array<[ConfidenceLevel, string]> = [
      ["strong_support", "Strong support"],
      ["moderate_support", "Moderate support"],
      ["limited_support", "Limited support"],
      ["inconclusive", "Inconclusive"],
    ];

    render(
      <div>
        {cases.map(([confidence]) => (
          <ConfidencePill key={confidence} confidence={confidence} />
        ))}
      </div>
    );

    for (const [, label] of cases) {
      const el = screen.getByLabelText(`Confidence: ${label}`);
      expect(el).toBeInTheDocument();
      expect(el).toHaveTextContent(label);
    }
  });

  it("7. ProvenanceBar starts collapsed, always shows Illustrative mock data when illustrative, and expands full details", async () => {
    const user = userEvent.setup();
    render(<ProvenanceBar provenance={SAMPLE_PROVENANCE} />);

    // Collapsed one-line summary includes dataset name, version, agency, unit, method, status, illustrative marker
    expect(screen.getByText(/NASA GPM IMERG \(V07B\)/)).toBeInTheDocument();
    expect(screen.getByText("NASA / JAXA")).toBeInTheDocument();
    expect(screen.getByText("mm/season")).toBeInTheDocument();
    expect(screen.getByText("Modified Mannâ€“Kendall + Theilâ€“Sen")).toBeInTheDocument();
    expect(screen.getByText("Verified")).toBeInTheDocument();
    expect(screen.getByText("Illustrative mock data")).toBeInTheDocument();

    // Quality control and limitations are hidden while collapsed
    expect(screen.queryByText(/Gauge-calibrated monthly merge/i)).not.toBeInTheDocument();

    const trigger = screen.getByRole("button", { name: /Provenance details/i });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await user.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/Gauge-calibrated monthly merge/i)).toBeInTheDocument();
    expect(screen.getByText(/Provisional subregion boxes\./i)).toBeInTheDocument();
  });

  it("8. Stepper renders <ol> with aria-current='step' on active and always-visible status text", () => {
    render(
      <Stepper
        steps={[
          { label: "Variable", status: "complete" },
          { label: "Period", status: "active" },
          { label: "Time series", status: "pending" },
          { label: "Dust overlay", status: "blocked", reason: "Dataset not verified" },
        ]}
      />
    );

    const list = screen.getByRole("list", { name: "Trend investigation steps" });
    expect(list.tagName).toBe("OL");

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(4);
    expect(items[0]).not.toHaveAttribute("aria-current");
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(screen.getByText("Complete")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByText("Pending")).toBeInTheDocument();
    expect(screen.getByText("Blocked")).toBeInTheDocument();
    expect(screen.getByText("Dataset not verified")).toBeInTheDocument();
  });

  it("9. RouteTabs renders <nav> with links + aria-current='page'; InPageTabs implements WAI-ARIA tablist with Arrow/Home/End", async () => {
    const user = userEvent.setup();
    const onTabChange = vi.fn();

    function TabsHarness() {
      const [tab, setTab] = useState<"moisture" | "convection" | "dust">("moisture");
      return (
        <MemoryRouter>
          <RouteTabs
            ariaLabel="Workspace routes"
            items={[
              { key: "trend", label: "Trend Explorer", to: "/workspace/trend", current: true },
              { key: "atmosphere", label: "Atmospheric Investigator", to: "/workspace/atmosphere", current: false },
            ]}
          />
          <InPageTabs
            ariaLabel="Mechanisms"
            value={tab}
            onValueChange={(next) => {
              setTab(next);
              onTabChange(next);
            }}
            items={[
              { value: "moisture", label: "Moisture", content: <div>Moisture panel</div> },
              { value: "convection", label: "Convection", content: <div>Convection panel</div> },
              { value: "dust", label: "Dust", content: <div>Dust panel</div> },
            ]}
          />
        </MemoryRouter>
      );
    }

    render(<TabsHarness />);

    const nav = screen.getByRole("navigation", { name: "Workspace routes" });
    expect(nav.querySelector("[role='tablist']")).toBeNull();
    expect(screen.getByRole("link", { name: "Trend Explorer" })).toHaveAttribute("aria-current", "page");

    const tablist = screen.getByRole("tablist", { name: "Mechanisms" });
    expect(tablist).toBeInTheDocument();

    const moistureTab = screen.getByRole("tab", { name: "Moisture" });
    const convectionTab = screen.getByRole("tab", { name: "Convection" });
    const dustTab = screen.getByRole("tab", { name: "Dust" });

    expect(moistureTab).toHaveAttribute("tabindex", "0");
    expect(convectionTab).toHaveAttribute("tabindex", "-1");

    moistureTab.focus();
    await user.keyboard("{ArrowRight}");
    expect(onTabChange).toHaveBeenLastCalledWith("convection");
    expect(convectionTab).toHaveFocus();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Convection panel");

    await user.keyboard("{End}");
    expect(onTabChange).toHaveBeenLastCalledWith("dust");
    expect(dustTab).toHaveFocus();

    await user.keyboard("{Home}");
    expect(onTabChange).toHaveBeenLastCalledWith("moisture");
    expect(moistureTab).toHaveFocus();
  });

  it("10. Select renders Radix Select with disabled option tooltip linked via aria-describedby", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Select
        id="test-var-select"
        label="Variable"
        value="precipitation"
        onValueChange={onChange}
        options={[
          { value: "precipitation", label: "Precipitation" },
          {
            value: "temperature",
            label: "Temperature",
            disabled: true,
            disabledReason: "Not in MVP trend analysis",
          },
        ]}
      />
    );

    const trigger = screen.getByRole("combobox", { name: "Variable" });
    await user.click(trigger);

    const disabledOption = screen.getByRole("option", { name: /Temperature/i });
    expect(disabledOption).toHaveAttribute("aria-disabled", "true");
    const descId = disabledOption.getAttribute("aria-describedby");
    expect(descId).toBeTruthy();
    expect(document.getElementById(descId ?? "")).toHaveTextContent("Not in MVP trend analysis");
  });

  it("11. PeriodSelect limits years to 1998-2025 and enforces end >= start", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    function PeriodHarness() {
      const [period, setPeriod] = useState({ startYear: 2005, endYear: 2010 });
      return (
        <PeriodSelect
          startYear={period.startYear}
          endYear={period.endYear}
          onChange={(next) => {
            setPeriod(next);
            onChange(next);
          }}
        />
      );
    }

    render(<PeriodHarness />);

    const startTrigger = screen.getByRole("combobox", { name: "Start year" });
    await user.click(startTrigger);
    await user.click(screen.getByRole("option", { name: "2020" }));

    // Moving start year to 2020 automatically clamps endYear to 2020 (end >= start)
    expect(onChange).toHaveBeenLastCalledWith({ startYear: 2020, endYear: 2020 });
  });

  it("12. Toggle renders labelled role='switch' and toggles checked state", async () => {
    const user = userEvent.setup();

    function ToggleHarness() {
      const [checked, setChecked] = useState(true);
      return <Toggle label="Toggle trend line" checked={checked} onCheckedChange={setChecked} />;
    }

    render(<ToggleHarness />);

    const toggle = screen.getByRole("switch", { name: "Toggle trend line" });
    expect(toggle).toHaveAttribute("aria-checked", "true");

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "false");
  });

  it("13. Tooltip opens on focus, exposes aria-describedby, and dismisses on Escape", async () => {
    const user = userEvent.setup();

    render(
      <Tooltip content="Modified Mannâ€“Kendall accounts for lag-1 serial autocorrelation.">
        <button type="button">Metric definition</button>
      </Tooltip>
    );

    const trigger = screen.getByRole("button", { name: "Metric definition" });
    const descId = trigger.getAttribute("aria-describedby");
    expect(descId).toBeTruthy();
    expect(document.getElementById(descId ?? "")).toHaveTextContent(/Modified Mannâ€“Kendall/i);

    await user.tab();
    expect(trigger).toHaveFocus();
    await waitFor(() => {
      expect(screen.getByRole("tooltip")).toHaveTextContent(/Modified Mannâ€“Kendall/i);
    });

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    });
  });

  it("14. Modal opens from trigger, closes on Escape, and returns focus to trigger", async () => {
    const user = userEvent.setup();

    function ModalHarness() {
      const [open, setOpen] = useState(false);
      return (
        <Modal
          open={open}
          onOpenChange={setOpen}
          title="Methodology"
          description="Statistical boundaries"
          trigger={<Button variant="secondary">Open Methodology</Button>}
        >
          <p>Methodology reference details.</p>
        </Modal>
      );
    }

    render(<ModalHarness />);

    const trigger = screen.getByRole("button", { name: "Open Methodology" });
    await user.click(trigger);

    expect(screen.getByRole("dialog", { name: "Methodology" })).toBeInTheDocument();
    await user.keyboard("{Escape}");

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(trigger).toHaveFocus();
  });

  it("15. Expander defaults to 'Scientific details' and toggles aria-expanded", async () => {
    const user = userEvent.setup();
    render(
      <Expander>
        <p>Detailed quality-control methodology.</p>
      </Expander>
    );

    const btn = screen.getByRole("button", { name: "Scientific details" });
    expect(btn).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Detailed quality-control methodology.")).not.toBeInTheDocument();

    await user.click(btn);
    expect(btn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Detailed quality-control methodology.")).toBeInTheDocument();
  });

  it("16-19. SkeletonLoader, EmptyState, ErrorState (code + timestamp only), and LoadingState render required roles and text", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const onAction = vi.fn();

    render(
      <div>
        <SkeletonLoader label="Loading datasetâ€¦" />
        <EmptyState
          heading="No verified data for this variable and period."
          message="Choose another period or variable."
          actionLabel="Reset selection"
          onAction={onAction}
        />
        <ErrorState
          code="TIMEOUT"
          timestamp="2026-10-04T12:00:00.000Z"
          onRetry={onRetry}
        />
        <LoadingState />
      </div>
    );

    expect(screen.getByText("Loading datasetâ€¦")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset selection" }));
    expect(onAction).toHaveBeenCalledTimes(1);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Analysis could not be completed. See details.");
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "View details" }));
    expect(screen.getByText("TIMEOUT")).toBeInTheDocument();
    expect(screen.getByText("2026-10-04T12:00:00.000Z")).toBeInTheDocument();

    const statusNodes = screen.getAllByRole("status");
    const loadingStatus = statusNodes.find((el) =>
      el.textContent?.includes("Calculating analysis…")
    );
    expect(loadingStatus).toBeDefined();
    expect(loadingStatus).toHaveAttribute("aria-live", "polite");
  });

  it("20. StaleBanner displays 'Stale: apply to update.' with role='status' and focuses the Apply button", async () => {
    const user = userEvent.setup();

    function StaleHarness() {
      const applyRef = useRef<HTMLButtonElement | null>(null);
      return (
        <div>
          <StaleBanner applyButtonRef={applyRef} />
          <button ref={applyRef} type="button">
            Primary Apply
          </button>
        </div>
      );
    }

    render(<StaleHarness />);

    const banner = screen.getByRole("status");
    expect(banner).toHaveTextContent("Stale: apply to update.");

    await user.click(screen.getByRole("button", { name: "Apply" }));
    expect(screen.getByRole("button", { name: "Primary Apply" })).toHaveFocus();
  });

  it("21. StateView handles all 7 states and renders children ONLY for success and non_significant", () => {
    const childText = "Rendered analysis child";

    // loading
    const { rerender } = render(
      <MemoryRouter>
        <StateView state="loading">{childText}</StateView>
      </MemoryRouter>
    );
    expect(screen.getByText("Calculating analysis…")).toBeInTheDocument();
    expect(screen.queryByText(childText)).not.toBeInTheDocument();

    // no_data
    rerender(
      <MemoryRouter>
        <StateView state="no_data">{childText}</StateView>
      </MemoryRouter>
    );
    expect(screen.getByText("No verified data for this variable and period.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choose another period or variable." })).toBeInTheDocument();
    expect(screen.queryByText(childText)).not.toBeInTheDocument();

    // dataset_not_verified
    rerender(
      <MemoryRouter>
        <StateView state="dataset_not_verified">{childText}</StateView>
      </MemoryRouter>
    );
    expect(screen.getByText("This dataset has not yet been verified.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See dataset status." })).toBeInTheDocument();
    expect(screen.queryByText(childText)).not.toBeInTheDocument();

    // insufficient_observations
    rerender(
      <MemoryRouter>
        <StateView state="insufficient_observations">{childText}</StateView>
      </MemoryRouter>
    );
    expect(
      screen.getByText("Too few valid observations for reliable trend analysis.")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Choose a longer period or a different region." })
    ).toBeInTheDocument();
    expect(screen.queryByText(childText)).not.toBeInTheDocument();

    // error
    rerender(
      <MemoryRouter>
        <StateView state="error" errorCode="SERVER_ERROR">
          {childText}
        </StateView>
      </MemoryRouter>
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Analysis could not be completed. See details."
    );
    expect(screen.queryByText(childText)).not.toBeInTheDocument();

    // non_significant (renders children + exact notice)
    rerender(
      <MemoryRouter>
        <StateView state="non_significant">{childText}</StateView>
      </MemoryRouter>
    );
    expect(
      screen.getByText(
        "No statistically significant monotonic trend detected. This does not prove that no change occurred."
      )
    ).toBeInTheDocument();
    expect(screen.getByText(childText)).toBeInTheDocument();

    // success (renders children)
    rerender(
      <MemoryRouter>
        <StateView state="success">{childText}</StateView>
      </MemoryRouter>
    );
    expect(screen.getByText(childText)).toBeInTheDocument();
  });

  it("22. MockBadge renders Mock data pill and dev scenario selector when mock mode is active, and hides when inactive", () => {
    const { rerender } = render(<MockBadge forceVisible={false} />);
    expect(screen.queryByText("Mock data")).not.toBeInTheDocument();

    rerender(<MockBadge forceVisible showScenarioSelector />);
    expect(screen.getByText("Mock data")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Mock API scenario" })).toBeInTheDocument();

    rerender(<MockBadge forceVisible showScenarioSelector={false} />);
    expect(screen.getByText("Mock data")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Mock API scenario" })).not.toBeInTheDocument();
  });
});
