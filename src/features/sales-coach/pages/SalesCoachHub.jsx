import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  PhoneCall,
  Sparkles,
  Target,
  ClipboardList,
  History,
  Users,
  Award,
  TrendingUp,
  Loader2,
  CheckCircle2,
  Clock,
  Headphones,
  BookOpen,
  FileText,
  Image as ImageIcon,
  Video,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { useAuth } from "../../auth/AuthContext.jsx";
import { salesCoachApi } from "../api/salesCoachApi.js";
import SalesCoachVoiceRoom from "../components/SalesCoachVoiceRoom.jsx";
import SessionEvaluationDrawer from "../components/SessionEvaluationDrawer.jsx";
import FiveDayInsightsPanel from "../components/FiveDayInsightsPanel.jsx";
import TeamCoachingDashboard from "../components/TeamCoachingDashboard.jsx";
import ProductLibraryPanel, { MaterialPreviewModal } from "../components/ProductLibraryPanel.jsx";
import {
  isSkillGapTask,
  getPassingScore,
  hasAssignmentScore,
  getEffectiveAssignmentStatus,
} from "../utils/assignmentHelpers.js";

const LEVEL_STYLES = {
  1: {
    border: "border-emerald-200 dark:border-emerald-900/60",
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    btn: "bg-emerald-600 hover:bg-emerald-700",
  },
  2: {
    border: "border-amber-200 dark:border-amber-900/60",
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    btn: "bg-amber-600 hover:bg-amber-700",
  },
  3: {
    border: "border-rose-200 dark:border-rose-900/60",
    badge: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    btn: "bg-rose-600 hover:bg-rose-700",
  },
};

const MANAGER_TAB_IDS = ["team", "history", "skill_gap_tasks", "assignments", "library"];
const REP_TAB_IDS = ["practice", "insights", "skill_gap_tasks", "assignments", "library", "history"];

