import React, { useState, useEffect, useCallback, useMemo } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  TrendingUp,
  RefreshCw,
  Plus,
  FileDown,
  Calendar,
  Filter,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  DollarSign,
  Users,
  UserCheck,
  Percent,
  Layers,
  ArrowUpDown,
  Trash2,
  Edit2,
  AlertCircle,
  BarChart3,
  ExternalLink,
  ChevronDown,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import AddCampaignModal from "../components/AddCampaignModal.jsx";

// Helper: Format Currency in Indian numbering format
const formatCurrency = (val) => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
};

// Helper: Format Number with commas
const formatNumber = (val) => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat("en-IN").format(num);
};

// Helper: Date string offset
const getDateOffset = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
};

export default function MarketingROI() {
  const navigate = useNavigate();
  const [connectionState, setConnectionState] = useState("checking");
  // Filter States
  const [datePreset, setDatePreset] = useState("30days");
  const [fromDate, setFromDate] = useState(getDateOffset(-30));
  const [toDate, setToDate] = useState(getDateOffset(0));
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [campaignFilter, setCampaignFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [comparePeriod, setComparePeriod] = useState(true);

  // Data States
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedTime, setLastSyncedTime] = useState(null);
  const [dashboardData, setDashboardData] = useState({
    metrics: {},
    deltas: {},
    prevMetrics: {},
    timeline: [],
    platforms: [],
    filterOptions: { sources: [], campaigns: [] },
    totalRecords: 0,
  });

  // Table Data States
  const [campaignsList, setCampaignsList] = useState([]);
  const [tableTotals, setTableTotals] = useState({});
  const [sortColumn, setSortColumn] = useState("date");
  const [sortDir, setSortDir] = useState("desc");

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);

  // Active Chart Metric Toggle ("spend" | "leads" | "converted" | "cpl" | "revenue")
  const [activeChartMetric, setActiveChartMetric] = useState("spend");

  useEffect(() => {
    let cancelled = false;
    const checkChannelConnections = async () => {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("salesbuster_token") ||
        localStorage.getItem("kranthi_token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const [whatsappResult, instagramResult] = await Promise.allSettled([
        axios.get(API_ENDPOINTS.WHATSAPP.STATUS, { headers }),
        axios.get(API_ENDPOINTS.INSTAGRAM.STATUS, { headers }),
      ]);

      if (cancelled) return;
      const whatsappKnown = whatsappResult.status === "fulfilled";
      const instagramKnown = instagramResult.status === "fulfilled";
      const whatsappSessions = whatsappKnown
        ? (Array.isArray(whatsappResult.value.data?.sessions)
            ? whatsappResult.value.data.sessions
            : Array.isArray(whatsappResult.value.data)
              ? whatsappResult.value.data
              : [])
        : [];
      const whatsappConnected = whatsappSessions.some((session) =>
        ["connected", "syncing"].includes(String(session?.status || "").toLowerCase())
      );
      const instagramConnected = instagramKnown && Boolean(
        instagramResult.value.data?.isConnected
      );

      if (whatsappConnected || instagramConnected) {
        setConnectionState("connected");
      } else if (whatsappKnown && instagramKnown) {
        setConnectionState("missing");
      } else {
        setConnectionState("error");
      }
    };

    checkChannelConnections();
    return () => { cancelled = true; };
  }, []);

  // 1. Fetch Dashboard Analytics Data
  const fetchDashboardData = useCallback(async () => {
    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("salesbuster_token") ||
        localStorage.getItem("kranthi_token");

      const params = {
        fromDate,
        toDate,
        source: sourceFilter,
        campaign: campaignFilter,
        search: searchQuery,
        compare: comparePeriod ? "true" : "false",
      };

      const res = await axios.get(API_ENDPOINTS.MARKETING_ROI.DASHBOARD, {
        params,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (res.data?.success) {
        setDashboardData(res.data.data);
      }
    } catch (err) {
      console.error("Failed to load ROI dashboard metrics:", err);
    }
  }, [fromDate, toDate, sourceFilter, campaignFilter, searchQuery, comparePeriod]);

  // 2. Fetch Table Records
  const fetchTableRecords = useCallback(async () => {
    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("salesbuster_token") ||
        localStorage.getItem("kranthi_token");

      const params = {
        fromDate,
        toDate,
        source: sourceFilter,
        campaign: campaignFilter,
        search: searchQuery,
        sortColumn,
        sortDir,
      };

      const res = await axios.get(API_ENDPOINTS.MARKETING_ROI.CAMPAIGNS, {
        params,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (res.data?.success) {
        setCampaignsList(res.data.records || []);
        setTableTotals(res.data.totals || {});
      }
    } catch (err) {
      console.error("Failed to load campaign records:", err);
    }
  }, [fromDate, toDate, sourceFilter, campaignFilter, searchQuery, sortColumn, sortDir]);

  // Combined Initial Load
  const refreshAll = useCallback(async () => {
    if (connectionState !== "connected") {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    await Promise.all([fetchDashboardData(), fetchTableRecords()]);
    setIsLoading(false);
  }, [connectionState, fetchDashboardData, fetchTableRecords]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Quick Preset Date Ranges
  const handleSelectPreset = (preset) => {
    setDatePreset(preset);
    const today = new Date();
    if (preset === "today") {
      const d = getDateOffset(0);
      setFromDate(d);
      setToDate(d);
    } else if (preset === "7days") {
      setFromDate(getDateOffset(-7));
      setToDate(getDateOffset(0));
    } else if (preset === "30days") {
      setFromDate(getDateOffset(-30));
      setToDate(getDateOffset(0));
    } else if (preset === "thisMonth") {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1)
        .toISOString()
        .split("T")[0];
      setFromDate(firstDay);
      setToDate(getDateOffset(0));
    } else if (preset === "all") {
      setFromDate("");
      setToDate("");
    }
  };

  // Trigger Platform & CRM Sync
  const handleTriggerSync = async () => {
    setIsSyncing(true);
    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("salesbuster_token") ||
        localStorage.getItem("kranthi_token");

      await axios.post(
        API_ENDPOINTS.MARKETING_ROI.SYNC,
        { fromDate, toDate },
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      setLastSyncedTime(new Date());
      await refreshAll();
    } catch (err) {
      alert("Failed to sync marketing data. Please try again.");
    } finally {
      setIsSyncing(false);
    }
  };

  // CSV Export
  const handleExportCSV = async () => {
    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("salesbuster_token") ||
        localStorage.getItem("kranthi_token");

      const params = new URLSearchParams({
        fromDate,
        toDate,
        source: sourceFilter,
        campaign: campaignFilter,
      }).toString();

      window.open(
        `${API_ENDPOINTS.MARKETING_ROI.EXPORT}?${params}&token=${token}`,
        "_blank"
      );
    } catch {
      alert("Failed to download CSV report.");
    }
  };

  // Delete Campaign Record
  const handleDeleteRecord = async (id) => {
    if (!window.confirm("Are you sure you want to delete this campaign performance record?")) {
      return;
    }
    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("salesbuster_token") ||
        localStorage.getItem("kranthi_token");

      await axios.delete(API_ENDPOINTS.MARKETING_ROI.CAMPAIGN_ITEM(id), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      refreshAll();
    } catch {
      alert("Failed to delete record.");
    }
  };

  // Table Column Sort Click
  const handleSort = (column) => {
    if (sortColumn === column) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortColumn(column);
      setSortDir("desc");
    }
  };

  // Platform Branded Badges
  const renderSourceBadge = (source) => {
    switch (source) {
      case "Google Ads":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            Google Ads
          </span>
        );
      case "Meta Ads":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gradient-to-r from-blue-500/10 to-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            Meta Ads (IG/FB)
          </span>
        );
      case "YouTube":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            YouTube
          </span>
        );
      case "Justdial":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Justdial
          </span>
        );
      case "LinkedIn Ads":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            LinkedIn Ads
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
            {source}
          </span>
        );
    }
  };

  // Delta comparison pill (Google Analytics Style)
  const renderDelta = (delta, invertColor = false) => {
    if (delta === null || delta === undefined || !comparePeriod) return null;
    const isPositive = delta > 0;
    const isNeutral = delta === 0;

    // For cost metrics like CPL/CPCL, negative delta is good (green)
    const isGreen = invertColor ? !isPositive : isPositive;

    return (
      <span
        className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
          isNeutral
            ? "bg-slate-500/10 text-slate-500"
            : isGreen
            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            : "bg-red-500/10 text-red-600 dark:text-red-400"
        }`}
      >
        {!isNeutral && (
          isPositive ? (
            <ArrowUpRight className="w-3 h-3" />
          ) : (
            <ArrowDownRight className="w-3 h-3" />
          )
        )}
        <span>
          {isPositive ? "+" : ""}
          {delta}%
        </span>
      </span>
    );
  };

  const metrics = dashboardData.metrics || {};
  const deltas = dashboardData.deltas || {};
  const timeline = dashboardData.timeline || [];
  const platforms = dashboardData.platforms || [];

  if (connectionState !== "connected") {
    const checking = connectionState === "checking";
    const statusUnavailable = connectionState === "error";
    return (
      <div className="min-h-full bg-bg-main p-4 sm:p-6">
        <div className="mx-auto flex min-h-[55vh] max-w-2xl items-center justify-center">
          <section className="w-full rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-9">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
              {checking ? <RefreshCw className="h-5 w-5 animate-spin" /> : <AlertCircle className="h-5 w-5" />}
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {checking ? "Checking channel connections" : statusUnavailable ? "Couldn’t verify connections" : "Connect a channel to continue"}
            </h1>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600 dark:text-slate-300">
              {checking
                ? "Please wait while we check your organization’s connected channels."
                : statusUnavailable
                  ? "We couldn’t check your organization’s channel status. Try again, or open Channels to review the connection."
                  : "Marketing ROI & Attribution requires at least one connected channel. Connect WhatsApp or Instagram for your organization to access the dashboard."}
            </p>
            {!checking && (
              <button
                type="button"
                onClick={() => navigate("/channels")}
                className="mt-6 inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Go to Channels
              </button>
            )}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-bg-main">
      <div className="p-4 sm:p-5 space-y-3.5 max-w-[1280px] mx-auto antialiased selection:bg-blue-500 selection:text-white">
        {/* 1. TOP HEADER STRIP */}
        <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 pb-0.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#E8F0FE] dark:bg-blue-500/15 border border-[#E2E8F0] dark:border-blue-500/20 flex items-center justify-center text-[#2563EB] dark:text-blue-400 shadow-[0_2px_8px_-2px_rgba(37,99,235,0.16)] shrink-0">
              <TrendingUp className="w-[18px] h-[18px]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <h1 className="text-[20px] sm:text-[21px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.02em] leading-tight">
                  Marketing Investment ROI
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#ECFDF5] dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Attribution
                </span>
              </div>
              <p className="text-[12px] text-[#64748B] dark:text-text-secondary mt-0.5 max-w-3xl">
                Google Analytics style performance tracking, ad platform auto-fetch &amp; CRM conversion metrics
              </p>
            </div>
          </div>

          {/* Top Actions */}
          <div className="flex w-full lg:w-auto flex-wrap items-center gap-2.5 justify-start lg:justify-end">
            {/* Live Sync Button */}
            <button
              type="button"
              onClick={handleTriggerSync}
              disabled={isSyncing}
              className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-bg-card hover:bg-[#F8FAFC] dark:hover:bg-bg-secondary text-[#1E293B] dark:text-text-primary border border-[#E2E8F0] dark:border-border-main text-[12px] font-semibold rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition cursor-pointer disabled:opacity-50"
              title="Auto-fetch ad platform metrics and sync CRM lead conversions"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin text-[#2563EB]" : "text-[#334155] dark:text-text-secondary"}`} />
              <span>{isSyncing ? "Syncing..." : "Sync Platforms"}</span>
            </button>

            {/* Export CSV Button */}
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-bg-card hover:bg-[#F8FAFC] dark:hover:bg-bg-secondary text-[#1E293B] dark:text-text-primary border border-[#E2E8F0] dark:border-border-main text-[12px] font-semibold rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Export CSV</span>
            </button>

            {/* Add Campaign Data (Manual Entry/Override) */}
            <button
              type="button"
              onClick={() => {
                setEditingRecord(null);
                setIsAddModalOpen(true);
              }}
              className="w-full sm:w-auto inline-flex justify-center items-center gap-1.5 px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[12px] font-semibold rounded-xl shadow-[0_2px_8px_rgba(37,99,235,0.28)] transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Campaign Data</span>
            </button>
          </div>
        </header>

      {/* 2. GA4 FILTER & DATE SELECTOR BAR */}
      <div className="min-w-0 bg-white dark:bg-bg-card p-4 rounded-[16px] border border-[#E2E8F0] dark:border-border-main shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)] space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Quick Preset Date Buttons */}
          <div className="flex min-w-0 items-center flex-wrap gap-1.5">
            <span className="text-xs font-medium text-text-secondary mr-1">Date Range:</span>
            {[
              { id: "today", label: "Today" },
              { id: "7days", label: "Last 7 Days" },
              { id: "30days", label: "Last 30 Days" },
              { id: "thisMonth", label: "This Month" },
              { id: "all", label: "All Time" },
            ].map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  datePreset === preset.id
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-bg-secondary hover:bg-border-main text-text-secondary hover:text-text-primary"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Custom Date Inputs */}
          <div className="flex min-w-0 items-center gap-2 flex-wrap">
            <div className="flex max-w-full items-center gap-1.5 text-xs text-text-secondary">
              <Calendar className="w-3.5 h-3.5" />
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setDatePreset("custom");
                  setFromDate(e.target.value);
                }}
                className="min-w-0 w-[112px] sm:w-auto px-2 py-1 bg-bg-secondary border border-border-main rounded-lg text-xs text-text-primary outline-none focus:ring-1 focus:ring-blue-500"
              />
              <span>to</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setDatePreset("custom");
                  setToDate(e.target.value);
                }}
                className="min-w-0 w-[112px] sm:w-auto px-2 py-1 bg-bg-secondary border border-border-main rounded-lg text-xs text-text-primary outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {/* Compare Toggle */}
            <label className="flex items-center gap-1.5 text-xs text-text-secondary cursor-pointer select-none ml-2">
              <input
                type="checkbox"
                checked={comparePeriod}
                onChange={(e) => setComparePeriod(e.target.checked)}
                className="rounded border-border-main text-blue-600 focus:ring-blue-500"
              />
              <span>Compare vs prior period</span>
            </label>
          </div>
        </div>

        {/* Secondary Filter Row: Source, Campaign, Search Keyword */}
        <div className="pt-3 border-t border-border-main/50 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Source Dropdown */}
          <div>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="w-full px-3 py-1.5 bg-bg-secondary border border-border-main rounded-xl text-xs text-text-primary outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="ALL">All Advertising Sources</option>
              <option value="Google Ads">Google Ads</option>
              <option value="Meta Ads">Meta Ads (Instagram & FB)</option>
              <option value="YouTube">YouTube</option>
              <option value="Justdial">Justdial</option>
              <option value="LinkedIn Ads">LinkedIn Ads</option>
              <option value="Custom">Custom / Offline</option>
            </select>
          </div>

          {/* Campaign Dropdown */}
          <div>
            <select
              value={campaignFilter}
              onChange={(e) => setCampaignFilter(e.target.value)}
              className="w-full px-3 py-1.5 bg-bg-secondary border border-border-main rounded-xl text-xs text-text-primary outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="ALL">All Campaigns</option>
              {(dashboardData.filterOptions?.campaigns || []).map((cmp) => (
                <option key={cmp} value={cmp}>
                  {cmp}
                </option>
              ))}
            </select>
          </div>

          {/* Search Keyword */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-text-secondary pointer-events-none" />
            <input
              type="text"
              placeholder="Filter by campaign name or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-bg-secondary border border-border-main rounded-xl text-xs text-text-primary outline-none focus:ring-1 focus:ring-blue-500 placeholder:text-text-secondary"
            />
          </div>
        </div>
      </div>

      {/* 3. GA4 STYLE SCORECARD CARDS (TOP METRIC GRID) */}
      <div className="grid min-w-0 grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-3.5">
        {/* Card 1: Total Spend */}
        <div className="bg-bg-card p-4 rounded-2xl border border-border-main shadow-xs flex flex-col justify-between hover:border-border-main/80 transition group">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Spend</span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <DollarSign className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl font-bold text-text-primary tracking-tight">
              {formatCurrency(metrics.totalSpend || 0)}
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-text-secondary">
              {renderDelta(deltas.spendDelta)}
              <span>vs prior period</span>
            </div>
          </div>
        </div>

        {/* Card 2: Total CRM Leads */}
        <div className="bg-bg-card p-4 rounded-2xl border border-border-main shadow-xs flex flex-col justify-between hover:border-border-main/80 transition group">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Leads</span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <Users className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl font-bold text-text-primary tracking-tight">
              {formatNumber(metrics.totalLeads || 0)}
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-text-secondary">
              {renderDelta(deltas.leadsDelta)}
              <span>Inquiries generated</span>
            </div>
          </div>
        </div>

        {/* Card 3: Converted Leads (Customers) */}
        <div className="bg-bg-card p-4 rounded-2xl border border-border-main shadow-xs flex flex-col justify-between hover:border-border-main/80 transition group">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-[11px] font-bold uppercase tracking-wider">Converted</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <UserCheck className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl font-bold text-text-primary tracking-tight">
              {formatNumber(metrics.totalConverted || 0)}
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-text-secondary">
              {renderDelta(deltas.convertedDelta)}
              <span>Qualified deals</span>
            </div>
          </div>
        </div>

        {/* Card 4: Conversion Rate % */}
        <div className="bg-bg-card p-4 rounded-2xl border border-border-main shadow-xs flex flex-col justify-between hover:border-border-main/80 transition group">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-[11px] font-bold uppercase tracking-wider">Conv. Rate</span>
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <Percent className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl font-bold text-text-primary tracking-tight">
              {metrics.conversionRate || 0}%
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-text-secondary">
              {renderDelta(deltas.convRateDelta)}
              <span>Lead to deal ratio</span>
            </div>
          </div>
        </div>

        {/* Card 5: Average Cost Per Lead (CPL) */}
        <div className="bg-bg-card p-4 rounded-2xl border border-border-main shadow-xs flex flex-col justify-between hover:border-border-main/80 transition group">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-[11px] font-bold uppercase tracking-wider">Avg. CPL</span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <DollarSign className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl font-bold text-text-primary tracking-tight">
              {formatCurrency(metrics.avgCPL || 0)}
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-text-secondary">
              {renderDelta(deltas.cplDelta, true)}
              <span>Cost per inquiry</span>
            </div>
          </div>
        </div>

        {/* Card 6: Cost Per Converted Lead (CPCL) */}
        <div className="bg-bg-card p-4 rounded-2xl border border-border-main shadow-xs flex flex-col justify-between hover:border-border-main/80 transition group">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-[11px] font-bold uppercase tracking-wider">Avg. CPCL</span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl font-bold text-text-primary tracking-tight">
              {formatCurrency(metrics.avgCPCL || 0)}
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-text-secondary">
              {renderDelta(deltas.cpclDelta, true)}
              <span>Acquisition cost</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bonus Summary Strip: Revenue Generated & ROAS */}
      <div className="p-3.5 bg-gradient-to-r from-blue-500/10 via-blue-500/10 to-emerald-500/10 border border-border-main rounded-2xl flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold">
            ₹
          </div>
          <span className="text-text-secondary">
            Closed Deal Revenue:{" "}
            <strong className="text-text-primary text-sm">
              {formatCurrency(metrics.totalRevenue || 0)}
            </strong>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-text-secondary">
            Return on Ad Spend (ROAS):{" "}
            <strong className="text-emerald-600 dark:text-emerald-400 font-bold text-sm">
              {metrics.roas || 0}%
            </strong>
          </span>
          {renderDelta(deltas.roasDelta)}
        </div>
      </div>

      {/* 4. GA4 INTERACTIVE TIMELINE CHART & PLATFORM BREAKDOWN */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Recharts Area Chart (GA4 Timeline) */}
        <div className="min-w-0 bg-bg-card p-4 sm:p-5 rounded-2xl border border-border-main shadow-xs lg:col-span-2 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-500" />
                Performance Timeline Explorer
              </h2>
              <p className="text-[11px] text-text-secondary">
                Daily trend analysis across advertising platforms
              </p>
            </div>

            {/* Metric Switcher Tabs */}
            <div className="flex max-w-full flex-wrap items-center gap-1 p-1 bg-bg-secondary rounded-xl text-xs border border-border-main">
              {[
                { id: "spend", label: "Spend (₹)" },
                { id: "leads", label: "Leads" },
                { id: "converted", label: "Converted" },
                { id: "cpl", label: "CPL (₹)" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveChartMetric(m.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                    activeChartMetric === m.id
                      ? "bg-bg-card text-text-primary shadow-xs"
                      : "text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Area Chart Container */}
          <div className="w-full min-w-0 h-56 pt-2">
            {timeline.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-text-secondary">
                No timeline data available for selected period.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timeline} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorMetric" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(150,150,150,0.15)" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: "currentColor" }}
                    stroke="rgba(150,150,150,0.3)"
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "currentColor" }}
                    stroke="rgba(150,150,150,0.3)"
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--color-bg-card, #ffffff)",
                      borderColor: "var(--color-border-main, #e2e8f0)",
                      borderRadius: "12px",
                      fontSize: "12px",
                      boxShadow: "0 10px 25px -5px rgba(0,0,0,0.1)",
                    }}
                    formatter={(val) => [
                      activeChartMetric === "spend" || activeChartMetric === "cpl"
                        ? formatCurrency(val)
                        : formatNumber(val),
                      activeChartMetric.toUpperCase(),
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey={
                      activeChartMetric === "spend"
                        ? "spend"
                        : activeChartMetric === "leads"
                        ? "leads"
                        : activeChartMetric === "converted"
                        ? "convertedLeads"
                        : "cpl"
                    }
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorMetric)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Right: Spend Share & Platform Efficiency Breakdown */}
        <div className="min-w-0 bg-bg-card p-4 sm:p-5 rounded-2xl border border-border-main shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-text-primary flex items-center justify-between mb-1">
              <span>Platform Budget Share</span>
              <span className="text-[11px] font-normal text-text-secondary">% of Total</span>
            </h2>
            <p className="text-[11px] text-text-secondary mb-4">
              Budget allocation and CPL efficiency
            </p>

            <div className="space-y-3.5">
              {platforms.map((p) => {
                let barColor = "bg-slate-500";
                if (p.source === "Google Ads") barColor = "bg-blue-500";
                if (p.source === "Meta Ads") barColor = "bg-blue-500";
                if (p.source === "YouTube") barColor = "bg-red-500";
                if (p.source === "Justdial") barColor = "bg-amber-500";
                if (p.source === "LinkedIn Ads") barColor = "bg-blue-500";

                return (
                  <div key={p.source} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 font-medium text-text-primary">
                        <span>{p.source}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-text-primary">{p.shareOfSpend}%</span>
                        <span className="text-text-secondary text-[11px] ml-1">
                          ({formatCurrency(p.spend)})
                        </span>
                      </div>
                    </div>
                    {/* Progress Bar */}
                    <div className="w-full bg-bg-secondary rounded-full h-2 overflow-hidden">
                      <div
                        className={`${barColor} h-2 rounded-full transition-all duration-500`}
                        style={{ width: `${Math.min(p.shareOfSpend, 100)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-text-secondary pt-0.5">
                      <span>{p.leads} Leads</span>
                      <span>Avg. CPL: {formatCurrency(p.cpl)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-border-main text-[11px] text-text-secondary text-center">
            Attributed across {campaignsList.length} campaign entries
          </div>
        </div>
      </div>

      {/* 5. CAMPAIGN PERFORMANCE TABLE */}
      <div className="bg-bg-card rounded-2xl border border-border-main shadow-xs overflow-hidden">
        {/* Table Header Controls */}
        <div className="p-4 sm:p-5 border-b border-border-main flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-text-primary">Campaign Performance Details</h2>
            <p className="text-xs text-text-secondary">
              Daily spend, CRM leads generated, conversion cost, and deal closing revenue
            </p>
          </div>
          <div className="text-xs text-text-secondary">
            Showing <strong className="text-text-primary">{campaignsList.length}</strong> matching entries
          </div>
        </div>

        {/* Scrollable Table */}
        <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
          <table className="w-full min-w-[900px] text-left text-xs text-text-primary border-collapse">
            <thead className="bg-bg-secondary/70 text-text-secondary font-semibold sticky top-0 z-10 border-b border-border-main backdrop-blur-xs">
              <tr>
                <th
                  onClick={() => handleSort("date")}
                  className="py-3 px-4 cursor-pointer hover:text-text-primary select-none whitespace-nowrap"
                >
                  <div className="flex items-center gap-1">
                    <span>Date</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort("source")}
                  className="py-3 px-4 cursor-pointer hover:text-text-primary select-none whitespace-nowrap"
                >
                  <div className="flex items-center gap-1">
                    <span>Source</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort("campaignName")}
                  className="py-3 px-4 cursor-pointer hover:text-text-primary select-none"
                >
                  <div className="flex items-center gap-1">
                    <span>Campaign Name</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort("spend")}
                  className="py-3 px-4 text-right cursor-pointer hover:text-text-primary select-none whitespace-nowrap"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Amount Spent</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort("leads")}
                  className="py-3 px-4 text-right cursor-pointer hover:text-text-primary select-none whitespace-nowrap"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Leads</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort("converted")}
                  className="py-3 px-4 text-right cursor-pointer hover:text-text-primary select-none whitespace-nowrap"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Converted</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3 px-4 text-right select-none whitespace-nowrap">Conv. %</th>
                <th
                  onClick={() => handleSort("cpl")}
                  className="py-3 px-4 text-right cursor-pointer hover:text-text-primary select-none whitespace-nowrap"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>CPL</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort("cpcl")}
                  className="py-3 px-4 text-right cursor-pointer hover:text-text-primary select-none whitespace-nowrap"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>CPCL</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3 px-4 text-right select-none whitespace-nowrap">Revenue</th>
                <th className="py-3 px-4 text-center select-none whitespace-nowrap">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border-main/50">
              {campaignsList.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-text-secondary">
                    <div className="max-w-xs mx-auto space-y-2">
                      <Layers className="w-8 h-8 text-text-secondary/40 mx-auto" />
                      <p className="font-semibold text-text-primary">No campaigns found</p>
                      <p className="text-[11px]">
                        Try adjusting your date range, search query, or add a new campaign entry.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                campaignsList.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-bg-secondary/50 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-text-secondary whitespace-nowrap">
                      {item.date}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {renderSourceBadge(item.source)}
                    </td>
                    <td className="py-3 px-4 font-medium text-text-primary max-w-xs truncate">
                      {item.campaignName}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-text-primary whitespace-nowrap">
                      {formatCurrency(item.spend)}
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-text-primary whitespace-nowrap">
                      {formatNumber(item.leads)}
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-text-primary whitespace-nowrap">
                      {formatNumber(item.convertedLeads)}
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-text-secondary whitespace-nowrap">
                      {item.leads > 0 ? `${item.convRate}%` : "-"}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                      {item.cpl !== null ? formatCurrency(item.cpl) : "-"}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                      {item.cpcl !== null ? formatCurrency(item.cpcl) : "-"}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                      {item.revenue > 0 ? formatCurrency(item.revenue) : "-"}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingRecord(item);
                            setIsAddModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-text-secondary hover:text-blue-600 hover:bg-blue-500/10 transition cursor-pointer"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRecord(item.id)}
                          className="p-1.5 rounded-lg text-text-secondary hover:text-red-500 hover:bg-red-500/10 transition cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>

            {/* Totals / Weighted Average Foot Row */}
            {campaignsList.length > 0 && (
              <tfoot className="bg-bg-secondary font-bold text-text-primary border-t-2 border-border-main sticky bottom-0 z-10 shadow-xs">
                <tr>
                  <td colSpan={3} className="py-3 px-4 text-[11px] uppercase tracking-wider">
                    Totals / Weighted Avg
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {formatCurrency(tableTotals.totalSpend || 0)}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {formatNumber(tableTotals.totalLeads || 0)}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {formatNumber(tableTotals.totalConverted || 0)}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {tableTotals.conversionRate || 0}%
                  </td>
                  <td className="py-3 px-4 text-right text-blue-600 dark:text-blue-400 whitespace-nowrap">
                    {formatCurrency(tableTotals.avgCPL || 0)}
                  </td>
                  <td className="py-3 px-4 text-right text-blue-600 dark:text-blue-400 whitespace-nowrap">
                    {formatCurrency(tableTotals.avgCPCL || 0)}
                  </td>
                  <td className="py-3 px-4 text-right text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                    {formatCurrency(tableTotals.totalRevenue || 0)}
                  </td>
                  <td className="py-3 px-4" />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Add / Edit Campaign Modal */}
      <AddCampaignModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingRecord(null);
        }}
        initialData={editingRecord}
        onSaved={refreshAll}
        availableCampaigns={dashboardData.filterOptions?.campaigns || []}
      />
      </div>
    </div>
  );
}
