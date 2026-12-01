import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EXAMPLES, ExampleStrip } from "./exampleStrip";

describe("the example strip", () => {
  it("has ten examples, each with its own picture and description", () => {
    expect(EXAMPLES).toHaveLength(10);
    expect(new Set(EXAMPLES.map((e) => e.src)).size).toBe(10);
    expect(new Set(EXAMPLES.map((e) => e.alt)).size).toBe(10);
    for (const e of EXAMPLES) expect(e.alt.length).toBeGreaterThan(10);
  });

  it("describes each picture once: the repeat that makes the loop is hidden from screen readers", () => {
    render(<ExampleStrip />);
    expect(screen.getAllByRole("img")).toHaveLength(EXAMPLES.length);
    expect(screen.getByRole("img", { name: /Merry Christmas/ })).toBeTruthy();
    expect(document.querySelectorAll("img")).toHaveLength(EXAMPLES.length * 2);
    expect(document.querySelectorAll('ul[aria-hidden="true"]')).toHaveLength(1);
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
