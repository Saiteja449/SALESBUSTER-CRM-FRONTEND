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
} from "lucide-react";
import { API_ENDPOINTS } from "../utils/constants.js";
import { useAuth } from "../context/AuthContext.jsx";
import {
  getAuthToken,
  readActiveCheckoutOrder,
  clearActiveCheckoutOrder,
  clearCheckoutDrafts,
} from "../services/cashfreeCheckout.js";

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
  const purchaseSummary = formatPurchaseSummary(orderData, matchingActiveOrder);
  const displayOrderId = orderData?.orderId || orderId;
  const displayTotal =
    orderData?.orderAmount ?? matchingActiveOrder?.totalPayable ?? null;

  const headerConfig = (() => {
    if (status === "CHECKING" && isChecking) {
      return {
        tone: "bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 border-b border-indigo-100 dark:border-indigo-900/50",
        icon: <RefreshCw className="w-10 h-10 text-indigo-600 dark:text-indigo-400 animate-spin" />,
        title: "Verifying Payment…",
        subtitle: "Checking the latest order status with Cashfree.",
      };
    }
    if (status === "PAID") {
      return {
        tone: "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-b border-emerald-100 dark:border-emerald-900/50",
        icon: <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />,
        title: "Payment Confirmed!",
        subtitle: `${purchaseSummary} is now active on your account.`,
      };
    }
    if (status === "PENDING") {
      return {
        tone: "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-b border-amber-100 dark:border-amber-900/50",
        icon: (
          <Clock
            className={`w-10 h-10 text-amber-600 dark:text-amber-400 ${
              isAutoPolling || isChecking ? "animate-pulse" : ""
            }`}
          />
        ),
        title: "Payment Confirmation in Progress",
        subtitle: isAutoPolling
          ? "Confirming your transaction with Cashfree. Please do not start another payment."
          : "Your payment is still processing. Please refresh status instead of paying again.",
      };
    }
    if (status === "CANCELLED") {
      return {
        tone: "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-b border-amber-100 dark:border-amber-900/50",
        icon: <Ban className="w-10 h-10 text-amber-600 dark:text-amber-400" />,
        title: "Payment Not Completed",
        subtitle:
          "You returned without completing payment. Your selected purchase has been preserved.",
      };
    }
    if (status === "FAILED") {
      return {
        tone: "bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border-b border-rose-100 dark:border-rose-900/50",
        icon: <XCircle className="w-10 h-10 text-rose-600 dark:text-rose-400" />,
        title: "Payment Failed",
        subtitle:
          "Your payment could not be completed, so this purchase was not activated.",
      };
    }
    return {
      tone: "bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border-b border-rose-100 dark:border-rose-900/50",
      icon: <AlertCircle className="w-10 h-10 text-rose-600 dark:text-rose-400" />,
      title: "Unable to Verify Payment Status",
      subtitle:
        errorMessage ||
        "We could not check your payment status right now. Please try again.",
    };
  })();

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        {/* Header Visual */}
        <div className={`p-8 text-center transition-colors ${headerConfig.tone}`}>
          <div className="inline-flex p-4 rounded-full bg-white dark:bg-slate-800 shadow-sm mb-4">
            {headerConfig.icon}
          </div>
          <h2 className="text-2xl font-bold">{headerConfig.title}</h2>
          <p className="text-sm mt-1.5 opacity-90">{headerConfig.subtitle}</p>
        </div>

        {/* Details Card */}
        <div className="p-6 space-y-4 text-sm">
          {(orderData || displayOrderId) && (
            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 space-y-2.5 border border-slate-100 dark:border-slate-800">
              {displayOrderId && (
                <div className="flex justify-between items-center gap-3">
                  <span className="text-slate-500 dark:text-slate-400">
                    Order Reference
                  </span>
                  <span className="font-mono text-xs font-medium text-slate-800 dark:text-slate-200 break-all text-right">
                    {displayOrderId}
                  </span>
                </div>
              )}

              {(orderData || matchingActiveOrder) && (
                <div className="flex justify-between items-start gap-3">
                  <span className="text-slate-500 dark:text-slate-400 shrink-0">
                    Purchase
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 text-right">
                    {purchaseSummary}
                  </span>
                </div>
              )}

              {orderData?.baseAmount ? (
                <>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 dark:text-slate-400">
                      Base Amount
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {formatCurrency(orderData.baseAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 dark:text-slate-400">
                      {Math.round(
                        (orderData.gstRate ?? 0.18) <= 1
                          ? (orderData.gstRate ?? 0.18) * 100
                          : orderData.gstRate ?? 18
                      )}
                      % GST
                    </span>
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      {formatCurrency(orderData.gstAmount || 0)}
                    </span>
                  </div>
                </>
              ) : null}

              {displayTotal !== null && (
                <div className="flex justify-between items-center border-t border-slate-200 dark:border-slate-700/60 pt-2">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {status === "PAID" ? "Total Amount Paid" : "Order Amount"}
                  </span>
                  <span className="text-lg font-black text-slate-900 dark:text-white">
                    {formatCurrency(displayTotal)}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-1 flex flex-col gap-2.5">
            {status === "PAID" && (
              <>
                <button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  <span>Go to Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/organization")}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors cursor-pointer"
                >
                  View Subscription &amp; Seats
                </button>
                <a
                  href={`${API_ENDPOINTS.PAYMENT.ORDER_STATUS(displayOrderId).replace(
                    "/order/",
                    "/public/order/"
                  )}/invoice`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <FileDown className="w-4 h-4" />
                  <span>Download Tax Invoice (PDF)</span>
                </a>
              </>
            )}

            {status === "PENDING" && (
              <>
                <button
                  type="button"
                  disabled={isChecking}
                  onClick={() => fetchStatus(0)}
                  className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-medium flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${isChecking ? "animate-spin" : ""}`}
                  />
                  <span>
                    {isChecking ? "Checking Status…" : "Refresh Status"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors cursor-pointer"
                >
                  Return to Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/billing")}
                  className="w-full py-2 px-4 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 text-xs font-medium transition-colors cursor-pointer"
                >
                  Back to Billing
                </button>
              </>
            )}

            {status === "CANCELLED" && (
              <>
                <button
                  type="button"
                  onClick={() => navigate(retryPath)}
                  className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  <span>Retry Payment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/billing")}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Return to Billing</span>
                </button>
                <button
                  type="button"
                  disabled={isChecking}
                  onClick={() => fetchStatus(0)}
                  className="w-full py-2 px-4 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isChecking ? "animate-spin" : ""}`}
                  />
                  <span>Already paid? Refresh Status</span>
                </button>
              </>
            )}

            {status === "FAILED" && (
              <>
                <button
                  type="button"
                  onClick={() => navigate(retryPath)}
                  className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  <span>Retry Payment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/support")}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <LifeBuoy className="w-4 h-4" />
                  <span>Contact Support</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/billing")}
                  className="w-full py-2 px-4 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 text-xs font-medium transition-colors cursor-pointer"
                >
                  Return to Billing
                </button>
              </>
            )}

            {status === "ERROR" && (
              <>
                {orderId && (
                  <button
                    type="button"
                    disabled={isChecking}
                    onClick={() => fetchStatus(0)}
                    className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-medium flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${isChecking ? "animate-spin" : ""}`}
                    />
                    <span>
                      {isChecking ? "Checking Status…" : "Check Status Again"}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate("/billing")}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Return to Billing</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/support")}
                  className="w-full py-2 px-4 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LifeBuoy className="w-3.5 h-3.5" />
                  <span>Contact Support</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Security badge footer */}
        <div className="bg-slate-50 dark:bg-slate-800/30 px-6 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Secured by Cashfree Payments &amp; SalesBuster CRM</span>
        </div>
      </div>
    </div>
  );
}
