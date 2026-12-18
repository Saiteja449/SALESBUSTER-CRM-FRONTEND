import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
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
  UserPlus
} from "lucide-react";
import axios from "axios";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import { formatDate, getLocalTodayDateString } from "../../../shared/lib/helpers.js";
import { useAuth } from "../../auth/AuthContext.jsx";

const formatTalkTime = (seconds) => {
  if (!seconds) return "0m";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return mins > 0 ? `${mins}m` : `${seconds}s`;
};

export default function SalesPersonReports() {
  const { id, name } = useParams();
  const navigate = useNavigate();
  const { allUsers } = useAuth();
  const paramVal = id || name;
  const decodedParam = decodeURIComponent(paramVal || "");

  const repUser = (allUsers || []).find(
    (u) =>
      u.id === decodedParam ||
      u._id === decodedParam ||
      u.name?.toLowerCase() === decodedParam?.toLowerCase(),
  );
  const repId = repUser ? (repUser.id || repUser._id) : decodedParam;
  const repName = repUser ? repUser.name : decodedParam;

  const [analytics, setAnalytics] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [expandedDates, setExpandedDates] = useState({});
  const [dailyLeadsByDate, setDailyLeadsByDate] = useState({});
  const [addingLeadKey, setAddingLeadKey] = useState(null);

  const handleAddAsLead = async (leadItem, dateStr) => {
    const phone = String(leadItem?.leadPhone || "").trim();
    if (!phone) return;
    const key = `${dateStr}-${phone}`;
    setAddingLeadKey(key);
    try {
      const digits = phone.replace(/\D/g, "");
      const fallbackName = digits.length >= 4 ? `Caller ${digits.slice(-4)}` : "New Call Lead";
      const name =
        leadItem.leadName && leadItem.leadName !== phone && leadItem.leadName !== "Unknown Caller"
          ? leadItem.leadName
          : fallbackName;
      await axios.post(API_ENDPOINTS.LEADS.BASE, {
        name,
        phone,
        source: "Call",
        status: "New",
        assignedTo: repId || undefined,
      });
      await fetchDailyLeadsForDate(dateStr);
    } catch (err) {
      console.error("Failed to create lead from call:", err);
    } finally {
      setAddingLeadKey(null);
    }
  };

  const formatCallTime = (dt) => {
    if (!dt) return "";
    try {
      return new Date(dt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch {
      return "";
    }
  };

  const fetchDailyLeadsForDate = async (dateStr) => {
    if (!repId || !dateStr) return;
    setDailyLeadsByDate((prev) => ({
      ...prev,
      [dateStr]: { ...(prev[dateStr] || {}), loading: true, error: null },
    }));
    try {
      const res = await axios.get(API_ENDPOINTS.ANALYTICS.DAILY_LEADS(repId), {
        params: { date: dateStr },
      });
      setDailyLeadsByDate((prev) => ({
        ...prev,
        [dateStr]: {
          loading: false,
          error: null,
          data: res.data?.data || [],
          totalLeads: res.data?.totalLeads ?? (res.data?.data?.length || 0),
          totalCalls: res.data?.totalCalls ?? 0,
          totalRecordings: res.data?.totalRecordings ?? 0,
        },
      }));
    } catch (err) {
      console.error("Failed to fetch daily lead calls:", err);
      setDailyLeadsByDate((prev) => ({
        ...prev,
        [dateStr]: {
          loading: false,
          error: err.response?.data?.message || "Failed to load lead calls for this date.",
          data: [],
        },
      }));
    }
  };

  const toggleDateDropdown = (dateStr) => {
    if (!dateStr) return;
    const isCurrentlyOpen = !!expandedDates[dateStr];
    setExpandedDates((prev) => ({ ...prev, [dateStr]: !isCurrentlyOpen }));
    if (!isCurrentlyOpen) {
      const cached = dailyLeadsByDate[dateStr];
      if (!cached || cached.error) {
        fetchDailyLeadsForDate(dateStr);
      }
    }
  };

  useEffect(() => {
    let isActive = true;
    setIsLoading(true);
    setAnalytics([]);
    setExpandedDates({});
    setDailyLeadsByDate({});
    if (!repId) {
      setIsLoading(false);
      return;
    }
    const fetchAnalytics = async () => {
      try {
        setIsLoading(true);
        setLoadError("");
        const res = await axios.get(`${API_ENDPOINTS.ANALYTICS.BASE}/${repId}`);
        if (isActive) {
          setAnalytics(res.data.data || []);
        }
      } catch (error) {
        console.error("Failed to fetch analytics:", error);
        setLoadError(error.response?.data?.message || "We couldn’t load this representative’s reports. Please try again.");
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
  }, [repId, reloadToken]);

  // Merge any duplicate-date rows defensively so Today and Daily Reports always match
  const mergedAnalytics = React.useMemo(() => {
    const byDate = new Map();
    for (const row of analytics) {
      const key = row.date || String(row._id || Math.random());
      if (!byDate.has(key)) {
        byDate.set(key, { ...row });
      } else {
        const acc = byDate.get(key);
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
    return Array.from(byDate.values()).sort((a, b) =>
      String(b.date || "").localeCompare(String(a.date || ""))
    );
  }, [analytics]);

  const todayStrDate = getLocalTodayDateString();
  const normalizedAnalytics = mergedAnalytics.map((item) => ({ ...item, dateKey: String(item.date || "").slice(0, 10) }));
  const todayAnalytics = normalizedAnalytics.find(a => a.dateKey === todayStrDate) || {
    totalCalls: 0, talkTime: 0, incoming: 0, outgoing: 0, missed: 0, connected: 0, rejected: 0, notConnected: 0
  };

  const weekDateKeys = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  });
  const weeklyRows = weekDateKeys.map((dateKey) => normalizedAnalytics.find((day) => day.dateKey === dateKey) || {
    date: dateKey, dateKey, totalCalls: 0, talkTime: 0, incoming: 0, outgoing: 0, missed: 0, connected: 0, rejected: 0, notConnected: 0,
  });

  const weeklyAnalytics = weeklyRows.reduce((acc, curr) => ({
    totalCalls: acc.totalCalls + (curr.totalCalls || 0),
    talkTime: acc.talkTime + (curr.talkTime || 0),
    incoming: acc.incoming + (curr.incoming || 0),
    outgoing: acc.outgoing + (curr.outgoing || 0),
    missed: acc.missed + (curr.missed || 0),
    connected: acc.connected + (curr.connected || 0),
    rejected: acc.rejected + (curr.rejected || 0),
    notConnected: acc.notConnected + (curr.notConnected || 0),
  }), { totalCalls: 0, talkTime: 0, incoming: 0, outgoing: 0, missed: 0, connected: 0, rejected: 0, notConnected: 0 });
  const maxDailyCalls = Math.max(1, ...weeklyRows.map((day) => day.totalCalls || 0));
  const repInitials = String(repName || "Sales Representative").trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-4 p-3 sm:p-5 lg:p-6">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex min-h-9 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <ArrowLeft size={18} />
        Back to Leads
      </button>

      <div className="flex items-center gap-4 rounded-2xl border border-border-main bg-bg-card p-4 sm:p-5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-blue-100 text-xl font-extrabold text-blue-800 sm:h-20 sm:w-20 sm:text-2xl">
          {repInitials || "SR"}
        </div>
        <div className="min-w-0">
          <h1 className="text-xl font-extrabold tracking-tight text-text-primary sm:text-2xl">
            {repName || "Sales Representative"}’s Reports
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Performance Analytics & Daily Logs
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4" role="status" aria-live="polite"><span className="sr-only">Loading representative reports</span><div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: 8 }, (_, index) => <div key={index} className="h-24 animate-pulse rounded-2xl border border-border-main bg-bg-card" />)}</div><div className="h-44 animate-pulse rounded-2xl border border-border-main bg-bg-card" /><div className="h-64 animate-pulse rounded-2xl border border-border-main bg-bg-card" /></div>
      ) : loadError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800" role="alert"><p className="font-semibold">Couldn’t load reports</p><p className="mt-1">{loadError}</p><button type="button" onClick={() => setReloadToken((value) => value + 1)} className="mt-3 rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs font-semibold hover:bg-rose-100">Retry</button></div>
      ) : (
        <>
          {/* Analytics Board */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <div className="rounded-2xl border border-border-main bg-bg-card p-4 shadow-xs sm:p-5">
              <h2 className="text-base font-bold text-text-primary mb-1 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-600" /> Today’s Activity
              </h2>
              <p className="mb-4 text-xs text-text-secondary">Calls and activity for today (local date)</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
                <div className="rounded-xl border border-blue-100 bg-blue-50 p-3">
                  <Phone className="mb-2 h-5 w-5 text-blue-600" />
                  <span className="text-xs text-slate-600 block">Calls Today</span>
                  <span className="text-xl font-bold text-slate-900">{todayAnalytics.totalCalls || 0}</span>
                </div>
                <div className="rounded-xl border border-blue-100 bg-blue-50 p-3">
                  <Clock className="mb-2 h-5 w-5 text-blue-600" />
                  <span className="text-xs text-slate-600 block">Talk Time</span>
                  <span className="text-lg font-bold text-slate-900">{formatTalkTime(todayAnalytics.talkTime)}</span>
                </div>
                <div className="rounded-xl border border-rose-100 bg-rose-50 p-3">
                  <PhoneMissed className="mb-2 h-5 w-5 text-rose-600" />
                  <span className="text-xs text-slate-600 block">Missed Today</span>
                  <span className="text-xl font-bold text-rose-800">{todayAnalytics.missed || 0}</span>
                </div>
                <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-3">
                  <PhoneIncoming className="mb-2 h-5 w-5 text-emerald-600" />
                  <span className="text-xs text-slate-600 block">Connected Today</span>
                  <span className="text-xl font-bold text-emerald-800">{todayAnalytics.connected || 0}</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-border-main bg-bg-card p-4 shadow-xs sm:p-5">
              <h2 className="text-base font-bold text-text-primary mb-1 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" /> Last 7 Days Summary
              </h2>
              <p className="mb-3 text-xs text-text-secondary">Aggregated call activity for the past 7 days</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ["Total Calls", weeklyAnalytics.totalCalls, Phone, "border-blue-100 bg-blue-50 text-blue-700"],
                  ["Incoming", weeklyAnalytics.incoming, PhoneIncoming, "border-emerald-100 bg-emerald-50 text-emerald-700"],
                  ["Outgoing", weeklyAnalytics.outgoing, PhoneOutgoing, "border-blue-100 bg-blue-50 text-blue-700"],
                  ["Missed", weeklyAnalytics.missed, PhoneMissed, "border-rose-100 bg-rose-50 text-rose-700"],
                  ["Connected", weeklyAnalytics.connected, Phone, "border-emerald-100 bg-emerald-50 text-emerald-700"],
                  ["Rejected", weeklyAnalytics.rejected, PhoneOff, "border-blue-100 bg-blue-50 text-blue-700"],
                  ["Not Connected", weeklyAnalytics.notConnected, PhoneOff, "border-slate-200 bg-slate-50 text-slate-700"],
                  ["Talk Time", formatTalkTime(weeklyAnalytics.talkTime), Clock, "border-blue-100 bg-blue-50 text-blue-700"],
                ].map(([label, value, MetricIcon, colors]) => <div key={label} className={`flex items-center gap-2 rounded-xl border p-2.5 ${colors}`}><MetricIcon className="h-4 w-4 shrink-0"/><div className="min-w-0"><span className="block truncate text-[10px] text-slate-600">{label}</span><span className="block truncate text-base font-extrabold text-slate-900">{value}</span></div></div>)}
              </div>
            </div>
          </div>

          <section className="rounded-2xl border border-border-main bg-bg-card p-4 shadow-xs sm:p-5" aria-labelledby="call-volume-heading">
            <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div><h2 id="call-volume-heading" className="flex items-center gap-2 text-base font-bold text-text-primary"><TrendingUp className="h-5 w-5 text-blue-600"/>Call Volume (Last 7 Days)</h2><p className="ml-7 text-xs text-text-secondary">Total calls per day for the past 7 days</p></div>
            </div>
            <div className="grid h-40 grid-cols-7 items-end gap-2 border-b border-border-main px-1 sm:h-48 sm:gap-4 sm:px-4" role="img" aria-label={`Daily call volume for the last seven days. ${weeklyRows.map((day) => `${new Date(`${day.dateKey}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })}: ${day.totalCalls || 0} calls`).join("; ")}`}>
              {weeklyRows.map((day) => {
                const count = day.totalCalls || 0;
                const barHeight = count ? Math.max(8, Math.round((count / maxDailyCalls) * 100)) : 0;
                const label = new Date(`${day.dateKey}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });
                return <div key={day.dateKey} className="flex h-full min-w-0 flex-col items-center justify-end gap-1"><span className="text-[10px] font-bold text-text-primary sm:text-xs">{count || ""}</span><div className="flex h-[72%] w-full items-end justify-center"><div aria-hidden="true" style={{ height: `${barHeight}%` }} className={`w-full max-w-16 rounded-t-lg ${count ? "bg-blue-500" : "bg-blue-100"}`} /></div><span className="truncate text-[9px] text-text-secondary sm:text-[11px]">{label}</span></div>;
              })}
            </div>
          </section>

          {/* Daily Reports Table */}
          <div className="overflow-hidden rounded-2xl border border-border-main bg-bg-card shadow-xs">
            <div className="border-b border-border-main bg-bg-secondary/20 p-4 sm:p-5">
              <h2 className="flex items-center gap-2 text-base font-bold text-text-primary"><FileText className="h-5 w-5 text-blue-600" /> Daily Reports</h2>
              <p className="ml-7 text-xs text-text-secondary">Day-by-day call activity and talk time</p>
            </div>

            {mergedAnalytics.length === 0 ? (
              <div className="flex flex-col items-center gap-2 p-10 text-center">
                <FileText className="h-8 w-8 text-text-secondary/50" aria-hidden="true" />
                <p className="text-sm font-semibold text-text-primary">No daily reports available</p>
                <p className="text-xs text-text-secondary">There are no call activity records for this representative yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead className="border-b border-border-main bg-bg-secondary/60">
                    <tr>
                      <th className="px-4 py-3 text-xs font-bold text-text-primary">Date</th>
                      <th className="px-4 py-3 text-xs font-bold text-text-primary"><Phone className="mr-1 inline h-4 w-4 text-blue-600"/>Total Calls</th>
                      <th className="px-4 py-3 text-xs font-bold text-text-primary"><Phone className="mr-1 inline h-4 w-4 text-emerald-600"/>Connected</th>
                      <th className="px-4 py-3 text-xs font-bold text-text-primary"><PhoneMissed className="mr-1 inline h-4 w-4 text-rose-600"/>Missed</th>
                      <th className="px-4 py-3 text-xs font-bold text-text-primary"><Clock className="mr-1 inline h-4 w-4 text-blue-600"/>Talk Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-main">
                    {mergedAnalytics.map((day, idx) => {
                      const dateKey = day.date || String(day._id || idx);
                      const isExpanded = !!expandedDates[day.date];
                      const dailyState = dailyLeadsByDate[day.date];

                      return (
                        <React.Fragment key={dateKey}>
                          <tr
                            onClick={() => day.date && toggleDateDropdown(day.date)}
                            className={`transition-colors ${
                              day.date ? "cursor-pointer hover:bg-brand-secondary/30" : ""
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
                            <td className="px-4 py-3">
                              <span className="font-bold text-brand-primary">{day.totalCalls || 0}</span>
                            </td>
                            <td className="px-4 py-3">
                              <span className="font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded text-xs">{day.connected || 0}</span>
                            </td>
                            <td className="px-4 py-3">
                              <span className="font-bold text-red-600 bg-red-500/10 px-2 py-0.5 rounded text-xs">{day.missed || 0}</span>
                            </td>
                            <td className="px-4 py-3 font-medium text-brand-primary/80">
                              {formatTalkTime(day.talkTime)}
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr className="bg-bg-main/60">
                              <td colSpan={5} className="px-4 py-4 border-t border-brand-secondary/60">
                                {dailyState?.loading ? (
                                  <div className="flex items-center gap-2 py-4 text-xs text-brand-primary/70">
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-brand-primary"></div>
                                    <span>Loading leads & recordings for {formatDate(day.date)}...</span>
                                  </div>
                                ) : dailyState?.error ? (
                                  <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-600">
                                    <span>{dailyState.error}</span>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        fetchDailyLeadsForDate(day.date);
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/25 font-semibold cursor-pointer"
                                    >
                                      Retry
                                    </button>
                                  </div>
                                ) : !dailyState?.data || dailyState.data.length === 0 ? (
                                  <p className="text-xs text-brand-primary/60 py-2">
                                    No lead-level call logs found for {formatDate(day.date)}.
                                  </p>
                                ) : (
                                  <div className="space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                      <div className="flex items-center gap-2 font-semibold text-brand-primary">
                                        <PhoneCall className="w-3.5 h-3.5 text-indigo-500" />
                                        <span>Leads Called on {formatDate(day.date)}</span>
                                      </div>
                                      <div className="flex items-center gap-2 text-[11px] font-medium text-brand-primary/70">
                                        <span className="px-2 py-0.5 rounded-full bg-brand-secondary/30">
                                          {dailyState.totalLeads} {dailyState.totalLeads === 1 ? "lead" : "leads"}
                                        </span>
                                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600">
                                          {dailyState.totalCalls} {dailyState.totalCalls === 1 ? "call" : "calls"}
                                        </span>
                                        {dailyState.totalRecordings > 0 && (
                                          <span className="px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600">
                                            {dailyState.totalRecordings} {dailyState.totalRecordings === 1 ? "recording" : "recordings"}
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    <div className="space-y-2">
                                      {dailyState.data.map((leadItem, lIdx) => (
                                        <div
                                          key={leadItem.leadId || leadItem.leadPhone || lIdx}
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
                                                        navigate(`/lead-details/${leadItem.leadId}`);
                                                      }}
                                                      className="font-bold text-xs text-brand-primary hover:text-indigo-600 inline-flex items-center gap-1 cursor-pointer"
                                                    >
                                                      <span className="truncate">{leadItem.leadName}</span>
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
                                                  {!leadItem.leadId && leadItem.leadPhone && (
                                                    <button
                                                      type="button"
                                                      disabled={addingLeadKey === `${day.date}-${leadItem.leadPhone}`}
                                                      onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleAddAsLead(leadItem, day.date);
                                                      }}
                                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 border border-indigo-500/25 transition-colors cursor-pointer disabled:opacity-50"
                                                    >
                                                      <UserPlus className="w-3 h-3" />
                                                      <span>
                                                        {addingLeadKey === `${day.date}-${leadItem.leadPhone}`
                                                          ? "Adding..."
                                                          : "Add as Lead"}
                                                      </span>
                                                    </button>
                                                  )}
                                                </div>
                                                <div className="flex items-center gap-3 text-[11px] text-brand-primary/60 mt-0.5">
                                                  {leadItem.leadPhone && <span>{leadItem.leadPhone}</span>}
                                                  {leadItem.lastCalledAt && (
                                                    <span className="flex items-center gap-1">
                                                      <Clock className="w-3 h-3" />
                                                      Last call: {formatCallTime(leadItem.lastCalledAt)}
                                                    </span>
                                                  )}
                                                </div>
                                              </div>
                                            </div>

                                            <div className="flex items-center gap-2 flex-wrap">
                                              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-xs font-bold">
                                                {leadItem.callsCount} {leadItem.callsCount === 1 ? "call" : "calls"}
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
                                            </div>
                                          </div>

                                          {Array.isArray(leadItem.recordings) && leadItem.recordings.length > 0 && (
                                            <div className="pt-2 border-t border-brand-secondary/50 space-y-2">
                                              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-purple-600">
                                                <Mic className="w-3.5 h-3.5" />
                                                <span>
                                                  Call {leadItem.recordings.length === 1 ? "Recording" : "Recordings"} ({leadItem.recordings.length})
                                                </span>
                                              </div>
                                              <div className="space-y-2">
                                                {leadItem.recordings.map((rec, rIdx) => {
                                                  const recKey = rec._id || rec.url || `${leadItem.leadId || lIdx}-${rIdx}`;

                                                  return (
                                                    <div
                                                      key={recKey}
                                                      onClick={(e) => e.stopPropagation()}
                                                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg bg-bg-main border border-brand-secondary/50"
                                                    >
                                                      <div className="min-w-0">
                                                        <p className="text-xs font-medium text-brand-primary truncate">
                                                          {rec.name || `Recording #${rIdx + 1}`}
                                                        </p>
                                                        <p className="text-[10px] text-brand-primary/60">
                                                          {rec.uploadedAt ? formatCallTime(rec.uploadedAt) : ""}
                                                          {rec.duration > 0 ? ` • ${formatTalkTime(rec.duration)}` : ""}
                                                        </p>
                                                      </div>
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
                                                    </div>
                                                  );
                                                })}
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
        </>
      )}
    </div>
  );
}
