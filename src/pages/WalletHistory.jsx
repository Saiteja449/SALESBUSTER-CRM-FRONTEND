import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Search,
  PlusCircle,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Info,
  X,
  Sparkles,
} from "lucide-react";
import { API_ENDPOINTS } from "../utils/constants.js";
import { useAuth } from "../context/AuthContext.jsx";
import { socket } from "../utils/socket.js";
import { initiateCashfreeCheckout } from "../services/cashfreeCheckout.js";

const FEATURE_LABELS = {
  whatsapp_ai: "WhatsApp AI",
  audio_analysis: "Call Recording Analysis",
  bi_analyst: "BI Analyst",
  live_voice: "Live Voice AI",
  conversation_summary: "Chat Summary",
  contact_extraction: "Contact Extraction",
  card_vision: "Business Card OCR",
  voice_prospect: "Voice Prospect",
  support_ai: "Support AI",
  target_intelligence: "Target Intelligence",
  marketing_roi: "Marketing ROI",
  embeddings: "Knowledge Embeddings",
  rerank: "RAG Rerank",
};

const CATEGORY_LABELS = {
  package_quarterly: "Quarterly Package Credit",
  package_yearly: "Yearly Package Credit",
  wallet_recharge: "Wallet Recharge",
  admin_adjustment: "Admin Adjustment",
  ai_usage: "AI Usage Deduction",
};

