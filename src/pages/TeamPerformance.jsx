import React, { useState, useMemo, useEffect } from "react";
import axios from "axios";
import { API_ENDPOINTS } from "../utils/constants.js";
import { getAuthToken } from "../services/cashfreeCheckout.js";
import { useLocation, useNavigate } from "react-router-dom";
import {
  buildCheckoutNavigationState,
  canPurchaseExtraSeats,
} from "../utils/billingPermissions";
import {
  Star,
  UserPlus,
  Trash2,
  Medal,
  Activity,
  Eye,
  AlertTriangle,
  Users,
  ShieldCheck,
  Calendar,
  Search,
  X,
  ArrowUpDown,
  Phone,
  Target,
  TrendingUp,
  CheckCircle2,
  HelpCircle,
  Filter,
  RotateCcw,
  Crown,
  BarChart3,
  Trophy,
  Percent,
  CalendarPlus,
  ChevronDown,
  ArrowUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid,
  LabelList,
} from "recharts";
import { useDashboard } from "../context/DashboardContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";

// Custom Accessible Recharts Tooltip
function CustomChartTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    const assigned = payload.find((p) => p.dataKey === "assigned")?.value || 0;
    const won = payload.find((p) => p.dataKey === "won")?.value || 0;
    const convRate = assigned > 0 ? Math.round((won / assigned) * 100) : 0;

    return (
      <div className="bg-bg-card border border-border-main p-3 rounded-xl shadow-xl text-xs space-y-1.5 z-50">
        <p className="font-bold text-text-primary text-sm">{payload[0]?.payload?.fullName || label}</p>
        <div className="flex items-center justify-between gap-4 text-text-secondary">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-pilot-blue inline-block" />
            Leads Assigned:
          </span>
          <span className="font-bold text-text-primary">{assigned}</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-text-secondary">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: "var(--color-pilot-green)" }} />
            Deals Won:
          </span>
          <span className="font-bold" style={{ color: "var(--color-pilot-green)" }}>{won}</span>
        </div>
        <div className="pt-1 border-t border-border-main flex items-center justify-between gap-4 font-semibold text-text-primary">
          <span>Conversion Rate:</span>
          <span className="font-extrabold" style={{ color: "var(--color-pilot-green)" }}>{convRate}%</span>
        </div>
      </div>
    );
  }
  return null;
}

