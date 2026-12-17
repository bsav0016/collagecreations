import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { toastRef } from "../../../context/toastContext/toastContext";
import { StartCollectionPage } from "./startCollectionPage";
import { ManageCollectionPage } from "./manageCollectionPage";
import * as service from "../../../services/collectionService";
import { LIFETIME, longDate } from "./collectMeta";

vi.mock("../../../layout/navBars/navBar", () => ({ default: () => <nav /> }));
vi.mock("qrcode", () => ({ default: { toDataURL: vi.fn(async () => "data:image/png;base64,QR") } }));
vi.mock("../../../utils/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("../../../context/databaseContext", () => ({ useLocalDatabase: () => ({ setVariable: vi.fn(), loadVariable: vi.fn() }) }));
vi.mock("../../../context/constantsContext", () => ({ useConstants: () => ({ constants: { PPI: 300 }, loaded: true }) }));
vi.mock("../../../services/collectionService", async (original) => {
    const real = await original<typeof import("../../../services/collectionService")>();
    return {
        ...real,
        savedCollections: () => [],
        createCollection: vi.fn(), getManagedCollection: vi.fn(), emailCollectionLink: vi.fn(), recoverCollections: vi.fn(),
    };
});

const api = vi.mocked(service);

const open = (path: string) =>
    render(
        <HelmetProvider>
            <MemoryRouter initialEntries={[path]}>
                <Routes>
                    <Route path="/collect" element={<StartCollectionPage />} />
                    <Route path="/collect/manage/:token" element={<ManageCollectionPage />} />
                </Routes>
            </MemoryRouter>
        </HelmetProvider>,
    );

const photo = (id: number) => ({ id, contributor_name: "", added_at: "2026-12-02T10:00:00Z" });
const managed = (over = {}) => ({
    title: "Sam and Alex", template: "guests", organizer_name: "", message: "", goal: 50, photo_count: 2, is_open: true, closes_on: null,
    join_token: "JOIN", is_closed: false, has_email: false, expires_at: "2027-01-05T12:00:00Z", max_photos: 600, keep_days: 30, longest_days: 60, reminder_days: 7, photos: [photo(1), photo(2)], ...over,
});
const managePage = async (over = {}) => {
    api.getManagedCollection.mockResolvedValue(managed(over) as never);
    open("/collect/manage/MANAGE");
    await screen.findByRole("heading", { name: "Sam and Alex" });
};

beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    toastRef.current = vi.fn() as never;
});

