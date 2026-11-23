import { describe, expect, it } from "vitest";
import { renewedEndDate } from "@/lib/subscription-renewal";

const now = new Date("2026-11-23T00:00:00Z");
describe("renewedEndDate", () => {
  it("extends an active subscription by one month from its end date", () => {
    expect(renewedEndDate("2026-12-10T00:00:00Z", now).toISOString()).toBe("2027-01-10T00:00:00.000Z");
  });
  it("starts a month from now when expired", () => {
    expect(renewedEndDate("2026-10-01T00:00:00Z", now).toISOString()).toBe("2026-12-23T00:00:00.000Z");
  });
  it("starts a month from now when there is no end date", () => {
    expect(renewedEndDate(null, now).toISOString()).toBe("2026-12-23T00:00:00.000Z");
  });
});
