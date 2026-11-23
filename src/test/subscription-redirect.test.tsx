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
    mount();
    await act(async () => {});
    expect(mocks.fetchStatus).not.toHaveBeenCalled();
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
});