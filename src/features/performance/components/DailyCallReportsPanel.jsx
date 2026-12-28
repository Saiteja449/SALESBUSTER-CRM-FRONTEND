import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneOutgoing,
  PhoneMissed,
  PhoneOff,
  Clock,
  TrendingUp,
  FileText,
  ChevronDown,
  ChevronRight,
  Mic,
  ExternalLink,
  User,
  UserPlus,
  X,
  Sparkles,
} from "lucide-react";
import axios from "axios";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import { formatDate } from "../../../shared/lib/helpers.js";

const formatTalkTime = (seconds) => {
  if (!seconds) return "0m";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return mins > 0 ? `${mins}m` : `${seconds}s`;
};

const RANGE_LABELS = {
  today: "Today",
  "7d": "Last 7 Days",
  "30d": "Last 30 Days",
  all: "All Time",
};

export default function DailyCallReportsPanel({
  repId = "all",
  repName = "",
  dateRange = "30d",
  customDateRange = { from: "", to: "" },
  salesReps = [],
}) {
  const navigate = useNavigate();
  const isAllReps = !repId || repId === "all";

  const [analytics, setAnalytics] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [expandedRows, setExpandedRows] = useState({});
  const [dailyLeadsByRow, setDailyLeadsByRow] = useState({});
  const [addingLeadKey, setAddingLeadKey] = useState(null);
  const [leadCallFilter, setLeadCallFilter] = useState("all");
  const [selectedRecordingModal, setSelectedRecordingModal] = useState(null);

  const formatCallTime = (dt) => {
    if (!dt) return "";
    try {
      return new Date(dt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  };

  const getRowKey = (rowRepId, dateStr) => `${rowRepId}::${dateStr}`;

  const fetchDailyLeadsForRow = async (rowRepId, dateStr) => {
    if (!rowRepId || !dateStr) return;
    const rowKey = getRowKey(rowRepId, dateStr);
    setDailyLeadsByRow((prev) => ({
      ...prev,
      [rowKey]: { ...(prev[rowKey] || {}), loading: true, error: null },
    }));
    try {
      const res = await axios.get(API_ENDPOINTS.ANALYTICS.DAILY_LEADS(rowRepId), {
        params: { date: dateStr },
      });
      setDailyLeadsByRow((prev) => ({
        ...prev,
        [rowKey]: {
          loading: false,
          error: null,
          data: res.data?.data || [],
          totalLeads: res.data?.totalLeads ?? (res.data?.data?.length || 0),
          totalCalls: res.data?.totalCalls ?? 0,
          totalRecordings: res.data?.totalRecordings ?? 0,
        },
      }));
    } catch (err) {
      setDailyLeadsByRow((prev) => ({
        ...prev,
        [rowKey]: {
          loading: false,
          error:
            err.response?.data?.message ||
            "Failed to load lead calls for this date.",
          data: [],
        },
      }));
    }
  };

  const handleAddAsLead = async (leadItem, rowRepId, dateStr) => {
    const phone = String(leadItem?.leadPhone || "").trim();
    if (!phone) return;
    const key = `${rowRepId}-${dateStr}-${phone}`;
    setAddingLeadKey(key);
    try {
      const digits = phone.replace(/\D/g, "");
      const fallbackName =
        digits.length >= 4 ? `Caller ${digits.slice(-4)}` : "New Call Lead";
      const name =
        leadItem.leadName &&
        leadItem.leadName !== phone &&
        leadItem.leadName !== "Unknown Caller"
          ? leadItem.leadName
          : fallbackName;
      await axios.post(API_ENDPOINTS.LEADS.BASE, {
        name,
        phone,
        source: "Call",
        status: "New",
        assignedTo: rowRepId || undefined,
      });
      await fetchDailyLeadsForRow(rowRepId, dateStr);
    } catch (err) {
      console.error("Failed to create lead from call:", err);
    } finally {
      setAddingLeadKey(null);
    }
  };

  const toggleRowDropdown = (rowRepId, dateStr) => {
    if (!rowRepId || !dateStr) return;
    const rowKey = getRowKey(rowRepId, dateStr);
    const isCurrentlyOpen = !!expandedRows[rowKey];
    setExpandedRows((prev) => ({ ...prev, [rowKey]: !isCurrentlyOpen }));
    if (!isCurrentlyOpen) {
      const cached = dailyLeadsByRow[rowKey];
      if (!cached || cached.error) {
        fetchDailyLeadsForRow(rowRepId, dateStr);
      }
    }
  };

  useEffect(() => {
    let isActive = true;
    setAnalytics([]);
    setExpandedRows({});
    setDailyLeadsByRow({});
    setLoadError("");

    const targets = isAllReps
      ? salesReps
      : [{ id: repId, name: repName || "Representative" }];

    if (!targets || targets.length === 0) {
      setIsLoading(false);
      return;
    }

    if (
      dateRange === "custom" &&
      (!customDateRange?.from || !customDateRange?.to)
    ) {
      setIsLoading(false);
      return;
    }

    const fetchAnalytics = async () => {
      try {
        setIsLoading(true);
        const queryParams = { range: dateRange };
        if (
          dateRange === "custom" &&
          customDateRange?.from &&
          customDateRange?.to
        ) {
          queryParams.from = customDateRange.from;
          queryParams.to = customDateRange.to;
        }
        const results = await Promise.all(
          targets.map(async (rep) => {
            const res = await axios.get(
              `${API_ENDPOINTS.ANALYTICS.BASE}/${rep.id}`,
              { params: queryParams }
            );
            const rows = Array.isArray(res.data?.data) ? res.data.data : [];
            return rows.map((row) => ({
              ...row,
              repId: String(rep.id),
              repName: rep.name || "Representative",
            }));
          })
        );
        if (isActive) {
          setAnalytics(results.flat());
        }
      } catch (error) {
        if (isActive) {
          setLoadError(
            error.response?.data?.message ||
              "We couldn’t load daily call reports. Please try again."
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    fetchAnalytics();
    return () => {
      isActive = false;
    };
  }, [
    repId,
    repName,
    isAllReps,
    salesReps,
    dateRange,
    customDateRange?.from,
    customDateRange?.to,
    reloadToken,
  ]);

  // Merge duplicate (repId, date) rows defensively
  const mergedAnalytics = useMemo(() => {
    const byKey = new Map();
    for (const row of analytics) {
      const dateStr = String(row.date || "").slice(0, 10);
      const key = `${row.repId || repId}::${dateStr || row._id || Math.random()}`;
      if (!byKey.has(key)) {
        byKey.set(key, { ...row, date: dateStr || row.date });
      } else {
        const acc = byKey.get(key);
        acc.totalCalls = (acc.totalCalls || 0) + (row.totalCalls || 0);
        acc.talkTime = (acc.talkTime || 0) + (row.talkTime || 0);
        acc.incoming = (acc.incoming || 0) + (row.incoming || 0);
        acc.outgoing = (acc.outgoing || 0) + (row.outgoing || 0);
        acc.missed = (acc.missed || 0) + (row.missed || 0);
        acc.connected = (acc.connected || 0) + (row.connected || 0);
        acc.rejected = (acc.rejected || 0) + (row.rejected || 0);
        acc.notConnected = (acc.notConnected || 0) + (row.notConnected || 0);
        acc.longestCall = Math.max(acc.longestCall || 0, row.longestCall || 0);
      }
    }
    return Array.from(byKey.values()).sort((a, b) => {
      const dateCmp = String(b.date || "").localeCompare(String(a.date || ""));
      if (dateCmp !== 0) return dateCmp;
      return String(a.repName || "").localeCompare(String(b.repName || ""));
    });
  }, [analytics, repId]);

  const periodSummary = useMemo(() => {
    return mergedAnalytics.reduce(
      (acc, curr) => ({
        totalCalls: acc.totalCalls + (curr.totalCalls || 0),
        talkTime: acc.talkTime + (curr.talkTime || 0),
        incoming: acc.incoming + (curr.incoming || 0),
        outgoing: acc.outgoing + (curr.outgoing || 0),
        missed: acc.missed + (curr.missed || 0),
        connected: acc.connected + (curr.connected || 0),
        rejected: acc.rejected + (curr.rejected || 0),
        notConnected: acc.notConnected + (curr.notConnected || 0),
      }),
      {
        totalCalls: 0,
        talkTime: 0,
        incoming: 0,
        outgoing: 0,
        missed: 0,
        connected: 0,
        rejected: 0,
        notConnected: 0,
      }
    );
  }, [mergedAnalytics]);

  // Aggregate daily call volume across all visible rows by date
  const chartDays = useMemo(() => {
    const totalsByDate = new Map();
    for (const row of mergedAnalytics) {
      const d = String(row.date || "").slice(0, 10);
      if (!d) continue;
      totalsByDate.set(d, (totalsByDate.get(d) || 0) + (row.totalCalls || 0));
    }

    if (dateRange === "all" || dateRange === "custom") {
      return Array.from(totalsByDate.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-14)
        .map(([dateKey, totalCalls]) => ({ dateKey, totalCalls }));
    }

    const daysCount = dateRange === "today" ? 1 : dateRange === "30d" ? 14 : 7;
    return Array.from({ length: daysCount }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (daysCount - 1 - index));
      const dateKey = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      return {
        dateKey,
        totalCalls: totalsByDate.get(dateKey) || 0,
      };
    });
  }, [mergedAnalytics, dateRange]);

  const maxDailyCalls = Math.max(
    1,
    ...chartDays.map((day) => day.totalCalls || 0)
  );

  if (isLoading) {
    return (
      <div className="space-y-4" role="status" aria-live="polite">
        <span className="sr-only">Loading daily call reports</span>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div
              key={index}
              className="h-20 animate-pulse rounded-2xl border border-border-main bg-bg-card"
            />
          ))}
        </div>
        <div className="h-44 animate-pulse rounded-2xl border border-border-main bg-bg-card" />
        <div className="h-64 animate-pulse rounded-2xl border border-border-main bg-bg-card" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div
        className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800"
        role="alert"
      >
        <p className="font-semibold">Couldn’t load reports</p>
        <p className="mt-1">{loadError}</p>
        <button
          type="button"
          onClick={() => setReloadToken((value) => value + 1)}
          className="mt-3 rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs font-semibold hover:bg-rose-100 cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const getNotConnectedCount = (item) =>
    item.notConnectedCount ??
    (Array.isArray(item.calls)
      ? item.calls.filter((c) => c.status === "not-connected").length
      : 0);

  const filterLeadItems = (items = []) => {
    if (leadCallFilter === "connected") {
      return items.filter((item) => (item.connectedCount || 0) > 0);
    }
    if (leadCallFilter === "missed") {
      return items.filter((item) => (item.missedCount || 0) > 0);
    }
    if (leadCallFilter === "not-connected") {
      return items.filter((item) => getNotConnectedCount(item) > 0);
    }
    if (leadCallFilter === "recordings") {
      return items.filter(
        (item) => Array.isArray(item.recordings) && item.recordings.length > 0
      );
    }
    return items;
  };

  const periodLabel =
    dateRange === "custom" && customDateRange?.from && customDateRange?.to
      ? `${customDateRange.from} to ${customDateRange.to}`
      : RANGE_LABELS[dateRange] || "Period";

  const scopeTitle = isAllReps
    ? "All Representatives"
    : repName || "Representative";

  return (
    <div className="space-y-4">
      {/* Period Call Outcome Breakdown */}
      <div className="rounded-2xl border border-border-main bg-bg-card p-4 shadow-xs sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3">
          <div>
            <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              {scopeTitle} — Call Outcomes ({periodLabel})
            </h2>
            <p className="text-xs text-text-secondary ml-7">
              Aggregated call activity for the selected representative and date range
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-8">
          {[
            ["Total Calls", periodSummary.totalCalls, Phone, "border-blue-100 bg-blue-50 text-blue-700"],
            ["Incoming", periodSummary.incoming, PhoneIncoming, "border-emerald-100 bg-emerald-50 text-emerald-700"],
            ["Outgoing", periodSummary.outgoing, PhoneOutgoing, "border-blue-100 bg-blue-50 text-blue-700"],
            ["Connected", periodSummary.connected, PhoneCall, "border-emerald-100 bg-emerald-50 text-emerald-700"],
            ["Missed", periodSummary.missed, PhoneMissed, "border-rose-100 bg-rose-50 text-rose-700"],
            ["Rejected", periodSummary.rejected, PhoneOff, "border-amber-100 bg-amber-50 text-amber-700"],
            ["Not Connected", periodSummary.notConnected, PhoneOff, "border-slate-200 bg-slate-50 text-slate-700"],
            ["Talk Time", formatTalkTime(periodSummary.talkTime), Clock, "border-indigo-100 bg-indigo-50 text-indigo-700"],
          ].map(([label, value, MetricIcon, colors]) => (
            <div
              key={label}
              className={`flex items-center gap-2 rounded-xl border p-2.5 ${colors}`}
            >
              <MetricIcon className="h-4 w-4 shrink-0" />
              <div className="min-w-0">
                <span className="block truncate text-[10px] text-slate-600">
                  {label}
                </span>
                <span className="block truncate text-base font-extrabold text-slate-900">
                  {value}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Call Volume Bar Chart */}
      {chartDays.length > 0 && (
        <section
          className="rounded-2xl border border-border-main bg-bg-card p-4 shadow-xs sm:p-5"
          aria-labelledby="call-volume-heading"
        >
          <div className="mb-4">
            <h2
              id="call-volume-heading"
              className="flex items-center gap-2 text-base font-bold text-text-primary"
            >
              <TrendingUp className="h-5 w-5 text-blue-600" />
              Daily Call Volume
            </h2>
            <p className="ml-7 text-xs text-text-secondary">
              Total calls per day for {scopeTitle.toLowerCase()} ({periodLabel})
            </p>
          </div>
          <div
            className="grid h-40 items-end gap-2 border-b border-border-main px-1 sm:h-48 sm:gap-3 sm:px-4"
            style={{
              gridTemplateColumns: `repeat(${chartDays.length}, minmax(0, 1fr))`,
            }}
            role="img"
            aria-label="Daily call volume chart"
          >
            {chartDays.map((day) => {
              const count = day.totalCalls || 0;
              const barHeight = count
                ? Math.max(8, Math.round((count / maxDailyCalls) * 100))
                : 0;
              const label = new Date(
                `${day.dateKey}T00:00:00`
              ).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              });
              return (
                <div
                  key={day.dateKey}
                  className="flex h-full min-w-0 flex-col items-center justify-end gap-1"
                >
                  <span className="text-[10px] font-bold text-text-primary sm:text-xs">
                    {count || ""}
                  </span>
                  <div className="flex h-[72%] w-full items-end justify-center">
                    <div
                      aria-hidden="true"
                      style={{ height: `${barHeight}%` }}
                      className={`w-full max-w-14 rounded-t-lg ${
                        count ? "bg-blue-500" : "bg-blue-100"
                      }`}
                    />
                  </div>
                  <span className="truncate text-[9px] text-text-secondary sm:text-[11px]">
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Daily Reports Expandable Table */}
      <div className="overflow-hidden rounded-2xl border border-border-main bg-bg-card shadow-xs">
        <div className="border-b border-border-main bg-bg-secondary/20 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-text-primary">
              <FileText className="h-5 w-5 text-blue-600" />
              Daily Reports
            </h2>
            <p className="ml-7 text-xs text-text-secondary">
              Click any row to inspect leads called, call outcomes, and recordings
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label
              htmlFor="daily-call-outcome-filter"
              className="text-xs font-semibold text-text-secondary whitespace-nowrap"
            >
              Lead Call Filter:
            </label>
            <div className="relative">
              <select
                id="daily-call-outcome-filter"
                value={leadCallFilter}
                onChange={(e) => setLeadCallFilter(e.target.value)}
                className="appearance-none rounded-xl border border-[#CBD5E1] dark:border-border-main bg-[#F8FAFC] dark:bg-bg-main hover:border-[#2563EB] pl-3 pr-8 py-1.5 text-xs font-semibold text-[#111827] dark:text-text-primary focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] cursor-pointer"
              >
                <option value="all">All Called Leads</option>
                <option value="connected">Connected Only</option>
                <option value="missed">Missed Only</option>
                <option value="not-connected">Not Connected Only</option>
                <option value="recordings">Has Recording</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#475569] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        </div>

        {mergedAnalytics.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-10 text-center">
            <FileText
              className="h-8 w-8 text-text-secondary/50"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-text-primary">
              No daily reports available
            </p>
            <p className="text-xs text-text-secondary">
              There are no call activity records for {scopeTitle.toLowerCase()} in the selected date range.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead className="border-b border-border-main bg-bg-secondary/60">
                <tr>
                  <th className="px-4 py-3 text-xs font-bold text-text-primary">
                    Date
                  </th>
                  {isAllReps && (
                    <th className="px-4 py-3 text-xs font-bold text-text-primary">
                      Sales Representative
                    </th>
                  )}
                  <th className="px-4 py-3 text-xs font-bold text-text-primary">
                    <Phone className="mr-1 inline h-4 w-4 text-blue-600" />
                    Total Calls
                  </th>
                  <th className="px-4 py-3 text-xs font-bold text-text-primary">
                    <Phone className="mr-1 inline h-4 w-4 text-emerald-600" />
                    Connected
                  </th>
                  <th className="px-4 py-3 text-xs font-bold text-text-primary">
                    <PhoneMissed className="mr-1 inline h-4 w-4 text-rose-600" />
                    Missed
                  </th>
                  <th className="px-4 py-3 text-xs font-bold text-text-primary">
                    <Clock className="mr-1 inline h-4 w-4 text-blue-600" />
                    Talk Time
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-main">
                {mergedAnalytics.map((day, idx) => {
                  const rowRepId = day.repId || repId;
                  const rowKey = getRowKey(rowRepId, day.date || idx);
                  const isExpanded = !!expandedRows[rowKey];
                  const dailyState = dailyLeadsByRow[rowKey];
                  const visibleLeads = filterLeadItems(dailyState?.data || []);

                  return (
                    <React.Fragment key={rowKey}>
                      <tr
                        onClick={() =>
                          day.date && toggleRowDropdown(rowRepId, day.date)
                        }
                        className={`transition-colors ${
                          day.date
                            ? "cursor-pointer hover:bg-brand-secondary/30"
                            : ""
                        } ${isExpanded ? "bg-brand-secondary/20" : ""}`}
                        aria-expanded={isExpanded}
                      >
                        <td className="px-4 py-3 font-medium text-brand-primary">
                          <div className="flex items-center gap-2">
                            {day.date && (
                              <span className="text-brand-primary/60 shrink-0">
                                {isExpanded ? (
                                  <ChevronDown className="w-4 h-4" />
                                ) : (
                                  <ChevronRight className="w-4 h-4" />
                                )}
                              </span>
                            )}
                            <span>{formatDate(day.date)}</span>
                          </div>
                        </td>
                        {isAllReps && (
                          <td className="px-4 py-3 font-semibold text-text-primary text-xs">
                            {day.repName}
                          </td>
                        )}
                        <td className="px-4 py-3">
                          <span className="font-bold text-brand-primary">
                            {day.totalCalls || 0}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded text-xs">
                            {day.connected || 0}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-bold text-red-600 bg-red-500/10 px-2 py-0.5 rounded text-xs">
                            {day.missed || 0}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-brand-primary/80">
                          {formatTalkTime(day.talkTime)}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-bg-main/60">
                          <td
                            colSpan={isAllReps ? 6 : 5}
                            className="px-4 py-4 border-t border-brand-secondary/60"
                          >
                            {dailyState?.loading ? (
                              <div className="flex items-center gap-2 py-4 text-xs text-brand-primary/70">
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-brand-primary" />
                                <span>
                                  Loading leads &amp; recordings for{" "}
                                  {day.repName} on {formatDate(day.date)}...
                                </span>
                              </div>
                            ) : dailyState?.error ? (
                              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-600">
                                <span>{dailyState.error}</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    fetchDailyLeadsForRow(rowRepId, day.date);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/25 font-semibold cursor-pointer"
                                >
                                  Retry
                                </button>
                              </div>
                            ) : visibleLeads.length === 0 ? (
                              <p className="text-xs text-brand-primary/60 py-2">
                                No matching lead-level call logs found for{" "}
                                {formatDate(day.date)}.
                              </p>
                            ) : (
                              <div className="space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                  <div className="flex items-center gap-2 font-semibold text-brand-primary">
                                    <PhoneCall className="w-3.5 h-3.5 text-indigo-500" />
                                    <span>
                                      Leads Called by {day.repName} on{" "}
                                      {formatDate(day.date)}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 text-[11px] font-medium text-brand-primary/70">
                                    <span className="px-2 py-0.5 rounded-full bg-brand-secondary/30">
                                      {dailyState.totalLeads}{" "}
                                      {dailyState.totalLeads === 1
                                        ? "lead"
                                        : "leads"}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600">
                                      {dailyState.totalCalls}{" "}
                                      {dailyState.totalCalls === 1
                                        ? "call"
                                        : "calls"}
                                    </span>
                                    {dailyState.totalRecordings > 0 && (
                                      <span className="px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600">
                                        {dailyState.totalRecordings}{" "}
                                        {dailyState.totalRecordings === 1
                                          ? "recording"
                                          : "recordings"}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="space-y-2">
                                  {visibleLeads.map((leadItem, lIdx) => (
                                    <div
                                      key={
                                        leadItem.leadId ||
                                        leadItem.leadPhone ||
                                        lIdx
                                      }
                                      className="p-3 rounded-xl bg-brand-light border border-brand-secondary/70 space-y-2.5"
                                    >
                                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-600 flex items-center justify-center shrink-0">
                                            <User className="w-4 h-4" />
                                          </div>
                                          <div className="min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                              {leadItem.leadId ? (
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    navigate(
                                                      `/lead-details/${leadItem.leadId}`
                                                    );
                                                  }}
                                                  className="font-bold text-xs text-brand-primary hover:text-indigo-600 inline-flex items-center gap-1 cursor-pointer"
                                                >
                                                  <span className="truncate">
                                                    {leadItem.leadName}
                                                  </span>
                                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                                </button>
                                              ) : (
                                                <span className="font-bold text-xs text-brand-primary truncate">
                                                  {leadItem.leadName}
                                                </span>
                                              )}
                                              {leadItem.leadStatus && (
                                                <span
                                                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                                    leadItem.leadId
                                                      ? "bg-brand-secondary/30 text-brand-primary/80"
                                                      : "bg-amber-500/15 text-amber-700 border border-amber-500/25"
                                                  }`}
                                                >
                                                  {leadItem.leadStatus}
                                                </span>
                                              )}
                                              {!leadItem.leadId &&
                                                leadItem.leadPhone && (
                                                  <button
                                                    type="button"
                                                    disabled={
                                                      addingLeadKey ===
                                                      `${rowRepId}-${day.date}-${leadItem.leadPhone}`
                                                    }
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      handleAddAsLead(
                                                        leadItem,
                                                        rowRepId,
                                                        day.date
                                                      );
                                                    }}
                                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 border border-indigo-500/25 transition-colors cursor-pointer disabled:opacity-50"
                                                  >
                                                    <UserPlus className="w-3 h-3" />
                                                    <span>
                                                      {addingLeadKey ===
                                                      `${rowRepId}-${day.date}-${leadItem.leadPhone}`
                                                        ? "Adding..."
                                                        : "Add as Lead"}
                                                    </span>
                                                  </button>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-3 text-[11px] text-brand-primary/60 mt-0.5">
                                              {leadItem.leadPhone && (
                                                <span>{leadItem.leadPhone}</span>
                                              )}
                                              {leadItem.lastCalledAt && (
                                                <span className="flex items-center gap-1">
                                                  <Clock className="w-3 h-3" />
                                                  Last call:{" "}
                                                  {formatCallTime(
                                                    leadItem.lastCalledAt
                                                  )}
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-xs font-bold">
                                            {leadItem.callsCount}{" "}
                                            {leadItem.callsCount === 1
                                              ? "call"
                                              : "calls"}
                                          </span>
                                          {leadItem.connectedCount > 0 && (
                                            <span className="text-[11px] font-medium text-emerald-600">
                                              {leadItem.connectedCount} connected
                                            </span>
                                          )}
                                          {leadItem.missedCount > 0 && (
                                            <span className="text-[11px] font-medium text-red-500">
                                              {leadItem.missedCount} missed
                                            </span>
                                          )}
                                          {getNotConnectedCount(leadItem) > 0 && (
                                            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                              {getNotConnectedCount(leadItem)} not connected
                                            </span>
                                          )}
                                        </div>
                                      </div>

                                      {Array.isArray(leadItem.recordings) &&
                                        leadItem.recordings.length > 0 && (
                                          <div className="pt-2 border-t border-brand-secondary/50 space-y-2">
                                            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-purple-600">
                                              <Mic className="w-3.5 h-3.5" />
                                              <span>
                                                Call{" "}
                                                {leadItem.recordings.length === 1
                                                  ? "Recording"
                                                  : "Recordings"}{" "}
                                                ({leadItem.recordings.length})
                                              </span>
                                            </div>
                                            <div className="space-y-2">
                                              {leadItem.recordings.map(
                                                (rec, rIdx) => {
                                                  const recKey =
                                                    rec._id ||
                                                    rec.url ||
                                                    `${
                                                      leadItem.leadId || lIdx
                                                    }-${rIdx}`;
                                                  return (
                                                    <div
                                                      key={recKey}
                                                      onClick={(e) =>
                                                        e.stopPropagation()
                                                      }
                                                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg bg-bg-main border border-brand-secondary/50"
                                                    >
                                                      <div className="min-w-0">
                                                        <p className="text-xs font-medium text-brand-primary truncate">
                                                          {rec.name ||
                                                            `Recording #${
                                                              rIdx + 1
                                                            }`}
                                                        </p>
                                                        <p className="text-[10px] text-brand-primary/60">
                                                          {rec.uploadedAt
                                                            ? formatCallTime(
                                                                rec.uploadedAt
                                                              )
                                                            : ""}
                                                          {rec.duration > 0
                                                            ? ` • ${formatTalkTime(
                                                                rec.duration
                                                              )}`
                                                            : ""}
                                                        </p>
                                                      </div>
                                                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                                                        {rec.url ? (
                                                          <audio
                                                            controls
                                                            preload="none"
                                                            src={rec.url}
                                                            className="h-8 w-full sm:w-64 shrink-0"
                                                          />
                                                        ) : (
                                                          <span className="text-[11px] text-brand-primary/50">
                                                            Audio unavailable
                                                          </span>
                                                        )}
                                                        <button
                                                          type="button"
                                                          onClick={() =>
                                                            setSelectedRecordingModal({
                                                              leadName:
                                                                leadItem.leadName ||
                                                                "Lead",
                                                              leadPhone:
                                                                leadItem.leadPhone ||
                                                                "",
                                                              rec,
                                                            })
                                                          }
                                                          className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-purple-600 hover:bg-purple-500/20 dark:text-purple-400 transition-colors cursor-pointer shrink-0"
                                                        >
                                                          <FileText className="h-3.5 w-3.5" />
                                                          <span>Transcription</span>
                                                        </button>
                                                      </div>
                                                    </div>
                                                  );
                                                }
                                              )}
                                            </div>
                                          </div>
                                        )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transcription & Analysis Modal */}
      {selectedRecordingModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setSelectedRecordingModal(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-border-main bg-bg-card shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-border-main px-5 py-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-bold text-text-primary truncate">
                    {selectedRecordingModal.rec.name || "Call Recording"}
                  </h3>
                  {selectedRecordingModal.rec.analysisStatus && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                        selectedRecordingModal.rec.analysisStatus === "completed"
                          ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                          : selectedRecordingModal.rec.analysisStatus === "failed"
                          ? "bg-rose-500/10 text-rose-600 border border-rose-500/20"
                          : "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                      }`}
                    >
                      {selectedRecordingModal.rec.analysisStatus}
                    </span>
                  )}
                </div>
                <p className="text-xs text-text-secondary mt-0.5">
                  {selectedRecordingModal.leadName}
                  {selectedRecordingModal.leadPhone
                    ? ` • ${selectedRecordingModal.leadPhone}`
                    : ""}
                  {selectedRecordingModal.rec.uploadedAt
                    ? ` • ${formatCallTime(selectedRecordingModal.rec.uploadedAt)}`
                    : ""}
                  {selectedRecordingModal.rec.duration > 0
                    ? ` • ${formatTalkTime(selectedRecordingModal.rec.duration)}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecordingModal(null)}
                className="rounded-lg p-1.5 text-text-secondary hover:bg-bg-main hover:text-text-primary transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {selectedRecordingModal.rec.url && (
                <audio
                  controls
                  src={selectedRecordingModal.rec.url}
                  className="w-full h-10"
                />
              )}

              {/* Call Transcription */}
              <div className="space-y-2">
                <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                  <FileText className="h-4 w-4" />
                  <span>Call Transcription</span>
                </h4>
                <div className="rounded-xl border border-border-main bg-bg-main p-4 text-sm leading-relaxed text-text-primary whitespace-pre-wrap">
                  {selectedRecordingModal.rec.transcription
                    ? selectedRecordingModal.rec.transcription
                    : selectedRecordingModal.rec.analysisStatus === "failed"
                    ? selectedRecordingModal.rec.analysisError ||
                      "Transcription failed for this recording."
                    : "No transcription available yet for this recording."}
                </div>
              </div>

              {/* AI Call Analysis */}
              <div className="space-y-2">
                <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  <Sparkles className="h-4 w-4" />
                  <span>AI Call Analysis</span>
                </h4>
                <div className="rounded-xl border border-border-main bg-bg-main p-4 text-sm leading-relaxed text-text-primary whitespace-pre-wrap">
                  {selectedRecordingModal.rec.analysis
                    ? selectedRecordingModal.rec.analysis
                    : selectedRecordingModal.rec.analysisStatus === "failed"
                    ? selectedRecordingModal.rec.analysisError ||
                      "Analysis failed for this recording."
                    : "No AI analysis available yet for this recording."}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end border-t border-border-main px-5 py-3 bg-bg-main/40">
              <button
                type="button"
                onClick={() => setSelectedRecordingModal(null)}
                className="rounded-xl border border-border-main bg-bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-bg-main transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
