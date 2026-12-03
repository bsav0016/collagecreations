import { StrictMode } from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePartnerDiscount } from "./partnerDiscount";
import { rememberPartnerCode } from "../utils/partnerCode";
import { trackEvent } from "../utils/analytics";

vi.mock("../utils/analytics", () => ({ trackEvent: vi.fn() }));

beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
});

const setup = (props: Partial<Parameters<typeof usePartnerDiscount>[0]> = {}) => {
    const apply = vi.fn().mockResolvedValue(0.1);
    const onApplied = vi.fn();
    const onFailed = vi.fn();
    const options = { orderType: "order" as const, temporaryImageId: "img-1", onApplied, onFailed, apply, ...props };
    const view = renderHook((p: typeof options) => usePartnerDiscount(p), { initialProps: options });
    return { apply, onApplied, onFailed, view, options };
};

describe("applying the code from a photographer's link at checkout", () => {
    it("applies the saved code to the collage being paid for, once, and reports the discount", async () => {
        rememberPartnerCode("JanePhoto");
        const { apply, onApplied, view } = setup();
        await waitFor(() => expect(onApplied).toHaveBeenCalledWith(0.1, "JanePhoto"));
        expect(apply).toHaveBeenCalledTimes(1);
        expect(apply).toHaveBeenCalledWith("JanePhoto", "img-1", "order");
        expect(view.result.current).toEqual({ status: "applied", code: "JanePhoto" });
        expect(trackEvent).toHaveBeenCalledWith("partner_discount_applied", { code: "JanePhoto" });
    });

    it("does nothing when there is no saved code", async () => {
        const { apply, onApplied, view } = setup();
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(apply).not.toHaveBeenCalled();
        expect(onApplied).not.toHaveBeenCalled();
        expect(view.result.current.status).toBe("none");
    });

    it("waits for a collage: nothing is tried until there is an id", async () => {
        rememberPartnerCode("JanePhoto");
        const { apply, view, options } = setup({ temporaryImageId: null });
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(apply).not.toHaveBeenCalled();
        view.rerender({ ...options, temporaryImageId: "img-9" });
        await waitFor(() => expect(apply).toHaveBeenCalledWith("JanePhoto", "img-9", "order"));
    });

    it("treats an empty or missing id as no collage yet, whichever way the order context says it", async () => {
        rememberPartnerCode("JanePhoto");
        for (const none of [undefined, "", null]) {
            const { apply } = setup({ temporaryImageId: none });
            await new Promise((resolve) => setTimeout(resolve, 10));
            expect(apply, String(none)).not.toHaveBeenCalled();
        }
    });

    it("uses the order type of the page it is on, so a download gets the download discount", async () => {
        rememberPartnerCode("JanePhoto");
        const { apply } = setup({ orderType: "download" });
        await waitFor(() => expect(apply).toHaveBeenCalledWith("JanePhoto", "img-1", "download"));
    });

    it("tells the page when the server refuses the code, so the customer can see it and change it", async () => {
        rememberPartnerCode("Expired");
        const apply = vi.fn().mockRejectedValue(new Error("Invalid discount code"));
        const { onApplied, onFailed, view } = setup({ apply });
        await waitFor(() => expect(onFailed).toHaveBeenCalledWith("Expired"));
        expect(onApplied).not.toHaveBeenCalled();
        expect(view.result.current).toEqual({ status: "failed", code: "Expired" });
        expect(trackEvent).toHaveBeenCalledWith("partner_discount_failed", { code: "Expired" });
    });

    it("tries a collage only once, however often the page redraws", async () => {
        rememberPartnerCode("JanePhoto");
        const { apply, view, options } = setup();
        await waitFor(() => expect(apply).toHaveBeenCalledTimes(1));
        view.rerender({ ...options });
        view.rerender({ ...options, onApplied: vi.fn() });
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(apply).toHaveBeenCalledTimes(1);
    });

    it("tries a different collage afresh", async () => {
        rememberPartnerCode("JanePhoto");
        const { apply, view, options } = setup();
        await waitFor(() => expect(apply).toHaveBeenCalledTimes(1));
        view.rerender({ ...options, temporaryImageId: "img-2" });
        await waitFor(() => expect(apply).toHaveBeenCalledTimes(2));
    });

    it("still reports the discount when React runs the page's effects twice in development", async () => {
        rememberPartnerCode("JanePhoto");
        const apply = vi.fn().mockResolvedValue(0.1);
        const onApplied = vi.fn();
        renderHook(() => usePartnerDiscount({ orderType: "order", temporaryImageId: "img-1", onApplied, apply }), { wrapper: StrictMode });
        await waitFor(() => expect(onApplied).toHaveBeenCalledWith(0.1, "JanePhoto"));
        expect(apply).toHaveBeenCalledTimes(1);
    });
});