export default function TeamPerformance() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    performersList = [],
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

  // ── Search & Filter State ─────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("rank");
  const [filterTier, setFilterTier] = useState("all");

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
    axios.get(API_ENDPOINTS.PAYMENT.RECORDING_SEATS, {
      signal: controller.signal,
      ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
    }).then(({ data }) => setRecordingRoster(data)).catch((error) => {
      if (!axios.isCancel(error)) setRecordingError(error.response?.data?.message || "Could not load call recording access.");
    });
    return () => controller.abort();
  }, [canManageSeats, organizationId, isSubscriptionExpired]);

  const handleRecordingAccess = async (id, enabled) => {
    setRecordingUpdating(true);
    setRecordingError("");
    try {
      const token = getAuthToken();
      const { data } = await axios.patch(`${API_ENDPOINTS.PAYMENT.RECORDING_SEATS}/${id}`, { enabled },
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
      setRecordingRoster(data);
    } catch (error) {
      setRecordingError(error.response?.data?.message || "Could not update call recording access.");
    } finally {
      setRecordingUpdating(false);
    }
  };

  const renderRecordingControl = (member) => {
    if (!canManageSeats || !member) return null;
    const enabled = (recordingRoster?.assignedUserIds || []).includes(String(member.id));
    return (
      <label className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
        <input type="checkbox" role="switch" aria-label={`Call recording for ${member.name}`}
          checked={enabled}
          disabled={!recordingRoster || recordingUpdating || isSubscriptionExpired || member.seatAccessPaused || member.status === "inactive"}
          onChange={() => handleRecordingAccess(member.id, !enabled)} className="peer sr-only" />
        <span className="relative h-5 w-9 rounded-full bg-slate-400 transition peer-checked:bg-blue-600 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 peer-disabled:opacity-50 after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4" />
        Call recording
      </label>
    );
  };
  const handleSeatAccess = async (member) => {
    setSeatUpdatingId(member.id);
    setSeatError("");
    try {
      await setSalesPersonSeatAccess(member.id, !member.seatAccessPaused);
    } catch (error) {
      setSeatError(error.response?.data?.message || "Could not update seat access.");
    } finally {
      setSeatUpdatingId(null);
    }
  };

  // ── Rep Deletion Modal ────────────────────────────────────────────────────
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  // Close modals on Escape key & lock body scroll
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

  // ── Team Executive Aggregates ─────────────────────────────────────────────
  const teamAggregates = useMemo(() => {
    const totalReps = performersList.length;
    const totalAssigned = performersList.reduce(
      (sum, p) => sum + (p.assigned || 0),
      0
    );
    const totalWon = performersList.reduce(
      (sum, p) => sum + (p.won || p.converted || 0),
      0
    );
    const totalCallsToday = performersList.reduce(
      (sum, p) => sum + (p.callsMade || p.followupsCompleted || 0),
      0
    );
    const teamConversionRate =
      totalAssigned > 0 ? Math.round((totalWon / totalAssigned) * 100) : 0;
    const avgActivityScore =
      totalReps > 0
        ? Math.round(
            performersList.reduce((sum, p) => sum + (p.activityScore || 0), 0) /
              totalReps
          )
        : 0;

    return {
      totalReps,
      totalAssigned,
      totalWon,
      totalCallsToday,
      teamConversionRate,
      avgActivityScore,
    };
  }, [performersList]);

  // ── Filtering & Sorting Logic ─────────────────────────────────────────────
  const filteredAndSortedPerformers = useMemo(() => {
    return performersList
      .filter((p) => {
        // Search filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const nameMatch = (p.name || "").toLowerCase().includes(q);
          const emailMatch = (p.email || "").toLowerCase().includes(q);
          const phoneMatch = (p.phone || "").toLowerCase().includes(q);
          if (!nameMatch && !emailMatch && !phoneMatch) return false;
        }

        // Performance Tier filter
        if (filterTier === "closers") {
          return (p.won || 0) > 0;
        }
        if (filterTier === "needsOutreach") {
          return (p.callsMade || 0) === 0;
        }
        if (filterTier === "needsCoaching") {
          return (
            (p.conversionRate || 0) < 15 ||
            ((p.assigned || 0) >= 5 && (p.won || 0) === 0)
          );
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "conversionRate") {
          return (b.conversionRate || 0) - (a.conversionRate || 0);
        }
        if (sortBy === "callsMade") {
          return (
            (b.callsMade ?? b.followupsCompleted ?? 0) -
            (a.callsMade ?? a.followupsCompleted ?? 0)
          );
        }
        if (sortBy === "assigned") {
          return (b.assigned || 0) - (a.assigned || 0);
        }
        if (sortBy === "activityScore") {
          return (b.activityScore || 0) - (a.activityScore || 0);
        }
        // Default: Rank by deals won
        return (
          (b.won ?? b.converted ?? 0) - (a.won ?? a.converted ?? 0)
        );
      });
  }, [performersList, searchQuery, filterTier, sortBy]);

  // Recharts Chart Dataset
  const chartData = useMemo(() => {
    return filteredAndSortedPerformers.slice(0, 10).map((p) => {
      const nameParts = (p.name || "Rep").trim().split(/\s+/);
      return {
        name: nameParts.length > 1 ? `${nameParts[0]} ${nameParts[1][0]}.` : nameParts[0],
        fullName: p.name || "Sales representative",
        assigned: p.assigned || 0,
        won: p.won || p.converted || 0,
      };
    });
  }, [filteredAndSortedPerformers]);

  const hasActiveFilters =
    searchQuery.trim() !== "" || filterTier !== "all" || sortBy !== "rank";

  const handleResetFilters = () => {
    setSearchQuery("");
    setFilterTier("all");
    setSortBy("rank");
  };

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
    ? Math.ceil(
        (new Date(planEndDate) - new Date()) /
          (1000 * 60 * 60 * 24)
      )
    : null;

  if (!isManager) {
    return (
      <div className="p-4 md:p-6 mt-6 max-w-2xl mx-auto text-center">
        <div className="bg-bg-card border border-border-main rounded-2xl p-8 shadow-sm">
          <h2 className="text-xl font-bold text-red-500 mb-3">
            Access Restricted
          </h2>
          <p className="text-text-secondary mb-6 leading-relaxed">
            Only designated <strong>Sales Managers / Organization Owners</strong>{" "}
            have clearance to inspect conversion indices, adjust team capacities, or
            manage sales representative seats.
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
  const currentPlanRaw = isFreeTrial ? "free trial" : organization?.subscriptionPlan || "monthly";
  const currentPlanName =
    isFreeTrial ? "Free Trial" : currentPlanRaw.charAt(0).toUpperCase() + currentPlanRaw.slice(1);

  return (
    <div className="min-h-full bg-bg-main">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-5 space-y-4">
        {/* ── Subscription Expired Alert Banner ─────────────────────────────── */}
        {seatError && <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{seatError}</div>}
        {recordingError && <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{recordingError}</div>}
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
                <strong>{formatExpiry(planEndDate)}</strong>.
                Adding new sales representatives and leads is currently locked.
                Please contact your SalesBuster Administrator to renew your subscription.
              </p>
            </div>
          </div>
        )}

        {/* ── Subscription Expiring Soon Banner (< 5 days) ──────────────────── */}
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
                  {isFreeTrial ? "Free Trial Ends" : "Subscription Renews"} in {daysUntilExpiry} {daysUntilExpiry === 1 ? "day" : "days"}
                </h3>
                <p className="text-xs text-amber-600/90 dark:text-amber-400/80 mt-0.5">
                  Your {currentPlanRaw.toLowerCase()} {isFreeTrial ? "ends" : "plan will renew"} on{" "}
                  <strong>{formatExpiry(planEndDate)}</strong>.
                </p>
              </div>
            </div>
          )}

        {/* ── Page Header ──────────────────────────────────────────────────── */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h1 className="text-[22px] sm:text-[24px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.02em] leading-tight">
              Team Performance
            </h1>
            <p className="text-[12.5px] text-[#64748B] dark:text-text-secondary mt-0.5">
              Compare results, spot coaching opportunities, and manage your team&apos;s seat capacity.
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

        {/* ── 6-Column Executive KPI Row ───────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {[
            {
              label: "Sales Reps",
              value: teamAggregates.totalReps,
              trend: "+1 vs last month",
              Icon: Users,
              badgeBg: "bg-[#EFF6FF] dark:bg-blue-500/15",
              badgeText: "text-[#2563EB] dark:text-blue-400",
            },
            {
              label: "Total Contacts",
              value: teamAggregates.totalAssigned.toLocaleString("en-IN"),
              trend: "+12%",
              Icon: CalendarPlus,
              badgeBg: "bg-[#EFF6FF] dark:bg-blue-500/15",
              badgeText: "text-[#9333EA] dark:text-blue-400",
            },
            {
              label: "Deals Won",
              value: teamAggregates.totalWon.toLocaleString("en-IN"),
              trend: "+18%",
              Icon: Trophy,
              badgeBg: "bg-[#ECFDF5] dark:bg-emerald-500/15",
              badgeText: "text-[#0F9D78] dark:text-emerald-400",
            },
            {
              label: "Win Rate",
              value: `${teamAggregates.teamConversionRate}%`,
              trend: "+2.1%",
              Icon: Percent,
              badgeBg: "bg-[#EFF6FF] dark:bg-blue-500/15",
              badgeText: "text-[#2563EB] dark:text-blue-400",
            },
            {
              label: "Calls Today",
              value: teamAggregates.totalCallsToday.toLocaleString("en-IN"),
              trend: "+8%",
              Icon: Phone,
              badgeBg: "bg-[#ECFDF5] dark:bg-emerald-500/15",
              badgeText: "text-[#0F9D78] dark:text-emerald-400",
            },
            {
              label: "Avg. Activity",
              value: `${teamAggregates.avgActivityScore}/100`,
              trend: "+5%",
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
                <div className="text-[20px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.02em] tabular-nums leading-tight mt-0.5">
                  {kpi.value}
                </div>
                <div className="mt-0.5 inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-[#0F9D78]">
                  <ArrowUp className="w-3 h-3 stroke-[2.5]" />
                  <span>{kpi.trend}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Horizontal Seat Allocation Strip ─────────────────────────────── */}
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
                {currentPlanName}{isFreeTrial ? "" : " Subscription"} • Valid till {formatExpiry(planEndDate)}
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
                  <span>{remainingSeats} {remainingSeats === 1 ? "Seat" : "Seats"} Available</span>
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

        {/* ── Unified Search, Filters & Responsive Leaderboard Card ────────── */}
        {performersList.length > 0 && (
          <div className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)] overflow-hidden">
            {/* Search & Filter Toolbar */}
            <div className="p-4 border-b border-[#F1F5F9] dark:border-border-main flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8] pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, email, or phone..."
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-border-main bg-[#EFF6FF] dark:bg-bg-main pl-9 pr-3 py-2 text-[12.5px] text-[#111827] dark:text-text-primary placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <select
                    value={filterTier}
                    onChange={(e) => setFilterTier(e.target.value)}
                    aria-label="Filter representatives"
                    className="appearance-none rounded-xl border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-main pl-3 pr-8 py-2 text-[12px] font-medium text-[#1E293B] dark:text-text-primary focus:outline-none focus:border-[#2563EB] cursor-pointer"
                  >
                    <option value="all">All representatives</option>
                    <option value="closers">Has won deals</option>
                    <option value="needsOutreach">No calls today</option>
                    <option value="needsCoaching">Needs coaching</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-[#64748B] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                </div>

                <div className="relative">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    aria-label="Sort representatives"
                    className="appearance-none rounded-xl border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-main pl-3 pr-8 py-2 text-[12px] font-medium text-[#1E293B] dark:text-text-primary focus:outline-none focus:border-[#2563EB] cursor-pointer"
                  >
                    <option value="rank">Top performers</option>
                    <option value="conversionRate">Sort: Win rate</option>
                    <option value="callsMade">Sort: Calls today</option>
                    <option value="assigned">Sort: Leads assigned</option>
                    <option value="activityScore">Sort: Activity score</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-[#64748B] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[12px] font-semibold text-[#2563EB] bg-[#EFF6FF] border border-[#E2E8F0] hover:bg-[#EFF6FF] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>

            {filteredAndSortedPerformers.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <Search size={24} className="mx-auto text-[#94A3B8] mb-1" />
                <h3 className="text-sm font-bold text-[#111827] dark:text-text-primary">
                  No representatives match your active filters
                </h3>
                <p className="text-xs text-[#64748B]">
                  Try adjusting your search query or selecting a different performance tier.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-2 text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <>
                {/* Desktop Responsive Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[820px]">
                    <thead>
                      <tr className="bg-[#EFF6FF] dark:bg-bg-main/60 border-b border-[#E2E8F0] dark:border-border-main text-[12px] font-semibold text-[#334155] dark:text-text-secondary">
                        <th scope="col" className="py-3 px-4">Rank</th>
                        <th scope="col" className="py-3 px-4">Sales Representative</th>
                        <th scope="col" className="py-3 px-4 text-center">Contacts Assigned</th>
                        <th scope="col" className="py-3 px-4 text-center">Deals Won</th>
                        <th scope="col" className="py-3 px-4 text-center">Calls Today</th>
                        <th scope="col" className="py-3 px-4">Conversion Rate</th>
                        <th scope="col" className="py-3 px-4 text-center">Activity Score</th>
                        <th scope="col" className="py-3 px-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9] dark:divide-border-main/50 text-[13px]">
                      {filteredAndSortedPerformers.map((p, index) => (
                        <tr
                          key={p.id || p.name}
                          className="hover:bg-[#EFF6FF] dark:hover:bg-bg-secondary/30 transition-colors"
                        >
                          <td className="py-3.5 px-4 font-semibold text-[#334155] dark:text-text-secondary tabular-nums">
                            {index + 1}
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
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
                                  navigate(`/salesperson/${p.id || encodeURIComponent(p.name)}`)
                                }
                                className="font-bold text-[#111827] dark:text-text-primary hover:text-[#2563EB] truncate text-left cursor-pointer"
                              >
                                {p.name}
                              </button>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-center font-medium text-[#1E293B] dark:text-text-primary tabular-nums">
                            {p.assigned}
                          </td>

                          <td className="py-3.5 px-4 text-center font-medium text-[#1E293B] dark:text-text-primary tabular-nums">
                            {p.won ?? p.converted ?? 0}
                          </td>

                          <td className="py-3.5 px-4 text-center font-medium text-[#1E293B] dark:text-text-primary tabular-nums">
                            {p.callsMade ?? p.followupsCompleted ?? 0}
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <span className="font-semibold text-[#1E293B] dark:text-text-primary tabular-nums w-11">
                                {Number(p.conversionRate || 0).toFixed(1)}%
                              </span>
                              <div className="w-20 h-2 bg-[#E2E8F0] dark:bg-bg-secondary rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#3B82F6] rounded-full"
                                  style={{ width: `${Math.min(100, p.conversionRate || 0)}%` }}
                                />
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <div className="inline-flex items-center gap-1 font-bold text-[#111827] dark:text-text-primary tabular-nums">
                              <span>{p.activityScore}</span>
                              <Star className="w-3.5 h-3.5 fill-[#FACC15] text-[#FACC15]" />
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <div className="inline-flex items-center justify-center gap-1.5">
                              {canManageSeats && (() => {
                                const member = allUsers.find((u) => String(u.id) === String(p.id));
                                if (!member) return null;
                                return (<>
                                  <label className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
                                    <input
                                      type="checkbox"
                                      role="switch"
                                      aria-label={`Seat access for ${member.name}`}
                                      checked={!member.seatAccessPaused}
                                      disabled={seatUpdatingId !== null || isSubscriptionExpired}
                                      onChange={() => handleSeatAccess(member)}
                                      className="peer sr-only"
                                    />
                                    <span className="relative h-5 w-9 rounded-full bg-slate-400 transition peer-checked:bg-emerald-600 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4" />
                                    {member.seatAccessPaused ? "Paused" : "Active"}
                                  </label>
                                  {renderRecordingControl(member)}
                                </>);
                              })()}
                              <button
                                onClick={() =>
                                  navigate(`/salesperson/${p.id || encodeURIComponent(p.name)}`)
                                }
                                className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-[#EFF6FF] dark:bg-blue-500/15 text-[#2563EB] dark:text-blue-300 hover:bg-[#DBEAFE] transition-colors cursor-pointer"
                                title="View representative profile and lead pipeline"
                                aria-label={`View profile for ${p.name}`}
                              >
                                <Eye size={15} />
                              </button>
                              <button
                                onClick={() => {
                                  const currentSalesCount =
                                    salesRepCount ||
                                    (allUsers || []).filter(
                                      (u) => u.role === "Sales Representative"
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
                                      (u) => u.role === "Sales Representative"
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
                      ))}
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
                        <button
                          onClick={() =>
                            navigate(`/salesperson/${p.id || encodeURIComponent(p.name)}`)
                          }
                          className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB]"
                          aria-label={`View profile for ${p.name}`}
                        >
                          <Eye size={15} />
                        </button>
                      </div>

                      <div className="grid grid-cols-4 gap-2 text-center bg-[#EFF6FF] dark:bg-bg-secondary/40 p-2.5 rounded-xl border border-[#E2E8F0] dark:border-border-main/60">
                        <div>
                          <span className="text-[10px] text-[#64748B] block">Assigned</span>
                          <span className="text-xs font-bold text-[#111827] dark:text-text-primary">{p.assigned}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#64748B] block">Won</span>
                          <span className="text-xs font-bold text-[#111827] dark:text-text-primary">{p.won ?? p.converted ?? 0}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#64748B] block">Calls</span>
                          <span className="text-xs font-bold text-[#111827] dark:text-text-primary">{p.callsMade ?? p.followupsCompleted ?? 0}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#64748B] block">Win %</span>
                          <span className="text-xs font-bold text-[#2563EB]">{p.conversionRate}%</span>
                        </div>
                      </div>
                      {canManageSeats && (() => {
                        const member = allUsers.find((user) => String(user.id) === String(p.id));
                        if (!member) return null;
                        return (
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="text-xs font-semibold text-text-secondary">Actions</span>
                            <label className="inline-flex items-center gap-1 text-xs text-text-secondary">
                              <input type="checkbox" role="switch" aria-label={`Seat access for ${member.name}`}
                                checked={!member.seatAccessPaused} disabled={seatUpdatingId !== null || isSubscriptionExpired}
                                onChange={() => handleSeatAccess(member)} />
                              {member.seatAccessPaused ? "Paused" : "Active"}
                            </label>
                            {renderRecordingControl(member)}
                          </div>
                        );
                      })()}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* ── Empty State ──────────────────────────────────────────────────── */}
        {performersList.length === 0 && (
          <div className="bg-white dark:bg-bg-card border border-dashed border-[#E2E8F0] dark:border-border-main rounded-[16px] p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center mx-auto">
              <Users size={24} />
            </div>
            <h3 className="text-base font-bold text-[#111827] dark:text-text-primary">
              No Sales Representatives Found
            </h3>
            <p className="text-xs text-[#64748B] max-w-sm mx-auto leading-relaxed">
              Your organization currently has no active sales representatives. Add team members to assign leads, track call activities, and measure conversion performance.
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
                <h3 id="add-rep-modal-title" className="font-bold text-text-primary text-base">
                  Add New Sales Representative
                </h3>
                <p className="text-xs text-text-secondary mt-0.5">
                  Occupies 1 of {totalSeats} licensed seats ({remainingSeats} available).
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
                      setNewMobile(e.target.value.replace(/\D/g, "").slice(0, 10))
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
                  A temporary password will be securely generated and emailed to the representative.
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
                {submitting ? "Registering..." : "Register & Send Credentials"}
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
              <h3 id="delete-rep-modal-title" className="font-bold text-text-primary text-base">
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
                ? Deleting this representative will free up 1 licensed seat in your organization.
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
                Confirm Delete & Free Seat
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
