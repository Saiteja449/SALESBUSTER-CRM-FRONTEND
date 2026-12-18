import React, { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  Ban,
  ArrowLeft,
  LifeBuoy,
  FileDown,
  Package,
  Hash,
  Calendar,
  CreditCard,
} from "lucide-react";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import {
  getAuthToken,
  readActiveCheckoutOrder,
  clearActiveCheckoutOrder,
  clearCheckoutDrafts,
} from "../cashfreeCheckout.js";

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const resolveRetryPath = (orderData, activeOrder) => {
  if (activeOrder?.returnPath) {
    return activeOrder.returnPath;
  }
  const purpose = String(orderData?.purpose || "").toLowerCase();
  if (purpose === "addon") {
    const addonId =
      orderData?.addonType || orderData?.addonItems?.[0]?.addonId || "";
    return addonId
      ? `/billing/addons?addon=${encodeURIComponent(addonId)}`
      : "/billing/checkout?tab=addons";
  }
  if (purpose === "extra_reps") {
    return "/billing/seats";
  }
  if (purpose === "subscription") {
    return orderData?.planId
      ? `/billing/extend?plan=${encodeURIComponent(orderData.planId)}`
      : "/billing/extend";
  }
  return "/billing/checkout";
};

const formatPurchaseSummary = (orderData, activeOrder) => {
  if (orderData?.notes) return orderData.notes;
  if (activeOrder?.title) return activeOrder.title;

  const purpose = String(orderData?.purpose || "").toLowerCase();
  if (purpose === "extra_reps") {
    const reps = Number(orderData?.additionalReps || 1);
    return `${reps} Additional Sales Rep Seat${reps > 1 ? "s" : ""}`;
  }
  if (purpose === "addon") {
    if (Array.isArray(orderData?.addonItems) && orderData.addonItems.length > 0) {
      return orderData.addonItems.map((item) => item.title || item.addonId).join(", ");
    }
    if (orderData?.addonType) {
      return orderData.addonType.replace(/_/g, " ").toUpperCase();
    }
    return "Feature Add-on";
  }
  if (purpose === "subscription") {
    const planLabel = orderData?.planId
      ? `${String(orderData.planId).toUpperCase()} Plan`
      : "Subscription Plan";
    const extraReps = Number(orderData?.additionalReps || 0);
    return extraReps > 0
      ? `${planLabel} + ${extraReps} Extra Seat${extraReps > 1 ? "s" : ""}`
      : planLabel;
  }
  return "Subscription / Add-on";
};

