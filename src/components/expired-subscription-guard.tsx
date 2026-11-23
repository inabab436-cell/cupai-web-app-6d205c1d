import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getActivationStatus } from "@/lib/activation.functions";

/** Show the expiry reminder once per open app, without trapping merchant navigation. */
const MERCHANT_PATHS = ["/dashboard", "/orders", "/products", "/conversations", "/contacts", "/offers", "/shipping", "/settings", "/welcome"];

export function ExpiredSubscriptionGuard() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const fetchStatus = useServerFn(getActivationStatus);
  const queryClient = useQueryClient();
  const remindedPeriod = useRef<string | null>(null);
  const paymentVisited = useRef(false);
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
        if (!s.expired) {
          remindedPeriod.current = null;
          paymentVisited.current = false;
          return;
        }
        const period = s.endsAt ?? "expired";
        if (paymentVisited.current && remindedPeriod.current === null) {
          remindedPeriod.current = period;
          return;
        }
        if (remindedPeriod.current === period) return;
        remindedPeriod.current = period;
        void navigate({ to: "/subscribe", replace: true });
      })
      .catch(() => {});
    return () => { off = true; };
  }, [guarded, pathname, fetchStatus, navigate, queryClient]);
  useEffect(() => {
    if (paymentPage) paymentVisited.current = true;
    if (paymentPage && paymentStatus.data?.expired && !paymentStatus.isFetching && !paymentStatus.isError) {
      remindedPeriod.current = paymentStatus.data.endsAt ?? "expired";
    }
    if (paymentPage && !paymentStatus.isFetching && !paymentStatus.isError &&
      paymentStatus.data?.subscribed && !paymentStatus.data.expired) {
      remindedPeriod.current = null;
      paymentVisited.current = false;
      void navigate({ to: "/dashboard", replace: true });
    }
  }, [paymentPage, paymentStatus.isFetching, paymentStatus.isError, paymentStatus.data, navigate]);
  return null;
}
