import { useEffect } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { getActivationStatus } from "@/lib/activation.functions";

/** Merchant pages that send an expired subscriber back to the payment page. */
const MERCHANT_PATHS = ["/dashboard", "/orders", "/products", "/conversations", "/contacts", "/offers", "/shipping", "/settings", "/welcome"];

export function ExpiredSubscriptionGuard() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const fetchStatus = useServerFn(getActivationStatus);
  const guarded = MERCHANT_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/") || pathname.startsWith(p + "."));
  useEffect(() => {
    if (!guarded) return;
    let off = false;
    fetchStatus()
      .then((s) => {
        if (!off && s.expired) navigate({ to: "/subscribe" });
      })
      .catch(() => {});
    return () => { off = true; };
  }, [guarded, pathname, fetchStatus, navigate]);
  return null;
}
