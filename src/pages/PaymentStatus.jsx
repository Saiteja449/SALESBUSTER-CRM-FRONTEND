import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  CreditCard,
  Building2,
  AlertCircle,
} from "lucide-react";
import { API_ENDPOINTS } from "../utils/constants.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function PaymentStatus() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, fetchOrganization } = useAuth();

  const orderId = searchParams.get("order_id");

  const [loading, setLoading] = useState(true);
  const [orderData, setOrderData] = useState(null);
  const [status, setStatus] = useState("CHECKING"); // CHECKING, PAID, ACTIVE, FAILED, ERROR
  const [errorMessage, setErrorMessage] = useState("");
  const [pollCount, setPollCount] = useState(0);

  const fetchStatus = async () => {
    if (!orderId) {
      setStatus("ERROR");
      setErrorMessage("No order ID found in the payment return link.");
      setLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem("token") || user?.token;
      const res = await axios.get(API_ENDPOINTS.PAYMENT.ORDER_STATUS(orderId), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (res.data?.success) {
        const order = res.data.order;
        setOrderData(order);

        const currentStatus = (res.data.liveStatus || order.orderStatus || "").toUpperCase();
        if (currentStatus === "PAID") {
          setStatus("PAID");
          setLoading(false);
          if (typeof fetchOrganization === "function") {
            fetchOrganization().catch(() => {});
          }
        } else if (currentStatus === "ACTIVE" || currentStatus === "PENDING") {
          setStatus("ACTIVE");
          // If still pending, auto-poll up to 5 times (waiting for Cashfree webhook/capture)
          if (pollCount < 5) {
            setTimeout(() => {
              setPollCount((prev) => prev + 1);
            }, 3000);
          } else {
            setLoading(false);
          }
        } else {
          setStatus("FAILED");
          setLoading(false);
        }
      } else {
        setStatus("ERROR");
        setErrorMessage(res.data?.message || "Failed to retrieve order status.");
        setLoading(false);
      }
    } catch (err) {
      console.error("[PaymentStatus] Error:", err);
      setStatus("ERROR");
      setErrorMessage(
        err.response?.data?.message || err.message || "Failed to connect to payment server."
      );
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, [orderId, pollCount]);

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        {/* Header Visual */}
        <div
          className={`p-8 text-center transition-colors ${
            status === "PAID"
              ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-b border-emerald-100 dark:border-emerald-900/50"
              : status === "ACTIVE"
              ? "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-b border-amber-100 dark:border-amber-900/50"
              : status === "FAILED" || status === "ERROR"
              ? "bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border-b border-rose-100 dark:border-rose-900/50"
              : "bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 border-b border-indigo-100 dark:border-indigo-900/50"
          }`}
        >
          <div className="inline-flex p-4 rounded-full bg-white dark:bg-slate-800 shadow-sm mb-4">
            {loading || status === "CHECKING" ? (
              <RefreshCw className="w-10 h-10 text-indigo-600 dark:text-indigo-400 animate-spin" />
            ) : status === "PAID" ? (
              <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
            ) : status === "ACTIVE" ? (
              <Clock className="w-10 h-10 text-amber-600 dark:text-amber-400 animate-pulse" />
            ) : (
              <XCircle className="w-10 h-10 text-rose-600 dark:text-rose-400" />
            )}
          </div>

          <h2 className="text-2xl font-bold">
            {loading || status === "CHECKING"
              ? "Verifying Payment..."
              : status === "PAID"
              ? "Payment Successful!"
              : status === "ACTIVE"
              ? "Payment Awaiting Confirmation"
              : "Payment Failed or Incomplete"}
          </h2>
          <p className="text-sm mt-1 opacity-90">
            {status === "PAID"
              ? "Your subscription or addon has been activated."
              : status === "ACTIVE"
              ? "We are confirming the transaction with Cashfree."
              : status === "FAILED"
              ? "The transaction could not be processed."
              : errorMessage || "Please check the transaction details below."}
          </p>
        </div>

        {/* Details Card */}
        <div className="p-6 space-y-4 text-sm">
          {orderData && (
            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 space-y-2.5 border border-slate-100 dark:border-slate-800">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400">Order ID</span>
                <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                  {orderData.orderId}
                </span>
              </div>
              {orderData.baseAmount ? (
                <>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 dark:text-slate-400">Base Amount</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      ₹{Number(orderData.baseAmount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 dark:text-slate-400">{orderData.gstRate ?? 18}% GST</span>
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      ₹{Number(orderData.gstAmount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </>
              ) : null}
              <div className="flex justify-between items-center border-t border-slate-200 dark:border-slate-700/60 pt-2">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {status === "PAID" ? "Total Amount Paid" : "Total Amount Due"}
                </span>
                <span className="text-lg font-black text-slate-900 dark:text-white">
                  ₹{Number(orderData.orderAmount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400">Purpose</span>
                <span className="capitalize font-medium text-slate-800 dark:text-slate-200">
                  {orderData.purpose || "Addon / Subscription"}
                </span>
              </div>
              {orderData.addonType && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400">Feature / Addon</span>
                  <span className="font-medium text-indigo-600 dark:text-indigo-400">
                    {orderData.addonType.replace(/_/g, " ").toUpperCase()}
                  </span>
                </div>
              )}
              {orderData.planId && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400">Plan</span>
                  <span className="font-medium text-indigo-600 dark:text-indigo-400">
                    {orderData.planId.toUpperCase()}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex flex-col gap-2.5">
            {status === "PAID" ? (
              <>
                <button
                  onClick={() => navigate("/dashboard")}
                  className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <span>Go to Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigate("/organization")}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors"
                >
                  View Subscription & Seats
                </button>
                <a
                  href={`${API_ENDPOINTS.PAYMENT.ORDER_STATUS(orderData?.orderId || orderId).replace("/order/", "/public/order/")}/invoice`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-sm font-semibold text-center transition-colors"
                >
                  Download Tax Invoice (PDF)
                </a>
              </>
            ) : status === "ACTIVE" ? (
              <>
                <button
                  onClick={() => {
                    setLoading(true);
                    fetchStatus();
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Refresh Status</span>
                </button>
                <button
                  onClick={() => navigate("/dashboard")}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors"
                >
                  Return to Dashboard
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => navigate("/organization")}
                  className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <span>Retry from Subscription Tab</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigate("/support")}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors"
                >
                  Contact Support
                </button>
              </>
            )}
          </div>
        </div>

        {/* Security badge footer */}
        <div className="bg-slate-50 dark:bg-slate-800/30 px-6 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Secured by Cashfree Payments & SalesBuster CRM</span>
        </div>
      </div>
    </div>
  );
}
