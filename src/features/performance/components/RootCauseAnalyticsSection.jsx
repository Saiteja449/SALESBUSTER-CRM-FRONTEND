import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Clock,
  PhoneCall,
  PhoneMissed,
  PhoneOff,
  Users,
  TrendingDown,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid,
  Cell,
} from "recharts";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import { getLocalTodayDateString } from "../../../shared/lib/helpers.js";

const SEVERITY_CONFIG = {
  critical: {
    border: "border-rose-200 dark:border-rose-500/30",
    bg: "bg-rose-50/70 dark:bg-rose-500/10",
    badge: "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
    iconColor: "text-rose-600 dark:text-rose-400",
    Icon: AlertTriangle,
  },
  warning: {
    border: "border-amber-200 dark:border-amber-500/30",
    bg: "bg-amber-50/70 dark:bg-amber-500/10",
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
    iconColor: "text-amber-600 dark:text-amber-400",
    Icon: AlertCircle,
  },
  info: {
    border: "border-emerald-200 dark:border-emerald-500/30",
    bg: "bg-emerald-50/70 dark:bg-emerald-500/10",
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    Icon: CheckCircle2,
  },
};

const LOSS_BAR_COLORS = [
  "#EF4444",
  "#F97316",
  "#F59E0B",
  "#EAB308",
  "#3B82F6",
  "#6366F1",
  "#64748B",
];

const formatDuration = (seconds) => {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
};

const formatInr = (val) => `₹${Math.round(Number(val) || 0).toLocaleString("en-IN")}`;

function LossTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  return (
    <div className="bg-bg-card border border-border-main p-2.5 rounded-xl shadow-lg text-xs space-y-1">
      <p className="font-bold text-text-primary">{row.reason}</p>
      <p className="text-text-secondary">
        Leads: <span className="font-bold text-text-primary">{row.count}</span> ({row.percentage}%)
      </p>
      {row.lostValue > 0 && (
        <p className="text-text-secondary">
          Lost Value: <span className="font-bold text-rose-600">{formatInr(row.lostValue)}</span>
        </p>
      )}
    </div>
  );
};

