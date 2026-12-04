import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ZoomableImage } from "./zoomableImage";

describe("the zoomable picture", () => {
    it("can offer several sizes, so a phone does not download the big one", () => {
        render(<ZoomableImage src="/big.png" srcSet="/small.webp 1000w, /big.png 2067w" sizes="(hover: hover) 2067px, 100vw" alt="Example" />);
        const img = screen.getByRole("img", { name: "Example" });
        expect(img.getAttribute("srcset")).toBe("/small.webp 1000w, /big.png 2067w");
        expect(img.getAttribute("sizes")).toBe("(hover: hover) 2067px, 100vw");
        expect(img.getAttribute("src")).toBe("/big.png");
    });

    it("is unchanged when given only a single picture", () => {
        render(<ZoomableImage src="/only.png" alt="Only" />);
        const img = screen.getByRole("img", { name: "Only" });
        expect(img.getAttribute("src")).toBe("/only.png");
        expect(img.hasAttribute("srcset")).toBe(false);
        expect(img.hasAttribute("sizes")).toBe(false);
    });
});
