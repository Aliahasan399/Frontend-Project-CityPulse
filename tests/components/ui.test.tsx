import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider } from "@/components/ui/toast";
import { DataModeSwitch } from "@/components/shared/data-mode";
import { SegmentedControl } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Panel } from "@/components/ui/panel";
import { defaultPreferences, useAppStore } from "@/store/app-store";

function resetStore() {
  useAppStore.setState({ ...defaultPreferences });
}

describe("DataModeSwitch", () => {
  it("switches between available data and demonstration mode", async () => {
    resetStore();
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <DataModeSwitch />
      </ToastProvider>,
    );
    const live = screen.getByRole("radio", { name: /Live data/i });
    const demo = screen.getByRole("radio", { name: /Demo/i });
    expect(demo).toBeChecked();
    expect(useAppStore.getState().dataMode).toBe("demo");
    await user.click(live);
    expect(useAppStore.getState().dataMode).toBe("live");
    expect(live).toBeChecked();
    await user.click(demo);
    expect(useAppStore.getState().dataMode).toBe("demo");
  });
});

describe("SegmentedControl", () => {
  it("renders a labelled radiogroup and reports changes", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    function Harness() {
      const [value, setValue] = useState<"a" | "b">("a");
      return (
        <SegmentedControl<"a" | "b">
          name="test-segment"
          ariaLabel="Pick one"
          value={value}
          onChange={(next) => {
            setValue(next);
            onChange(next);
          }}
          options={[
            { value: "a", label: "Alpha" },
            { value: "b", label: "Beta" },
          ]}
        />
      );
    }
    render(<Harness />);
    expect(screen.getByRole("radiogroup", { name: "Pick one" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Alpha/ })).toBeChecked();
    await user.click(screen.getByRole("radio", { name: /Beta/ }));
    expect(onChange).toHaveBeenCalledWith("b");
    expect(screen.getByRole("radio", { name: /Beta/ })).toBeChecked();
  });
});

describe("Switch", () => {
  it("exposes switch semantics with label and description and toggles", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [checked, setChecked] = useState(false);
      return (
        <Switch
          checked={checked}
          onCheckedChange={setChecked}
          label="Reduce motion"
          description="Turns off interface motion."
        />
      );
    }
    render(<Harness />);
    const control = screen.getByRole("switch", { name: "Reduce motion" });
    expect(control).toHaveAttribute("aria-checked", "false");
    expect(control).toHaveAccessibleDescription("Turns off interface motion.");
    await user.click(control);
    expect(control).toHaveAttribute("aria-checked", "true");
  });

  it("supports an aria-label for icon-only rows", () => {
    render(<Switch checked onCheckedChange={() => undefined} ariaLabel="Show city map" />);
    expect(screen.getByRole("switch", { name: "Show city map" })).toHaveAttribute("aria-checked", "true");
  });
});

describe("state components and panel", () => {
  it("renders empty state content and action", () => {
    render(
      <EmptyState
        title="No saved places"
        description="Add a place to begin."
        action={<button type="button">Add place</button>}
      />,
    );
    expect(screen.getByRole("heading", { name: "No saved places" })).toBeInTheDocument();
    expect(screen.getByText("Add a place to begin.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add place" })).toBeInTheDocument();
  });

  it("renders error state as an alert and calls retry", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<ErrorState title="Could not load" description="Try again shortly." onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Could not load")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("labels a Panel section from its title", () => {
    render(
      <Panel title="Nearby list" description="Places around you">
        <p>Body content</p>
      </Panel>,
    );
    const region = screen.getByRole("region", { name: "Nearby list" });
    expect(region).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Nearby list" })).toBeInTheDocument();
    expect(screen.getByText("Body content")).toBeInTheDocument();
  });
});
