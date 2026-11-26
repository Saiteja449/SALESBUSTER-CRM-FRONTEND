import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  CreditCard,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  Search,
  Filter,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  Building,
  User,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Copy,
  Check,
  FileDown,
} from "lucide-react";
import { API_ENDPOINTS } from "../utils/constants.js";
import { useAuth } from "../context/AuthContext.jsx";
import CheckoutModal from "../components/payment/CheckoutModal.jsx";

export default function BillingAdmin() {
  const { user, currentUser, organization, isOrgOwner } = useAuth();

  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [metrics, setMetrics] = useState({
    totalRevenue: 0,
    paidCount: 0,
    activeCount: 0,
    failedCount: 0,
    totalOrders: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });

  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [verifyingOrderId, setVerifyingOrderId] = useState(null);
  const [verifyMessage, setVerifyMessage] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  // Modal State
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [checkoutInitialTab, setCheckoutInitialTab] = useState("plans");

  // Pricing & GST Configuration State
  const [pricingSettings, setPricingSettings] = useState({
    gstRate: 18,
    extraRepMonthlyPriceYearly: 899,
    extraRepMonthlyPriceQuarterly: 1199,
  });
  const [savingPricing, setSavingPricing] = useState(false);
  const [pricingFeedback, setPricingFeedback] = useState(null);

  const getAuthToken = () => {
    return (
      localStorage.getItem("salesbuster_token") ||
      localStorage.getItem("kranthi_token") ||
      localStorage.getItem("token") ||
      (axios.defaults.headers.common["Authorization"]
        ? axios.defaults.headers.common["Authorization"].replace(/^Bearer\s+/i, "")
        : null)
    );
  };

  const fetchOrdersAndMetrics = async (page = 1) => {
    try {
      setLoading(true);
      const token = getAuthToken();
      const params = {
        page,
        limit: pagination.limit,
        status: statusFilter !== "all" ? statusFilter : undefined,
        search: searchQuery.trim() || undefined,
      };

      const res = await axios.get(API_ENDPOINTS.PAYMENT.ADMIN_ORDERS, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        params,
      });

      if (res.data?.success) {
        const payload = res.data.data || res.data;
        setOrders(payload.orders || []);
        if (payload.metrics) {
          setMetrics(payload.metrics);
        }
        if (payload.pagination) {
          setPagination(payload.pagination);
        }
      }
    } catch (err) {
      console.error("[BillingAdmin] Failed to fetch orders:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrdersAndMetrics(1);
  }, [statusFilter]);

  useEffect(() => {
    const fetchPricing = async () => {
      try {
        const token = getAuthToken();
        const res = await axios.get(API_ENDPOINTS.PAYMENT.ADMIN_PRICING_SETTINGS, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.data?.success && res.data?.settings) {
          setPricingSettings({
            gstRate: res.data.settings.gstRate ?? 18,
            extraRepMonthlyPriceYearly: res.data.settings.extraRepMonthlyPriceYearly ?? 899,
            extraRepMonthlyPriceQuarterly: res.data.settings.extraRepMonthlyPriceQuarterly ?? 1199,
          });
        }
      } catch (err) {
        console.warn("[BillingAdmin] Pricing settings fetch warning:", err.message);
      }
    };
    fetchPricing();
  }, []);

  const handleSavePricingSettings = async (e) => {
    e.preventDefault();
    try {
      setSavingPricing(true);
      setPricingFeedback(null);
      const token = getAuthToken();
      const res = await axios.put(
        API_ENDPOINTS.PAYMENT.ADMIN_PRICING_SETTINGS,
        {
          gstRate: Number(pricingSettings.gstRate),
          extraRepMonthlyPriceYearly: Number(pricingSettings.extraRepMonthlyPriceYearly),
          extraRepMonthlyPriceQuarterly: Number(pricingSettings.extraRepMonthlyPriceQuarterly),
        },
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      if (res.data?.success) {
        setPricingFeedback({ type: "success", text: res.data.message || "Pricing & GST settings saved." });
      } else {
        setPricingFeedback({ type: "error", text: res.data?.message || "Failed to save settings." });
      }
    } catch (err) {
      setPricingFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to update pricing settings.",
      });
    } finally {
      setSavingPricing(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchOrdersAndMetrics(1);
  };

  const handleVerifyStatus = async (orderId) => {
    try {
      setVerifyingOrderId(orderId);
      setVerifyMessage(null);
      const token = getAuthToken();
      const res = await axios.get(API_ENDPOINTS.PAYMENT.ORDER_STATUS(orderId), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (res.data?.success) {
        const liveStatus = res.data.liveStatus || res.data.order?.orderStatus;
        setVerifyMessage({
          orderId,
          type: "success",
          text: `Verified with Cashfree: Status is ${liveStatus}`,
        });
        // Re-sync table
        fetchOrdersAndMetrics(pagination.page);
      } else {
        setVerifyMessage({
          orderId,
          type: "error",
          text: res.data?.message || "Verification failed.",
        });
      }
    } catch (err) {
      setVerifyMessage({
        orderId,
        type: "error",
        text: err.response?.data?.message || "Could not reach Cashfree verification gateway.",
      });
    } finally {
      setVerifyingOrderId(null);
      setTimeout(() => {
        setVerifyMessage(null);
      }, 5000);
    }
  };

  const handleCopy = (id) => {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatDate = (isoString) => {
    if (!isoString) return "-";
    try {
      return new Date(isoString).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  const getStatusBadge = (status) => {
    const s = String(status || "").toUpperCase();
    if (s === "PAID") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
          <CheckCircle2 className="w-3 h-3" />
          PAID
        </span>
      );
    }
    if (s === "ACTIVE" || s === "PENDING") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase bg-amber-500/10 text-amber-600 border border-amber-500/20">
          <Clock className="w-3 h-3" />
          ACTIVE
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase bg-rose-500/10 text-rose-600 border border-rose-500/20">
        <XCircle className="w-3 h-3" />
        {s || "FAILED"}
      </span>
    );
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8 animate-fadeIn">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xs">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center font-black">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                Billing & Payments
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Overview of organization plans, feature add-ons, and Cashfree payment transactions
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => fetchOrdersAndMetrics(pagination.page)}
            disabled={loading}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-xs"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              setCheckoutInitialTab("plans");
              setCheckoutModalOpen(true);
            }}
            className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition-all"
          >
            <Zap className="w-4 h-4" />
            <span>Upgrade Plan / Add-on</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-black">
            ₹
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Volume Paid
            </span>
            <h3 className="text-xl font-black text-slate-900 dark:text-white">
              ₹{(metrics.totalRevenue || 0).toLocaleString("en-IN")}
            </h3>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Paid Transactions
            </span>
            <h3 className="text-xl font-black text-slate-900 dark:text-white">
              {metrics.paidCount || 0}
            </h3>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Active / In-Flight
            </span>
            <h3 className="text-xl font-black text-slate-900 dark:text-white">
              {metrics.activeCount || 0}
            </h3>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center">
            <XCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Failed / Expired
            </span>
            <h3 className="text-xl font-black text-slate-900 dark:text-white">
              {metrics.failedCount || 0}
            </h3>
          </div>
        </div>
      </div>

      {/* Verification Feedback Banner */}
      {verifyMessage && (
        <div
          className={`p-4 rounded-2xl text-xs flex items-center gap-3 border ${
            verifyMessage.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300"
              : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300"
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{verifyMessage.text}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl overflow-x-auto">
            {["all", "paid", "active", "failed"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl capitalize transition-all whitespace-nowrap ${
                  statusFilter === st
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative flex-grow sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search Order ID, name, email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-600"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
            >
              Search
            </button>
          </form>
        </div>

        {/* Transactions Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold">
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Item / Plan</th>
                <th className="py-3 px-4">Customer Details</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    <div className="inline-block w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mb-2" />
                    <p>Loading transactions...</p>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    <CreditCard className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="font-medium">No payment transactions found.</p>
                  </td>
                </tr>
              ) : (
                orders.map((ord) => (
                  <tr
                    key={ord._id || ord.orderId}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    {/* Order ID */}
                    <td className="py-3 px-4 font-mono font-medium text-slate-900 dark:text-white">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate max-w-[140px]" title={ord.orderId}>
                          {ord.orderId}
                        </span>
                        <button
                          onClick={() => handleCopy(ord.orderId)}
                          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                          title="Copy Order ID"
                        >
                          {copiedId === ord.orderId ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* Item / Plan */}
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-white capitalize">
                        {ord.planId || ord.addonType || ord.purpose || "Payment"}
                      </div>
                      <div className="text-[10px] text-slate-400 capitalize">
                        {ord.purpose || "subscription"}
                      </div>
                    </td>

                    {/* Customer */}
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[160px]">
                        {ord.customerDetails?.customerName || "Customer"}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate max-w-[160px]">
                        {ord.customerDetails?.customerEmail || "-"}
                      </div>
                    </td>

                    {/* Amount */}
                    <td className="py-3 px-4 font-black text-slate-900 dark:text-white">
                      ₹{(ord.orderAmount || 0).toLocaleString("en-IN")}
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">{getStatusBadge(ord.orderStatus)}</td>

                    {/* Date */}
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {formatDate(ord.createdAt)}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleVerifyStatus(ord.orderId)}
                        disabled={verifyingOrderId === ord.orderId}
                        className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors inline-flex items-center gap-1 disabled:opacity-50"
                        title="Verify Live Status with Cashfree"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${
                            verifyingOrderId === ord.orderId ? "animate-spin" : ""
                          }`}
                        />
                        <span>Verify</span>
                      </button>
                      {ord.orderStatus === "PAID" && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const token = getAuthToken();
                              const res = await axios.get(
                                API_ENDPOINTS.PAYMENT.INVOICE(ord.orderId),
                                {
                                  responseType: "blob",
                                  headers: token ? { Authorization: `Bearer ${token}` } : {},
                                }
                              );
                              const contentType = res.headers?.["content-type"] || "";
                              if (!contentType.includes("application/pdf")) {
                                throw new Error("Server did not return a valid PDF document.");
                              }
                              const blobUrl = window.URL.createObjectURL(
                                new Blob([res.data], { type: "application/pdf" })
                              );
                              const a = document.createElement("a");
                              a.href = blobUrl;
                              a.download = `Invoice_${ord.orderId}.pdf`;
                              document.body.appendChild(a);
                              a.click();
                              a.remove();
                              window.URL.revokeObjectURL(blobUrl);
                            } catch (err) {
                              console.error("Failed to download invoice PDF:", err);
                            }
                          }}
                          className="ml-1.5 px-2.5 py-1 text-[11px] font-bold rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 transition-colors inline-flex items-center gap-1 cursor-pointer"
                          title="Download PDF Tax Invoice"
                        >
                          <FileDown className="w-3 h-3" />
                          <span>Invoice</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-slate-400">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} orders)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={pagination.page <= 1}
                onClick={() => fetchOrdersAndMetrics(pagination.page - 1)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 text-slate-600 dark:text-slate-300"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchOrdersAndMetrics(pagination.page + 1)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 text-slate-600 dark:text-slate-300"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Checkout Modal */}
      <CheckoutModal
        isOpen={checkoutModalOpen}
        onClose={() => setCheckoutModalOpen(false)}
        initialTab={checkoutInitialTab}
        onSuccess={() => {
          setCheckoutModalOpen(false);
          fetchOrdersAndMetrics(1);
        }}
      />
    </div>
  );
}
