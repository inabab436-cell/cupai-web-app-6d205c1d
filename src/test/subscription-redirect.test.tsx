import { act, cleanup, render, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExpiredSubscriptionGuard } from "@/components/expired-subscription-guard";

const mocks = vi.hoisted(() => ({ pathname: "/subscribe", navigate: vi.fn(), fetchStatus: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({
  useLocation: () => ({ pathname: mocks.pathname }),
  useNavigate: () => mocks.navigate,
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => mocks.fetchStatus }));
vi.mock("@/lib/activation.functions", () => ({ getActivationStatus: vi.fn() }));

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><ExpiredSubscriptionGuard /></QueryClientProvider>);
  return client;
}

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("Subscription redirect recovery", () => {
  it.each(["/dashboard", "/orders", "/conversations", "/products", "/settings/payment-methods", "/contacts", "/offers", "/shipping", "/welcome"])(
    "lets an expired merchant leave renewal for %s after seeing it",
    async (destination) => {
      mocks.pathname = "/subscribe";
      mocks.fetchStatus.mockResolvedValue({ subscribed: true, expired: true });
      const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      const view = render(<QueryClientProvider client={client}><ExpiredSubscriptionGuard /></QueryClientProvider>);
      await waitFor(() => expect(client.getQueryData(["activation-status"])).toEqual({ subscribed: true, expired: true }));
      mocks.fetchStatus.mockClear();
      mocks.pathname = destination;
      view.rerender(<QueryClientProvider client={client}><ExpiredSubscriptionGuard /></QueryClientProvider>);
      await waitFor(() => expect(mocks.fetchStatus).toHaveBeenCalled());
      await act(async () => {});
      expect(mocks.navigate).not.toHaveBeenCalled();
    },
  );
  it("allows leaving payment before its status request finishes", async () => {
    mocks.pathname = "/subscribe";
    mocks.fetchStatus.mockImplementationOnce(() => new Promise(() => {}));
    mocks.fetchStatus.mockResolvedValue({ subscribed: true, expired: true, endsAt: "2026-11-01" });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const view = render(<QueryClientProvider client={client}><ExpiredSubscriptionGuard /></QueryClientProvider>);
    await waitFor(() => expect(mocks.fetchStatus).toHaveBeenCalledTimes(1));
    mocks.pathname = "/orders";
    view.rerender(<QueryClientProvider client={client}><ExpiredSubscriptionGuard /></QueryClientProvider>);
    await waitFor(() => expect(mocks.fetchStatus).toHaveBeenCalledTimes(2));
    await act(async () => {});
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
  it("leaves an open renewal page after the admin renews the subscription", async () => {
    mocks.pathname = "/subscribe";
    mocks.fetchStatus.mockResolvedValue({ subscribed: true, expired: true });
    const client = mount();
    await waitFor(() => expect(client.getQueryData(["activation-status"])).toEqual({ subscribed: true, expired: true }));
    expect(mocks.navigate).not.toHaveBeenCalled();
    mocks.fetchStatus.mockResolvedValue({ subscribed: true, expired: false });
    await act(async () => { await client.refetchQueries({ queryKey: ["activation-status"] }); });
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({ to: "/dashboard", replace: true }));
  });

  it("does not redirect an active merchant back to payment", async () => {
    mocks.pathname = "/dashboard";
    mocks.fetchStatus.mockResolvedValue({ subscribed: true, expired: false });
    const client = mount();
    await waitFor(() => expect(client.getQueryData(["activation-status"])).toEqual({ subscribed: true, expired: false }));
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it("still sends an expired subscription to payment without trapping browser history", async () => {
    mocks.pathname = "/products";
    mocks.fetchStatus.mockResolvedValue({ subscribed: true, expired: true });
    mount();
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({ to: "/subscribe", replace: true }));
  });

  it("keeps account access available even with an expired subscription", async () => {
    mocks.pathname = "/account";
    mocks.fetchStatus.mockResolvedValue({ subscribed: true, expired: true });
    mount();
    await waitFor(() => expect(mocks.fetchStatus).toHaveBeenCalled());
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it("does not navigate based on another account's stale cached subscription", async () => {
    mocks.pathname = "/subscribe";
    let resolveStatus: ((status: { subscribed: boolean; expired: boolean }) => void) | undefined;
    mocks.fetchStatus.mockImplementation(() => new Promise((resolve) => { resolveStatus = resolve; }));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(["activation-status"], { subscribed: true, expired: false });
    render(<QueryClientProvider client={client}><ExpiredSubscriptionGuard /></QueryClientProvider>);
    await waitFor(() => expect(mocks.fetchStatus).toHaveBeenCalled());
    expect(mocks.navigate).not.toHaveBeenCalled();
    await act(async () => { resolveStatus?.({ subscribed: true, expired: true }); });
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
});