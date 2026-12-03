import { MemoryRouter } from "react-router-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BillingPage from "./billingPage/billingPage";
import Download from "./download/download";
import { rememberPartnerCode } from "../../utils/partnerCode";
import applyDiscountService from "../../services/ApplyDiscountService";

// A photographer's link keeps a code (utils/partnerCode.ts); the print and download checkouts apply it for the customer.

vi.mock("../../layout/navBars/navBar", () => ({ default: () => <nav /> }));
vi.mock("../../layout/footer/footer", () => ({ default: () => <footer /> }));
vi.mock("../../utils/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("../../utils/stripe", () => ({ getStripe: vi.fn(async () => null) }));
vi.mock("@stripe/react-stripe-js", () => ({ Elements: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("../../components/checkoutForm/checkoutForm", () => ({ default: () => <p>card form</p> }));
vi.mock("../../services/ApplyDiscountService", () => ({ default: vi.fn() }));
vi.mock("../../services/PaymentService", () => ({ default: { calculateTax: vi.fn(async () => ({ tax: 100 })) } }));
vi.mock("../../context/constantsContext", () => ({ useConstants: () => ({ constants: { AMOUNT_DOWNLOAD: 999 }, loaded: true }) }));
const order = vi.hoisted(() => ({ value: { temporaryImageId: "img-1", baseCost: 4599, shippingCost: 500, tax: 200, quantity: 1 } as Record<string, unknown> }));
vi.mock("../../context/orderContext", () => ({ useOrderContext: () => order.value }));

const apply = vi.mocked(applyDiscountService);

const shipping = { firstname: "Sam", lastname: "Lee", email: "sam@example.com", address1: "1 Main St", address2: "", city: "Austin", state: "TX", zipCode: "78701" };

const openBilling = () =>
    render(
        <MemoryRouter initialEntries={[{ pathname: "/billing-page", state: { formData: shipping } }]}>
            <BillingPage />
        </MemoryRouter>,
    );

const openDownload = () => {
    window.sessionStorage.setItem("orderSessionData", JSON.stringify({ firstname: "Sam", lastname: "Lee", email: "sam@example.com", zipCode: "78701" }));
    render(
        <MemoryRouter>
            <Download />
        </MemoryRouter>,
    );
};

const codeBox = () => screen.getByPlaceholderText("Discount Code") as HTMLInputElement;

beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    window.sessionStorage.clear();
    apply.mockResolvedValue(0.1);
});

describe("the print checkout", () => {
    it("applies the photographer's code for the customer: the discount shows, the code is in the box, and nothing was typed", async () => {
        rememberPartnerCode("JanePhoto");
        openBilling();
        expect(await screen.findByText("Your photographer's discount was applied.")).toBeTruthy();
        expect(apply).toHaveBeenCalledTimes(1);
        expect(apply).toHaveBeenCalledWith("JanePhoto", "img-1", "order");
        expect(codeBox().value).toBe("JanePhoto");
        expect(screen.getByText(/Discount \(10%\)/)).toBeTruthy();
    });

    it("shows the code and says why when the server will not take it, and does not use an alert", async () => {
        rememberPartnerCode("Expired");
        apply.mockRejectedValue(new Error("Invalid discount code"));
        const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
        openBilling();
        expect(await screen.findByText(/could not be applied/)).toBeTruthy();
        expect(screen.getByText(/\(Expired\)/)).toBeTruthy();
        expect(codeBox().value).toBe("Expired");
        expect(alertSpy).not.toHaveBeenCalled();
        expect(screen.queryByText(/Discount \(/)).toBeNull();
    });

    it("leaves the checkout exactly as before for a customer who did not come from a link", async () => {
        openBilling();
        await screen.findByPlaceholderText("Discount Code");
        expect(apply).not.toHaveBeenCalled();
        expect(codeBox().value).toBe("");
        expect(screen.queryByText(/photographer's/)).toBeNull();
    });

    it("still lets the customer type a code of their own", async () => {
        openBilling();
        fireEvent.change(await screen.findByPlaceholderText("Discount Code"), { target: { value: "OTHER10" } });
        fireEvent.click(screen.getByRole("button", { name: "Apply Discount" }));
        await waitFor(() => expect(apply).toHaveBeenCalledWith("OTHER10", "img-1", "order"));
    });
});

describe("the download checkout", () => {
    it("applies the photographer's code as a download discount and shows it once the total is shown", async () => {
        rememberPartnerCode("JanePhoto");
        openDownload();
        await waitFor(() => expect(apply).toHaveBeenCalledWith("JanePhoto", "img-1", "download"));
        fireEvent.click(await screen.findByRole("button", { name: "Go To Billing" }));
        expect(await screen.findByText("Your photographer's discount was applied.")).toBeTruthy();
        expect(codeBox().value).toBe("JanePhoto");
        expect(screen.getByText(/Discount \(10%\)/)).toBeTruthy();
    });

    it("makes no request when the customer did not come from a link", async () => {
        openDownload();
        fireEvent.click(await screen.findByRole("button", { name: "Go To Billing" }));
        await screen.findByPlaceholderText("Discount Code");
        expect(apply).not.toHaveBeenCalled();
    });
});
