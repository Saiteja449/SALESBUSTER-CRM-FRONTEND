import { useState, useMemo, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useLeads } from "../../leads/LeadsContext.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";
import {
  formatDate,
  getRepName,
  getLocalTodayDateString,
} from "../../../shared/lib/helpers.js";
import {
  Search,
  Bot,
  Calendar,
  Phone,
  Mail,
  ExternalLink,
  MessageCircle,
  Sparkles,
  ClipboardList,
  CheckCircle,
  AlertCircle,
  Clock,
  CalendarDays,
  X,
  RefreshCw,
  Copy,
  Check,
  ArrowLeft,
  SlidersHorizontal,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
} from "lucide-react";

const cleanDisplay = (val, fallback = "") => {
  if (val === null || val === undefined) return fallback;
  const s = String(val).trim();
  if (
    !s ||
    s.toLowerCase() === "null" ||
    s.toLowerCase() === "undefined" ||
    s.toLowerCase() === "none" ||
    s.toLowerCase() === "n/a"
  ) {
    return fallback;
  }
  return s;
};

const getFollowupDueInfo = (followup) => {
  if (followup.done) {
    return {
      type: "completed",
      label: "Completed",
      shortLabel: "Done",
      colorClass:
        "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
      icon: CheckCircle2,
      priorityRank: 5,
    };
  }

  const rawDate = followup.date || followup.createdAt;
  if (!rawDate) {
    return {
      type: "pending",
      label: "Pending",
      shortLabel: "Pending",
      colorClass:
        "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/25",
      icon: Clock,
      priorityRank: 4,
    };
  }

  const now = new Date();
  const todayStr = getLocalTodayDateString(now);

  const targetDate = new Date(rawDate);
  if (isNaN(targetDate.getTime())) {
    return {
      type: "pending",
      label: "Pending",
      shortLabel: "Pending",
      colorClass:
        "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/25",
      icon: Clock,
      priorityRank: 4,
    };
  }

  const targetStr = getLocalTodayDateString(targetDate);

  if (targetStr < todayStr) {
    const diffTime =
      new Date(todayStr).getTime() - new Date(targetStr).getTime();
    const diffDays = Math.max(1, Math.round(diffTime / (1000 * 60 * 60 * 24)));
    return {
      type: "overdue",
      label: diffDays === 1 ? "Overdue (1 day)" : `Overdue (${diffDays} days)`,
      shortLabel: "Overdue",
      colorClass:
        "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30",
      icon: AlertCircle,
      priorityRank: 1,
    };
  }

  if (targetStr === todayStr) {
    return {
      type: "today",
      label: "Due Today",
      shortLabel: "Due Today",
      colorClass:
        "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
      icon: Clock,
      priorityRank: 2,
    };
  }

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const tomorrowStr = getLocalTodayDateString(tomorrow);
  if (targetStr === tomorrowStr) {
    return {
      type: "tomorrow",
      label: "Due Tomorrow",
      shortLabel: "Tomorrow",
      colorClass:
        "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30",
      icon: Calendar,
      priorityRank: 3,
    };
  }

  return {
    type: "upcoming",
    label: "Upcoming",
    shortLabel: "Upcoming",
    colorClass:
      "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25",
    icon: CalendarDays,
    priorityRank: 4,
  };
};

const hasQualificationData = (qual) => {
  if (!qual) return false;
  return Boolean(
    qual.interestScore !== undefined ||
      cleanDisplay(qual.urgency) ||
      cleanDisplay(qual.budget) ||
      (qual.questions && Object.keys(qual.questions).length > 0)
  );
};

