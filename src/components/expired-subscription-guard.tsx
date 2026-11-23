import { useEffect } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getActivationStatus } from "@/lib/activation.functions";

/** Merchant pages that send an expired subscriber back to the payment page. */
const MERCHANT_PATHS = ["/dashboard", "/orders", "/products", "/conversations", "/contacts", "/offers", "/shipping", "/settings", "/welcome"];

export function ExpiredSubscriptionGuard() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const fetchStatus = useServerFn(getActivationStatus);
  const queryClient = useQueryClient();
  const paymentPage = pathname === "/subscribe";
  const statusPage = paymentPage || pathname === "/account" || pathname === "/welcome";
  const paymentStatus = useQuery({
    queryKey: ["activation-status"],
    queryFn: () => fetchStatus(),
    enabled: statusPage,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    refetchInterval: statusPage ? 10_000 : false,
  });
  const guarded = MERCHANT_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/") || pathname.startsWith(p + "."));
  useEffect(() => {
    if (!guarded) return;
    let off = false;
    fetchStatus()
      .then((s) => {
        if (off) return;
        queryClient.setQueryData(["activation-status"], s);
        if (s.expired) void navigate({ to: "/subscribe", replace: true });
      })
      .catch(() => {});
    return () => { off = true; };
  }, [guarded, pathname, fetchStatus, navigate, queryClient]);
  useEffect(() => {
    if (paymentPage && !paymentStatus.isFetching && !paymentStatus.isError &&
      paymentStatus.data?.subscribed && !paymentStatus.data.expired) {
      void navigate({ to: "/dashboard", replace: true });
    }
  }, [paymentPage, paymentStatus.isFetching, paymentStatus.isError, paymentStatus.data, navigate]);
  return null;
}
