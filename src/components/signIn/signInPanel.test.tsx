import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SignInPanel } from "./signInPanel";
import { trackEvent } from "../../utils/analytics";
import { requestEmailCode, signInWithMicrosoft, verifyEmailCode } from "../../services/customerAuthService";

vi.mock("../../utils/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("../../services/customerAuthService", () => ({
    requestEmailCode: vi.fn(),
    verifyEmailCode: vi.fn(),
    signInWithGoogle: vi.fn(),
    signInWithMicrosoft: vi.fn(),
}));
vi.mock("@azure/msal-browser", () => ({
    PublicClientApplication: vi.fn().mockImplementation(function () {
        return { initialize: vi.fn(), loginPopup: vi.fn().mockResolvedValue({ idToken: "token" }) };
    }),
}));

const session = { token: "t", email: "someone@example.com" } as never;
const track = vi.mocked(trackEvent);

beforeEach(() => {
    track.mockClear();
    vi.mocked(requestEmailCode).mockReset().mockResolvedValue(undefined as never);
    vi.mocked(verifyEmailCode).mockReset().mockResolvedValue(session);
    vi.mocked(signInWithMicrosoft).mockReset().mockResolvedValue(session);
});

describe("the sign-in wall count", () => {
    it("counts the wall once when the panel blocks the preview, with where it was shown", () => {
        render(<SignInPanel onSignedIn={vi.fn()} where="preview" gate />);
        expect(track).toHaveBeenCalledTimes(1);
        expect(track).toHaveBeenCalledWith("signin_wall_shown", { where: "preview" });
    });

    it("does not count a wall on pages where signing in is the point (the sign-in page, order history)", () => {
        render(<SignInPanel onSignedIn={vi.fn()} where="orders" />);
        expect(track).not.toHaveBeenCalled();
    });
});

describe("signing in by email code", () => {
    it("counts started when the code is asked for and done when it is verified, and logs the person in", async () => {
        const onSignedIn = vi.fn();
        render(<SignInPanel onSignedIn={onSignedIn} where="preview" />);
        fireEvent.change(screen.getByPlaceholderText("you@example.com"), { target: { value: "someone@example.com" } });
        fireEvent.click(screen.getByRole("button", { name: "Email me a code" }));
        await screen.findByPlaceholderText("123456");
        expect(track).toHaveBeenCalledWith("signin_started", { where: "preview", method: "email" });
        expect(track).not.toHaveBeenCalledWith("signin_done", expect.anything());

        fireEvent.change(screen.getByPlaceholderText("123456"), { target: { value: "123456" } });
        fireEvent.click(screen.getByRole("button", { name: "Verify code" }));
        await waitFor(() => expect(onSignedIn).toHaveBeenCalledWith(session));
        expect(track).toHaveBeenCalledWith("signin_done", { where: "preview", method: "email" });
    });

    it("does not count a sign-in when the code is wrong", async () => {
        vi.mocked(verifyEmailCode).mockRejectedValue("That code is invalid or has expired.");
        const onSignedIn = vi.fn();
        render(<SignInPanel onSignedIn={onSignedIn} where="preview" />);
        fireEvent.change(screen.getByPlaceholderText("you@example.com"), { target: { value: "someone@example.com" } });
        fireEvent.click(screen.getByRole("button", { name: "Email me a code" }));
        fireEvent.change(await screen.findByPlaceholderText("123456"), { target: { value: "000000" } });
        fireEvent.click(screen.getByRole("button", { name: "Verify code" }));
        await screen.findByText("That code is invalid or has expired.");
        expect(onSignedIn).not.toHaveBeenCalled();
        expect(track).not.toHaveBeenCalledWith("signin_done", expect.anything());
    });

    it("never sends the email address or the code to the counter", async () => {
        render(<SignInPanel onSignedIn={vi.fn()} where="preview" gate />);
        fireEvent.change(screen.getByPlaceholderText("you@example.com"), { target: { value: "someone@example.com" } });
        fireEvent.click(screen.getByRole("button", { name: "Email me a code" }));
        fireEvent.change(await screen.findByPlaceholderText("123456"), { target: { value: "123456" } });
        fireEvent.click(screen.getByRole("button", { name: "Verify code" }));
        await waitFor(() => expect(track).toHaveBeenCalledWith("signin_done", expect.anything()));
        const sent = JSON.stringify(track.mock.calls);
        expect(sent).not.toContain("example.com");
        expect(sent).not.toContain("123456");
    });
});

describe("signing in with Microsoft", () => {
    it("counts started and done with the method", async () => {
        const onSignedIn = vi.fn();
        render(<SignInPanel onSignedIn={onSignedIn} where="saved" />);
        fireEvent.click(screen.getByRole("button", { name: "Continue with Microsoft" }));
        await waitFor(() => expect(onSignedIn).toHaveBeenCalledWith(session));
        expect(track).toHaveBeenCalledWith("signin_started", { where: "saved", method: "microsoft" });
        expect(track).toHaveBeenCalledWith("signin_done", { where: "saved", method: "microsoft" });
    });
});
