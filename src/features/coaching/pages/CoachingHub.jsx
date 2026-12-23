import React, { useEffect, useState, useCallback } from "react";
import {
  Sparkles,
  Phone,
  MessageCircle,
  AlertCircle,
  Info,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa6";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  CartesianGrid,
} from "recharts";
import {
  fetchTeamCoachingOverview,
  fetchCoachingReviews,
} from "../api/coachingApi.js";
import CoachingReviewDrawer from "../components/CoachingReviewDrawer.jsx";

const CHANNEL_TABS = [
  { key: "", label: "All Channels" },
  { key: "call_recording", label: "Calls", icon: Phone },
  { key: "whatsapp_thread", label: "WhatsApp", icon: MessageCircle },
  { key: "instagram_thread", label: "Instagram", icon: FaInstagram },
];

const SKILL_CELL_COLOR = (score) => {
  if (score === undefined || score === null) return "bg-slate-50 text-slate-400";
  if (score >= 80) return "bg-emerald-100 text-emerald-800";
  if (score >= 55) return "bg-amber-100 text-amber-800";
  return "bg-rose-100 text-rose-800";
};

export default function CoachingHub() {
  const [sourceType, setSourceType] = useState("");
  const [missedCriterion, setMissedCriterion] = useState("");
  const [salespersonFilter, setSalespersonFilter] = useState("");
  const [overview, setOverview] = useState(null);
  const [capabilities, setCapabilities] = useState(null);
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedReview, setSelectedReview] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [ovRes, revRes] = await Promise.all([
        fetchTeamCoachingOverview({ sourceType: sourceType || undefined }),
        fetchCoachingReviews({
          sourceType: sourceType || undefined,
          missedCriterion: missedCriterion || undefined,
          salespersonId: salespersonFilter || undefined,
          limit: 30,
        }),
      ]);
      setOverview(ovRes.overview || null);
      setCapabilities(ovRes.capabilities || null);
      setQueue(revRes.items || []);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load AI Sales Coach dashboard.");
    } finally {
      setLoading(false);
    }
  }, [sourceType, missedCriterion, salespersonFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const skillKeys = (overview?.topMissedCriteria || []).map((c) => ({
    key: c.key,
    label: c.label,
  }));

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-indigo-600" />
            <h1 className="text-2xl font-bold text-slate-900">AI Coaching Hub</h1>
          </div>
          <p className="mt-0.5 text-sm text-slate-500">
            Track missed opportunities, skill gaps, and follow-up quality across Calls, WhatsApp, and Instagram.
          </p>
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Non-blocking Capability Banners */}
      {capabilities && !capabilities.calls?.liveRecordingAddonActive && (
        <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm text-blue-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
          <div>
            <span className="font-medium">Call Recording Analysis seats are not active.</span>{" "}
            WhatsApp{capabilities.instagram?.enabled ? " and Instagram" : ""} coaching is active and working normally.
            {capabilities.calls?.hasHistoricalTranscripts
              ? " Existing historical call transcripts remain coachable."
              : " Enable Call Recording Analysis seats to coach phone calls automatically."}
          </div>
        </div>
      )}

      {/* Channel Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {CHANNEL_TABS.map((tab) => {
          const Icon = tab.icon;
          const isDisabled = tab.key === "instagram_thread" && capabilities && !capabilities.instagram?.enabled;
          const active = sourceType === tab.key;
          return (
            <button
              key={tab.key || "all"}
              disabled={isDisabled}
              onClick={() => setSourceType(tab.key)}
              title={isDisabled ? "Instagram Automation add-on is not active" : undefined}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                active
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : isDisabled
                  ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {Icon && <Icon className="h-3.5 w-3.5" />}
              {tab.label}
            </button>
          );
        })}

        {(missedCriterion || salespersonFilter) && (
          <button
            onClick={() => {
              setMissedCriterion("");
              setSalespersonFilter("");
            }}
            className="ml-auto text-xs font-medium text-indigo-600 hover:underline"
          >
            Clear matrix filter
          </button>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {loading && !overview ? (
        <div className="flex items-center justify-center py-20 text-slate-500">
          <Loader2 className="mr-2 h-6 w-6 animate-spin text-indigo-600" />
          Loading coaching analytics...
        </div>
      ) : (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Avg Team Score</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">
                {overview?.averageScore ?? 0}
                <span className="text-sm font-normal text-slate-400">/100</span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Total Coached Reviews</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">{overview?.totalReviews ?? 0}</p>
              <p className="mt-1 text-[11px] text-slate-500">
                Calls: {overview?.channelBreakdown?.call_recording || 0} • WA: {overview?.channelBreakdown?.whatsapp_thread || 0} • IG: {overview?.channelBreakdown?.instagram_thread || 0}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Top Missed Skill</p>
              <p className="mt-1 truncate text-lg font-bold text-rose-600">
                {overview?.topMissedSkill ? overview.topMissedSkill.label : "—"}
              </p>
              {overview?.topMissedSkill && (
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Missed in {overview.topMissedSkill.missedRate}% of reviews
                </p>
              )}
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Needs Coaching</p>
              <p className="mt-1 text-3xl font-bold text-amber-600">{overview?.needsCoachingCount ?? 0}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {overview?.unreviewedCount ?? 0} unreviewed by manager
              </p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="mb-3 text-sm font-semibold text-slate-900">Top Missed Criteria (%)</h2>
              {(overview?.topMissedCriteria || []).length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-400">No coaching reviews yet.</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={overview.topMissedCriteria}
                      layout="vertical"
                      margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
                    >
                      <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="label" width={140} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val) => [`${val}%`, "Missed Rate"]} />
                      <Bar dataKey="missedRate" fill="#e11d48" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="mb-3 text-sm font-semibold text-slate-900">Score Trend</h2>
              {(overview?.scoreTrend || []).length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-400">Trend will appear after your first reviews.</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={overview.scoreTrend} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="avgScore" name="Avg Score" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Rep x Skill Matrix */}
          {(overview?.repMatrix || []).length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-4 py-3">
                <h2 className="text-sm font-semibold text-slate-900">Rep × Skill Matrix</h2>
                <p className="text-xs text-slate-500">Click any cell to filter the coaching queue below.</p>
              </div>
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Sales Rep</th>
                    <th className="px-3 py-2.5 text-center font-semibold text-slate-600">Avg</th>
                    {skillKeys.map((sk) => (
                      <th key={sk.key} className="px-2.5 py-2.5 text-center font-semibold text-slate-600 whitespace-nowrap">
                        {sk.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overview.repMatrix.map((rep) => (
                    <tr key={rep.salespersonId || rep.salespersonName}>
                      <td className="px-4 py-2.5 font-medium text-slate-900 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span>{rep.salespersonName}</span>
                          {!rep.hasRecordingSeat && !capabilities?.calls?.liveRecordingAddonActive && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                              Chat only
                            </span>
                          )}
                          {!rep.hasRecordingSeat && capabilities?.calls?.liveRecordingAddonActive && (
                            <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] text-amber-700">
                              No recording seat
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center font-bold text-slate-800">{rep.avgScore}</td>
                      {skillKeys.map((sk) => {
                        const cell = rep.skills?.[sk.key];
                        return (
                          <td key={sk.key} className="px-1.5 py-1.5 text-center">
                            <button
                              onClick={() => {
                                setSalespersonFilter(rep.salespersonId || "");
                                setMissedCriterion(sk.key);
                              }}
                              className={`w-full rounded px-2 py-1 font-semibold transition hover:opacity-80 ${SKILL_CELL_COLOR(cell?.avgScore)}`}
                            >
                              {cell ? cell.avgScore : "—"}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Review Queue */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900">Coaching Review Queue</h2>
            </div>
            {queue.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-400">
                No coaching reviews match your current filters. Open a Lead recording, WhatsApp chat, or Instagram DM and click <strong>Coach</strong>.
              </p>
            ) : (
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5 text-left">Customer</th>
                    <th className="px-4 py-2.5 text-left">Channel</th>
                    <th className="px-4 py-2.5 text-left">Sales Rep</th>
                    <th className="px-4 py-2.5 text-center">Score</th>
                    <th className="px-4 py-2.5 text-left">Top Missed</th>
                    <th className="px-4 py-2.5 text-left">Status</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {queue.map((r) => {
                    const topMiss = (r.missedOpportunities || [])[0]?.title || "—";
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-medium text-slate-900">{r.contactName || "Customer"}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {r.sourceType === "call_recording"
                            ? "Call"
                            : r.sourceType === "instagram_thread"
                            ? "Instagram"
                            : "WhatsApp"}
                        </td>
                        <td className="px-4 py-3 text-slate-700">{r.salespersonName || "Unassigned"}</td>
                        <td className="px-4 py-3 text-center font-bold text-slate-900">{r.overallScore}</td>
                        <td className="px-4 py-3 text-xs text-rose-600">{topMiss}</td>
                        <td className="px-4 py-3 text-xs capitalize text-slate-600">
                          {(r.managerFeedback?.status || "unreviewed").replace("_", " ")}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => {
                              setSelectedReview(r);
                              setDrawerOpen(true);
                            }}
                            className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                          >
                            View Review
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      <CoachingReviewDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        review={selectedReview}
        onFeedbackSaved={(updated) => {
          setSelectedReview(updated);
          loadData();
        }}
      />
    </div>
  );
}
