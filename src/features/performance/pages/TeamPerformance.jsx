import { useState, useMemo, useEffect } from "react";
import axios from "axios";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import { getAuthToken } from "../../billing/cashfreeCheckout.js";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  buildCheckoutNavigationState,
  canPurchaseExtraSeats,
} from "../../billing/billingPermissions.js";
import {
  Star,
  UserPlus,
  Trash2,
  Eye,
  AlertTriangle,
  Users,
  Calendar,
  X,
  Phone,
  CheckCircle2,
  Crown,
  Trophy,
  Percent,
  CalendarPlus,
  FileText,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid,
} from "recharts";
import { useDashboard } from "../../dashboard/DashboardContext.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";
import PerformanceFilterBar from "../components/PerformanceFilterBar.jsx";
import DailyCallReportsPanel from "../components/DailyCallReportsPanel.jsx";

// Custom Accessible Recharts Tooltip
function CustomChartTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    const assigned = payload.find((p) => p.dataKey === "assigned")?.value || 0;
    const won = payload.find((p) => p.dataKey === "won")?.value || 0;
    const convRate = assigned > 0 ? Math.round((won / assigned) * 100) : 0;

    return (
      <div className="bg-bg-card border border-border-main p-3 rounded-xl shadow-xl text-xs space-y-1.5 z-50">
        <p className="font-bold text-text-primary text-sm">
          {payload[0]?.payload?.fullName || label}
        </p>
        <div className="flex items-center justify-between gap-4 text-text-secondary">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-pilot-blue inline-block" />
            Leads Assigned:
          </span>
          <span className="font-bold text-text-primary">{assigned}</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-text-secondary">
          <span className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: "var(--color-pilot-green)" }}
            />
            Deals Won:
          </span>
          <span
            className="font-bold"
            style={{ color: "var(--color-pilot-green)" }}
          >
            {won}
          </span>
        </div>
        <div className="pt-1 border-t border-border-main flex items-center justify-between gap-4 font-semibold text-text-primary">
          <span>Conversion Rate:</span>
          <span
            className="font-extrabold"
            style={{ color: "var(--color-pilot-green)" }}
          >
            {convRate}%
          </span>
        </div>
      </div>
    );
  }
  return null;
}

const RANGE_LABELS = {
  today: "Today",
  "7d": "Last 7 Days",
  "30d": "Last 30 Days",
  all: "All Time",
};

const toScoreOutOf5 = (val) => {
  const num = Number(val) || 0;
  const scaled = num > 5 ? num / 20 : num;
  return Number(Math.min(5, Math.max(0, scaled)).toFixed(1));
};

