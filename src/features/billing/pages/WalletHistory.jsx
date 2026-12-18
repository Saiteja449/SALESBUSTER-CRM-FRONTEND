import { useState, useEffect, useCallback } from "react";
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
  Info,
  X,
  Layers,
} from "lucide-react";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { socket } from "../../../shared/lib/socket.js";
import { initiateCashfreeCheckout } from "../cashfreeCheckout.js";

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
  const [transactionError, setTransactionError] = useState("");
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
    async (page = 1, limitOverride = pagination.limit) => {
      try {
        setLoading(true);
        setTransactionError("");
        const res = await axios.get(API_ENDPOINTS.WALLET.TRANSACTIONS, {
          headers: getAuthHeaders(),
          params: {
            page,
            limit: limitOverride,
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
        } else {
          setTransactionError(res.data?.message || "Could not load wallet transactions.");
        }
      } catch (err) {
        console.error("[WalletHistory] Failed to fetch transactions:", err);
        setTransactionError(err.response?.data?.message || "Could not load wallet transactions. Please try again.");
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
    <div className="min-h-full bg-bg-main">
      <main className="p-4 sm:p-5 space-y-3.5 max-w-[1280px] mx-auto">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-0.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#E8F0FE] dark:bg-blue-500/15 border border-[#E2E8F0] dark:border-blue-500/20 flex items-center justify-center text-[#2563EB] dark:text-blue-400 shadow-[0_2px_8px_-2px_rgba(37,99,235,0.16)] shrink-0">
              <Wallet className="w-[18px] h-[18px]" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-[20px] sm:text-[21px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.02em] leading-tight">
                AI Wallet &amp; Transaction History
              </h1>
              <p className="text-[12px] text-[#64748B] dark:text-text-secondary mt-0.5">
                Track package credits, wallet recharges, and per-feature AI usage deductions.
              </p>
            </div>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto justify-start sm:justify-end">
            <button type="button" onClick={() => setShowRatesModal(true)} className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card text-[12px] font-semibold text-[#1E293B] dark:text-text-primary transition hover:bg-[#F8FAFC] dark:hover:bg-bg-secondary shadow-[0_1px_3px_rgba(15,23,42,0.04)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><Info className="h-3.5 w-3.5 text-[#2563EB] dark:text-blue-400" aria-hidden="true" /> Model Rates</button>
            <button type="button" onClick={() => { fetchSummary(); fetchTransactions(pagination.page); }} disabled={loading} aria-label="Refresh wallet and transactions" className="inline-flex items-center justify-center p-2 rounded-xl border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card text-[#334155] dark:text-text-secondary transition hover:bg-[#F8FAFC] dark:hover:bg-bg-secondary shadow-[0_1px_3px_rgba(15,23,42,0.04)] disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin text-[#2563EB]" : ""}`} /></button>
            <button type="button" onClick={() => { setRechargeError(""); setShowRechargeModal(true); }} className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-[12px] font-semibold text-white shadow-[0_2px_8px_rgba(37,99,235,0.28)] transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><PlusCircle className="h-3.5 w-3.5" aria-hidden="true" /> Recharge Wallet</button>
          </div>
        </header>

        <section aria-label="Wallet summary" className="grid gap-3.5 md:grid-cols-3">
          <article className="flex items-center gap-3.5 rounded-[16px] border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card p-4 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] dark:bg-emerald-500/15 text-[#0F9D78] dark:text-emerald-400"><Wallet className="h-5 w-5" aria-hidden="true" /></div>
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="text-[12px] font-semibold text-[#334155] dark:text-text-secondary">Available Wallet Balance</p><span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] dark:bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live</span></div><p className="mt-0.5 text-[22px] font-extrabold text-[#0F9D78] dark:text-emerald-400 tabular-nums leading-tight">{formatInr(wallet.balanceInr, 2)}</p><p className="mt-0.5 text-[11px] text-[#64748B] dark:text-text-secondary">Usable for AI features</p></div>
          </article>
          <article className="flex items-center gap-3.5 rounded-[16px] border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card p-4 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] dark:bg-blue-500/15 text-[#2563EB] dark:text-blue-400"><ArrowDownLeft className="h-5 w-5" aria-hidden="true" /></div>
            <div><p className="text-[12px] font-semibold text-[#334155] dark:text-text-secondary">Total Credited / Recharged</p><p className="mt-0.5 text-[22px] font-extrabold text-[#2563EB] dark:text-blue-400 tabular-nums leading-tight">{formatInr(wallet.totalCreditedInr, 2)}</p><p className="mt-0.5 text-[11px] text-[#64748B] dark:text-text-secondary">Wallet recharges and package credits</p></div>
          </article>
          <article className="flex items-center gap-3.5 rounded-[16px] border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card p-4 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400"><Layers className="h-5 w-5" aria-hidden="true" /></div>
            <div><p className="text-[12px] font-semibold text-[#334155] dark:text-text-secondary">Total AI Usage Deducted</p><p className="mt-0.5 text-[22px] font-extrabold text-rose-600 dark:text-rose-400 tabular-nums leading-tight">{formatInr(wallet.totalDeductedInr, 4)}</p><p className="mt-0.5 text-[11px] text-[#64748B] dark:text-text-secondary">Usage deductions across AI features</p></div>
          </article>
        </section>

        <div className="flex items-center gap-2 rounded-[14px] border border-[#E2E8F0] dark:border-blue-500/20 bg-[#EFF6FF] dark:bg-blue-500/10 px-4 py-2.5 text-[12px] text-[#1E3A8A] dark:text-blue-200"><Info className="h-4 w-4 shrink-0 text-[#2563EB] dark:text-blue-400" aria-hidden="true"/><p>Wallet recharge has a ₹100 minimum amount.</p></div>

        <section className="w-full rounded-[16px] border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card p-3 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)] sm:p-4">
          <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Wallet transaction type">
            {[{ id: "all", label: "All Transactions" }, { id: "credit", label: "Recharges & Credits" }, { id: "debit", label: "AI Usage Deductions" }].map((tab) => <button key={tab.id} type="button" role="tab" aria-selected={typeFilter === tab.id} onClick={() => setTypeFilter(tab.id)} className={`min-h-10 shrink-0 rounded-lg px-4 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${typeFilter === tab.id ? "bg-blue-700 text-white shadow-sm" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"}`}>{tab.label}</button>)}
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-[auto_auto_auto_minmax(190px,1fr)] xl:items-center">
            <label className="flex min-h-10 items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300"><span>Feature</span><select aria-label="Filter by feature" value={featureFilter} onChange={(e) => setFeatureFilter(e.target.value)} className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"><option value="all">All Features</option>{Object.entries(FEATURE_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
            <label className="flex min-h-10 items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300"><span>From</span><input aria-label="Start date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200" /></label>
            <label className="flex min-h-10 items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300"><span>To</span><input aria-label="End date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200" /></label>
            <form onSubmit={handleSearchSubmit} className="flex min-w-0 items-center">
              <div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true"/><input aria-label="Search transactions" type="search" placeholder="Search model, order, description…" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="min-h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white" /></div>
              <button type="submit" className="sr-only">Search</button>
            </form>
          </div>

          <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full min-w-[920px] border-collapse text-left">
              <thead><tr className="bg-slate-50 text-[11px] font-bold text-slate-700 dark:bg-slate-800/80 dark:text-slate-300"><th scope="col" className="px-3 py-2.5">Date &amp; Time</th><th scope="col" className="px-3 py-2.5">Type</th><th scope="col" className="px-3 py-2.5">Description / Source</th><th scope="col" className="px-3 py-2.5">Model</th><th scope="col" className="px-3 py-2.5 text-right">Tokens (In / Out)</th><th scope="col" className="px-3 py-2.5 text-right">Amount</th><th scope="col" className="px-3 py-2.5 text-right">Balance After</th></tr></thead>
              <tbody className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
                {loading ? <tr><td colSpan={7} className="py-12 text-center text-slate-500" role="status"><RefreshCw className="mx-auto mb-2 h-5 w-5 animate-spin text-blue-600"/>Loading wallet transactions…</td></tr> : transactionError ? <tr><td colSpan={7} className="py-10 text-center" role="alert"><p className="font-semibold text-rose-700 dark:text-rose-300">Wallet history could not load</p><p className="mt-1 text-slate-600 dark:text-slate-400">{transactionError}</p><button type="button" onClick={() => fetchTransactions(pagination.page)} className="mt-3 min-h-10 rounded-lg border border-slate-200 px-4 font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">Try again</button></td></tr> : transactions.length === 0 ? <tr><td colSpan={7} className="py-12 text-center text-slate-500 dark:text-slate-400"><Wallet className="mx-auto mb-2 h-7 w-7 text-slate-400"/><p className="font-semibold text-slate-700 dark:text-slate-300">No wallet transactions found</p><p className="mt-1 text-xs">Credits and AI usage deductions will appear here.</p></td></tr> : transactions.map((tx) => {
                  const isCredit = tx.type === "credit";
                  return <tr key={tx.id || tx._id} className="transition hover:bg-blue-50/40 dark:hover:bg-slate-800/50">
                    <td className="whitespace-nowrap px-3 py-2.5 text-slate-700 dark:text-slate-300">{formatDate(tx.createdAt)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">{isCredit ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"><ArrowDownLeft className="h-3 w-3"/>Credit</span> : <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-[10px] font-bold text-rose-800 dark:bg-rose-900/40 dark:text-rose-200"><ArrowUpRight className="h-3 w-3"/>Debit</span>}</td>
                    <td className="max-w-sm px-3 py-2.5"><div className="font-semibold text-slate-900 dark:text-white">{FEATURE_LABELS[tx.feature] || CATEGORY_LABELS[tx.category] || tx.category}</div><div className="truncate text-[11px] text-slate-600 dark:text-slate-400" title={tx.description || tx.orderId}>{tx.description || (tx.orderId ? `Order: ${tx.orderId}` : "—")}</div></td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-slate-700 dark:text-slate-300">{tx.model || "—"}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-[11px] text-slate-700 dark:text-slate-300">{tx.totalTokens > 0 ? `${(tx.inputTokens || 0).toLocaleString("en-IN")} / ${(tx.outputTokens || 0).toLocaleString("en-IN")}` : "—"}</td>
                    <td className={`whitespace-nowrap px-3 py-2.5 text-right font-mono font-bold ${isCredit ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"}`}>{isCredit ? "+" : "−"}{formatInr(tx.amountInr, isCredit ? 2 : 6)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-semibold text-slate-900 dark:text-white">{formatInr(tx.balanceAfterInr, 4)}</td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex flex-col gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex items-center gap-2">Show <select value={pagination.limit} onChange={(e) => { const limit = Number(e.target.value); setPagination((prev) => ({ ...prev, limit })); fetchTransactions(1, limit); }} className="min-h-9 rounded-lg border border-slate-200 bg-white px-2.5 font-semibold text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"><option value={10}>10</option><option value={20}>20</option><option value={50}>50</option></select> per page</label>
            <span className="text-center" aria-live="polite">Showing {pagination.total === 0 ? 0 : Math.min((pagination.page - 1) * pagination.limit + 1, pagination.total)} – {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} transactions</span>
            <div className="flex items-center justify-center gap-2">
              <button type="button" disabled={pagination.page <= 1 || loading} onClick={() => fetchTransactions(pagination.page - 1)} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 font-medium disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700"><ChevronLeft className="h-3.5 w-3.5"/>Previous</button>
              <span className="inline-flex h-9 min-w-9 items-center justify-center rounded-lg bg-blue-700 px-3 font-bold text-white">{pagination.page}</span>
              <button type="button" disabled={pagination.page >= pagination.totalPages || loading} onClick={() => fetchTransactions(pagination.page + 1)} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 font-medium disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700">Next<ChevronRight className="h-3.5 w-3.5"/></button>
            </div>
          </div>
      </section>
      {showRechargeModal && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowRechargeModal(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="wallet-recharge-title" className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="flex items-start justify-between gap-3"><div><h2 id="wallet-recharge-title" className="text-lg font-extrabold text-slate-950 dark:text-white">Recharge Wallet</h2><p className="mt-2 text-sm leading-5 text-slate-600 dark:text-slate-400">Add credits to your AI wallet to continue using SalesBuster AI features.</p></div><button type="button" onClick={() => setShowRechargeModal(false)} aria-label="Close wallet recharge dialog" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-slate-800"><X className="h-4 w-4"/></button></div>
          <form onSubmit={handleRechargeSubmit} className="mt-5 space-y-4">
            <div><label htmlFor="wallet-recharge-amount" className="mb-2 block text-sm font-bold text-slate-900 dark:text-slate-100">Recharge Amount (INR)</label><div className="flex min-h-11 items-center rounded-lg border border-slate-200 bg-white px-3 focus-within:ring-2 focus-within:ring-blue-500 dark:border-slate-700 dark:bg-slate-950"><span className="mr-2 text-slate-500">₹</span><input id="wallet-recharge-amount" type="number" min={100} step={50} value={rechargeAmount} onChange={(e) => setRechargeAmount(e.target.value)} className="min-w-0 flex-1 bg-transparent text-base font-semibold text-slate-900 outline-none dark:text-white" /></div><p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">Minimum ₹100</p></div>
            {rechargeError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">{rechargeError}</p>}
            <button type="submit" disabled={recharging} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">{recharging ? <RefreshCw className="h-4 w-4 animate-spin"/> : <Wallet className="h-4 w-4"/>}{recharging ? "Starting Checkout…" : "Pay with Cashfree"}</button>
          </form>
        </section>
      </div>}
      {/* Model Rates Modal */}
      {showRatesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Info className="w-5 h-5 text-blue-600" />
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
      </main>
    </div>
  );
}
