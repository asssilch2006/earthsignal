import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "@/App";

describe("Phase 1 Shell & Navigation", () => {
  it("renders EarthSignal wordmark, primary nav, and NASA attribution", () => {
    render(<App />);
    expect(screen.getByText("EarthSignal")).toBeInTheDocument();
    const primaryNav = screen.getByRole("navigation", { name: "Primary navigation" });
    expect(within(primaryNav).getByRole("link", { name: "Overview" })).toBeInTheDocument();
    expect(
      within(primaryNav).getByRole("link", { name: "Investigation Workspace" })
    ).toBeInTheDocument();
    expect(within(primaryNav).getByRole("link", { name: "Evidence Report" })).toBeInTheDocument();
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByText(/NASA Space Apps Challenge 2026/i)).toBeInTheDocument();
  });
});