export default function SalesCoachHub() {
  const { currentUser, isManager, isSalesPerson } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const canManageTeam =
    !isSalesPerson &&
    (isManager ||
      currentUser?.role === "Sales Manager" ||
      currentUser?.role === "Super Admin" ||
      currentUser?.isOrgOwner);

  const defaultTab = canManageTeam ? "team" : "practice";
  const allowedTabIds = canManageTeam ? MANAGER_TAB_IDS : REP_TAB_IDS;
  const urlTab = searchParams.get("tab") || "";
  const activeTab = allowedTabIds.includes(urlTab) ? urlTab : defaultTab;

  const setActiveTab = useCallback(
    (nextTab) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextTab) {
            next.set("tab", nextTab);
          } else {
            next.delete("tab");
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [meta, setMeta] = useState(null);
  const [progress, setProgress] = useState(null);
  const [activeInsight, setActiveInsight] = useState(null);
  const [insightHistory, setInsightHistory] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [dashboard, setDashboard] = useState(null);

  // Manager rep-history & assignments filters
  const [selectedRepId, setSelectedRepId] = useState("");
  const [historyLevelFilter, setHistoryLevelFilter] = useState("");
  const [historyStartDate, setHistoryStartDate] = useState("");
  const [historyEndDate, setHistoryEndDate] = useState("");
  const [assignmentRepFilter, setAssignmentRepFilter] = useState("");
  const [assignmentStatusTab, setAssignmentStatusTab] = useState("all");
  const [skillGapStatusTab, setSkillGapStatusTab] = useState("all");

  // Practice launch options (Voice Calling ONLY, English ONLY)
  const [persona, setPersona] = useState("auto");
  const [targetService, setTargetService] = useState("");
  const [objectionFocus, setObjectionFocus] = useState([]);
  const [startingLevel, setStartingLevel] = useState(null);

  // Live Call & Evaluation drawer state
  const [liveSession, setLiveSession] = useState(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [viewedSession, setViewedSession] = useState(null);
  const [previewMaterial, setPreviewMaterial] = useState(null);

  // Keep URL tab param valid when auth role finishes hydrating
  useEffect(() => {
    if (canManageTeam && (urlTab === "practice" || urlTab === "insights")) {
      setActiveTab("team");
    }
  }, [canManageTeam, urlTab, setActiveTab]);

  const loadSessionsAndProgress = useCallback(async (
    repId = selectedRepId,
    lvl = historyLevelFilter,
    startDate = historyStartDate,
    endDate = historyEndDate
  ) => {
    const params = { limit: 50 };
    if (canManageTeam && repId) params.userId = repId;
    if (lvl) params.level = lvl;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;

    const progParams = {};
    if (canManageTeam && repId) progParams.userId = repId;
    if (startDate) progParams.startDate = startDate;
    if (endDate) progParams.endDate = endDate;

    const [sessRes, progData] = await Promise.all([
      salesCoachApi.listSessions(params),
      salesCoachApi.getMyProgress(progParams),
    ]);
    setSessions(sessRes?.data || []);
    setProgress(progData);
  }, [canManageTeam, selectedRepId, historyLevelFilter, historyStartDate, historyEndDate]);

  const loadAll = useCallback(async (dashFilters = { days: "30", level: "" }) => {
    try {
      setError("");
      const requests = [
        salesCoachApi.getMeta(),
        salesCoachApi.listAssignments(),
        salesCoachApi.listSessions({
          limit: 50,
          ...(canManageTeam && selectedRepId ? { userId: selectedRepId } : {}),
          ...(historyLevelFilter ? { level: historyLevelFilter } : {}),
        }),
        salesCoachApi.getMyProgress(canManageTeam && selectedRepId ? selectedRepId : null),
      ];

      if (!canManageTeam) {
        requests.push(salesCoachApi.getActiveInsight());
      } else {
        requests.push(salesCoachApi.getDashboard(dashFilters));
      }

      const [metaData, assignData, sessRes, progData, fifthData] = await Promise.all(requests);
      setMeta(metaData);
      setAssignments(assignData || []);
      setSessions(sessRes?.data || []);
      setProgress(progData);

      if (!canManageTeam) {
        setActiveInsight(fifthData?.activeInsight || null);
        setInsightHistory(fifthData?.history || []);
      } else {
        setDashboard(fifthData);
      }
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Failed to load Sales Coach.");
    } finally {
      setLoading(false);
    }
  }, [canManageTeam, selectedRepId, historyLevelFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRepFilterChange = async (repId) => {
    setSelectedRepId(repId);
    try {
      await loadSessionsAndProgress(repId, historyLevelFilter);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Failed to load rep history.");
    }
  };

  const handleHistoryLevelChange = async (lvl) => {
    setHistoryLevelFilter(lvl);
    try {
      await loadSessionsAndProgress(selectedRepId, lvl, historyStartDate, historyEndDate);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Failed to filter history.");
    }
  };

  const handleHistoryDateChange = async (startDate, endDate) => {
    setHistoryStartDate(startDate);
    setHistoryEndDate(endDate);
    try {
      await loadSessionsAndProgress(selectedRepId, historyLevelFilter, startDate, endDate);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Failed to filter history by date.");
    }
  };

  const handleViewRepHistory = async (repId) => {
    setSelectedRepId(repId);
    setActiveTab("history");
    try {
      await loadSessionsAndProgress(repId, historyLevelFilter);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Failed to load rep history.");
    }
  };

  const toggleObjection = (tagId) => {
    setObjectionFocus((prev) =>
      prev.includes(tagId) ? prev.filter((x) => x !== tagId) : [...prev, tagId]
    );
  };

  const launchVoiceCall = async (config) => {
    setError("");
    setStartingLevel(config.level || 1);
    try {
      const session = await salesCoachApi.startSession({
        level: config.level || 1,
        persona: config.persona ?? persona,
        targetService: config.targetService ?? targetService,
        objectionFocus: config.objectionFocus ?? objectionFocus,
        assignmentId: config.assignmentId || null,
        insightId: config.insightId || null,
        customScenarioBrief: config.customScenarioBrief || "",
      });
      setLiveSession(session);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Could not start voice call.");
    } finally {
      setStartingLevel(null);
    }
  };

  const handleEndAndEvaluate = async (sessionId, result) => {
    setIsEvaluating(true);
    try {
      const evaluated = await salesCoachApi.completeSession(sessionId, {
        transcript: result?.transcript || [],
        durationSeconds: result?.durationSeconds || 0,
      });
      setLiveSession(null);
      setViewedSession(evaluated);
      await loadAll();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Call evaluation failed.");
      setLiveSession(null);
      await loadAll();
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleMarkInsightViewed = useCallback(async (insightId) => {
    try {
      const updated = await salesCoachApi.markInsightViewed(insightId);
      setActiveInsight(updated);
    } catch (e) {}
  }, []);

  const handleCreateAssignments = async (payload) => {
    await salesCoachApi.createAssignments(payload);
    await loadAll();
  };

  const handleDeleteAssignment = async (id) => {
    await salesCoachApi.deleteAssignment(id);
    await loadAll();
  };

  const handleDashboardFilter = async (filters) => {
    if (!canManageTeam) return;
    const params = {};
    if (filters?.days) params.days = filters.days;
    if (filters?.level) params.level = filters.level;
    if (filters?.userId) params.userId = filters.userId;
    const dash = await salesCoachApi.getDashboard(params);
    setDashboard(dash);
  };

  const currentUserId = String(currentUser?._id || currentUser?.id || "");
  const skillGapTasks = assignments.filter(isSkillGapTask);
  const manualAssignments = assignments.filter((a) => !isSkillGapTask(a));

  const pendingMySkillGapTasks = skillGapTasks.filter(
    (a) =>
      String(a.assignedTo?._id || a.assignedTo) === currentUserId &&
      getEffectiveAssignmentStatus(a) !== "completed"
  );

  const pendingMyAssignments = manualAssignments.filter(
    (a) =>
      String(a.assignedTo?._id || a.assignedTo) === currentUserId &&
      getEffectiveAssignmentStatus(a) !== "completed"
  );

  const incompleteSkillGapCount = skillGapTasks.filter(
    (a) => getEffectiveAssignmentStatus(a) !== "completed"
  ).length;

  const incompleteManualCount = manualAssignments.filter(
    (a) => getEffectiveAssignmentStatus(a) !== "completed"
  ).length;

  const repsList = dashboard?.reps || dashboard?.leaderboard || [];

  // Manager sees Team Coaching, Rep History, Skill Gap Tasks, Assigned Scenarios, and Product Library
  const tabs = canManageTeam
    ? [
        { id: "team", label: "Team Coaching", icon: Users },
        { id: "history", label: "Rep History", icon: History },
        { id: "skill_gap_tasks", label: "Skill Gap Tasks", icon: Target, count: incompleteSkillGapCount },
        { id: "assignments", label: "Assigned Scenarios", icon: ClipboardList, count: incompleteManualCount },
        { id: "library", label: "Product Library", icon: BookOpen },
      ]
    : [
        { id: "practice", label: "Practice", icon: PhoneCall },
        { id: "insights", label: "5-Day Insights", icon: Sparkles, dot: Boolean(activeInsight) },
        { id: "skill_gap_tasks", label: "Skill Gap Tasks", icon: Target, count: pendingMySkillGapTasks.length },
        { id: "assignments", label: "Assigned Scenarios", icon: ClipboardList, count: pendingMyAssignments.length },
        { id: "library", label: "Product Library", icon: BookOpen },
        { id: "history", label: "My History", icon: History },
      ];

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
            <Headphones className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white md:text-2xl">
              AI Sales Coach
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {canManageTeam
                ? "Monitor team coaching performance, review each rep's call history, and assign voice drills"
                : "Live voice roleplay calls grounded in your Knowledge Base & Services (English)"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span className="whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900">
            {meta?.services?.length || 0} Services Loaded
          </span>
          <span className="whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900">
            {meta?.knowledgeDocsCount || 0} KB Docs
          </span>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex whitespace-nowrap items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                active
                  ? "bg-blue-600 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {tab.dot && (
                <span className="h-2 w-2 rounded-full bg-amber-400 ring-2 ring-white dark:ring-slate-900" />
              )}
              {tab.count > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* PRACTICE TAB (Sales Rep Only) */}
      {!canManageTeam && activeTab === "practice" && (
        <div className="space-y-6">
          {activeInsight && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-amber-300 bg-amber-50/80 p-4 dark:border-amber-800 dark:bg-amber-950/30">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Recommended from Your Last 5 Days: Focus on{" "}
                    {activeInsight.topWeaknesses?.[0]?.area || "Objection Handling"}
                  </h3>
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    Level {activeInsight.recommendedLevel} voice drill •{" "}
                    {activeInsight.sourcesSummary?.recordingSeatActive
                      ? `${activeInsight.sourcesSummary?.chatConversationsCount || 0} chats + ${activeInsight.sourcesSummary?.recordingsCount || 0} recordings`
                      : `${activeInsight.sourcesSummary?.chatConversationsCount || 0} chats analyzed`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("insights")}
                  className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200 cursor-pointer"
                >
                  Review Report
                </button>
                <button
                  type="button"
                  onClick={() =>
                    launchVoiceCall({
                      level: activeInsight.recommendedLevel,
                      persona: activeInsight.recommendedPersona,
                      targetService: activeInsight.recommendedService,
                      objectionFocus: activeInsight.recommendedObjections,
                      assignmentId: activeInsight.assignmentId,
                      insightId: activeInsight._id,
                      customScenarioBrief: activeInsight.suggestedScenarioBrief,
                    })
                  }
                  className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  Start Recommended Call
                </button>
              </div>
            </div>
          )}

          {/* Customizer Bar */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Configure Your Call (Optional)
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Customer Personality
                </label>
                <select
                  value={persona}
                  onChange={(e) => setPersona(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  {(meta?.personalities || ["auto"]).map((p) => (
                    <option key={p} value={p}>
                      {p === "auto" ? "Auto (Matches Selected Level)" : p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Target Service
                </label>
                <select
                  value={targetService}
                  onChange={(e) => setTargetService(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="">Any Active Service</option>
                  {(meta?.services || []).map((s) => (
                    <option key={s.name} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Focus Objections (Optional)
              </label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {(meta?.objectionTags || []).map((tag) => {
                  const selected = objectionFocus.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleObjection(tag.id)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                        selected
                          ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400"
                      }`}
                    >
                      {tag.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3 Level Cards */}
          <div className="grid gap-5 md:grid-cols-3">
            {(meta?.levels || []).map((lvl) => {
              const st = LEVEL_STYLES[lvl.level] || LEVEL_STYLES[1];
              const best = progress?.levelBest?.[lvl.level] || 0;
              const mastered = progress?.masteredLevels?.includes(lvl.level);
              return (
                <div
                  key={lvl.level}
                  className={`flex flex-col justify-between rounded-2xl border-2 ${st.border} bg-white p-6 shadow-sm dark:bg-slate-900`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${st.badge}`}>
                        {lvl.subtitle}
                      </span>
                      {mastered && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Mastered
                        </span>
                      )}
                    </div>
                    <h3 className="mt-3 text-base font-extrabold text-slate-900 dark:text-white">
                      {lvl.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {lvl.description}
                    </p>
                    <div className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>{lvl.objectionCountLabel}</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Best: {best}/100
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={startingLevel !== null}
                    onClick={() => launchVoiceCall({ level: lvl.level })}
                    className={`mt-6 flex w-full items-center justify-center gap-2 rounded-xl ${st.btn} px-4 py-2.5 text-sm font-semibold text-white shadow-sm disabled:opacity-60 cursor-pointer`}
                  >
                    {startingLevel === lvl.level ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <PhoneCall className="h-4 w-4" />
                    )}
                    Start Voice Call
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5-DAY INSIGHTS TAB (Sales Rep Only) */}
      {!canManageTeam && activeTab === "insights" && (
        <FiveDayInsightsPanel
          activeInsight={activeInsight}
          history={insightHistory}
          onMarkViewed={handleMarkInsightViewed}
          onStartRecommendedCall={(ins) =>
            launchVoiceCall({
              level: ins.recommendedLevel,
              persona: ins.recommendedPersona,
              targetService: ins.recommendedService,
              objectionFocus: ins.recommendedObjections,
              assignmentId: ins.assignmentId,
              insightId: ins._id,
              customScenarioBrief: ins.suggestedScenarioBrief,
            })
          }
        />
      )}

      {/* SKILL GAP TASKS (AI 5-Day) & ASSIGNED SCENARIOS (Manual) TABS */}
      {(activeTab === "skill_gap_tasks" || activeTab === "assignments") && (() => {
        const isSkillGapView = activeTab === "skill_gap_tasks";
        const sourceItems = isSkillGapView ? skillGapTasks : manualAssignments;
        const currentStatusTab = isSkillGapView ? skillGapStatusTab : assignmentStatusTab;
        const setCurrentStatusTab = isSkillGapView ? setSkillGapStatusTab : setAssignmentStatusTab;
        const emptyNoun = isSkillGapView ? "skill gap tasks" : "assigned scenarios";

        const repScopedAssignments = canManageTeam && assignmentRepFilter
          ? sourceItems.filter(
              (a) => String(a.assignedTo?._id || a.assignedTo) === String(assignmentRepFilter)
            )
          : sourceItems;

        const withEffectiveStatus = repScopedAssignments.map((a) => ({
          item: a,
          effectiveStatus: getEffectiveAssignmentStatus(a),
        }));

        const statusCounts = {
          all: withEffectiveStatus.length,
          pending: withEffectiveStatus.filter((x) => x.effectiveStatus === "pending").length,
          in_progress: withEffectiveStatus.filter((x) => x.effectiveStatus === "in_progress").length,
          completed: withEffectiveStatus.filter((x) => x.effectiveStatus === "completed").length,
        };

        const statusFilteredAssignments = currentStatusTab === "all"
          ? withEffectiveStatus
          : withEffectiveStatus.filter((x) => x.effectiveStatus === currentStatusTab);

        const STATUS_TABS = [
          { id: "all", label: "All", count: statusCounts.all },
          { id: "pending", label: "Pending", count: statusCounts.pending },
          { id: "in_progress", label: "In Progress", count: statusCounts.in_progress },
          { id: "completed", label: "Completed", count: statusCounts.completed },
        ];

        const getStatusBadge = (effectiveStatus) => {
          if (effectiveStatus === "pending") {
            return {
              label: "Pending",
              cls: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
              border: "border-l-amber-400",
            };
          }
          if (effectiveStatus === "in_progress") {
            return {
              label: "In Progress",
              cls: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300",
              border: "border-l-blue-500",
            };
          }
          return {
            label: "Completed",
            cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
            border: "border-l-emerald-500",
          };
        };

        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
              {/* Status sub-tabs */}
              <div className="flex flex-wrap items-center gap-2">
                {STATUS_TABS.map((st) => {
                  const active = currentStatusTab === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setCurrentStatusTab(st.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? "bg-slate-900 text-white dark:bg-blue-600"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                      }`}
                    >
                      <span>{st.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-300"
                        }`}
                      >
                        {st.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {canManageTeam && (
                <div className="flex items-center gap-2">
                  <select
                    value={assignmentRepFilter}
                    onChange={(e) => setAssignmentRepFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    <option value="">All Sales Reps</option>
                    {repsList.map((r) => (
                      <option key={r.userId} value={r.userId}>
                        {r.userName}
                      </option>
                    ))}
                  </select>
                  {assignmentRepFilter && (
                    <button
                      type="button"
                      onClick={() => setAssignmentRepFilter("")}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              )}
            </div>

            {statusFilteredAssignments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/40">
                No {currentStatusTab === "all" ? "" : `${currentStatusTab.replace(/_/g, " ")} `}{emptyNoun} found.
              </div>
            ) : (
              statusFilteredAssignments.map(({ item: a, effectiveStatus }) => {
                const isMine = String(a.assignedTo?._id || a.assignedTo) === currentUserId;
                const badge = getStatusBadge(effectiveStatus);
                const passingScore = getPassingScore(a);
                const hasScore = hasAssignmentScore(a);
                const isCompleted = effectiveStatus === "completed";
                return (
                  <div
                    key={a._id}
                    className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-l-4 border-slate-200 ${badge.border} bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                          Level {a.level}
                        </span>
                        {canManageTeam && (
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                            {a.assignedToName}
                          </span>
                        )}
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {isSkillGapTask(a) ? "AI 5-Day Task" : `Assigned by ${a.assignedByName}`}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">{a.title}</h3>
                      {a.description && (
                        <p className="mt-0.5 max-w-2xl text-xs text-slate-600 dark:text-slate-400">
                          {a.description}
                        </p>
                      )}
                      {Array.isArray(a.materials) && a.materials.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                            <BookOpen className="h-3 w-3 text-blue-600" />
                            Study Material:
                          </span>
                          {a.materials.map((m) => {
                            const MIcon =
                              m.type === "video" ? Video : m.type === "image" ? ImageIcon : FileText;
                            return (
                              <button
                                key={m._id}
                                type="button"
                                onClick={() => setPreviewMaterial(m)}
                                className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700 hover:bg-blue-100 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300 cursor-pointer"
                              >
                                <MIcon className="h-3 w-3" />
                                {m.title}
                              </button>
                            );
                          })}
                        </div>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                        <span>Target: ≥ {passingScore}/100</span>
                        {a.dueDate && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Due {new Date(a.dueDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                          </span>
                        )}
                        {hasScore && (
                          <span
                            className={`font-bold ${
                              isCompleted
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-amber-600 dark:text-amber-400"
                            }`}
                          >
                            Score: {a.completedScore}/100 ({isCompleted ? "Passed" : `In Progress • Need ${passingScore}+`})
                          </span>
                        )}
                      </div>
                    </div>

                    {!canManageTeam && isMine && (
                      <button
                        type="button"
                        onClick={() =>
                          launchVoiceCall({
                            level: a.level,
                            persona: a.persona,
                            targetService: a.targetService,
                            objectionFocus: a.objectionFocus,
                            assignmentId: a._id,
                            insightId: a.insightId,
                            customScenarioBrief: a.description,
                          })
                        }
                        className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white cursor-pointer ${
                          isCompleted
                            ? "bg-emerald-600 hover:bg-emerald-700"
                            : "bg-blue-600 hover:bg-blue-700"
                        }`}
                      >
                        <PhoneCall className="h-3.5 w-3.5" />
                        {effectiveStatus === "pending" ? "Start Voice Call" : "Retry Voice Call"}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        );
      })()}

      {/* HISTORY TAB (Manager: Rep History with filter; Rep: My History) */}
      {activeTab === "history" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-end gap-3">
              {canManageTeam && (
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Sales Representative
                  </label>
                  <select
                    value={selectedRepId}
                    onChange={(e) => handleRepFilterChange(e.target.value)}
                    className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    <option value="">All Sales Reps</option>
                    {repsList.map((r) => (
                      <option key={r.userId} value={r.userId}>
                        {r.userName} ({r.totalSessions} calls)
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Difficulty Level
                </label>
                <select
                  value={historyLevelFilter}
                  onChange={(e) => handleHistoryLevelChange(e.target.value)}
                  className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="">All Levels</option>
                  <option value="1">Level 1 — Beginner</option>
                  <option value="2">Level 2 — Intermediate</option>
                  <option value="3">Level 3 — Advanced</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  From Date
                </label>
                <input
                  type="date"
                  value={historyStartDate}
                  max={historyEndDate || undefined}
                  onChange={(e) => handleHistoryDateChange(e.target.value, historyEndDate)}
                  className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  To Date
                </label>
                <input
                  type="date"
                  value={historyEndDate}
                  min={historyStartDate || undefined}
                  onChange={(e) => handleHistoryDateChange(historyStartDate, e.target.value)}
                  className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>
            {(selectedRepId || historyLevelFilter || historyStartDate || historyEndDate) && (
              <button
                type="button"
                onClick={async () => {
                  setSelectedRepId("");
                  setHistoryLevelFilter("");
                  setHistoryStartDate("");
                  setHistoryEndDate("");
                  try {
                    await loadSessionsAndProgress("", "", "", "");
                  } catch (err) {
                    setError(err?.response?.data?.message || err.message || "Failed to clear filters.");
                  }
                }}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Clear Filters
              </button>
            )}
          </div>

          {(!canManageTeam || selectedRepId) && (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-xs font-medium text-slate-500">Total Calls</div>
                <div className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                  {progress?.totalSessions || 0}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Award className="h-3.5 w-3.5 text-blue-500" /> Avg Score
                </div>
                <div className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                  {progress?.avgScore || 0}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-xs font-medium text-slate-500">Best Score</div>
                <div className="mt-1 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  {progress?.bestScore || 0}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <TrendingUp className="h-3.5 w-3.5 text-indigo-500" /> Improvement
                </div>
                <div className={`mt-1 text-2xl font-extrabold ${(progress?.improvementDelta || 0) >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                  {(progress?.improvementDelta || 0) >= 0 ? "+" : ""}{progress?.improvementDelta || 0}
                </div>
              </div>
            </div>
          )}

          {(!canManageTeam || selectedRepId) && progress?.trend?.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">Score Trend</h3>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={progress.trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="score" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 dark:bg-slate-950/50 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    {canManageTeam && <th className="px-4 py-3 font-semibold">Sales Rep</th>}
                    <th className="px-4 py-3 font-semibold">Level</th>
                    <th className="px-4 py-3 font-semibold">Persona</th>
                    <th className="px-4 py-3 font-semibold">Duration</th>
                    <th className="px-4 py-3 font-semibold">Score</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {sessions.map((s) => (
                    <tr key={s._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {new Date(s.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                      </td>
                      {canManageTeam && (
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                          {s.userName || "Sales Executive"}
                        </td>
                      )}
                      <td className="px-4 py-3 font-semibold">L{s.level}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{s.persona}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{s.durationSeconds || 0}s</td>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                        {s.evaluation?.overallScore ?? "—"}
                      </td>
                      <td className="px-4 py-3 capitalize text-slate-500">{s.status.replace(/_/g, " ")}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setViewedSession(s)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-blue-600 hover:bg-blue-50 dark:border-slate-700 dark:text-blue-400 cursor-pointer"
                        >
                          View Scorecard
                        </button>
                      </td>
                    </tr>
                  ))}
                  {sessions.length === 0 && (
                    <tr>
                      <td colSpan={canManageTeam ? 8 : 7} className="px-4 py-8 text-center text-slate-500">
                        {canManageTeam
                          ? "No coaching calls recorded for this selection yet."
                          : "No practice calls yet. Start Level 1 to begin!"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCT LIBRARY TAB (Managers: upload & manage; Reps: learn & preview) */}
      {activeTab === "library" && (
        <ProductLibraryPanel
          canManage={canManageTeam}
          services={meta?.services || []}
          onPreview={(item) => setPreviewMaterial(item)}
        />
      )}

      {/* TEAM COACHING TAB (MANAGERS ONLY) */}
      {activeTab === "team" && canManageTeam && (
        <TeamCoachingDashboard
          dashboard={dashboard}
          assignments={assignments}
          meta={meta}
          onFilterChange={handleDashboardFilter}
          onCreateAssignments={handleCreateAssignments}
          onDeleteAssignment={handleDeleteAssignment}
          onViewRepHistory={handleViewRepHistory}
        />
      )}

      {/* Live Voice Call Overlay (Sales Rep Only) */}
      {liveSession && (
        <SalesCoachVoiceRoom
          session={liveSession}
          isEvaluating={isEvaluating}
          onEndAndEvaluate={handleEndAndEvaluate}
          onCancel={() => setLiveSession(null)}
        />
      )}

      {/* Post-Call Scorecard Drawer */}
      {previewMaterial && (
        <MaterialPreviewModal
          material={previewMaterial}
          onClose={() => setPreviewMaterial(null)}
        />
      )}

      {viewedSession && (
        <SessionEvaluationDrawer
          session={viewedSession}
          onClose={() => setViewedSession(null)}
        />
      )}
    </div>
  );
}
