import React, { useEffect, useState } from "react";
import axios from "axios";
import { AlertTriangle, AlertCircle, CheckCircle2, ArrowRight, Activity } from "lucide-react";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import { getLocalTodayDateString } from "../../../shared/lib/helpers.js";

const SEVERITY_STYLES = {
  critical: {
    card: "border-rose-200/90 bg-rose-50/70 dark:border-rose-500/30 dark:bg-rose-500/10",
    badge: "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
    icon: AlertTriangle,
    iconColor: "text-rose-600 dark:text-rose-400",
  },
  warning: {
    card: "border-amber-200/90 bg-amber-50/70 dark:border-amber-500/30 dark:bg-amber-500/10",
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
    icon: AlertCircle,
    iconColor: "text-amber-600 dark:text-amber-400",
  },
  info: {
    card: "border-emerald-200/90 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-500/10",
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
    icon: CheckCircle2,
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
};

export default function RootCauseAlertStrip({
  dateRange = "30d",
  customDateRange = { from: "", to: "" },
  onNavigate,
}) {
  const [insights, setInsights] = useState([]);
  const [periodLabel, setPeriodLabel] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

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
    setError(false);

    axios
      .get(API_ENDPOINTS.ANALYTICS.ROOT_CAUSE, { params })
      .then((res) => {
        if (!active) return;
        const payload = res.data?.data;
        setInsights(Array.isArray(payload?.insights) ? payload.insights : []);
        setPeriodLabel(payload?.periodLabel || "");
      })
      .catch(() => {
        if (!active) return;
        setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [dateRange, customDateRange?.from, customDateRange?.to]);

  if (error) return null;
  if (!loading && insights.length === 0) return null;

  const topInsights = insights.slice(0, 3);

  return (
    <section
      aria-label="Top Root Causes"
      className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] p-4 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05),0_1px_3px_0_rgba(15,23,42,0.03)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#EFF6FF] dark:bg-blue-500/15 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-[14px] font-bold text-[#111827] dark:text-text-primary leading-tight">
              Top Root Causes &amp; Bottlenecks
            </h3>
            {periodLabel && (
              <p className="text-[11px] text-[#64748B] dark:text-text-secondary">
                Live diagnostics for {periodLabel}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate?.("/performance?tab=root-cause")}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EFF6FF] hover:bg-[#E0E9FF] dark:bg-blue-500/15 dark:hover:bg-blue-500/25 border border-[#E2E8F0] dark:border-blue-500/20 text-[#1E3A8A] dark:text-blue-300 text-[11.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>View Full Analysis</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-[78px] rounded-xl bg-slate-100 dark:bg-bg-secondary/60 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {topInsights.map((item) => {
            const style = SEVERITY_STYLES[item.severity] || SEVERITY_STYLES.info;
            const Icon = style.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  onNavigate?.(item.actionRoute || "/performance?tab=root-cause")
                }
                className={`text-left rounded-xl border p-3 transition-all hover:shadow-xs cursor-pointer flex items-start gap-2.5 ${style.card}`}
              >
                <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${style.iconColor}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide ${style.badge}`}
                    >
                      {item.category}
                    </span>
                    <span className="text-[10.5px] font-semibold text-[#475569] dark:text-text-secondary whitespace-nowrap tabular-nums">
                      {item.metric}
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] font-bold text-[#111827] dark:text-text-primary leading-snug line-clamp-2">
                    {item.title}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
