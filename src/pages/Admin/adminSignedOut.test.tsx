import { MemoryRouter, Route, Routes } from "react-router-dom";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminOrders from "./adminOrders";
import AdminTickets from "./adminTickets";
import OrderService from "../../services/OrderService";
import TicketService from "../../services/TicketService";
import { toastRef } from "../../context/toastContext/toastContext";

// Visiting a staff list without being signed in must go to the login page quietly: no request to the server and no
// "Network request error" message (it used to ask the server anyway, get refused and show that message).
const auth = vi.hoisted(() => ({ userToken: null as string | null }));
vi.mock("../../context/authContext", () => ({ useAuth: () => ({ userToken: auth.userToken, isSuperuser: false }) }));
vi.mock("../../layout/navBars/adminNavBar", () => ({ default: () => <nav /> }));
vi.mock("../../services/OrderService", () => ({ default: { getOrders: vi.fn() } }));
vi.mock("../../services/TicketService", () => ({ default: { getTickets: vi.fn() } }));

const toast = vi.fn();
const open = (page: React.ReactElement) =>
    render(
        <MemoryRouter initialEntries={["/admin/list"]}>
            <Routes>
                <Route path="/admin/list" element={page} />
                <Route path="/admin/login" element={<h1>Admin Login</h1>} />
            </Routes>
        </MemoryRouter>,
    );

beforeEach(() => {
    vi.clearAllMocks();
    auth.userToken = null;
    (toastRef as { current: unknown }).current = toast;
});

describe.each([
    ["orders", () => <AdminOrders />, () => vi.mocked(OrderService.getOrders)],
    ["tickets", () => <AdminTickets customOrder={false} />, () => vi.mocked(TicketService.getTickets)],
])("the %s page", (_name, page, request) => {
    it("sends a signed-out visitor to the login page without asking the server or showing an error", async () => {
        open(page());
        expect(await screen.findByText("Admin Login")).toBeTruthy();
        await waitFor(() => expect(request()).not.toHaveBeenCalled());
        expect(toast).not.toHaveBeenCalled();
    });

    it("still shows the error message when a signed-in request fails", async () => {
        auth.userToken = "tok";
        request().mockRejectedValue("nope");
        open(page());
        await waitFor(() => expect(toast).toHaveBeenCalledWith("Network request error"));
    });
});
