import { useState } from "react";
import {
  Plus,
  Users,
  Award,
  TrendingUp,
  ClipboardList,
  Trash2,
  PhoneCall,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import AssignScenarioModal from "./AssignScenarioModal.jsx";
import {
  isSkillGapTask,
  getEffectiveAssignmentStatus,
} from "../utils/assignmentHelpers.js";

export default function TeamCoachingDashboard({
  dashboard,
  assignments = [],
  meta,
  onFilterChange,
  onCreateAssignments,
  onDeleteAssignment,
  onViewRepHistory,
}) {
  const [days, setDays] = useState("30");
  const [level, setLevel] = useState("");
  const [repFilter, setRepFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [prefill, setPrefill] = useState(null);

  const summary = dashboard?.summary || {};
  const allReps = dashboard?.reps || dashboard?.leaderboard || [];
  const rawLeaderboard = dashboard?.leaderboard || [];
  const leaderboard = repFilter
    ? rawLeaderboard.filter((r) => String(r.userId) === String(repFilter))
    : rawLeaderboard;
  const filteredAssignments = repFilter
    ? assignments.filter((a) => String(a.assignedTo?._id || a.assignedTo) === String(repFilter))
    : assignments;
  const skillData = dashboard?.skillAverages
    ? [
        { skill: "Communication", score: dashboard.skillAverages.communication },
        { skill: "Product", score: dashboard.skillAverages.productExplanation },
        { skill: "Objections", score: dashboard.skillAverages.objectionHandling },
        { skill: "Closing", score: dashboard.skillAverages.closing },
      ]
    : [];

  const handleDaysChange = (val) => {
    setDays(val);
    onFilterChange?.({ days: val, level, userId: repFilter });
  };

  const handleLevelChange = (val) => {
    setLevel(val);
    onFilterChange?.({ days, level: val, userId: repFilter });
  };

  const handleRepFilterChange = (val) => {
    setRepFilter(val);
    onFilterChange?.({ days, level, userId: val });
  };

  const openAssignForRep = (rep) => {
    setPrefill({
      userId: rep.userId,
      title: rep.latestFocusArea ? `Focus Drill: ${rep.latestFocusArea}` : "",
      level: rep.recommendedLevel || 2,
      objectionFocus: rep.recommendedObjections || [],
    });
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={days}
            onChange={(e) => handleDaysChange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="">All time</option>
          </select>
          <select
            value={level}
            onChange={(e) => handleLevelChange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="">All Levels</option>
            <option value="1">Level 1</option>
            <option value="2">Level 2</option>
            <option value="3">Level 3</option>
          </select>
          <select
            value={repFilter}
            onChange={(e) => handleRepFilterChange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="">All Sales Reps</option>
            {allReps.map((r) => (
              <option key={r.userId} value={r.userId}>
                {r.userName}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setPrefill(null);
            setModalOpen(true);
          }}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Assign Scenario
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <PhoneCall className="h-4 w-4 text-blue-500" />
            Total Calls
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {summary.totalSessions || 0}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Award className="h-4 w-4 text-emerald-500" />
            Avg Team Score
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {summary.avgTeamScore || 0}<span className="text-sm font-medium text-slate-400">/100</span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <TrendingUp className="h-4 w-4 text-indigo-500" />
            Improvement
          </div>
          <div className={`mt-2 text-2xl font-extrabold ${(summary.teamImprovementDelta || 0) >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600"}`}>
            {(summary.teamImprovementDelta || 0) >= 0 ? "+" : ""}{summary.teamImprovementDelta || 0} pts
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <ClipboardList className="h-4 w-4 text-amber-500" />
            Pending Drills
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {summary.pendingAssignments || 0}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">Team Score Trend</h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dashboard?.trend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="avgScore" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">Average Score by Skill</h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skillData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis dataKey="skill" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="score" fill="#4F46E5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Leaderboard */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <Users className="h-4 w-4 text-blue-600" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Employee Leaderboard & 5-Day Gaps</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 dark:bg-slate-950/50 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Employee</th>
                <th className="px-4 py-3 font-semibold">Calls</th>
                <th className="px-4 py-3 font-semibold">Avg Score</th>
                <th className="px-4 py-3 font-semibold">Best</th>
                <th className="px-4 py-3 font-semibold">Improvement</th>
                <th className="px-4 py-3 font-semibold">5-Day Focus</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {leaderboard.map((rep) => (
                <tr key={rep.userId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{rep.userName}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{rep.totalSessions}</td>
                  <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{rep.avgScore}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{rep.bestScore}</td>
                  <td className={`px-4 py-3 font-semibold ${rep.improvementDelta >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                    {rep.improvementDelta >= 0 ? "+" : ""}{rep.improvementDelta}
                  </td>
                  <td className="px-4 py-3">
                    {rep.latestFocusArea ? (
                      <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        {rep.latestFocusArea}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {onViewRepHistory && (
                        <button
                          type="button"
                          onClick={() => onViewRepHistory(rep.userId)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                        >
                          History
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openAssignForRep(rep)}
                        className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300 cursor-pointer"
                      >
                        Assign Drill
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {leaderboard.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No coaching sessions completed yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Team Assignments */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Assigned Scenarios ({filteredAssignments.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 dark:bg-slate-950/50 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Title</th>
                <th className="px-4 py-3 font-semibold">Rep</th>
                <th className="px-4 py-3 font-semibold">Source</th>
                <th className="px-4 py-3 font-semibold">Level</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Score</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredAssignments.map((a) => {
                const effectiveStatus = getEffectiveAssignmentStatus(a);
                return (
                <tr key={a._id}>
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{a.title}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{a.assignedToName}</td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {isSkillGapTask(a) ? "AI 5-Day" : "Manager"}
                    </span>
                  </td>
                  <td className="px-4 py-3">L{a.level}</td>
                  <td className="px-4 py-3 capitalize">{effectiveStatus.replace(/_/g, " ")}</td>
                  <td className="px-4 py-3 font-bold">{a.completedScore ?? "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteAssignment?.(a._id)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30 cursor-pointer"
                      title="Delete assignment"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <AssignScenarioModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={onCreateAssignments}
        reps={allReps}
        meta={meta}
        prefill={prefill}
      />
    </div>
  );
}
