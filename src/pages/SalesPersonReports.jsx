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
import { API_ENDPOINTS } from "../utils/constants.js";
import { formatDate, getLocalTodayDateString } from "../utils/helpers.js";
import { useAuth } from "../context/AuthContext.jsx";

const formatTalkTime = (seconds) => {
  if (!seconds) return '00:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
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

    const fetchAnalytics = async () => {
      try {
        const res = await axios.get(`${API_ENDPOINTS.ANALYTICS.BASE}/${repId}`);
        if (isActive) {
          setAnalytics(res.data.data || []);
        }
      } catch (error) {
        console.error("Failed to fetch analytics:", error);
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };
    if (repId) {
      fetchAnalytics();
    } else {
      setIsLoading(false);
    }
    return () => {
      isActive = false;
    };
  }, [repId]);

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
  const todayAnalytics = mergedAnalytics.find(a => a.date === todayStrDate) || {
    totalCalls: 0, talkTime: 0, incoming: 0, outgoing: 0, missed: 0, connected: 0, rejected: 0, notConnected: 0
  };
  
  const weeklyAnalytics = mergedAnalytics.reduce((acc, curr) => ({
    totalCalls: acc.totalCalls + (curr.totalCalls || 0),
    talkTime: acc.talkTime + (curr.talkTime || 0),
    incoming: acc.incoming + (curr.incoming || 0),
    outgoing: acc.outgoing + (curr.outgoing || 0),
    missed: acc.missed + (curr.missed || 0),
    connected: acc.connected + (curr.connected || 0),
    rejected: acc.rejected + (curr.rejected || 0),
    notConnected: acc.notConnected + (curr.notConnected || 0),
  }), { totalCalls: 0, talkTime: 0, incoming: 0, outgoing: 0, missed: 0, connected: 0, rejected: 0, notConnected: 0 });

  return (
    <div className="p-4 md:p-6 space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-brand-primary/70 hover:text-brand-primary transition-colors font-medium mb-2"
      >
        <ArrowLeft size={18} />
        Back to Leads
      </button>

      <div className="flex items-center gap-4 mb-6">
        <div className="w-16 h-16 rounded-full bg-blue-600 text-brand-primary flex items-center justify-center font-bold text-2xl shrink-0">
          {repName.substring(0, 1).toUpperCase()}
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-brand-primary tracking-tight">
            {repName}'s Reports
          </h1>
          <p className="text-sm text-brand-primary/70 mt-1">
            Performance Analytics & Daily Logs
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-primary"></div>
        </div>
      ) : (
        <>
          {/* Analytics Board */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
            <div className="bg-brand-light border border-brand-secondary rounded-2xl p-4 shadow-sm">
              <h2 className="text-lg font-bold text-brand-primary mb-1 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-purple-500" /> Today's Activity
              </h2>
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="bg-brand-secondary/20 p-3 rounded-lg border border-brand-secondary">
                  <span className="text-xs text-brand-primary/70 block mb-1">Calls Today</span>
                  <span className="text-xl font-bold text-brand-primary">{todayAnalytics.totalCalls}</span>
                </div>
                <div className="bg-brand-secondary/20 p-3 rounded-lg border border-brand-secondary">
                  <span className="text-xs text-brand-primary/70 block mb-1">Talk Time</span>
                  <span className="text-xl font-bold text-brand-primary">{formatTalkTime(todayAnalytics.talkTime)}</span>
                </div>
                <div className="bg-red-500/10 p-3 rounded-lg border border-red-500/20">
                  <span className="text-xs text-red-500 block mb-1">Missed Today</span>
                  <span className="text-xl font-bold text-red-500">{todayAnalytics.missed}</span>
                </div>
                <div className="bg-emerald-500/10 p-3 rounded-lg border border-emerald-500/20">
                  <span className="text-xs text-emerald-500 block mb-1">Connected Today</span>
                  <span className="text-xl font-bold text-emerald-600">{todayAnalytics.connected}</span>
                </div>
              </div>
            </div>

            <div className="bg-brand-light border border-brand-secondary rounded-2xl p-4 shadow-sm">
              <h2 className="text-lg font-bold text-brand-primary mb-1 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-sky-500" /> Last 7 Days Summary
              </h2>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mt-4">
                <div className="flex flex-col items-center p-2 bg-brand-secondary/10 rounded-lg">
                  <Phone className="w-4 h-4 text-brand-primary/70 mb-1" />
                  <span className="text-xs text-brand-primary/70 text-center">Total</span>
                  <span className="font-bold text-brand-primary">{weeklyAnalytics.totalCalls}</span>
                </div>
                <div className="flex flex-col items-center p-2 bg-indigo-500/10 rounded-lg">
                  <PhoneIncoming className="w-4 h-4 text-indigo-500 mb-1" />
                  <span className="text-xs text-indigo-500 text-center">Incoming</span>
                  <span className="font-bold text-indigo-600">{weeklyAnalytics.incoming}</span>
                </div>
                <div className="flex flex-col items-center p-2 bg-purple-500/10 rounded-lg">
                  <PhoneOutgoing className="w-4 h-4 text-purple-500 mb-1" />
                  <span className="text-xs text-purple-500 text-center">Outgoing</span>
                  <span className="font-bold text-purple-600">{weeklyAnalytics.outgoing}</span>
                </div>
                <div className="flex flex-col items-center p-2 bg-red-500/10 rounded-lg">
                  <PhoneMissed className="w-4 h-4 text-red-500 mb-1" />
                  <span className="text-xs text-red-500 text-center">Missed</span>
                  <span className="font-bold text-red-600">{weeklyAnalytics.missed}</span>
                </div>
                <div className="flex flex-col items-center p-2 bg-emerald-500/10 rounded-lg">
                  <Phone className="w-4 h-4 text-emerald-500 mb-1" />
                  <span className="text-xs text-emerald-500 text-center">Connected</span>
                  <span className="font-bold text-emerald-600">{weeklyAnalytics.connected}</span>
                </div>
                <div className="flex flex-col items-center p-2 bg-orange-500/10 rounded-lg">
                  <PhoneOff className="w-4 h-4 text-orange-500 mb-1" />
                  <span className="text-xs text-orange-500 text-center">Rejected</span>
                  <span className="font-bold text-orange-600">{weeklyAnalytics.rejected}</span>
                </div>
                <div className="flex flex-col items-center p-2 bg-brand-secondary/20 rounded-lg">
                  <PhoneOff className="w-4 h-4 text-brand-primary/50 mb-1" />
                  <span className="text-[10px] leading-tight text-brand-primary/50 text-center">Not Connect</span>
                  <span className="font-bold text-brand-primary/70">{weeklyAnalytics.notConnected}</span>
                </div>
                <div className="flex flex-col items-center p-2 bg-sky-500/10 rounded-lg">
                  <Clock className="w-4 h-4 text-sky-500 mb-1" />
                  <span className="text-xs text-sky-500 text-center">Talk Time</span>
                  <span className="font-bold text-sky-600 text-xs mt-1">{formatTalkTime(weeklyAnalytics.talkTime)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Daily Reports Table */}
          <div className="bg-brand-light border border-brand-secondary rounded-2xl overflow-hidden shadow-sm">
            <div className="p-4 border-b border-brand-secondary bg-brand-light/50">
              <h2 className="text-lg font-bold text-brand-primary flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-500" /> Daily Reports
              </h2>
            </div>
            
            {mergedAnalytics.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-brand-primary/70">No daily reports available for this period.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead className="bg-brand-secondary/20 border-b border-brand-secondary">
                    <tr>
                      <th className="px-4 py-3 text-xs font-bold text-brand-primary/70 uppercase tracking-wider">Date</th>
                      <th className="px-4 py-3 text-xs font-bold text-brand-primary/70 uppercase tracking-wider">Total Calls</th>
                      <th className="px-4 py-3 text-xs font-bold text-brand-primary/70 uppercase tracking-wider">Connected</th>
                      <th className="px-4 py-3 text-xs font-bold text-brand-primary/70 uppercase tracking-wider">Missed</th>
                      <th className="px-4 py-3 text-xs font-bold text-brand-primary/70 uppercase tracking-wider">Talk Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-secondary">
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