export default function RootCauseAnalyticsSection({
  dateRange = "30d",
  customDateRange = { from: "", to: "" },
}) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [sourceSort, setSourceSort] = useState("total");

  useEffect(() => {
    let active = true;

    if (dateRange === "custom" && (!customDateRange?.from || !customDateRange?.to)) {
      setLoading(false);
      return;
    }

    const params = {
      clientDate: getLocalTodayDateString(),
      range: dateRange || "30d",
    };
    if (dateRange === "custom" && customDateRange?.from && customDateRange?.to) {
      params.from = customDateRange.from;
      params.to = customDateRange.to;
    }

    setLoading(true);
    setError("");

    axios
      .get(API_ENDPOINTS.ANALYTICS.ROOT_CAUSE, { params })
      .then((res) => {
        if (!active) return;
        setData(res.data?.data || null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.message || "Failed to load root cause analytics.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [dateRange, customDateRange?.from, customDateRange?.to, reloadToken]);

  const sortedSources = useMemo(() => {
    const list = [...(data?.sourceQuality || [])];
    if (sourceSort === "conversionRate") {
      return list.sort((a, b) => a.conversionRate - b.conversionRate);
    }
    return list.sort((a, b) => b.total - a.total);
  }, [data?.sourceQuality, sourceSort]);

  if (loading) {
    return (
      <div className="space-y-4" role="status" aria-live="polite">
        <span className="sr-only">Loading root cause analytics</span>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 rounded-2xl border border-border-main bg-bg-card animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="h-72 rounded-2xl border border-border-main bg-bg-card animate-pulse" />
          <div className="h-72 rounded-2xl border border-border-main bg-bg-card animate-pulse" />
        </div>
        <div className="h-64 rounded-2xl border border-border-main bg-bg-card animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-500/10 dark:border-rose-500/30 p-6 text-sm text-rose-800 dark:text-rose-200 flex items-center justify-between gap-4"
      >
        <div>
          <p className="font-bold">Could not load root cause analytics</p>
          <p className="text-xs mt-1">{error}</p>
        </div>
        <button
          type="button"
          onClick={() => setReloadToken((v) => v + 1)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white dark:bg-bg-card px-3 py-2 text-xs font-semibold hover:bg-rose-100 cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const {
    periodLabel,
    summary = {},
    lossReasons = [],
    leakage = {},
    callExecution = {},
    repBottlenecks = [],
    aiSignals = {},
    insights = [],
  } = data;

  const buckets = leakage.neverCalledBuckets || {};
  const overdue = leakage.overdueFollowups || {};

  return (
    <div className="space-y-4">
      {/* 1. Actionable Diagnostic Insight Cards */}
      {insights.length > 0 && (
        <section aria-label="Diagnostic insights" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {insights.map((item) => {
            const cfg = SEVERITY_CONFIG[item.severity] || SEVERITY_CONFIG.info;
            const Icon = cfg.Icon;
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${cfg.border} ${cfg.bg}`}
              >
                <div className="flex items-start gap-2.5">
                  <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${cfg.iconColor}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide ${cfg.badge}`}>
                        {item.category}
                      </span>
                      <span className="text-[11px] font-bold text-text-secondary tabular-nums">
                        {item.metric}
                      </span>
                    </div>
                    <h3 className="text-[13.5px] font-bold text-[#111827] dark:text-text-primary leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-[11.5px] text-[#475569] dark:text-text-secondary mt-1 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
                {item.actionRoute && item.actionRoute !== "/performance?tab=root-cause" && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => navigate(item.actionRoute)}
                      className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <span>{item.actionLabel || "Open"}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* 2. Loss Reasons + Lead Leakage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Loss & Drop-Off Breakdown */}
        <section className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-2xl p-5 shadow-[0_2px_10px_-2px_rgba(30,64,175,0.04)]">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="text-[15px] font-bold text-[#111827] dark:text-text-primary flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-rose-500" />
                Loss &amp; Drop-Off Reasons
              </h2>
              <p className="text-[11.5px] text-[#64748B] dark:text-text-secondary mt-0.5">
                {summary.lostLeads || 0} lost/stalled leads ({periodLabel})
                {summary.hasDealValueData && summary.totalLostValue > 0
                  ? ` · ${formatInr(summary.totalLostValue)} total lost value`
                  : ""}
              </p>
            </div>
          </div>

          {lossReasons.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-[#64748B] dark:text-text-secondary">
              No drop-off or loss statuses recorded in this period.
            </div>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={lossReasons}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} />
                  <YAxis
                    type="category"
                    dataKey="reason"
                    width={110}
                    tick={{ fontSize: 11.5, fill: "#334155", fontWeight: 600 }}
                  />
                  <RechartsTooltip content={<LossTooltip />} />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={20}>
                    {lossReasons.map((entry, idx) => (
                      <Cell key={entry.reason} fill={LOSS_BAR_COLORS[idx % LOSS_BAR_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Lead Leakage & Speed-to-Lead */}
        <section className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-2xl p-5 shadow-[0_2px_10px_-2px_rgba(30,64,175,0.04)] flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-[15px] font-bold text-[#111827] dark:text-text-primary flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              Lead Leakage &amp; Speed-to-Lead
            </h2>
            <p className="text-[11.5px] text-[#64748B] dark:text-text-secondary mt-0.5">
              Where leads are stalling before a sales conversation happens
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { label: "Unassigned", value: leakage.unassignedCount || 0, tone: "text-rose-600 bg-rose-50 dark:bg-rose-500/10" },
              { label: "Never Called", value: leakage.neverCalledCount || 0, tone: "text-amber-600 bg-amber-50 dark:bg-amber-500/10" },
              { label: "Stalled 3d+", value: leakage.stalledLeads3d || 0, tone: "text-orange-600 bg-orange-50 dark:bg-orange-500/10" },
              { label: "Overdue Tasks", value: overdue.total || 0, tone: "text-blue-600 bg-blue-50 dark:bg-blue-500/10" },
            ].map((stat) => (
              <div key={stat.label} className={`rounded-xl p-3 ${stat.tone}`}>
                <div className="text-[11px] font-semibold opacity-80">{stat.label}</div>
                <div className="text-[20px] font-bold tabular-nums mt-0.5">{stat.value}</div>
              </div>
            ))}
          </div>

          <div>
            <div className="text-[11.5px] font-bold text-[#334155] dark:text-text-primary mb-2">
              Never-Called Leads Aging Buckets
            </div>
            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                { label: "< 1 hr", count: buckets.under1h || 0 },
                { label: "1–24 hrs", count: buckets.h1to24 || 0 },
                { label: "1–3 days", count: buckets.d1to3 || 0 },
                { label: "3+ days", count: buckets.over3d || 0 },
              ].map((b) => (
                <div
                  key={b.label}
                  className="rounded-xl border border-[#E2E8F0] dark:border-border-main bg-[#F8FAFC] dark:bg-bg-main p-2.5"
                >
                  <div className="text-[10.5px] text-[#64748B] dark:text-text-secondary font-medium">
                    {b.label}
                  </div>
                  <div className="text-[16px] font-bold text-[#111827] dark:text-text-primary tabular-nums mt-0.5">
                    {b.count}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9] dark:border-border-main/60 text-[11.5px] text-[#64748B] dark:text-text-secondary">
            <span>
              Overdue priority: <strong className="text-rose-600">{overdue.high || 0} High</strong> ·{" "}
              <strong className="text-amber-600">{overdue.medium || 0} Med</strong> ·{" "}
              <strong>{overdue.low || 0} Low</strong>
            </span>
            <button
              type="button"
              onClick={() => navigate("/followups")}
              className="font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
            >
              Open Follow-Ups →
            </button>
          </div>
        </section>
      </div>

      {/* 3. Call Execution Funnel */}
      <section className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-2xl p-5 shadow-[0_2px_10px_-2px_rgba(30,64,175,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-[15px] font-bold text-[#111827] dark:text-text-primary flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-[#2563EB]" />
              Call Execution &amp; Reachability Funnel
            </h2>
            <p className="text-[11.5px] text-[#64748B] dark:text-text-secondary mt-0.5">
              Separate low-quality leads from missed calls, short openers, or poor reachability
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/performance?tab=daily")}
            className="text-[11.5px] font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
          >
            Daily Call Reports →
          </button>
        </div>

        {!callExecution.hasData ? (
          <div className="text-xs text-[#64748B] dark:text-text-secondary py-6 text-center">
            No call records logged in this date range.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: "Connect Rate", value: `${callExecution.connectRate}%`, sub: `${callExecution.connected}/${callExecution.totalCalls} calls`, Icon: PhoneCall, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10" },
              { label: "Missed Rate", value: `${callExecution.missedRate}%`, sub: `${callExecution.missed} missed`, Icon: PhoneMissed, color: "text-rose-600 bg-rose-50 dark:bg-rose-500/10" },
              { label: "Not Connected", value: callExecution.notConnected, sub: `${callExecution.rejected} rejected`, Icon: PhoneOff, color: "text-slate-600 bg-slate-100 dark:bg-slate-700/40" },
              { label: "Short Calls (<30s)", value: `${callExecution.shortCallRate}%`, sub: `${callExecution.shortCallsUnder30s} connected`, Icon: Clock, color: "text-amber-600 bg-amber-50 dark:bg-amber-500/10" },
              { label: "Avg Talk (Won)", value: formatDuration(callExecution.avgDurationConvertedSec), sub: "Converted leads", Icon: PhoneCall, color: "text-blue-600 bg-blue-50 dark:bg-blue-500/10" },
              { label: "Avg Talk (Lost)", value: formatDuration(callExecution.avgDurationLostSec), sub: "Lost/dropped leads", Icon: TrendingDown, color: "text-orange-600 bg-orange-50 dark:bg-orange-500/10" },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-xl border border-[#E2E8F0] dark:border-border-main p-3.5 bg-[#F8FAFC]/60 dark:bg-bg-main/40"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-medium text-[#64748B] dark:text-text-secondary truncate">
                    {card.label}
                  </span>
                  <span className={`w-6 h-6 rounded-lg inline-flex items-center justify-center shrink-0 ${card.color}`}>
                    <card.Icon className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div className="text-[18px] font-bold text-[#111827] dark:text-text-primary tabular-nums leading-tight">
                  {card.value}
                </div>
                <div className="text-[10.5px] text-[#64748B] dark:text-text-secondary mt-0.5 truncate">
                  {card.sub}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. Source & Campaign Quality Table */}
      <section className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-2xl shadow-[0_2px_10px_-2px_rgba(30,64,175,0.04)] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#E2E8F0] dark:border-border-main flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-bold text-[#111827] dark:text-text-primary">
              Lead Source Quality Matrix
            </h2>
            <p className="text-[11.5px] text-[#64748B] dark:text-text-secondary mt-0.5">
              Compare conversion and dominant drop-off reason across acquisition channels
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-[#CBD5E1] dark:border-border-main bg-[#F8FAFC] dark:bg-bg-main p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setSourceSort("total")}
              className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                sourceSort === "total" ? "bg-[#2563EB] text-white" : "text-[#475569] dark:text-text-secondary"
              }`}
            >
              By Volume
            </button>
            <button
              type="button"
              onClick={() => setSourceSort("conversionRate")}
              className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                sourceSort === "conversionRate" ? "bg-[#2563EB] text-white" : "text-[#475569] dark:text-text-secondary"
              }`}
            >
              Lowest Conv %
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead className="bg-[#EFF6FF] dark:bg-bg-main/60 border-b border-[#E2E8F0] dark:border-border-main text-[11.5px] font-semibold text-[#334155] dark:text-text-secondary">
              <tr>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-3 text-center">Leads</th>
                <th className="py-3 px-3 text-center">Contacted %</th>
                <th className="py-3 px-3 text-center">Converted</th>
                <th className="py-3 px-3 text-center">Conv %</th>
                <th className="py-3 px-4">Top Drop-Off Reason</th>
                {summary.hasDealValueData && (
                  <th className="py-3 px-4 text-right">Lost Value</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] dark:divide-border-main/50 text-[12.5px]">
              {sortedSources.length === 0 ? (
                <tr>
                  <td colSpan={summary.hasDealValueData ? 7 : 6} className="py-8 text-center text-[#64748B]">
                    No lead sources found for this period.
                  </td>
                </tr>
              ) : (
                sortedSources.map((src) => (
                  <tr key={src.source} className="hover:bg-[#F8FAFC] dark:hover:bg-bg-secondary/30">
                    <td className="py-3 px-4 font-bold text-[#111827] dark:text-text-primary">
                      {src.source}
                    </td>
                    <td className="py-3 px-3 text-center tabular-nums font-semibold">{src.total}</td>
                    <td className="py-3 px-3 text-center tabular-nums">{src.contactedRate}%</td>
                    <td className="py-3 px-3 text-center tabular-nums font-semibold text-emerald-600">
                      {src.converted}
                    </td>
                    <td className="py-3 px-3 text-center tabular-nums font-bold">
                      {src.conversionRate}%
                    </td>
                    <td className="py-3 px-4">
                      {src.topLossReason !== "—" ? (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-[11px] font-semibold">
                          {src.topLossReason} ({src.topLossCount})
                        </span>
                      ) : (
                        <span className="text-[#94A3B8]">—</span>
                      )}
                    </td>
                    {summary.hasDealValueData && (
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#334155] dark:text-text-primary">
                        {src.lostValue > 0 ? formatInr(src.lostValue) : "—"}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. Rep Bottleneck Comparison Table */}
      <section className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-2xl shadow-[0_2px_10px_-2px_rgba(30,64,175,0.04)] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#E2E8F0] dark:border-border-main">
          <h2 className="text-[15px] font-bold text-[#111827] dark:text-text-primary flex items-center gap-2">
            <Users className="w-4 h-4 text-[#2563EB]" />
            Rep Bottleneck Comparison
          </h2>
          <p className="text-[11.5px] text-[#64748B] dark:text-text-secondary mt-0.5">
            Identify coaching opportunities across untouched leads, overdue follow-ups, and connect rate
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead className="bg-[#EFF6FF] dark:bg-bg-main/60 border-b border-[#E2E8F0] dark:border-border-main text-[11.5px] font-semibold text-[#334155] dark:text-text-secondary">
              <tr>
                <th className="py-3 px-4">Sales Representative</th>
                <th className="py-3 px-3 text-center">Assigned</th>
                <th className="py-3 px-3 text-center">Never Called</th>
                <th className="py-3 px-3 text-center">Overdue Tasks</th>
                <th className="py-3 px-3 text-center">Connect %</th>
                <th className="py-3 px-3 text-center">Conv %</th>
                <th className="py-3 px-4">Top Loss Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] dark:divide-border-main/50 text-[12.5px]">
              {repBottlenecks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#64748B]">
                    No sales representatives found.
                  </td>
                </tr>
              ) : (
                repBottlenecks.map((rep) => (
                  <tr key={rep.id} className="hover:bg-[#F8FAFC] dark:hover:bg-bg-secondary/30">
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => navigate(`/salesperson/${rep.id}`)}
                        className="font-bold text-[#111827] dark:text-text-primary hover:text-[#2563EB] cursor-pointer text-left"
                      >
                        {rep.name}
                      </button>
                    </td>
                    <td className="py-3 px-3 text-center tabular-nums font-semibold">{rep.assigned}</td>
                    <td className="py-3 px-3 text-center tabular-nums">
                      <span className={rep.neverCalled > 0 ? "font-bold text-amber-600" : "text-[#64748B]"}>
                        {rep.neverCalled}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center tabular-nums">
                      <span className={rep.overdueFollowups > 0 ? "font-bold text-rose-600" : "text-[#64748B]"}>
                        {rep.overdueFollowups}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center tabular-nums">{rep.connectRate}%</td>
                    <td className="py-3 px-3 text-center tabular-nums font-bold">{rep.conversionRate}%</td>
                    <td className="py-3 px-4">
                      {rep.topLossReason !== "—" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-bg-secondary text-[#334155] dark:text-text-primary text-[11px] font-semibold">
                          {rep.topLossReason} ({rep.topLossCount})
                        </span>
                      ) : (
                        <span className="text-[#94A3B8]">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 6. AI Sentiment & At-Risk High-Probability Leads (auto-hidden when empty) */}
      {aiSignals.hasData && (
        <section className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-2xl p-5 shadow-[0_2px_10px_-2px_rgba(30,64,175,0.04)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-bold text-[#111827] dark:text-text-primary flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-600" />
                AI Signals &amp; At-Risk Opportunities
              </h2>
              <p className="text-[11.5px] text-[#64748B] dark:text-text-secondary mt-0.5">
                Sentiment distribution and high-probability leads needing immediate attention
              </p>
            </div>
            {aiSignals.optedOutCount > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-[11px] font-semibold">
                {aiSignals.optedOutCount} WhatsApp opt-out{aiSignals.optedOutCount === 1 ? "" : "s"}
              </span>
            )}
          </div>

          {aiSignals.sentimentBreakdown?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {aiSignals.sentimentBreakdown.map((item) => (
                <span
                  key={item.sentiment}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-border-main bg-[#F8FAFC] dark:bg-bg-main text-xs font-semibold text-[#111827] dark:text-text-primary"
                >
                  <span>{item.sentiment}</span>
                  <span className="text-[#2563EB] dark:text-blue-400 tabular-nums">{item.count}</span>
                </span>
              ))}
            </div>
          )}

          {aiSignals.atRiskHighProbLeads?.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead className="bg-[#EFF6FF] dark:bg-bg-main/60 border-b border-[#E2E8F0] dark:border-border-main text-[11.5px] font-semibold text-[#334155] dark:text-text-secondary">
                  <tr>
                    <th className="py-2.5 px-3">Lead</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-center">AI Prob %</th>
                    <th className="py-2.5 px-3">Assigned To</th>
                    <th className="py-2.5 px-3 text-center">Calls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] dark:divide-border-main/50 text-[12px]">
                  {aiSignals.atRiskHighProbLeads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-[#F8FAFC] dark:hover:bg-bg-secondary/30">
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/lead-details/${lead.id}`)}
                          className="font-bold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer text-left"
                        >
                          {lead.name}
                        </button>
                      </td>
                      <td className="py-2.5 px-3">{lead.status}</td>
                      <td className="py-2.5 px-3 text-center font-bold text-emerald-600 tabular-nums">
                        {lead.probabilityOfConversion}%
                      </td>
                      <td className="py-2.5 px-3">{lead.assignedTo}</td>
                      <td className="py-2.5 px-3 text-center tabular-nums">{lead.callCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