export default function TeamPerformance() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const {
    performersList = [],
    dateRange = "30d",
    setDateRange,
    fetchDashboardSummary,
    refreshDashboard,
  } = useDashboard();

  useEffect(() => {
    if (typeof fetchDashboardSummary === "function") {
      fetchDashboardSummary();
    }
  }, [fetchDashboardSummary]);

  const {
    currentUser,
    organization,
    allUsers = [],
    salesRepCount = 0,
    totalSeats = 1,
    usedSeats = 0,
    remainingSeats = 0,
    isSeatLimitReached = false,
    isSubscriptionExpired = false,
    addSalesPerson,
    deleteSalesPerson,
    setSalesPersonSeatAccess,
    isManager: canManageSeats,
  } = useAuth();

  const isManager = currentUser && currentUser.role === "Sales Manager";

  // ── URL-Synced Tab & Filter State ─────────────────────────────────────────
  const selectedRepId = searchParams.get("rep") || "all";
  const activeTab =
    searchParams.get("tab") === "daily" ? "daily" : "overview";

  const updateUrlParams = (nextRep, nextTab) => {
    const params = new URLSearchParams();
    if (nextRep && nextRep !== "all") params.set("rep", nextRep);
    if (nextTab && nextTab !== "overview") params.set("tab", nextTab);
    setSearchParams(params, { replace: true });
  };

  const handleSelectRep = (repId) => {
    const nextRep = repId || "all";
    updateUrlParams(nextRep, activeTab);
  };

  const handleTabChange = (nextTab) => {
    updateUrlParams(selectedRepId, nextTab);
  };

  const handleOpenRepDailyReport = (repId) => {
    const nextRep = String(repId);
    updateUrlParams(nextRep, "daily");
  };

  // ── Sales Rep Creation Modal ──────────────────────────────────────────────
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newMobile, setNewMobile] = useState("");
  const [createError, setCreateError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [seatUpdatingId, setSeatUpdatingId] = useState(null);
  const [seatError, setSeatError] = useState("");
  const [recordingRoster, setRecordingRoster] = useState(null);
  const [recordingUpdating, setRecordingUpdating] = useState(false);
  const [recordingError, setRecordingError] = useState("");
  const organizationId = organization?.id || organization?._id;

  useEffect(() => {
    if (!canManageSeats || !organizationId || isSubscriptionExpired) return;
    const controller = new AbortController();
    const token = getAuthToken();
    setRecordingRoster(null);
    setRecordingError("");
    axios
      .get(API_ENDPOINTS.PAYMENT.RECORDING_SEATS, {
        signal: controller.signal,
        ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
      })
      .then(({ data }) => setRecordingRoster(data))
      .catch((error) => {
        if (!axios.isCancel(error))
          setRecordingError(
            error.response?.data?.message ||
              "Could not load call recording access."
          );
      });
    return () => controller.abort();
  }, [canManageSeats, organizationId, isSubscriptionExpired]);

  const handleRecordingAccess = async (id, enabled) => {
    setRecordingUpdating(true);
    setRecordingError("");
    try {
      const token = getAuthToken();
      const { data } = await axios.patch(
        `${API_ENDPOINTS.PAYMENT.RECORDING_SEATS}/${id}`,
        { enabled },
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      );
      setRecordingRoster(data);
    } catch (error) {
      setRecordingError(
        error.response?.data?.message ||
          "Could not update call recording access."
      );
    } finally {
      setRecordingUpdating(false);
    }
  };

  const renderRecordingControl = (member, compact = false) => {
    if (!canManageSeats || !member) return null;
    const enabled = (recordingRoster?.assignedUserIds || []).includes(
      String(member.id)
    );
    return (
      <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
        <input
          type="checkbox"
          role="switch"
          aria-label={`Call recording for ${member.name}`}
          checked={enabled}
          disabled={
            !recordingRoster ||
            recordingUpdating ||
            isSubscriptionExpired ||
            member.seatAccessPaused ||
            member.status === "inactive"
          }
          onChange={() => handleRecordingAccess(member.id, !enabled)}
          className="peer sr-only"
        />
        <span className="relative h-5 w-9 rounded-full bg-slate-300 dark:bg-slate-600 transition peer-checked:bg-blue-600 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 peer-disabled:opacity-50 after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4" />
        {!compact && <span>Call recording</span>}
      </label>
    );
  };

  const handleSeatAccess = async (member) => {
    setSeatUpdatingId(member.id);
    setSeatError("");
    try {
      await setSalesPersonSeatAccess(member.id, !member.seatAccessPaused);
    } catch (error) {
      setSeatError(
        error.response?.data?.message || "Could not update seat access."
      );
    } finally {
      setSeatUpdatingId(null);
    }
  };

  // ── Rep Deletion Modal ────────────────────────────────────────────────────
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    if (!createOpen && !deleteTarget) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setCreateOpen(false);
        setDeleteTarget(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [createOpen, deleteTarget]);

  // ── Sales Reps Roster for Filter Dropdown ─────────────────────────────────
  const salesRepsList = useMemo(() => {
    if (performersList.length > 0) {
      return performersList.map((p) => ({
        id: String(p.id || p._id || p.name),
        name: p.name || "Sales Representative",
      }));
    }
    return (allUsers || [])
      .filter((u) => u && u.role === "Sales Representative")
      .map((u) => ({
        id: String(u.id || u._id),
        name: u.name || u.email || "Sales Representative",
      }));
  }, [performersList, allUsers]);

  const selectedPerformer = useMemo(() => {
    if (!selectedRepId || selectedRepId === "all") return null;
    const targetLower = selectedRepId.toLowerCase();
    return (
      performersList.find(
        (p) =>
          String(p.id || p._id || "").toLowerCase() === targetLower ||
          String(p.name || "").toLowerCase() === targetLower
      ) || null
    );
  }, [performersList, selectedRepId]);

  const selectedRepName = useMemo(() => {
    if (selectedPerformer?.name) return selectedPerformer.name;
    const match = salesRepsList.find(
      (r) => String(r.id).toLowerCase() === String(selectedRepId).toLowerCase()
    );
    return match?.name || "";
  }, [selectedPerformer, salesRepsList, selectedRepId]);

  // ── Executive KPIs (Dynamic for Team or Selected Rep in Daily Reports)
  const kpiScope = useMemo(() => {
    const sourceList =
      activeTab === "daily" && selectedPerformer
        ? [selectedPerformer]
        : performersList;
    const totalReps = sourceList.length;
    const totalAssigned = sourceList.reduce(
      (sum, p) => sum + (p.assigned || 0),
      0
    );
    const totalWon = sourceList.reduce(
      (sum, p) => sum + (p.won || p.converted || 0),
      0
    );
    const totalCalls = sourceList.reduce(
      (sum, p) => sum + (p.callsMadePeriod ?? p.callsMade ?? p.followupsCompleted ?? 0),
      0
    );
    const conversionRate =
      totalAssigned > 0 ? Math.round((totalWon / totalAssigned) * 100) : 0;
    const avgActivityScore =
      totalReps > 0
        ? Number(
            (
              sourceList.reduce(
                (sum, p) => sum + toScoreOutOf5(p.activityScore),
                0
              ) / totalReps
            ).toFixed(1)
          )
        : 0;

    return {
      totalReps,
      totalAssigned,
      totalWon,
      totalCalls,
      conversionRate,
      avgActivityScore,
    };
  }, [performersList, selectedPerformer, activeTab]);

  // ── Leaderboard Sorted by Deals Won ───────────────────────────────────────
  const filteredAndSortedPerformers = useMemo(() => {
    return [...performersList].sort(
      (a, b) => (b.won ?? b.converted ?? 0) - (a.won ?? a.converted ?? 0)
    );
  }, [performersList]);

  // Recharts Chart Dataset
  const chartData = useMemo(() => {
    return filteredAndSortedPerformers.slice(0, 10).map((p) => {
      const nameParts = (p.name || "Rep").trim().split(/\s+/);
      return {
        name:
          nameParts.length > 1
            ? `${nameParts[0]} ${nameParts[1][0]}.`
            : nameParts[0],
        fullName: p.name || "Sales representative",
        assigned: p.assigned || 0,
        won: p.won || p.converted || 0,
      };
    });
  }, [filteredAndSortedPerformers]);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreateError("");

    if (isSeatLimitReached) {
      setCreateError(
        `Seat limit reached (${usedSeats}/${totalSeats} seats allocated). Upgrade plan to add more seats.`
      );
      return;
    }

    if (isSubscriptionExpired) {
      setCreateError(
        "Subscription expired. Please contact SalesBuster Admin to renew."
      );
      return;
    }

    if (!newName.trim() || !newEmail.trim() || !newMobile.trim()) {
      setCreateError("Please provide name, email, and mobile number.");
      return;
    }

    const digits = newMobile.replace(/\D/g, "");
    if (digits.length !== 10) {
      setCreateError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    try {
      setSubmitting(true);
      await addSalesPerson(
        newName.trim(),
        newEmail.trim(),
        `+91${digits}`
      );
      if (typeof refreshDashboard === "function") {
        await refreshDashboard();
      } else if (typeof fetchDashboardSummary === "function") {
        await fetchDashboardSummary(true);
      }
      setCreateOpen(false);
      setNewName("");
      setNewEmail("");
      setNewMobile("");
    } catch (err) {
      setCreateError(err.message || "Failed to create representative.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleteError("");

    const currentSalesCount =
      salesRepCount ||
      (allUsers || []).filter((u) => u.role === "Sales Representative").length;
    if (currentSalesCount <= 1) {
      setDeleteError(
        "An organization must have at least 1 sales representative. You cannot delete the only representative."
      );
      return;
    }

    try {
      await deleteSalesPerson(deleteTarget.id);
      if (typeof refreshDashboard === "function") {
        await refreshDashboard();
      } else if (typeof fetchDashboardSummary === "function") {
        await fetchDashboardSummary(true);
      }
      if (String(selectedRepId) === String(deleteTarget.id)) {
        handleSelectRep("all");
      }
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(err.message || "Failed to delete representative.");
    }
  };

  const formatExpiry = (dateStr) => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const planEndDate = organization?.isTrial
    ? organization?.trialEndsAt || organization?.subscriptionEndDate
    : organization?.subscriptionEndDate;
  const daysUntilExpiry = planEndDate
    ? Math.ceil((new Date(planEndDate) - new Date()) / (1000 * 60 * 60 * 24))
    : null;

  if (!isManager) {
    return (
      <div className="p-4 md:p-6 mt-6 max-w-2xl mx-auto text-center">
        <div className="bg-bg-card border border-border-main rounded-2xl p-8 shadow-sm">
          <h2 className="text-xl font-bold text-red-500 mb-3">
            Access Restricted
          </h2>
          <p className="text-text-secondary mb-6 leading-relaxed">
            Only designated{" "}
            <strong>Sales Managers / Organization Owners</strong> have clearance
            to inspect conversion indices, adjust team capacities, or manage
            sales representative seats.
          </p>
          <button
            onClick={() => navigate("/dashboard")}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-6 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-pilot-blue focus-visible:outline-none"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const seatPercentage = Math.min(
    100,
    Math.round((usedSeats / Math.max(1, totalSeats)) * 100)
  );

  const isFreeTrial = Boolean(organization?.isTrial);
  const currentPlanRaw = isFreeTrial
    ? "free trial"
    : organization?.subscriptionPlan || "monthly";
  const currentPlanName = isFreeTrial
    ? "Free Trial"
    : currentPlanRaw.charAt(0).toUpperCase() + currentPlanRaw.slice(1);

  const periodLabel = RANGE_LABELS[dateRange] || "Last 30 Days";

  return (
    <div className="min-h-full bg-bg-main">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-5 space-y-4">
        {/* ── Subscription Alerts ──────────────────────────────────────────── */}
        {seatError && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
          >
            {seatError}
          </div>
        )}
        {recordingError && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
          >
            {recordingError}
          </div>
        )}
        {isSubscriptionExpired && (
          <div
            role="alert"
            className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 sm:p-5 flex items-start gap-4"
          >
            <AlertTriangle className="w-6 h-6 text-red-500 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="text-sm font-bold text-red-600 dark:text-red-400">
                {isFreeTrial ? "Free Trial Expired" : "Subscription Expired"}
              </h3>
              <p className="text-xs text-red-600/90 dark:text-red-400/90 mt-1 leading-relaxed">
                Your organization&apos;s {currentPlanRaw.toLowerCase()} ended on{" "}
                <strong>{formatExpiry(planEndDate)}</strong>. Adding new sales
                representatives and leads is currently locked. Please contact
                your SalesBuster Administrator to renew your subscription.
              </p>
            </div>
          </div>
        )}

        {!isSubscriptionExpired &&
          daysUntilExpiry !== null &&
          daysUntilExpiry <= 5 &&
          daysUntilExpiry >= 0 && (
            <div
              role="status"
              className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex items-start gap-3"
            >
              <Calendar className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="text-sm font-bold text-amber-700 dark:text-amber-400">
                  {isFreeTrial ? "Free Trial Ends" : "Subscription Renews"} in{" "}
                  {daysUntilExpiry} {daysUntilExpiry === 1 ? "day" : "days"}
                </h3>
                <p className="text-xs text-amber-600/90 dark:text-amber-400/80 mt-0.5">
                  Your {currentPlanRaw.toLowerCase()}{" "}
                  {isFreeTrial ? "ends" : "plan will renew"} on{" "}
                  <strong>{formatExpiry(planEndDate)}</strong>.
                </p>
              </div>
            </div>
          )}

        {/* ── Page Header ──────────────────────────────────────────────────── */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h1 className="text-[22px] sm:text-[24px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.02em] leading-tight">
              Performance &amp; Reports
            </h1>
            <p className="text-[12.5px] text-[#64748B] dark:text-text-secondary mt-0.5">
              Unified sales representative leaderboard, conversion analytics, daily call reports, and seat management.
            </p>
          </div>

          <button
            onClick={() => {
              setCreateError("");
              setCreateOpen(true);
            }}
            disabled={isSeatLimitReached || isSubscriptionExpired}
            title={
              isSubscriptionExpired
                ? "Subscription expired. Renewal required."
                : isSeatLimitReached
                ? `Seat limit reached (${usedSeats}/${totalSeats}). Contact admin to upgrade.`
                : "Add a new sales representative"
            }
            aria-label="Add new sales representative"
            className={`inline-flex items-center gap-1.5 font-semibold py-2 px-4 rounded-xl transition-all text-[12px] shadow-[0_2px_8px_rgba(37,99,235,0.28)] focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none cursor-pointer ${
              isSeatLimitReached || isSubscriptionExpired
                ? "bg-slate-300 dark:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-not-allowed opacity-60 shadow-none"
                : "bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
            }`}
          >
            <UserPlus size={15} />
            <span>Add sales representative</span>
          </button>
        </header>

        {/* ── Unified Tabs (Left) & Filters (Right) ────────────────────────── */}
        <PerformanceFilterBar
          activeTab={activeTab}
          onTabChange={handleTabChange}
          salesReps={salesRepsList}
          selectedRepId={selectedRepId}
          onSelectRep={handleSelectRep}
          dateRange={dateRange}
          onDateRangeChange={(range) => setDateRange?.(range)}
        />

        {/* ── Single Dynamic KPI Row (No Duplicate Cards, No Fake Trends) ─── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {[
            {
              label: activeTab === "daily" && selectedPerformer ? "Selected Rep" : "Sales Reps",
              value: activeTab === "daily" && selectedPerformer ? selectedPerformer.name : kpiScope.totalReps,
              sub: activeTab === "daily" && selectedPerformer ? "Active view" : `${usedSeats}/${totalSeats} seats`,
              Icon: Users,
              badgeBg: "bg-[#EFF6FF] dark:bg-blue-500/15",
              badgeText: "text-[#2563EB] dark:text-blue-400",
            },
            {
              label: "Contacts Assigned",
              value: kpiScope.totalAssigned.toLocaleString("en-IN"),
              sub: periodLabel,
              Icon: CalendarPlus,
              badgeBg: "bg-[#EFF6FF] dark:bg-blue-500/15",
              badgeText: "text-[#9333EA] dark:text-blue-400",
            },
            {
              label: "Deals Won",
              value: kpiScope.totalWon.toLocaleString("en-IN"),
              sub: periodLabel,
              Icon: Trophy,
              badgeBg: "bg-[#ECFDF5] dark:bg-emerald-500/15",
              badgeText: "text-[#0F9D78] dark:text-emerald-400",
            },
            {
              label: "Win Rate",
              value: `${kpiScope.conversionRate}%`,
              sub: periodLabel,
              Icon: Percent,
              badgeBg: "bg-[#EFF6FF] dark:bg-blue-500/15",
              badgeText: "text-[#2563EB] dark:text-blue-400",
            },
            {
              label: "Calls Logged",
              value: kpiScope.totalCalls.toLocaleString("en-IN"),
              sub: periodLabel,
              Icon: Phone,
              badgeBg: "bg-[#ECFDF5] dark:bg-emerald-500/15",
              badgeText: "text-[#0F9D78] dark:text-emerald-400",
            },
            {
              label: activeTab === "daily" && selectedPerformer ? "Activity Score" : "Avg. Activity",
              value: `${kpiScope.avgActivityScore}/5`,
              sub: "Out of 5",
              Icon: Star,
              badgeBg: "bg-[#FEF3C7] dark:bg-amber-500/15",
              badgeText: "text-[#F59E0B] dark:text-amber-400",
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] p-3.5 shadow-[0_2px_10px_-2px_rgba(30,64,175,0.04)] flex items-start gap-3"
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${kpi.badgeBg} ${kpi.badgeText}`}
              >
                <kpi.Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11.5px] font-medium text-[#475569] dark:text-text-secondary truncate">
                  {kpi.label}
                </div>
                <div className="text-[18px] sm:text-[20px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.02em] tabular-nums leading-tight mt-0.5 truncate">
                  {kpi.value}
                </div>
                <div className="mt-0.5 text-[10.5px] font-medium text-[#64748B] dark:text-text-secondary truncate">
                  {kpi.sub}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── TAB 1: Overview & Leaderboard ────────────────────────────────── */}
        {activeTab === "overview" && (
          <div className="space-y-4">
            {/* Horizontal Seat Allocation Strip */}
            <div className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] px-5 py-3.5 shadow-[0_2px_10px_-2px_rgba(30,64,175,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] dark:bg-blue-500/15 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Crown className="w-4 h-4 fill-[#2563EB] text-[#2563EB]" />
                </div>
                <div>
                  <h2 className="text-[13.5px] font-bold text-[#111827] dark:text-text-primary leading-tight">
                    Sales Representative Seat Allocation
                  </h2>
                  <p className="text-[11.5px] text-[#64748B] dark:text-text-secondary mt-0.5">
                    {currentPlanName}
                    {isFreeTrial ? "" : " Subscription"} • Valid till{" "}
                    {formatExpiry(planEndDate)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 lg:gap-6">
                <div>
                  <span className="text-[11px] text-[#64748B] dark:text-text-secondary block">
                    License Capacity
                  </span>
                  <span className="text-[13.5px] font-bold text-[#111827] dark:text-text-primary">
                    {totalSeats} {totalSeats === 1 ? "Seat" : "Seats"}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[12.5px] font-bold text-[#111827] dark:text-text-primary whitespace-nowrap tabular-nums">
                    {usedSeats} / {totalSeats} Seats Allocated
                  </span>
                  <div className="w-32 sm:w-40 h-2.5 bg-[#E2E8F0] dark:bg-bg-secondary rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 rounded-full ${
                        seatPercentage >= 100
                          ? "bg-[#EF4444]"
                          : seatPercentage >= 80
                          ? "bg-[#F59E0B]"
                          : "bg-[#2563EB]"
                      }`}
                      style={{ width: `${seatPercentage}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 ml-auto lg:ml-0">
                  {isSeatLimitReached ? (
                    <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#DC2626]">
                      Seat Limit Reached
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0B7D61] dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0F9D78]" />
                      <span>
                        {remainingSeats}{" "}
                        {remainingSeats === 1 ? "Seat" : "Seats"} Available
                      </span>
                    </span>
                  )}

                  {isManager && canPurchaseExtraSeats(organization) && (
                    <button
                      type="button"
                      onClick={() =>
                        navigate("/billing/seats", {
                          state: buildCheckoutNavigationState(location),
                        })
                      }
                      className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-bg-main border border-[#E2E8F0] dark:border-border-main hover:bg-[#F8FAFC] text-[#1E293B] dark:text-text-primary text-[12px] font-semibold shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-colors cursor-pointer"
                    >
                      Add Seats
                    </button>
                  )}
                </div>
              </div>
            </div>

           

            {/* Leaderboard Card */}
            {performersList.length > 0 ? (
              <div className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)] overflow-hidden">
                <>
                    {/* Desktop Responsive Table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[960px]">
                        <thead>
                          <tr className="bg-[#EFF6FF] dark:bg-bg-main/60 border-b border-[#E2E8F0] dark:border-border-main text-[11.5px] font-semibold text-[#334155] dark:text-text-secondary whitespace-nowrap">
                            <th scope="col" className="py-3 px-3 text-center w-12">
                              Rank
                            </th>
                            <th scope="col" className="py-3 px-3 min-w-[170px]">
                              Sales Representative
                            </th>
                            <th scope="col" className="py-3 px-3 text-center">
                              Assigned
                            </th>
                            <th scope="col" className="py-3 px-3 text-center">
                              Deals Won
                            </th>
                            <th scope="col" className="py-3 px-3 text-center">
                              Calls ({periodLabel})
                            </th>
                            <th scope="col" className="py-3 px-3 min-w-[140px]">
                              Conversion
                            </th>
                            <th scope="col" className="py-3 px-3 text-center">
                              Activity
                            </th>
                            {canManageSeats && (
                              <>
                                <th scope="col" className="py-3 px-3 text-center">
                                  Seat Status
                                </th>
                                <th scope="col" className="py-3 px-3 text-center">
                                  Recording
                                </th>
                              </>
                            )}
                            <th scope="col" className="py-3 px-4 text-right">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9] dark:divide-border-main/50 text-[13px]">
                          {filteredAndSortedPerformers.map((p, index) => {
                            const member = canManageSeats
                              ? allUsers.find(
                                  (u) => String(u.id) === String(p.id)
                                )
                              : null;

                            return (
                            <tr
                              key={p.id || p.name}
                              className="hover:bg-[#F8FAFC] dark:hover:bg-bg-secondary/30 transition-colors"
                            >
                              <td className="py-3.5 px-3 text-center font-semibold text-[#64748B] dark:text-text-secondary tabular-nums">
                                #{index + 1}
                              </td>

                              <td className="py-3.5 px-3">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-8 h-8 rounded-full bg-[#EFF6FF] dark:bg-blue-500/15 text-[#2563EB] dark:text-blue-300 flex items-center justify-center font-bold text-[11px] shrink-0">
                                    {p.name
                                      ? p.name
                                          .split(" ")
                                          .map((w) => w[0])
                                          .slice(0, 2)
                                          .join("")
                                      : "SR"}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      navigate(
                                        `/salesperson/${
                                          p.id || encodeURIComponent(p.name)
                                        }`
                                      )
                                    }
                                    className="font-bold text-[#111827] dark:text-text-primary hover:text-[#2563EB] truncate text-left cursor-pointer"
                                  >
                                    {p.name}
                                  </button>
                                </div>
                              </td>

                              <td className="py-3.5 px-3 text-center font-semibold text-[#1E293B] dark:text-text-primary tabular-nums whitespace-nowrap">
                                {p.assigned}
                              </td>

                              <td className="py-3.5 px-3 text-center font-semibold text-[#1E293B] dark:text-text-primary tabular-nums whitespace-nowrap">
                                {p.won ?? p.converted ?? 0}
                              </td>

                              <td className="py-3.5 px-3 text-center font-semibold text-[#1E293B] dark:text-text-primary tabular-nums whitespace-nowrap">
                                {p.callsMadePeriod ?? p.callsMade ?? p.followupsCompleted ?? 0}
                              </td>

                              <td className="py-3.5 px-3 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-[#1E293B] dark:text-text-primary tabular-nums w-11 text-right">
                                    {Number(p.conversionRate || 0).toFixed(1)}%
                                  </span>
                                  <div className="w-16 h-2 bg-[#E2E8F0] dark:bg-bg-secondary rounded-full overflow-hidden shrink-0">
                                    <div
                                      className="h-full bg-[#3B82F6] rounded-full"
                                      style={{
                                        width: `${Math.min(
                                          100,
                                          p.conversionRate || 0
                                        )}%`,
                                      }}
                                    />
                                  </div>
                                </div>
                              </td>

                              <td className="py-3.5 px-3 text-center whitespace-nowrap">
                                <div className="inline-flex items-center gap-1 font-bold text-[#111827] dark:text-text-primary tabular-nums">
                                  <span>{toScoreOutOf5(p.activityScore)}/5</span>
                                  <Star className="w-3.5 h-3.5 fill-[#FACC15] text-[#FACC15]" />
                                </div>
                              </td>

                              {canManageSeats && (
                                <>
                                  <td className="py-3.5 px-3 text-center whitespace-nowrap">
                                    {member ? (
                                      <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
                                        <input
                                          type="checkbox"
                                          role="switch"
                                          aria-label={`Seat access for ${member.name}`}
                                          checked={!member.seatAccessPaused}
                                          disabled={
                                            seatUpdatingId !== null ||
                                            isSubscriptionExpired
                                          }
                                          onChange={() =>
                                            handleSeatAccess(member)
                                          }
                                          className="peer sr-only"
                                        />
                                        <span className="relative h-5 w-9 rounded-full bg-slate-300 dark:bg-slate-600 transition peer-checked:bg-emerald-600 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4" />
                                        <span className="w-11 text-left">
                                          {member.seatAccessPaused
                                            ? "Paused"
                                            : "Active"}
                                        </span>
                                      </label>
                                    ) : (
                                      <span className="text-xs text-text-secondary">—</span>
                                    )}
                                  </td>
                                  <td className="py-3.5 px-3 text-center whitespace-nowrap">
                                    {member ? (
                                      renderRecordingControl(member, true)
                                    ) : (
                                      <span className="text-xs text-text-secondary">—</span>
                                    )}
                                  </td>
                                </>
                              )}

                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOpenRepDailyReport(
                                        p.id || p.name
                                      )
                                    }
                                    className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100 transition-colors cursor-pointer"
                                    title="View daily call reports & recordings"
                                    aria-label={`View daily reports for ${p.name}`}
                                  >
                                    <FileText size={15} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      navigate(
                                        `/salesperson/${
                                          p.id || encodeURIComponent(p.name)
                                        }`
                                      )
                                    }
                                    className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-[#EFF6FF] dark:bg-blue-500/15 text-[#2563EB] dark:text-blue-300 hover:bg-[#DBEAFE] transition-colors cursor-pointer"
                                    title="View representative profile and lead pipeline"
                                    aria-label={`View profile for ${p.name}`}
                                  >
                                    <Eye size={15} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const currentSalesCount =
                                        salesRepCount ||
                                        (allUsers || []).filter(
                                          (u) =>
                                            u.role === "Sales Representative"
                                        ).length;
                                      if (currentSalesCount <= 1) {
                                        setDeleteError(
                                          "An organization must have at least 1 sales representative. You cannot delete the only representative."
                                        );
                                        setDeleteTarget(p);
                                        return;
                                      }
                                      setDeleteError("");
                                      setDeleteTarget(p);
                                    }}
                                    disabled={
                                      p.name?.toLowerCase() ===
                                        currentUser?.name?.toLowerCase() ||
                                      p.id === currentUser?.id ||
                                      (salesRepCount ||
                                        (allUsers || []).filter(
                                          (u) =>
                                            u.role === "Sales Representative"
                                        ).length) <= 1
                                    }
                                    title="Delete representative"
                                    aria-label={`Delete representative ${p.name}`}
                                    className="w-8 h-8 inline-flex items-center justify-center rounded-full text-[#94A3B8] hover:text-[#EF4444] hover:bg-rose-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Responsive Cards */}
                    <div className="md:hidden divide-y divide-[#F1F5F9] dark:divide-border-main/50">
                      {filteredAndSortedPerformers.map((p, index) => (
                        <div key={p.id || p.name} className="p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="text-xs font-bold text-[#64748B] w-5">
                                #{index + 1}
                              </span>
                              <div className="w-9 h-9 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center font-bold text-xs shrink-0">
                                {p.name
                                  ? p.name
                                      .split(" ")
                                      .map((w) => w[0])
                                      .slice(0, 2)
                                      .join("")
                                  : "SR"}
                              </div>
                              <span className="font-bold text-[#111827] dark:text-text-primary text-sm truncate">
                                {p.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenRepDailyReport(p.id || p.name)
                                }
                                className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-indigo-50 text-indigo-600"
                                aria-label={`View daily reports for ${p.name}`}
                              >
                                <FileText size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(
                                    `/salesperson/${
                                      p.id || encodeURIComponent(p.name)
                                    }`
                                  )
                                }
                                className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB]"
                                aria-label={`View profile for ${p.name}`}
                              >
                                <Eye size={15} />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-4 gap-2 text-center bg-[#EFF6FF] dark:bg-bg-secondary/40 p-2.5 rounded-xl border border-[#E2E8F0] dark:border-border-main/60">
                            <div>
                              <span className="text-[10px] text-[#64748B] block">
                                Assigned
                              </span>
                              <span className="text-xs font-bold text-[#111827] dark:text-text-primary">
                                {p.assigned}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] text-[#64748B] block">
                                Won
                              </span>
                              <span className="text-xs font-bold text-[#111827] dark:text-text-primary">
                                {p.won ?? p.converted ?? 0}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] text-[#64748B] block">
                                Calls
                              </span>
                              <span className="text-xs font-bold text-[#111827] dark:text-text-primary">
                                {p.callsMadePeriod ?? p.callsMade ?? p.followupsCompleted ?? 0}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] text-[#64748B] block">
                                Win %
                              </span>
                              <span className="text-xs font-bold text-[#2563EB]">
                                {p.conversionRate}%
                              </span>
                            </div>
                          </div>
                          {canManageSeats &&
                            (() => {
                              const member = allUsers.find(
                                (user) => String(user.id) === String(p.id)
                              );
                              if (!member) return null;
                              return (
                                <div className="flex flex-wrap items-center gap-3">
                                  <span className="text-xs font-semibold text-text-secondary">
                                    Actions
                                  </span>
                                  <label className="inline-flex items-center gap-1 text-xs text-text-secondary">
                                    <input
                                      type="checkbox"
                                      role="switch"
                                      aria-label={`Seat access for ${member.name}`}
                                      checked={!member.seatAccessPaused}
                                      disabled={
                                        seatUpdatingId !== null ||
                                        isSubscriptionExpired
                                      }
                                      onChange={() => handleSeatAccess(member)}
                                    />
                                    {member.seatAccessPaused
                                      ? "Paused"
                                      : "Active"}
                                  </label>
                                  {renderRecordingControl(member)}
                                </div>
                              );
                            })()}
                        </div>
                      ))}
                    </div>
                  </>
              </div>
            ) : (
              <div className="bg-white dark:bg-bg-card border border-dashed border-[#E2E8F0] dark:border-border-main rounded-[16px] p-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center mx-auto">
                  <Users size={24} />
                </div>
                <h3 className="text-base font-bold text-[#111827] dark:text-text-primary">
                  No Sales Representatives Found
                </h3>
                <p className="text-xs text-[#64748B] max-w-sm mx-auto leading-relaxed">
                  Your organization currently has no active sales
                  representatives. Add team members to assign leads, track call
                  activities, and measure conversion performance.
                </p>
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                >
                  <UserPlus size={14} /> Add First Representative
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 2: Daily Call Reports & Recordings ───────────────────────── */}
        {activeTab === "daily" && (
          <DailyCallReportsPanel
            repId={selectedRepId}
            repName={selectedRepName}
            dateRange={dateRange}
            salesReps={salesRepsList}
          />
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            MODAL: Add Sales Representative
        ══════════════════════════════════════════════════════════════════════ */}
        {createOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-rep-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          >
            <div className="bg-bg-card border border-border-main rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl">
              <div className="p-5 border-b border-border-main flex items-center justify-between">
                <div>
                  <h3
                    id="add-rep-modal-title"
                    className="font-bold text-text-primary text-base"
                  >
                    Add New Sales Representative
                  </h3>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Occupies 1 of {totalSeats} licensed seats ({remainingSeats}{" "}
                    available).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="p-1 rounded-lg text-text-secondary hover:text-text-primary cursor-pointer"
                  aria-label="Close dialog"
                >
                  <X size={18} />
                </button>
              </div>

              <form
                id="create-form"
                onSubmit={handleCreateSubmit}
                className="p-5 space-y-4"
              >
                {createError && (
                  <div
                    role="alert"
                    className="bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 px-3 py-2 rounded-lg text-xs"
                  >
                    {createError}
                  </div>
                )}
                <div>
                  <label
                    htmlFor="rep-full-name-input"
                    className="block text-xs font-medium text-text-secondary mb-1.5"
                  >
                    Representative Full Name
                  </label>
                  <input
                    id="rep-full-name-input"
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Rachel Green"
                    className="w-full bg-bg-secondary/40 border border-border-main text-text-primary text-xs rounded-xl focus:border-blue-500 block p-2.5 outline-none"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="rep-email-input"
                    className="block text-xs font-medium text-text-secondary mb-1.5"
                  >
                    Email Address (Login ID)
                  </label>
                  <input
                    id="rep-email-input"
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="e.g. rachel@example.com"
                    className="w-full bg-bg-secondary/40 border border-border-main text-text-primary text-xs rounded-xl focus:border-blue-500 block p-2.5 outline-none"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="rep-mobile-input"
                    className="block text-xs font-medium text-text-secondary mb-1.5"
                  >
                    Mobile Number
                  </label>
                  <div className="flex rounded-xl bg-bg-secondary/40 border border-border-main focus-within:border-blue-500">
                    <span className="px-3 py-2.5 text-xs font-medium text-text-secondary border-r border-border-main">
                      +91
                    </span>
                    <input
                      id="rep-mobile-input"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={newMobile}
                      onChange={(e) =>
                        setNewMobile(
                          e.target.value.replace(/\D/g, "").slice(0, 10)
                        )
                      }
                      placeholder="98765 43210"
                      className="w-full min-w-0 bg-transparent text-text-primary text-xs rounded-r-xl block p-2.5 outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="bg-blue-500/10 border border-blue-500/20 text-blue-700 dark:text-blue-300 p-3 rounded-xl text-xs flex items-start gap-2">
                  <span className="text-sm shrink-0 mt-0.5">🔐</span>
                  <span className="leading-relaxed text-[11px]">
                    A temporary password will be securely generated and emailed
                    to the representative.
                  </span>
                </div>
              </form>

              <div className="p-4 border-t border-border-main bg-bg-secondary/30 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="create-form"
                  disabled={submitting}
                  className="px-4 py-2 bg-gradient-to-tr from-blue-600 to-blue-600 hover:opacity-95 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-all shadow-sm cursor-pointer focus-visible:ring-2 focus-visible:ring-pilot-blue"
                >
                  {submitting
                    ? "Registering..."
                    : "Register & Send Credentials"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            MODAL: Delete Rep Confirmation
        ══════════════════════════════════════════════════════════════════════ */}
        {deleteTarget && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-rep-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          >
            <div className="bg-bg-card border border-border-main rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl">
              <div className="p-5 border-b border-border-main flex items-center justify-between">
                <h3
                  id="delete-rep-modal-title"
                  className="font-bold text-text-primary text-base"
                >
                  Delete Representative Confirmation
                </h3>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="p-1 rounded-lg text-text-secondary hover:text-text-primary cursor-pointer"
                  aria-label="Close dialog"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-5">
                {deleteError && (
                  <div
                    role="alert"
                    className="bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 px-3 py-2 rounded-lg text-xs mb-3"
                  >
                    {deleteError}
                  </div>
                )}
                <p className="text-xs text-text-primary leading-relaxed">
                  Are you sure you want to delete{" "}
                  <strong className="text-text-primary font-bold">
                    {deleteTarget?.name}
                  </strong>
                  ? Deleting this representative will free up 1 licensed seat
                  in your organization.
                </p>
              </div>
              <div className="p-4 border-t border-border-main bg-bg-secondary/30 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteConfirm}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-colors shadow-sm cursor-pointer"
                >
                  Confirm Delete &amp; Free Seat
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
