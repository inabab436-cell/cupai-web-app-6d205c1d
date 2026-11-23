import { describe, expect, it, vi } from "vitest";
import { getStoreAccess, isStoreRestricted } from "@/lib/subscription.server";

vi.mock("@tanstack/react-start/server", () => ({ getSession: vi.fn() }));

describe("Renewal releases storefront access", () => {
  it("reads the renewed period afresh instead of retaining an expired restriction", async () => {
    const getUserById = vi.fn().mockResolvedValue({ data: { user: { app_metadata: {
      subscribed: true, subscription_ends_at: "2020-01-01T00:00:00Z",
    } } } });
    const admin = { auth: { admin: { getUserById } } };
    expect(await getStoreAccess(admin, "merchant")).toBe("expired");
    expect(await isStoreRestricted(admin, "merchant")).toBe(true);
    getUserById.mockResolvedValue({ data: { user: { app_metadata: {
      subscribed: true, subscription_ends_at: "2099-01-01T00:00:00Z",
    } } } });
    expect(await getStoreAccess(admin, "merchant")).toBe("open");
    expect(await isStoreRestricted(admin, "merchant")).toBe(false);
  });
});