export default function PaymentStatus() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, fetchOrganization } = useAuth();

  const urlOrderId = searchParams.get("order_id");
  const savedOrderContext = readActiveCheckoutOrder();
  const orderId = urlOrderId || savedOrderContext?.orderId || "";
  const matchingActiveOrder =
    savedOrderContext && savedOrderContext.orderId === orderId
      ? savedOrderContext
      : null;

  const [isChecking, setIsChecking] = useState(Boolean(orderId));
  const [isAutoPolling, setIsAutoPolling] = useState(false);
  const [orderData, setOrderData] = useState(null);
  const [paymentData, setPaymentData] = useState(null);
  // CHECKING | PAID | PENDING | CANCELLED | FAILED | ERROR
  const [status, setStatus] = useState(orderId ? "CHECKING" : "ERROR");
  const [errorMessage, setErrorMessage] = useState(
    orderId ? "" : "No order ID found in the payment return link."
  );

  const pollTimerRef = useRef(null);
  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current);
      }
    };
  }, []);

  const fetchStatus = useCallback(
    async (attempt = 0) => {
      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }

      if (!orderId) {
        setStatus("ERROR");
        setErrorMessage("No order ID found in the payment return link.");
        setIsChecking(false);
        setIsAutoPolling(false);
        return;
      }

      const currentRequestId = ++requestIdRef.current;
      setIsChecking(true);
      setErrorMessage("");

      try {
        const token = getAuthToken() || user?.token;
        const res = await axios.get(API_ENDPOINTS.PAYMENT.ORDER_STATUS(orderId), {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          timeout: 15000,
        });

        if (!isMountedRef.current || currentRequestId !== requestIdRef.current) {
          return;
        }

        if (!res.data?.success) {
          setStatus("ERROR");
          setErrorMessage(
            res.data?.message || "Could not verify payment status right now."
          );
          setIsAutoPolling(false);
          setIsChecking(false);
          return;
        }

        const order = res.data.order;
        const payments = Array.isArray(res.data.payments) ? res.data.payments : [];
        setPaymentData(payments[0] || null);
        const latestPayStatus = String(
          payments[0]?.payment_status || ""
        ).toUpperCase();
        const rawStatus = String(
          res.data.liveStatus || order?.orderStatus || ""
        ).toUpperCase();

        setOrderData(order);

        if (rawStatus === "PAID") {
          clearCheckoutDrafts();
          clearActiveCheckoutOrder();
          setStatus("PAID");
          setIsAutoPolling(false);
          setIsChecking(false);
          if (typeof fetchOrganization === "function") {
            fetchOrganization().catch(() => {});
          }
          return;
        }

        const isExplicitCancel =
          rawStatus === "CANCELLED" ||
          rawStatus === "USER_DROPPED" ||
          (rawStatus === "ACTIVE" &&
            ["USER_DROPPED", "CANCELLED"].includes(latestPayStatus));

        const isReturnedWithoutPayment =
          rawStatus === "ACTIVE" && payments.length === 0;

        if (isExplicitCancel || isReturnedWithoutPayment) {
          setStatus("CANCELLED");
          setIsAutoPolling(false);
          setIsChecking(false);
          return;
        }

        const isPending =
          rawStatus === "PENDING" ||
          (rawStatus === "ACTIVE" &&
            payments.length > 0 &&
            !["FAILED", "VOID", "EXPIRED"].includes(latestPayStatus));

        if (isPending) {
          setStatus("PENDING");
          setIsChecking(false);
          if (attempt < 5) {
            setIsAutoPolling(true);
            pollTimerRef.current = setTimeout(() => {
              if (isMountedRef.current) {
                fetchStatus(attempt + 1);
              }
            }, 3000);
          } else {
            setIsAutoPolling(false);
          }
          return;
        }

        // FAILED, EXPIRED, TERMINATED, VOID, or any non-paid terminal state
        setStatus("FAILED");
        setIsAutoPolling(false);
        setIsChecking(false);
      } catch (err) {
        if (!isMountedRef.current || currentRequestId !== requestIdRef.current) {
          return;
        }
        console.error("[PaymentStatus] Error:", err);
        setStatus("ERROR");
        setErrorMessage(
          err.code === "ECONNABORTED"
            ? "Status check timed out. Please try checking again."
            : err.response?.data?.message ||
              err.message ||
              "Could not connect to the payment server to verify your order."
        );
        setIsAutoPolling(false);
        setIsChecking(false);
      }
    },
    [orderId, user?.token, fetchOrganization]
  );

  useEffect(() => {
    fetchStatus(0);
  }, [fetchStatus]);

  const retryPath = resolveRetryPath(orderData, matchingActiveOrder);
  const purchaseSummary = orderData || matchingActiveOrder
    ? formatPurchaseSummary(orderData, matchingActiveOrder)
    : "—";
  const displayOrderId = orderData?.orderId || orderId;
  const displayTotal =
    orderData?.orderAmount ?? matchingActiveOrder?.totalPayable ?? null;
  const displayTermRaw =
    orderData?.term ||
    orderData?.coveragePeriod ||
    orderData?.addonTerm ||
    orderData?.planDuration ||
    null;
  const transactionIdRaw =
    paymentData?.cf_payment_id ||
    paymentData?.cfPaymentId ||
    paymentData?.paymentId ||
    paymentData?.transactionId ||
    orderData?.transactionId ||
    null;
  const failureReasonRaw =
    paymentData?.payment_message ||
    paymentData?.paymentMessage ||
    paymentData?.error_description ||
    paymentData?.failureReason ||
    orderData?.failureReason ||
    null;
  const paymentMethodRaw =
    paymentData?.payment_group ||
    paymentData?.payment_method ||
    orderData?.paymentMethod ||
    null;
  const asDisplayText = (value) =>
    typeof value === "string" || typeof value === "number" ? String(value) : null;
  const displayTerm = asDisplayText(displayTermRaw);
  const transactionId = asDisplayText(transactionIdRaw);
  const failureReason = asDisplayText(failureReasonRaw);
  const paymentMethod =
    asDisplayText(paymentMethodRaw) ||
    asDisplayText(paymentMethodRaw?.type) ||
    asDisplayText(paymentMethodRaw?.name) ||
    (orderData || matchingActiveOrder ? "Cashfree" : null);

  const statusView = (() => {
    if (status === "CHECKING" && isChecking) return {
      label: "Verifying payment", title: "Verifying payment", tone: "blue",
      Icon: RefreshCw,
      message: "Checking your payment with Cashfree. Please keep this page open.",
    };
    if (status === "PAID") return {
      label: "Payment confirmed", title: "Payment confirmed", tone: "green",
      Icon: CheckCircle2,
      message: `${purchaseSummary} is now active on your account. You can continue to SalesBuster CRM.`,
    };
    if (status === "PENDING") return {
      label: "Confirmation in progress", title: "Payment confirmation in progress", tone: "amber",
      Icon: Clock,
      message: "We’re waiting for confirmation from Cashfree. Your payment is pending at the moment.",
    };
    if (status === "CANCELLED") return {
      label: "Payment not completed", title: "Payment not completed", tone: "amber",
      Icon: Ban,
      message: "You returned without completing payment. Your checkout is saved, so you can resume it when you’re ready.",
    };
    if (status === "FAILED") return {
      label: "Payment failed", title: "Payment failed", tone: "red",
      Icon: XCircle,
      message: "Cashfree could not complete this payment. The purchase was not activated.",
    };
    return {
      label: "Unable to verify", title: "Unable to verify payment", tone: "red",
      Icon: AlertCircle,
      message: errorMessage || "We couldn’t get the latest payment status from Cashfree right now. Please check again.",
    };
  })();

  const toneClasses = {
    blue: { badge: "border-blue-200 bg-blue-50 text-blue-800", icon: "bg-blue-50 text-blue-600 ring-blue-100", title: "text-[#172033]", callout: "border-blue-200 bg-blue-50 text-blue-900", primary: "bg-blue-600 hover:bg-blue-700 focus-visible:ring-blue-500" },
    green: { badge: "border-emerald-200 bg-emerald-50 text-emerald-800", icon: "bg-emerald-50 text-emerald-600 ring-emerald-100", title: "text-[#172033]", callout: "border-emerald-200 bg-emerald-50 text-emerald-900", primary: "bg-[#0B7D61] hover:bg-[#0B7D61] focus-visible:ring-emerald-500" },
    amber: { badge: "border-amber-200 bg-amber-50 text-amber-800", icon: "bg-amber-50 text-amber-600 ring-amber-100", title: "text-[#172033]", callout: "border-amber-200 bg-amber-50 text-amber-900", primary: "bg-[#0B7D61] hover:bg-[#0B7D61] focus-visible:ring-amber-500" },
    red: { badge: "border-rose-200 bg-rose-50 text-rose-800", icon: "bg-rose-50 text-rose-600 ring-rose-100", title: "text-[#172033]", callout: "border-rose-200 bg-rose-50 text-rose-900", primary: "bg-[#0B7D61] hover:bg-[#0B7D61] focus-visible:ring-rose-500" },
  }[statusView.tone];
  const StatusIcon = statusView.Icon;
  const detailRow = (Icon, label, value) => (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] items-center gap-3 border-t border-[#E2E8F0] px-3 py-2.5 first:border-t-0 sm:px-4">
      <span className="flex min-w-0 items-center gap-2 text-xs text-slate-600"><Icon className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" /><span>{label}</span></span>
      <span className="min-w-0 break-words text-right text-xs font-semibold text-[#172033]">{value || "—"}</span>
    </div>
  );
  const buttonClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";
  const secondaryClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#C9D5E4] bg-white px-4 py-2.5 text-sm font-semibold text-[#31445E] transition hover:bg-[#F7F9FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F9D78] focus-visible:ring-offset-2";
  const methodText = paymentMethod || "—";

  return (
    <main className="min-h-[80vh] bg-[#F3F7FC] px-3 py-7 sm:px-6 sm:py-10">
      <section className="mx-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
        <header className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5 text-[#172033]">
            <span className="flex h-7 items-end gap-0.5" aria-hidden="true"><i className="h-3 w-1.5 rounded-sm bg-[#16A69A]"/><i className="h-5 w-1.5 rounded-sm bg-[#16A69A]"/><i className="h-7 w-1.5 rounded-sm bg-[#16A69A]"/></span>
            <span className="text-sm font-extrabold tracking-tight sm:text-base">SalesBuster CRM</span>
          </div>
          <span role="status" className={`rounded-lg border px-2.5 py-1.5 text-[10px] font-bold sm:text-xs ${toneClasses.badge}`}>{statusView.label}</span>
        </header>

        <div className="px-4 pt-4 sm:px-8">
          <ol aria-label="Checkout progress" className="mx-auto grid max-w-md grid-cols-3">
            {["Checkout", "Payment", "Confirmation"].map((step, index) => <li key={step} aria-current={index === 2 ? "step" : undefined} className={`relative flex flex-col items-center gap-1.5 text-center text-[10px] sm:text-[11px] ${index === 2 ? "font-bold text-[#078F86]" : "text-slate-500"}`}>
              {index < 2 && <span aria-hidden="true" className="absolute left-1/2 top-[6px] h-px w-full bg-[#CDD8E6]"/>}
              <span className={`relative z-[1] h-3 w-3 rounded-full border-2 ${index < 2 ? "border-[#0B7D61] bg-[#0B7D61]" : "border-[#0B7D61] bg-white"}`} aria-hidden="true"/>
              <span>{step}</span>
              {index < 2 && <ArrowRight aria-hidden="true" className="absolute -right-1 top-0 h-3 w-3 text-slate-400"/>}
            </li>)}
          </ol>
        </div>

        <div role="status" aria-live="polite" aria-atomic="true" className="px-5 pb-5 pt-5 text-center sm:px-10 sm:pb-6">
          <span className={`mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full ring-4 ${toneClasses.icon}`}>
            <StatusIcon className={`h-7 w-7 ${status === "CHECKING" && isChecking || status === "PENDING" && (isChecking || isAutoPolling) ? "animate-spin" : ""}`} aria-hidden="true" />
          </span>
          <h1 className={`text-xl font-extrabold sm:text-2xl ${toneClasses.title}`}>{statusView.title}</h1>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">{statusView.message}</p>
        </div>

        <div className="px-4 pb-5 sm:px-8 sm:pb-7">
          <section aria-labelledby="purchase-details-title" className="overflow-hidden rounded-xl border border-[#E2E8F0]">
            <h2 id="purchase-details-title" className="bg-[#F3F6FA] px-3 py-2.5 text-xs font-extrabold text-[#172033] sm:px-4">Purchase details</h2>
            <div>
              {detailRow(Package, "Purchase", purchaseSummary)}
              {displayTerm && detailRow(Calendar, "Term / coverage", displayTerm)}
              {detailRow(Hash, "Order reference", displayOrderId)}
              {detailRow(CreditCard, status === "PAID" ? "Amount paid" : "Amount", displayTotal !== null ? formatCurrency(displayTotal) : null)}
              {transactionId && detailRow(FileDown, "Transaction ID", transactionId)}
              {status === "FAILED" && failureReason && detailRow(AlertCircle, "Failure reason", failureReason)}
              {detailRow(CreditCard, "Payment method", methodText)}
            </div>
          </section>

          {((status === "CHECKING" && isChecking) || status === "PENDING" || isChecking) && (
            <div className={`mt-3 flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs ${toneClasses.callout}`}>
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div><p className="font-extrabold">Please don’t start another payment.</p><p className="mt-0.5 opacity-80">We’re checking your existing payment with Cashfree.</p></div>
            </div>
          )}
          {status === "CANCELLED" && (
            <div className={`mt-3 rounded-xl border px-3.5 py-3 text-xs ${toneClasses.callout}`}><p className="font-bold">Your checkout is saved.</p><p className="mt-0.5 opacity-80">Use “Retry Payment” to resume the same purchase.</p></div>
          )}
          {status === "FAILED" && failureReason && <p className="sr-only">Failure reason: {failureReason}</p>}

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:justify-center">
            {status === "PAID" && <>
              <button type="button" onClick={() => navigate("/dashboard")} className={`${buttonClass} ${toneClasses.primary} w-full sm:min-w-56`}><ArrowRight className="h-4 w-4"/>Continue to CRM</button>
              <button type="button" onClick={() => navigate("/organization")} className={secondaryClass}>View Subscription &amp; Seats</button>
              {displayOrderId && <a href={`${API_ENDPOINTS.PAYMENT.ORDER_STATUS(displayOrderId).replace("/order/", "/public/order/")}/invoice`} target="_blank" rel="noopener noreferrer" className={secondaryClass}><FileDown className="h-4 w-4"/>Download Tax Invoice (PDF)</a>}
            </>}
            {status === "PENDING" && <>
              <button type="button" disabled={isChecking} onClick={() => fetchStatus(0)} className={`${buttonClass} ${toneClasses.primary} w-full sm:min-w-56`}><RefreshCw className={`h-4 w-4 ${isChecking ? "animate-spin" : ""}`}/>{isChecking ? "Checking Status…" : "Refresh Status"}</button>
              <button type="button" onClick={() => navigate("/dashboard")} className={secondaryClass}>Return to Dashboard</button>
              <button type="button" onClick={() => navigate("/billing")} className={secondaryClass}>Back to Billing</button>
            </>}
            {status === "CANCELLED" && <>
              <button type="button" onClick={() => navigate(retryPath)} className={`${buttonClass} ${toneClasses.primary} w-full sm:min-w-48`}><ArrowRight className="h-4 w-4"/>Retry Payment</button>
              <button type="button" onClick={() => navigate("/billing")} className={secondaryClass}><ArrowLeft className="h-4 w-4"/>Return to Billing</button>
              <button type="button" disabled={isChecking} onClick={() => fetchStatus(0)} className={secondaryClass}><RefreshCw className={`h-4 w-4 ${isChecking ? "animate-spin" : ""}`}/>{isChecking ? "Checking Status…" : "Already paid? Refresh Status"}</button>
            </>}
            {status === "FAILED" && <>
              <button type="button" onClick={() => navigate(retryPath)} className={`${buttonClass} ${toneClasses.primary} w-full sm:min-w-48`}><RefreshCw className="h-4 w-4"/>Retry Payment</button>
              <button type="button" disabled={isChecking} onClick={() => fetchStatus(0)} className={secondaryClass}><RefreshCw className={`h-4 w-4 ${isChecking ? "animate-spin" : ""}`}/>{isChecking ? "Checking Status…" : "Check status"}</button>
              <button type="button" onClick={() => navigate("/support")} className={secondaryClass}><LifeBuoy className="h-4 w-4"/>Contact Support</button>
              <button type="button" onClick={() => navigate("/billing")} className={secondaryClass}>Return to Billing</button>
            </>}
            {status === "ERROR" && <>
              {orderId && <button type="button" disabled={isChecking} onClick={() => fetchStatus(0)} className={`${buttonClass} ${toneClasses.primary} w-full sm:min-w-48`}><RefreshCw className={`h-4 w-4 ${isChecking ? "animate-spin" : ""}`}/>{isChecking ? "Checking Status…" : "Check Status Again"}</button>}
              <button type="button" onClick={() => navigate("/billing")} className={secondaryClass}><ArrowLeft className="h-4 w-4"/>Return to Billing</button>
              <button type="button" onClick={() => navigate("/support")} className={secondaryClass}><LifeBuoy className="h-4 w-4"/>Contact Support</button>
            </>}
          </div>
        </div>

        <footer className="flex items-center justify-center gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-[11px] text-slate-500"><ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true"/>Secured by Cashfree Payments &amp; SalesBuster CRM</footer>
      </section>
    </main>
  );
}