describe("giving an email so the private link is never lost", () => {
    it("sends the address with the new collection", async () => {
        api.createCollection.mockResolvedValue({ ...managed({ photos: [] }), manage_token: "MANAGE", email_sent: true } as never);
        api.getManagedCollection.mockResolvedValue(managed({ has_email: true }) as never);
        open("/collect?kind=guests");
        fireEvent.change(screen.getByLabelText(/Name of the collection/), { target: { value: "Sam and Alex" } });
        fireEvent.change(screen.getByLabelText(/Your email/), { target: { value: "  sam@example.com " } });
        fireEvent.click(screen.getByRole("button", { name: "Start the collection" }));
        await waitFor(() => expect(api.createCollection).toHaveBeenCalled());
        expect(api.createCollection.mock.calls[0][0].email).toBe("sam@example.com");
    });

    it("leaves the address out when nothing was typed", async () => {
        api.createCollection.mockResolvedValue({ ...managed({ photos: [] }), manage_token: "MANAGE", email_sent: false } as never);
        api.getManagedCollection.mockResolvedValue(managed() as never);
        open("/collect?kind=guests");
        fireEvent.change(screen.getByLabelText(/Name of the collection/), { target: { value: "No email" } });
        fireEvent.click(screen.getByRole("button", { name: "Start the collection" }));
        await waitFor(() => expect(api.createCollection).toHaveBeenCalled());
        expect(api.createCollection.mock.calls[0][0].email).toBeUndefined();
    });

    it("tells the organizer the address is only used for their link", () => {
        open("/collect?kind=guests");
        expect(screen.getByText(/use your address for nothing else/)).toBeTruthy();
    });

    it("offers a box on the organizer page when no address is kept, and sends the link there", async () => {
        api.emailCollectionLink.mockResolvedValue({ message: "Sent. Check your inbox." } as never);
        await managePage();
        api.getManagedCollection.mockResolvedValue(managed({ has_email: true }) as never);
        fireEvent.change(screen.getByLabelText("Your email"), { target: { value: " sam@example.com " } });
        fireEvent.click(screen.getByRole("button", { name: "Email me this link" }));
        await waitFor(() => expect(api.emailCollectionLink).toHaveBeenCalledWith("MANAGE", "sam@example.com"));
        expect(await screen.findByText(/We emailed your private link to you/)).toBeTruthy();
        expect(screen.queryByLabelText("Your email")).toBeNull();
    });

    it("shows only a note, with no box, when the link was already emailed", async () => {
        await managePage({ has_email: true });
        expect(screen.getByText(/We emailed your private link to you/)).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Email me this link" })).toBeNull();
    });

    it("shows what went wrong, such as asking again too soon, and keeps the box", async () => {
        api.emailCollectionLink.mockRejectedValue(new service.CollectionError(429, "An email was just sent. Please wait a couple of minutes before asking for another."));
        await managePage();
        fireEvent.change(screen.getByLabelText("Your email"), { target: { value: "sam@example.com" } });
        fireEvent.click(screen.getByRole("button", { name: "Email me this link" }));
        expect((await screen.findByRole("alert")).textContent).toMatch(/wait a couple of minutes/);
        expect(screen.getByRole("button", { name: "Email me this link" })).toBeTruthy();
    });

    it("will not send with the box empty", async () => {
        await managePage();
        expect((screen.getByRole("button", { name: "Email me this link" }) as HTMLButtonElement).disabled).toBe(true);
    });
});

describe("how long a collection lives", () => {
    it("is said on the start page in the same words the emails use", () => {
        open("/collect");
        expect(screen.getByText(new RegExp(LIFETIME.slice(0, 60)))).toBeTruthy();
    });

    it("is said on the organizer's page with the exact end date, and a warning promise only when an address is kept", async () => {
        await managePage();
        expect(screen.getByText(/never more than 60 days after it was started/)).toBeTruthy();
        expect(screen.getByText(longDate("2027-01-05T12:00:00Z"))).toBeTruthy();
        expect(screen.getByText(/Give your email and we will warn you 7 days before/)).toBeTruthy();
        document.body.innerHTML = "";
        await managePage({ has_email: true });
        expect(screen.getByText(/We will email you 7 days before/)).toBeTruthy();
    });
});

describe("a lost private link", () => {
    it("emails the address and shows the server's answer, which is the same for any address", async () => {
        api.recoverCollections.mockResolvedValue({ message: "If that address is on a collection, an email with your private link is on its way." } as never);
        open("/collect");
        fireEvent.change(screen.getByLabelText("Email you gave"), { target: { value: " sam@example.com " } });
        fireEvent.click(screen.getByRole("button", { name: "Email me my links" }));
        await waitFor(() => expect(api.recoverCollections).toHaveBeenCalledWith("sam@example.com"));
        expect((await screen.findByRole("status")).textContent).toMatch(/is on its way/);
    });

    it("will not send without an address, and says when it is asked too often", async () => {
        api.recoverCollections.mockRejectedValue(new service.CollectionError(429, "That is too many requests for now. Please wait a few minutes and try again."));
        open("/collect");
        expect((screen.getByRole("button", { name: "Email me my links" }) as HTMLButtonElement).disabled).toBe(true);
        fireEvent.change(screen.getByLabelText("Email you gave"), { target: { value: "sam@example.com" } });
        fireEvent.click(screen.getByRole("button", { name: "Email me my links" }));
        expect((await screen.findByRole("status")).textContent).toMatch(/too many requests/);
    });
});
