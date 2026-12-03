import { MemoryRouter } from "react-router-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Login from "./login";

// The staff sign-in takes the username or the account's email, so the field says so and does not insist on an email address.
const login = vi.hoisted(() => vi.fn());
vi.mock("../../context/authContext", () => ({ useAuth: () => ({ login, error: "" }) }));

const open = () =>
    render(
        <MemoryRouter>
            <Login />
        </MemoryRouter>,
    );

beforeEach(() => {
    vi.clearAllMocks();
    login.mockResolvedValue(false);
});

describe("admin sign-in form", () => {
    it("labels the first field as a username or an email", () => {
        open();
        expect(screen.getByLabelText(/username or email/i)).toBeTruthy();
    });

    it("lets an email address be typed and sends it as the username", async () => {
        open();
        const field = screen.getByLabelText(/username or email/i) as HTMLInputElement;
        expect(field.type).toBe("text");                      // an email input would refuse a plain username in the browser
        fireEvent.change(field, { target: { value: "owner@example.com" } });
        fireEvent.change(screen.getByLabelText(/password/i), { target: { value: "secret" } });
        fireEvent.click(screen.getByRole("button", { name: /log ?in|sign ?in|submit/i }));
        await waitFor(() => expect(login).toHaveBeenCalledTimes(1));
        expect(login.mock.calls[0][0]).toMatchObject({ username: "owner@example.com", password: "secret" });
    });
});