export default function AIFollowUps() {
  const {
    leads,
    followups,
    toggleFollowupDone,
    refreshData,
    ensureDataLoaded,
    loading,
  } = useLeads();
  const { allUsers, currentUser, isSalesPerson } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (typeof ensureDataLoaded === "function") {
      ensureDataLoaded();
    }
  }, [ensureDataLoaded]);

  // Search & Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all_active");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [repFilter, setRepFilter] = useState("all");
  const [showFilterPanel, setShowFilterPanel] = useState(false);

  // Selection & Action State
  const [selectedFollowupId, setSelectedFollowupId] = useState(null);
  const [resolvingId, setResolvingId] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState("");
  const [copiedKey, setCopiedKey] = useState(null);
  const [showMobileDetail, setShowMobileDetail] = useState(false);
  const [showSecondaryDetails, setShowSecondaryDetails] = useState(false);

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setRefreshError("");
    try {
      if (refreshData) {
        await refreshData(true);
      }
    } catch (err) {
      console.error("Error refreshing follow-ups:", err);
      setRefreshError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to refresh AI follow-ups."
      );
    } finally {
      setTimeout(() => setIsRefreshing(false), 400);
    }
  };

  const handleCopy = (text, key) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  const handleToggleHandled = async (followupId, leadId, currentDone) => {
    if (!followupId) return;
    setResolvingId(followupId);
    try {
      if (toggleFollowupDone) {
        await toggleFollowupDone(followupId);
      }
      // When marking as handled (not reopening), also mark any duplicate pending AI followups for this lead
      if (!currentDone && leadId) {
        const leadIdStr = String(leadId);
        followups.forEach((f) => {
          const fid = f.id || f._id;
          if (
            String(f.leadId) === leadIdStr &&
            fid !== followupId &&
            !f.done &&
            f.author === "AI Agent"
          ) {
            toggleFollowupDone(fid);
          }
        });
      }
    } catch (err) {
      console.error("Error toggling follow-up status:", err);
    } finally {
      setResolvingId(null);
    }
  };

  // Process all AI-generated follow-ups with lead details, rep attribution, and duplicate count
  const allAiFollowups = useMemo(() => {
    const aiItems = followups.filter((f) => f.author === "AI Agent");

    const active = aiItems.filter((f) => !f.done);
    const completed = aiItems.filter((f) => f.done);

    // Count pending AI follow-ups per lead so we can inform the user when marking handled resolves duplicates
    const pendingCountByLead = new Map();
    active.forEach((f) => {
      const key = String(f.leadId);
      pendingCountByLead.set(key, (pendingCountByLead.get(key) || 0) + 1);
    });

    // Deduplicate active items to 1 immediate action per lead
    const seenActiveLeads = new Set();
    const uniqueActive = [];
    const sortedActive = [...active].sort(
      (a, b) =>
        new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date)
    );
    for (const f of sortedActive) {
      const key = String(f.leadId);
      if (!seenActiveLeads.has(key)) {
        seenActiveLeads.add(key);
        uniqueActive.push(f);
      }
    }

    const combined = [...uniqueActive, ...completed]
      .map((f) => {
        let lead = leads.find(
          (l) => String(l.id || l._id) === String(f.leadId)
        );
        if (!lead && f.leadId) {
          lead = {
            id: f.leadId,
            _id: f.leadId,
            name: f.leadName || "Customer",
            phone: f.leadPhone || f.phone || "",
            service: f.service || "General Enquiry",
            status: f.leadStatus || "Follow Up",
            assignedTo: f.assignedTo || "Unassigned",
          };
        }
        const dueInfo = getFollowupDueInfo(f);
        const repName = lead
          ? getRepName(lead.assignedTo, allUsers)
          : "Unassigned";
        const totalPendingForLead =
          !f.done && f.leadId
            ? pendingCountByLead.get(String(f.leadId)) || 1
            : 0;

        return {
          ...f,
          id: f.id || f._id,
          lead,
          dueInfo,
          repName,
          additionalPendingCount: Math.max(0, totalPendingForLead - 1),
        };
      })
      .filter((f) => f.lead);

    // Sort: Overdue (1) > Due Today (2) > Tomorrow (3) > Upcoming (4) > Completed (5)
    return combined.sort((a, b) => {
      if (a.dueInfo.priorityRank !== b.dueInfo.priorityRank) {
        return a.dueInfo.priorityRank - b.dueInfo.priorityRank;
      }
      const priorityOrder = { High: 1, Medium: 2, Low: 3 };
      const pA = priorityOrder[a.priority] || 2;
      const pB = priorityOrder[b.priority] || 2;
      if (pA !== pB) return pA - pB;

      return new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date);
    });
  }, [followups, leads, allUsers]);

  const metrics = useMemo(() => {
    let activeCount = 0;
    let overdueCount = 0;
    let todayCount = 0;
    let upcomingCount = 0;
    let completedCount = 0;

    for (const f of allAiFollowups) {
      if (f.done) {
        completedCount++;
      } else {
        activeCount++;
        if (f.dueInfo.type === "overdue") overdueCount++;
        else if (f.dueInfo.type === "today") todayCount++;
        else upcomingCount++;
      }
    }

    return {
      activeCount,
      overdueCount,
      todayCount,
      upcomingCount,
      completedCount,
      totalCount: allAiFollowups.length,
    };
  }, [allAiFollowups]);

  const filteredData = useMemo(() => {
    return allAiFollowups.filter((f) => {
      if (statusFilter === "all_active" && f.done) return false;
      if (
        statusFilter === "overdue" &&
        (f.done || f.dueInfo.type !== "overdue")
      )
        return false;
      if (statusFilter === "today" && (f.done || f.dueInfo.type !== "today"))
        return false;
      if (
        statusFilter === "upcoming" &&
        (f.done ||
          (f.dueInfo.type !== "tomorrow" && f.dueInfo.type !== "upcoming"))
      )
        return false;
      if (statusFilter === "completed" && !f.done) return false;

      if (priorityFilter !== "all" && f.priority !== priorityFilter)
        return false;

      if (repFilter === "my_assigned") {
        const currentId = currentUser?.id || currentUser?._id;
        const currentName = currentUser?.name?.toLowerCase();
        const leadAssigned = String(f.lead?.assignedTo || "");
        const isAssigned =
          leadAssigned === String(currentId) ||
          (currentName && leadAssigned.toLowerCase() === currentName);
        if (!isAssigned) return false;
      } else if (repFilter !== "all") {
        const leadAssigned = String(f.lead?.assignedTo || "");
        if (leadAssigned !== String(repFilter)) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const nameMatch = f.lead?.name?.toLowerCase().includes(q);
        const phoneMatch = f.lead?.phone && f.lead.phone.includes(q);
        const emailMatch = f.lead?.email?.toLowerCase().includes(q);
        const serviceMatch = f.lead?.service?.toLowerCase().includes(q);
        const notesMatch = f.notes?.toLowerCase().includes(q);
        const repMatch = f.repName?.toLowerCase().includes(q);
        const cityMatch = (f.lead?.city || f.lead?.aiQualification?.city)
          ?.toLowerCase()
          .includes(q);

        if (
          !nameMatch &&
          !phoneMatch &&
          !emailMatch &&
          !serviceMatch &&
          !notesMatch &&
          !repMatch &&
          !cityMatch
        ) {
          return false;
        }
      }

      return true;
    });
  }, [
    allAiFollowups,
    statusFilter,
    priorityFilter,
    repFilter,
    searchQuery,
    currentUser,
  ]);

  const effectiveSelectedId = useMemo(() => {
    if (filteredData.length === 0) return null;
    if (
      selectedFollowupId &&
      filteredData.some((f) => f.id === selectedFollowupId)
    ) {
      return selectedFollowupId;
    }
    return filteredData[0].id;
  }, [filteredData, selectedFollowupId]);

  const selectedData = useMemo(() => {
    if (!effectiveSelectedId) return null;
    return filteredData.find((f) => f.id === effectiveSelectedId) || null;
  }, [effectiveSelectedId, filteredData]);

  const handleClearFilters = useCallback(() => {
    setSearchQuery("");
    setStatusFilter("all_active");
    setPriorityFilter("all");
    setRepFilter("all");
  }, []);

  const secondaryFilterCount =
    (priorityFilter !== "all" ? 1 : 0) + (repFilter !== "all" ? 1 : 0);

  const activeFilterChips = useMemo(() => {
    const chips = [];
    if (statusFilter !== "all_active") {
      const labelMap = {
        overdue: "Status: Overdue",
        today: "Status: Today",
        upcoming: "Status: Upcoming",
        completed: "Status: Done",
      };
      chips.push({
        key: "status",
        label: labelMap[statusFilter] || statusFilter,
        onRemove: () => setStatusFilter("all_active"),
      });
    }
    if (priorityFilter !== "all") {
      chips.push({
        key: "priority",
        label: `Priority: ${priorityFilter}`,
        onRemove: () => setPriorityFilter("all"),
      });
    }
    if (repFilter !== "all") {
      const repLabel =
        repFilter === "my_assigned"
          ? "Rep: Assigned to Me"
          : `Rep: ${
              allUsers?.find((u) => String(u.id || u._id) === String(repFilter))
                ?.name || repFilter
            }`;
      chips.push({
        key: "rep",
        label: repLabel,
        onRemove: () => setRepFilter("all"),
      });
    }
    if (searchQuery.trim()) {
      chips.push({
        key: "search",
        label: `Search: "${searchQuery.trim()}"`,
        onRemove: () => setSearchQuery(""),
      });
    }
    return chips;
  }, [statusFilter, priorityFilter, repFilter, searchQuery, allUsers]);

  const hasActiveFilters = activeFilterChips.length > 0;
  const isInitialLoading = Boolean(loading && followups.length === 0);

  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-65px)] overflow-hidden bg-bg-main text-brand-primary">
      {/* ── Left Pane: Search, Filters & Follow-up Queue ───────────────── */}
      <aside
        aria-label="AI follow-ups queue"
        className={`w-full md:w-88 lg:w-96 border-r border-brand-secondary bg-brand-light flex flex-col shrink-0 ${
          showMobileDetail ? "hidden md:flex" : "flex"
        }`}
      >
        <div className="p-3.5 sm:p-4 border-b border-brand-secondary space-y-3">
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-[#E8F0FE] dark:bg-blue-500/15 border border-[#E2E8F0] dark:border-blue-500/20 text-[#2563EB] dark:text-blue-400 shadow-[0_2px_8px_-2px_rgba(37,99,235,0.16)] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h1 className="text-[18px] sm:text-[19px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.02em] leading-tight flex items-center gap-2">
                  <span>AI-Prioritized Leads</span>
                  {metrics.activeCount > 0 && (
                    <span className="inline-flex items-center justify-center px-2 py-0.5 text-[11px] font-semibold rounded-full bg-[#EFF6FF] dark:bg-blue-500/15 text-[#1D4ED8] dark:text-blue-300 border border-[#E2E8F0] dark:border-blue-500/20">
                      {metrics.activeCount}
                    </span>
                  )}
                </h1>
                <p className="text-[12px] text-[#64748B] dark:text-text-secondary truncate mt-0.5">
                  {metrics.overdueCount > 0 ? (
                    <span className="text-rose-600 dark:text-rose-400 font-semibold">
                      {metrics.overdueCount} overdue{" "}
                      {metrics.overdueCount === 1 ? "action" : "actions"}
                    </span>
                  ) : (
                    "Prioritized AI callbacks & reminders"
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowFilterPanel((prev) => !prev)}
                aria-expanded={showFilterPanel}
                aria-label="Toggle priority and representative filters"
                className={`relative p-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${
                  showFilterPanel || secondaryFilterCount > 0
                    ? "bg-[#EFF6FF] dark:bg-blue-500/15 border-[#2563EB]/30 text-[#2563EB] dark:text-blue-400"
                    : "bg-white dark:bg-bg-card border-[#E2E8F0] dark:border-border-main text-[#64748B] dark:text-text-secondary hover:text-[#111827] dark:hover:text-text-primary hover:bg-[#F8FAFC]"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {secondaryFilterCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#2563EB] text-white text-[9px] font-bold flex items-center justify-center">
                    {secondaryFilterCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={isRefreshing}
                title="Refresh follow-ups list"
                aria-label="Refresh follow-ups list"
                className="p-2 rounded-xl border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card text-[#64748B] dark:text-text-secondary hover:text-[#111827] dark:hover:text-text-primary hover:bg-[#F8FAFC] transition-colors cursor-pointer disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    isRefreshing ? "animate-spin text-[#2563EB]" : ""
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-primary/50"
              size={15}
              aria-hidden="true"
            />
            <input
              type="text"
              id="followup-search-input"
              placeholder="Search lead, phone, service, note..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-bg-main border border-brand-secondary text-brand-primary text-xs rounded-xl focus:ring-2 focus-visible:ring-blue-500 focus:border-blue-500 pl-9 pr-8 py-2 outline-none transition-all placeholder:text-brand-primary/40"
              aria-label="Search leads or follow-up notes"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-brand-primary/40 hover:text-brand-primary p-0.5 rounded cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Status Filter Tabs */}
          <div
            role="tablist"
            aria-label="Follow-up status tabs"
            className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none text-[11px]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === "all_active"}
              onClick={() => setStatusFilter("all_active")}
              className={`px-2.5 py-1 rounded-lg font-semibold shrink-0 transition-all cursor-pointer ${
                statusFilter === "all_active"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-bg-main text-brand-primary/70 hover:bg-brand-secondary/40 hover:text-brand-primary"
              }`}
            >
              Active ({metrics.activeCount})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === "overdue"}
              onClick={() => setStatusFilter("overdue")}
              className={`px-2.5 py-1 rounded-lg font-semibold shrink-0 transition-all flex items-center gap-1 cursor-pointer ${
                statusFilter === "overdue"
                  ? "bg-rose-600 text-white shadow-xs"
                  : metrics.overdueCount > 0
                    ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20"
                    : "bg-bg-main text-brand-primary/70 hover:bg-brand-secondary/40"
              }`}
            >
              <AlertCircle size={11} />
              Overdue ({metrics.overdueCount})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === "today"}
              onClick={() => setStatusFilter("today")}
              className={`px-2.5 py-1 rounded-lg font-semibold shrink-0 transition-all flex items-center gap-1 cursor-pointer ${
                statusFilter === "today"
                  ? "bg-amber-500 text-white shadow-xs"
                  : "bg-bg-main text-brand-primary/70 hover:bg-brand-secondary/40"
              }`}
            >
              <Clock size={11} />
              Today ({metrics.todayCount})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === "upcoming"}
              onClick={() => setStatusFilter("upcoming")}
              className={`px-2.5 py-1 rounded-lg font-semibold shrink-0 transition-all cursor-pointer ${
                statusFilter === "upcoming"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-bg-main text-brand-primary/70 hover:bg-brand-secondary/40"
              }`}
            >
              Upcoming ({metrics.upcomingCount})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === "completed"}
              onClick={() => setStatusFilter("completed")}
              className={`px-2.5 py-1 rounded-lg font-semibold shrink-0 transition-all flex items-center gap-1 cursor-pointer ${
                statusFilter === "completed"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "bg-bg-main text-brand-primary/70 hover:bg-brand-secondary/40"
              }`}
            >
              <CheckCircle2 size={11} />
              Done ({metrics.completedCount})
            </button>
          </div>

          {/* Compact Collapsible Priority & Rep Filter Panel */}
          {showFilterPanel && (
            <div className="p-2.5 rounded-xl bg-bg-main border border-brand-secondary grid grid-cols-2 gap-2 text-xs">
              <div>
                <label
                  htmlFor="priority-filter"
                  className="block text-[10px] font-bold text-brand-primary/60 uppercase mb-1"
                >
                  Priority
                </label>
                <select
                  id="priority-filter"
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="w-full bg-brand-light border border-brand-secondary rounded-lg px-2 py-1 text-xs text-brand-primary font-medium focus:ring-1 focus:ring-blue-500 outline-none cursor-pointer"
                >
                  <option value="all">All Priorities</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="rep-filter"
                  className="block text-[10px] font-bold text-brand-primary/60 uppercase mb-1"
                >
                  Representative
                </label>
                {isSalesPerson ? (
                  <button
                    id="rep-filter"
                    type="button"
                    onClick={() =>
                      setRepFilter((prev) =>
                        prev === "my_assigned" ? "all" : "my_assigned"
                      )
                    }
                    className={`w-full px-2 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer border text-left ${
                      repFilter === "my_assigned"
                        ? "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30"
                        : "bg-brand-light text-brand-primary/70 border-brand-secondary hover:text-brand-primary"
                    }`}
                  >
                    {repFilter === "my_assigned" ? "My Assigned ✓" : "All Accessible"}
                  </button>
                ) : (
                  <select
                    id="rep-filter"
                    value={repFilter}
                    onChange={(e) => setRepFilter(e.target.value)}
                    className="w-full bg-brand-light border border-brand-secondary rounded-lg px-2 py-1 text-xs text-brand-primary font-medium focus:ring-1 focus:ring-blue-500 outline-none cursor-pointer truncate"
                  >
                    <option value="all">All Reps</option>
                    <option value="my_assigned">Assigned to Me</option>
                    {allUsers?.map((u) => (
                      <option key={u.id || u._id} value={u.id || u._id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          )}

          {/* Active Filter Chips */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/25 hover:bg-blue-500/20 transition-colors cursor-pointer"
                  aria-label={`Remove ${chip.label} filter`}
                >
                  <span>{chip.label}</span>
                  <X size={10} />
                </button>
              ))}
              <button
                type="button"
                onClick={handleClearFilters}
                className="text-[10px] font-bold text-brand-primary/60 hover:text-brand-primary underline ml-auto cursor-pointer"
              >
                Reset all
              </button>
            </div>
          )}

          {/* Refresh Error Banner */}
          {refreshError && (
            <div
              role="alert"
              className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-600 dark:text-rose-400 flex items-center justify-between gap-2"
            >
              <span className="truncate">{refreshError}</span>
              <button
                type="button"
                onClick={handleRefresh}
                className="font-bold underline shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}
        </div>

        {/* Action Items List */}
        <div
          role="feed"
          aria-label="Follow-up cards"
          className="flex-1 overflow-y-auto p-2.5 sm:p-3 space-y-2"
        >
          {isInitialLoading ? (
            <div className="space-y-2.5 animate-pulse" aria-busy="true">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-2xl bg-bg-main/60 border border-brand-secondary/60 space-y-2"
                >
                  <div className="flex justify-between">
                    <div className="h-3.5 w-28 bg-brand-secondary/70 rounded" />
                    <div className="h-4 w-16 bg-brand-secondary/60 rounded-full" />
                  </div>
                  <div className="h-3 w-full bg-brand-secondary/50 rounded" />
                  <div className="h-3 w-24 bg-brand-secondary/40 rounded" />
                </div>
              ))}
            </div>
          ) : filteredData.length === 0 ? (
            <div className="p-6 text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-brand-secondary/40 text-brand-primary/40 flex items-center justify-center mx-auto">
                {hasActiveFilters ? <Search size={20} /> : <Bot size={20} />}
              </div>
              <div>
                <h3 className="text-sm font-bold text-brand-primary">
                  {hasActiveFilters
                    ? "No matching follow-ups"
                    : "No AI-Prioritized Leads yet"}
                </h3>
                <p className="text-xs text-brand-primary/60 mt-1 max-w-[230px] mx-auto">
                  {hasActiveFilters
                    ? "No follow-ups match your current search or filters."
                    : "When leads request callbacks or assistance on WhatsApp, AI follow-ups will appear here."}
                </p>
              </div>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white shadow-xs cursor-pointer hover:bg-blue-700 transition-colors"
                >
                  Reset all filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRefresh}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-bg-main border border-brand-secondary text-brand-primary hover:bg-brand-secondary/30 transition-colors cursor-pointer"
                >
                  <RefreshCw size={12} /> Check for new actions
                </button>
              )}
            </div>
          ) : (
            filteredData.map((f) => {
              const isSelected = effectiveSelectedId === f.id;
              const DueIcon = f.dueInfo.icon;
              const leadName = f.lead?.name || "Unnamed Lead";
              const serviceText = cleanDisplay(
                f.lead?.service || f.lead?.services?.[0],
                "General Inquiry"
              );
              const reasonText = cleanDisplay(
                f.notes,
                `Follow-up scheduled by AI for ${serviceText}`
              );
              const isOverdue = !f.done && f.dueInfo.type === "overdue";
              const isDueToday = !f.done && f.dueInfo.type === "today";

              return (
                <div
                  key={f.id}
                  onClick={() => {
                    setSelectedFollowupId(f.id);
                    setShowMobileDetail(true);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedFollowupId(f.id);
                      setShowMobileDetail(true);
                    }
                  }}
                  aria-pressed={isSelected}
                  aria-label={`Follow-up for ${leadName}, ${f.dueInfo.label}, priority ${
                    f.priority || "Medium"
                  }`}
                  className={`w-full text-left p-3 rounded-2xl transition-all border relative cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${
                    isSelected
                      ? "bg-blue-500/10 border-blue-500/60 shadow-xs"
                      : isOverdue
                        ? "bg-rose-500/[0.04] hover:bg-rose-500/[0.08] border-rose-500/30"
                        : isDueToday
                          ? "bg-amber-500/[0.03] hover:bg-amber-500/[0.07] border-amber-500/25"
                          : "bg-bg-main/60 hover:bg-brand-secondary/30 border-brand-secondary/60"
                  } ${f.done ? "opacity-65" : ""}`}
                >
                  {isSelected && (
                    <span
                      className="absolute left-0 top-3 bottom-3 w-1 rounded-r-md bg-blue-500"
                      aria-hidden="true"
                    />
                  )}

                  {/* Top Row: Lead Name + Due Urgency */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-brand-primary truncate text-sm">
                          {leadName}
                        </span>
                        {f.done && (
                          <CheckCircle2
                            size={13}
                            className="text-emerald-600 dark:text-emerald-400 shrink-0"
                            aria-label="Completed"
                          />
                        )}
                      </div>
                      <div className="text-[11px] text-brand-primary/60 truncate mt-0.5">
                        {serviceText} · {f.repName}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${f.dueInfo.colorClass}`}
                    >
                      <DueIcon size={10} className="shrink-0" />
                      <span>{f.dueInfo.shortLabel}</span>
                    </span>
                  </div>

                  {/* Short Follow-up Reason */}
                  <p className="text-xs text-brand-primary/80 line-clamp-2 mt-2 leading-snug">
                    {reasonText}
                  </p>

                  {/* Footer Row: Date/Time + Priority */}
                  <div className="flex items-center justify-between text-[11px] text-brand-primary/60 mt-2.5 pt-2 border-t border-brand-secondary/30">
                    <div className="flex items-center gap-1 min-w-0">
                      <Calendar size={11} className="shrink-0" />
                      <span className="truncate">
                        {formatDate(f.date || f.createdAt)}
                      </span>
                      {cleanDisplay(f.time) && (
                        <span className="font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                          · {cleanDisplay(f.time)}
                        </span>
                      )}
                    </div>

                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                        f.priority === "High"
                          ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25"
                          : f.priority === "Medium"
                            ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/25"
                            : "bg-brand-secondary/40 text-brand-primary/70 border border-brand-secondary"
                      }`}
                    >
                      {f.priority || "Medium"}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* ── Right Pane: Detail Workspace ───────────────────────────────── */}
      <main
        aria-label="Follow-up details workspace"
        className={`flex-1 bg-bg-main overflow-y-auto ${
          showMobileDetail ? "flex flex-col" : "hidden md:flex md:flex-col"
        }`}
      >
        {selectedData ? (
          <div className="flex flex-col flex-1">
            {/* Sticky Mobile Back Bar */}
            <div className="md:hidden sticky top-0 z-10 bg-brand-light/95 backdrop-blur-xs border-b border-brand-secondary px-4 py-2.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowMobileDetail(false)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 py-1 px-1.5 rounded-lg focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none cursor-pointer"
              >
                <ArrowLeft size={16} />
                <span>Back to list</span>
              </button>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${selectedData.dueInfo.colorClass}`}
              >
                {selectedData.dueInfo.shortLabel}
              </span>
            </div>

            <div className="p-4 md:p-6 lg:p-8 max-w-3xl w-full mx-auto space-y-5">
              {/* ── 1. Lead Identity & Primary Contact Actions ─────────────── */}
              <section
                aria-label="Lead identity and actions"
                className="bg-brand-light border border-brand-secondary rounded-2xl p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500 to-emerald-600 text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
                      {selectedData.lead.name
                        ? selectedData.lead.name.substring(0, 2).toUpperCase()
                        : "LD"}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg sm:text-xl font-extrabold text-brand-primary tracking-tight truncate">
                          {selectedData.lead.name}
                        </h2>
                        {selectedData.done && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                            <CheckCircle2 size={12} />
                            Handled
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-brand-primary/65 mt-0.5">
                        Assigned to{" "}
                        <span className="font-semibold text-brand-primary">
                          {selectedData.repName}
                        </span>
                      </p>

                      {/* Contact Chips */}
                      <div className="flex flex-wrap items-center gap-2 mt-2.5 text-xs">
                        {selectedData.lead.phone && (
                          <div className="inline-flex items-center gap-1.5 bg-bg-main border border-brand-secondary px-2.5 py-1 rounded-xl">
                            <Phone size={12} className="text-blue-500 shrink-0" />
                            <span className="font-medium text-brand-primary">
                              {selectedData.lead.phone}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(selectedData.lead.phone, "phone")
                              }
                              aria-label="Copy phone number"
                              className="text-brand-primary/40 hover:text-brand-primary p-0.5 cursor-pointer"
                            >
                              {copiedKey === "phone" ? (
                                <Check size={12} className="text-emerald-500" />
                              ) : (
                                <Copy size={12} />
                              )}
                            </button>
                          </div>
                        )}

                        {selectedData.lead.email && (
                          <div className="inline-flex items-center gap-1.5 bg-bg-main border border-brand-secondary px-2.5 py-1 rounded-xl">
                            <Mail size={12} className="text-blue-500 shrink-0" />
                            <a
                              href={`mailto:${selectedData.lead.email}`}
                              className="font-medium text-brand-primary hover:text-blue-600 hover:underline truncate max-w-[190px]"
                            >
                              {selectedData.lead.email}
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(selectedData.lead.email, "email")
                              }
                              aria-label="Copy email address"
                              className="text-brand-primary/40 hover:text-brand-primary p-0.5 cursor-pointer"
                            >
                              {copiedKey === "email" ? (
                                <Check size={12} className="text-emerald-500" />
                              ) : (
                                <Copy size={12} />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Grouped Primary Actions */}
                <div className="pt-3 border-t border-brand-secondary/50 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleToggleHandled(
                        selectedData.id,
                        selectedData.lead.id,
                        selectedData.done
                      )
                    }
                    disabled={resolvingId === selectedData.id}
                    className={`inline-flex items-center justify-center gap-1.5 font-bold py-2 px-3.5 rounded-xl text-xs transition-all shadow-xs cursor-pointer disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${
                      selectedData.done
                        ? "bg-bg-main hover:bg-brand-secondary/40 text-brand-primary border border-brand-secondary"
                        : "bg-blue-600 hover:bg-blue-700 text-white"
                    }`}
                  >
                    {resolvingId === selectedData.id ? (
                      <>
                        <RefreshCw size={14} className="animate-spin" />
                        <span>Updating...</span>
                      </>
                    ) : selectedData.done ? (
                      <>
                        <RefreshCw size={14} />
                        <span>Reopen Action</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle size={14} />
                        <span>Mark Handled</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      navigate("/whatsapp", {
                        state: { openChatId: selectedData.lead.id },
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-3.5 rounded-xl text-xs transition-all shadow-xs cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
                  >
                    <MessageCircle size={14} />
                    <span>WhatsApp</span>
                  </button>

                  {selectedData.lead.phone && (
                    <a
                      href={`tel:${selectedData.lead.phone}`}
                      className="inline-flex items-center justify-center gap-1.5 bg-bg-main border border-brand-secondary hover:bg-brand-secondary/30 text-brand-primary font-bold py-2 px-3.5 rounded-xl text-xs transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
                    >
                      <Phone size={14} className="text-blue-500" />
                      <span>Call</span>
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      const targetId =
                        selectedData.lead?.id ||
                        selectedData.lead?._id ||
                        selectedData.leadId;
                      if (targetId) navigate(`/lead-details/${targetId}`);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 bg-bg-main border border-brand-secondary hover:bg-brand-secondary/30 text-brand-primary font-bold py-2 px-3.5 rounded-xl text-xs transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
                  >
                    <ExternalLink size={14} />
                    <span>Lead Details</span>
                  </button>
                </div>

                {/* Deduplication Transparency Note */}
                {!selectedData.done && selectedData.additionalPendingCount > 0 && (
                  <div className="flex items-center gap-2 text-[11px] text-blue-700 dark:text-blue-300 bg-blue-500/10 border border-blue-500/20 rounded-xl px-3 py-2">
                    <Info size={14} className="shrink-0" />
                    <span>
                      Marking this handled will also resolve{" "}
                      <strong>{selectedData.additionalPendingCount}</strong>{" "}
                      other pending AI{" "}
                      {selectedData.additionalPendingCount === 1
                        ? "follow-up"
                        : "follow-ups"}{" "}
                      for this lead.
                    </span>
                  </div>
                )}
              </section>

              {/* ── 2. AI Recommendation & Reason ──────────────────────────── */}
              <section
                aria-label="AI recommendation and reason"
                className="bg-brand-light border border-blue-500/35 rounded-2xl overflow-hidden shadow-xs"
              >
                <div className="p-4 sm:p-5 bg-gradient-to-r from-blue-500/10 via-emerald-500/5 to-transparent border-b border-brand-secondary/60 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                      <Bot size={17} />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-brand-primary">
                        AI Recommended Action
                      </h3>
                      <p className="text-[11px] text-brand-primary/60">
                        Scheduled{" "}
                        {formatDate(selectedData.date || selectedData.createdAt)}
                        {cleanDisplay(selectedData.time) &&
                          ` · ${cleanDisplay(selectedData.time)}`}{" "}
                        via {selectedData.type || "WhatsApp"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${selectedData.dueInfo.colorClass}`}
                    >
                      <selectedData.dueInfo.icon size={12} />
                      <span>{selectedData.dueInfo.label}</span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                        selectedData.priority === "High"
                          ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25"
                          : selectedData.priority === "Medium"
                            ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/25"
                            : "bg-brand-secondary/40 text-brand-primary/70 border border-brand-secondary"
                      }`}
                    >
                      {selectedData.priority || "Medium"}
                    </span>
                  </div>
                </div>

                <div className="p-4 sm:p-5 space-y-4">
                  <div className="bg-bg-main p-4 rounded-xl border border-brand-secondary space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-brand-primary/60 uppercase tracking-wider flex items-center gap-1.5">
                        <ClipboardList size={13} className="text-blue-500" />
                        Follow-up Reason
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(selectedData.notes, "ai_prompt")
                        }
                        aria-label="Copy AI recommendation note"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        {copiedKey === "ai_prompt" ? (
                          <>
                            <Check size={12} className="text-emerald-500" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy size={12} />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-sm font-medium text-brand-primary leading-relaxed">
                      {cleanDisplay(
                        selectedData.notes,
                        `Follow-up scheduled by AI Agent for ${cleanDisplay(
                          selectedData.lead?.service,
                          "lead inquiry"
                        )}`
                      )}
                    </p>
                  </div>

                  {/* AI Qualification Insights (only when data is available) */}
                  {hasQualificationData(selectedData.lead.aiQualification) && (
                    <div className="p-4 bg-blue-500/5 rounded-xl border border-blue-500/20 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-blue-700 dark:text-blue-300 uppercase tracking-wider flex items-center gap-1.5">
                          <Sparkles size={13} />
                          Qualification Details
                        </h4>
                        {selectedData.lead.aiQualification.interestScore !==
                          undefined && (
                          <span className="font-extrabold text-xs px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30">
                            Score:{" "}
                            {selectedData.lead.aiQualification.interestScore} /
                            10
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        {cleanDisplay(
                          selectedData.lead.aiQualification.urgency
                        ) && (
                          <div className="bg-bg-main p-2.5 rounded-lg border border-brand-secondary/70">
                            <span className="block text-[10px] text-brand-primary/50 font-bold uppercase">
                              Urgency
                            </span>
                            <span className="font-bold text-brand-primary mt-0.5 block">
                              {selectedData.lead.aiQualification.urgency}
                            </span>
                          </div>
                        )}

                        {cleanDisplay(
                          selectedData.lead.aiQualification.budget
                        ) && (
                          <div className="bg-bg-main p-2.5 rounded-lg border border-brand-secondary/70">
                            <span className="block text-[10px] text-brand-primary/50 font-bold uppercase">
                              Budget
                            </span>
                            <span className="font-bold text-brand-primary mt-0.5 block">
                              {selectedData.lead.aiQualification.budget}
                            </span>
                          </div>
                        )}

                        {selectedData.lead.aiQualification.questions &&
                          Object.keys(
                            selectedData.lead.aiQualification.questions
                          ).length > 0 && (
                            <div className="bg-bg-main p-2.5 rounded-lg border border-brand-secondary/70 sm:col-span-2">
                              <span className="block text-[10px] text-brand-primary/50 font-bold uppercase mb-1.5">
                                Extracted Answers
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {Object.entries(
                                  selectedData.lead.aiQualification.questions
                                ).map(([qKey, qVal]) => (
                                  <span
                                    key={qKey}
                                    className="inline-block bg-brand-light px-2 py-1 rounded-md text-[11px] border border-brand-secondary text-brand-primary"
                                  >
                                    <strong className="text-blue-600 dark:text-blue-400 capitalize">
                                      {qKey}:
                                    </strong>{" "}
                                    {cleanDisplay(qVal, "—")}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* ── 3. Collapsible Secondary Lead Details ──────────────────── */}
              <section
                aria-label="Secondary lead details"
                className="bg-brand-light border border-brand-secondary rounded-2xl overflow-hidden shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => setShowSecondaryDetails((prev) => !prev)}
                  aria-expanded={showSecondaryDetails}
                  className="w-full px-5 py-3.5 flex items-center justify-between text-xs font-bold text-brand-primary/80 hover:bg-brand-secondary/20 transition-colors cursor-pointer"
                >
                  <span>
                    Lead Context ({cleanDisplay(selectedData.lead.service, "General Inquiry")} ·{" "}
                    {selectedData.lead.status || "New"})
                  </span>
                  {showSecondaryDetails ? (
                    <ChevronUp size={16} />
                  ) : (
                    <ChevronDown size={16} />
                  )}
                </button>

                {showSecondaryDetails && (
                  <div className="px-5 pb-4 pt-1 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-brand-secondary/40 text-xs">
                    <div>
                      <span className="block text-[10px] font-bold text-brand-primary/50 uppercase">
                        Service
                      </span>
                      <span className="font-semibold text-brand-primary mt-0.5 block truncate">
                        {cleanDisplay(
                          selectedData.lead.service ||
                            selectedData.lead.services?.join(", "),
                          "General Inquiry"
                        )}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold text-brand-primary/50 uppercase">
                        City
                      </span>
                      <span className="font-semibold text-brand-primary mt-0.5 block truncate">
                        {cleanDisplay(
                          selectedData.lead.city ||
                            selectedData.lead.aiQualification?.city,
                          "Not Specified"
                        )}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold text-brand-primary/50 uppercase">
                        Stage
                      </span>
                      <span className="font-semibold text-brand-primary mt-0.5 block">
                        {selectedData.lead.status || "New"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold text-brand-primary/50 uppercase">
                        Created
                      </span>
                      <span className="font-semibold text-brand-primary mt-0.5 block">
                        {formatDate(selectedData.lead.createdAt)}
                      </span>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center p-6 space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Sparkles size={26} />
            </div>
            <div>
              <h2 className="text-base font-bold text-brand-primary">
                Select an AI Follow-up
              </h2>
              <p className="text-xs text-brand-primary/60 max-w-xs mt-1">
                Choose a follow-up from the list to view the AI recommendation,
                contact the lead, or mark it handled.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