export default function WalletHistory() {
  const { organization, currentUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [wallet, setWallet] = useState({
    balanceInr: 0,
    rawBalanceInr: 0,
    totalCreditedInr: 0,
    totalDeductedInr: 0,
    lastRechargedAt: null,
    lastDeductedAt: null,
  });
  const [modelPricing, setModelPricing] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [typeFilter, setTypeFilter] = useState("all");
  const [featureFilter, setFeatureFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showRatesModal, setShowRatesModal] = useState(false);

  // Recharge modal state
  const [showRechargeModal, setShowRechargeModal] = useState(false);
  const [rechargeAmount, setRechargeAmount] = useState("1000");
  const [recharging, setRecharging] = useState(false);
  const [rechargeError, setRechargeError] = useState("");

  const getAuthHeaders = () => {
    const token =
      localStorage.getItem("salesbuster_token") ||
      localStorage.getItem("kranthi_token") ||
      localStorage.getItem("token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const fetchSummary = useCallback(async () => {
    try {
      const res = await axios.get(API_ENDPOINTS.WALLET.SUMMARY, {
        headers: getAuthHeaders(),
      });
      if (res.data?.success && res.data?.data) {
        if (res.data.data.aiWallet) setWallet(res.data.data.aiWallet);
        if (Array.isArray(res.data.data.modelPricing)) {
          setModelPricing(res.data.data.modelPricing);
        }
      }
    } catch (err) {
      console.error("[WalletHistory] Failed to fetch summary:", err);
    }
  }, []);

  const fetchTransactions = useCallback(
    async (page = 1) => {
      try {
        setLoading(true);
        const res = await axios.get(API_ENDPOINTS.WALLET.TRANSACTIONS, {
          headers: getAuthHeaders(),
          params: {
            page,
            limit: pagination.limit,
            type: typeFilter,
            feature: featureFilter !== "all" ? featureFilter : undefined,
            search: searchQuery.trim() || undefined,
            startDate: startDate || undefined,
            endDate: endDate || undefined,
          },
        });
        if (res.data?.success && res.data?.data) {
          setTransactions(res.data.data.transactions || []);
          if (res.data.data.aiWallet) setWallet(res.data.data.aiWallet);
          if (res.data.data.pagination) setPagination(res.data.data.pagination);
        }
      } catch (err) {
        console.error("[WalletHistory] Failed to fetch transactions:", err);
      } finally {
        setLoading(false);
      }
    },
    [typeFilter, featureFilter, searchQuery, startDate, endDate, pagination.limit]
  );

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    fetchTransactions(1);
  }, [typeFilter, featureFilter, startDate, endDate]);

  useEffect(() => {
    if (!socket) return;
    const handleWalletUpdate = (payload) => {
      if (payload?.aiWallet) {
        setWallet((prev) => ({
          ...prev,
          balanceInr: Number(payload.aiWallet.balanceInr || 0),
          totalCreditedInr: Number(payload.aiWallet.totalCreditedInr || 0),
          totalDeductedInr: Number(payload.aiWallet.totalDeductedInr || 0),
        }));
      }
      fetchTransactions(pagination.page);
    };
    socket.on("ai_wallet_updated", handleWalletUpdate);
    return () => {
      socket.off("ai_wallet_updated", handleWalletUpdate);
    };
  }, [fetchTransactions, pagination.page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchTransactions(1);
  };

  const handleRechargeSubmit = async (e) => {
    e.preventDefault();
    const amountNum = Number(rechargeAmount);
    if (!Number.isFinite(amountNum) || amountNum < 100) {
      setRechargeError("Minimum wallet recharge amount is ₹100.");
      return;
    }

    try {
      setRecharging(true);
      setRechargeError("");
      setShowRechargeModal(false);
      await initiateCashfreeCheckout({
        purpose: "wallet_credits",
        clientAmount: Math.round(amountNum),
        customerDetails: {
          customerName: currentUser?.name || organization?.name || "SalesBuster Customer",
          customerEmail: currentUser?.email || organization?.email || "",
          customerPhone: currentUser?.phone || organization?.mobile || "9999999999",
        },
        orderNote: `AI Wallet Recharge ₹${Math.round(amountNum)}`,
      });
    } catch (err) {
      setShowRechargeModal(true);
      setRechargeError(
        err?.response?.data?.message || err?.message || "Failed to start recharge checkout."
      );
    } finally {
      setRecharging(false);
    }
  };

  const formatDate = (iso) => {
    if (!iso) return "-";
    try {
      return new Date(iso).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  const formatInr = (val, maxDecimals = 4) => {
    const num = Number(val) || 0;
    return `₹${num.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: maxDecimals,
    })}`;
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">
              AI Wallet &amp; Transaction History
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Track package credits, wallet recharges, and per-call AI token deductions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setShowRatesModal(true)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Cpu className="w-4 h-4 text-indigo-500" />
            <span>Model Rates</span>
          </button>
          <button
            type="button"
            onClick={() => {
              fetchSummary();
              fetchTransactions(pagination.page);
            }}
            disabled={loading}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              setRechargeError("");
              setShowRechargeModal(true);
            }}
            className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Recharge Wallet</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Available Wallet Balance
            </span>
            <h3
              className={`text-2xl font-black ${
                wallet.balanceInr <= 0
                  ? "text-rose-600"
                  : "text-slate-900 dark:text-white"
              }`}
            >
              {formatInr(wallet.balanceInr, 2)}
            </h3>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <ArrowDownLeft className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Credited / Recharged
            </span>
            <h3 className="text-2xl font-black text-emerald-600">
              {formatInr(wallet.totalCreditedInr, 2)}
            </h3>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center">
            <ArrowUpRight className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total AI Usage Deducted
            </span>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white">
              {formatInr(wallet.totalDeductedInr, 4)}
            </h3>
          </div>
        </div>
      </div>

      {/* Filters & Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-3">
          {/* Type Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl overflow-x-auto">
            {[
              { id: "all", label: "All Transactions" },
              { id: "credit", label: "Recharges & Credits" },
              { id: "debit", label: "AI Usage Deductions" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                  typeFilter === tab.id
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & Feature Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={featureFilter}
              onChange={(e) => setFeatureFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
            >
              <option value="all">All Features</option>
              {Object.entries(FEATURE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
              title="Start date"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
              title="End date"
            />

            <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search model, order, desc..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white w-48"
                />
              </div>
              <button
                type="submit"
                className="px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Search
              </button>
            </form>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-3">Date &amp; Time</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Description / Source</th>
                <th className="py-3 px-3">Model</th>
                <th className="py-3 px-3 text-right">Tokens (In / Out)</th>
                <th className="py-3 px-3 text-right">Amount</th>
                <th className="py-3 px-3 text-right">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Loading wallet transactions...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No wallet transactions found.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => {
                  const isCredit = tx.type === "credit";
                  return (
                    <tr
                      key={tx.id || tx._id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-3 whitespace-nowrap text-slate-500 dark:text-slate-400">
                        {formatDate(tx.createdAt)}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {isCredit ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                            <ArrowDownLeft className="w-3 h-3" />
                            Credit
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/10 text-rose-600 border border-rose-500/20">
                            <ArrowUpRight className="w-3 h-3" />
                            Debit
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {FEATURE_LABELS[tx.feature] ||
                            CATEGORY_LABELS[tx.category] ||
                            tx.category}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-xs">
                          {tx.description || (tx.orderId ? `Order: ${tx.orderId}` : "-")}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap font-mono text-[11px] text-slate-600 dark:text-slate-300">
                        {tx.model || "-"}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap text-right font-mono text-[11px] text-slate-600 dark:text-slate-300">
                        {tx.totalTokens > 0
                          ? `${(tx.inputTokens || 0).toLocaleString("en-IN")} / ${(
                              tx.outputTokens || 0
                            ).toLocaleString("en-IN")}`
                          : "-"}
                      </td>
                      <td
                        className={`py-3.5 px-3 whitespace-nowrap text-right font-mono font-bold ${
                          isCredit ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {isCredit ? "+" : "-"}
                        {formatInr(tx.amountInr, isCredit ? 2 : 6)}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap text-right font-mono font-semibold text-slate-900 dark:text-white">
                        {formatInr(tx.balanceAfterInr, 4)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} entries)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => fetchTransactions(pagination.page - 1)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchTransactions(pagination.page + 1)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Recharge Modal */}
      {showRechargeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Recharge AI Wallet
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRechargeModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRechargeSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Recharge Amount (₹) — Minimum ₹100
                </label>
                <input
                  type="number"
                  min={100}
                  step={50}
                  value={rechargeAmount}
                  onChange={(e) => setRechargeAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-bold"
                />
                <div className="flex gap-2 mt-2">
                  {[500, 1000, 2000, 4000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRechargeAmount(String(preset))}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer"
                    >
                      ₹{preset.toLocaleString("en-IN")}
                    </button>
                  ))}
                </div>
              </div>
              {rechargeError && (
                <p className="text-xs text-rose-600 font-semibold">{rechargeError}</p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRechargeModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={recharging}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {recharging ? "Starting Checkout..." : "Proceed to Pay"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Model Rates Modal */}
      {showRatesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Info className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  AI Model Token Pricing (₹ per 1M Tokens)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRatesModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
                    <th className="py-2 px-2">Model</th>
                    <th className="py-2 px-2">Provider</th>
                    <th className="py-2 px-2 text-right">Input / 1M</th>
                    <th className="py-2 px-2 text-right">Output / 1M</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {modelPricing.map((m) => (
                    <tr key={m.modelId}>
                      <td className="py-2.5 px-2 font-semibold text-slate-900 dark:text-white">
                        {m.displayName}{" "}
                        <span className="font-mono text-[10px] text-slate-400">
                          ({m.modelId})
                        </span>
                      </td>
                      <td className="py-2.5 px-2 uppercase text-[10px] font-bold text-slate-500">
                        {m.provider}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono">
                        ₹{Number(m.inputRatePer1MInr || 0).toFixed(2)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono">
                        ₹{Number(m.outputRatePer1MInr || 0).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
