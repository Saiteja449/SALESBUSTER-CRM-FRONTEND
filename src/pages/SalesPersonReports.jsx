import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Phone,
  PhoneIncoming,
  PhoneOutgoing,
  PhoneMissed,
  PhoneOff,
  Clock,
  TrendingUp,
  FileText
} from "lucide-react";
import axios from "axios";
import { API_ENDPOINTS } from "../utils/constants.js";
import { formatDate, getLocalTodayDateString } from "../utils/helpers.js";
import { useAuth } from "../context/AuthContext.jsx";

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

  useEffect(() => {
    if (!repId) {
      setIsLoading(false);
      return;
    }
    const fetchAnalytics = async () => {
      try {
        setIsLoading(true);
        setLoadError("");
        const res = await axios.get(`${API_ENDPOINTS.ANALYTICS.BASE}/${repId}`);
        setAnalytics(res.data.data || []);
      } catch (error) {
        console.error("Failed to fetch analytics:", error);
        setLoadError(error.response?.data?.message || "We couldn’t load this representative’s reports. Please try again.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchAnalytics();
  }, [repId, reloadToken]);

  const todayStrDate = getLocalTodayDateString();
  const normalizedAnalytics = analytics.map((item) => ({ ...item, dateKey: String(item.date || "").slice(0, 10) }));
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

            {analytics.length === 0 ? (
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
                    {[...normalizedAnalytics].sort((a, b) => b.dateKey.localeCompare(a.dateKey)).map((day) => (
                      <tr key={day.dateKey} className="transition-colors hover:bg-bg-secondary/30">
                        <td className="px-4 py-3 font-medium text-text-primary">
                          <span className={day.dateKey === todayStrDate ? "font-bold text-blue-700" : ""}>{formatDate(day.date)}</span>{day.dateKey === todayStrDate && <span className="ml-2 text-xs text-blue-700">(Today)</span>}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-bold text-text-primary">{day.totalCalls || 0}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-bold text-emerald-700 bg-emerald-500/10 px-2.5 py-1 rounded-full text-xs">{day.connected || 0}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-bold text-rose-700 bg-rose-500/10 px-2.5 py-1 rounded-full text-xs">{day.missed || 0}</span>
                        </td>
                        <td className="px-4 py-3 font-medium text-text-primary">
                          {formatTalkTime(day.talkTime)}
                        </td>
                      </tr>
                    ))}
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
