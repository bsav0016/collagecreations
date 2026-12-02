import { fireEvent, render as plainRender, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EXAMPLES, ExampleStrip } from "./exampleStrip";
import { EXAMPLE_PRESETS } from "../../pages/Customer/collageCreationPage/presets";

const startMock = vi.hoisted(() => vi.fn());
vi.mock("../../pages/Customer/collageCreationPage/presets", async (original) => ({ ...(await original<typeof import("../../pages/Customer/collageCreationPage/presets")>()), useStartFromPreset: () => startMock }));

beforeEach(() => startMock.mockClear());

const render = (ui: React.ReactElement) => plainRender(<MemoryRouter>{ui}</MemoryRouter>);

describe("the example strip", () => {
  it("has thirteen examples, each with its own picture and description", () => {
    expect(EXAMPLES).toHaveLength(13);
    expect(new Set(EXAMPLES.map((e) => e.src)).size).toBe(13);
    expect(new Set(EXAMPLES.map((e) => e.alt)).size).toBe(13);
    expect(new Set(EXAMPLES.map((e) => e.key)).size).toBe(13);
    for (const e of EXAMPLES) expect(e.alt.length).toBeGreaterThan(10);
  });

  it("describes each picture once: the repeat that makes the loop is hidden from screen readers", () => {
    render(<ExampleStrip />);
    expect(screen.getAllByRole("img")).toHaveLength(EXAMPLES.length);
    expect(screen.getByRole("img", { name: /Merry Christmas/ })).toBeTruthy();
    expect(document.querySelectorAll("img")).toHaveLength(EXAMPLES.length * 2);
    expect(document.querySelectorAll('ul[aria-hidden="true"]')).toHaveLength(1);
  });

  it("starts a collage like the one tapped: its word or heart goes to the builder", () => {
    render(<ExampleStrip />);
    fireEvent.click(screen.getByRole("button", { name: /Make a collage like this: Be Mine/ }));
    expect(startMock).toHaveBeenCalledWith(EXAMPLE_PRESETS["be-mine"]);
    fireEvent.click(screen.getByRole("button", { name: /Make a collage like this: A heart made of hundreds/ }));
    expect(startMock).toHaveBeenLastCalledWith(EXAMPLE_PRESETS["heart-red"]);
    expect(startMock).toHaveBeenCalledTimes(2);
  });

  it("includes the pet examples, and tapping the paw print starts a paw collage", () => {
    render(<ExampleStrip />);
    for (const key of ["buddy", "whiskers", "paw"]) expect(EXAMPLES.map((e) => e.key)).toContain(key);
    fireEvent.click(screen.getByRole("button", { name: /Make a collage like this: A paw print/ }));
    expect(startMock).toHaveBeenCalledWith(EXAMPLE_PRESETS.paw);
  });

  it("gives every example a preset, and keeps the repeated row out of the tab order", () => {
    render(<ExampleStrip />);
    for (const example of EXAMPLES) expect(EXAMPLE_PRESETS[example.key], example.key).toBeTruthy();
    const buttons = Array.from(document.querySelectorAll("button"));
    expect(buttons).toHaveLength(EXAMPLES.length * 2);
    expect(buttons.filter((b) => b.tabIndex === -1)).toHaveLength(EXAMPLES.length);
  });

  it("links to the larger examples page", () => {
    render(<ExampleStrip />);
    expect(screen.getByRole("link", { name: "See them larger" }).getAttribute("href")).toBe("/examples");
  });

  it("loads the pictures lazily, so they do not slow the first view of the page", () => {
    render(<ExampleStrip />);
    for (const img of Array.from(document.querySelectorAll("img"))) expect(img.getAttribute("loading")).toBe("lazy");
  });

  it("stops moving for people who ask for less motion, and when the pointer or focus is on it", () => {
    render(<ExampleStrip />);
    const css = document.querySelector("style")!.textContent!;
    expect(css).toMatch(/prefers-reduced-motion: reduce[\s\S]*animation: none/);
    expect(css).toMatch(/:hover[^{]*\{[^}]*paused/);
    expect(css).toMatch(/:focus-within[^{]*\{[^}]*paused/);
  });
});
