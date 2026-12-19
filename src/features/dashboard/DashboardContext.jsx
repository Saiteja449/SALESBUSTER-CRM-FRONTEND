import React, {
  createContext,
  useContext,
  useMemo,
  useState,
  useCallback,
} from "react";
import axios from "axios";
import { API_ENDPOINTS } from "../../shared/lib/constants.js";
import { mergePerformersWithRoster } from "./dashboardPerformers.js";
import { useLeads } from "../leads/LeadsContext.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { normalizeServices, getLocalTodayDateString } from "../../shared/lib/helpers.js";

const DashboardContext = createContext(null);

export function DashboardProvider({ children }) {
  const { currentUser, allUsers, isAuthenticated, isSalesPerson } = useAuth();
  const { leads: rawLeads = [], followups: rawFollowups = [] } = useLeads();
  const [serverDashboardData, setServerDashboardData] = useState(null);
  const [dateRange, setDateRangeState] = useState("30d");
  const [customDateRange, setCustomDateRangeState] = useState({
    from: "",
    to: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const lastFetchedRef = React.useRef(0);
  const lastRangeRef = React.useRef("30d");
  const lastCustomRangeRef = React.useRef({ from: "", to: "" });

  const isRepUser = Boolean(
    isSalesPerson ||
      ["sales person", "sales representative", "sales_person"].includes(
        (currentUser?.role || "").toLowerCase()
      )
  );

  const fetchDashboardSummary = useCallback(
    async (force = false, rangeOverride, customOverride) => {
      if (!isAuthenticated || !currentUser) return;
      const activeRange = rangeOverride || lastRangeRef.current || "30d";
      const activeCustom = customOverride || lastCustomRangeRef.current || { from: "", to: "" };
      const customKey =
        activeRange === "custom" ? `${activeCustom.from || ""}|${activeCustom.to || ""}` : "";
      const prevCustomKey =
        lastRangeRef.current === "custom"
          ? `${lastCustomRangeRef.current.from || ""}|${lastCustomRangeRef.current.to || ""}`
          : "";
      const now = Date.now();
      // Cache for 60 seconds unless forced or range changed
      if (
        !force &&
        lastFetchedRef.current &&
        lastRangeRef.current === activeRange &&
        prevCustomKey === customKey &&
        now - lastFetchedRef.current < 60000
      ) {
        return;
      }

      if (activeRange === "custom" && (!activeCustom.from || !activeCustom.to)) {
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const clientDate = getLocalTodayDateString();
        const params = new URLSearchParams({
          clientDate,
          range: activeRange,
        });
        if (activeRange === "custom" && activeCustom.from && activeCustom.to) {
          params.set("from", activeCustom.from);
          params.set("to", activeCustom.to);
        }
        const res = await axios.get(
          `${API_ENDPOINTS.ANALYTICS.DASHBOARD}?${params.toString()}`
        );
        if (res.data?.success && res.data?.data) {
          setServerDashboardData(res.data.data);
          lastFetchedRef.current = Date.now();
          lastRangeRef.current = activeRange;
          if (activeRange === "custom") {
            lastCustomRangeRef.current = {
              from: activeCustom.from,
              to: activeCustom.to,
            };
          }
        }
      } catch (err) {
        console.error("Failed to fetch dashboard summary:", err);
        setError(err.response?.data?.message || err.message);
      } finally {
        setLoading(false);
      }
    },
    [isAuthenticated, currentUser]
  );

  const setDateRange = useCallback(
    (newRange, customOverride) => {
      setDateRangeState(newRange);
      if (newRange === "custom") {
        const nextCustom = customOverride || lastCustomRangeRef.current;
        if (customOverride) {
          setCustomDateRangeState(customOverride);
          lastCustomRangeRef.current = customOverride;
        }
        if (nextCustom?.from && nextCustom?.to) {
          fetchDashboardSummary(true, "custom", nextCustom);
        }
        return;
      }
      fetchDashboardSummary(true, newRange);
    },
    [fetchDashboardSummary]
  );

  const setCustomDateRange = useCallback(
    (nextCustom) => {
      setCustomDateRangeState(nextCustom);
      lastCustomRangeRef.current = nextCustom;
      if (nextCustom?.from && nextCustom?.to) {
        setDateRangeState("custom");
        fetchDashboardSummary(true, "custom", nextCustom);
      }
    },
    [fetchDashboardSummary]
  );

  const refreshDashboard = useCallback(() => {
    return fetchDashboardSummary(true, lastRangeRef.current, lastCustomRangeRef.current);
  }, [fetchDashboardSummary]);

  const [todayAnalytics] = useState([]);

  // Filter based on user role: if Sales Representative, only show their assigned leads
  const leads = useMemo(() => {
    if (isRepUser && currentUser) {
      const uId = currentUser.id || currentUser._id;
      const uName = currentUser.name?.toLowerCase();
      return rawLeads.filter((l) => {
        const assigned = String(l.assignedTo || "");
        return (
          (uId && assigned === String(uId)) ||
          (uName && assigned.toLowerCase() === uName)
        );
      });
    }
    return rawLeads;
  }, [rawLeads, currentUser, isRepUser]);

  const followups = useMemo(() => {
    if (isRepUser && currentUser) {
      const uId = currentUser.id || currentUser._id;
      const uName = currentUser.name?.toLowerCase();
      return rawFollowups.filter((f) => {
        const lead = rawLeads.find(
          (l) => String(l.id || l._id) === String(f.leadId)
        );
        if (lead) {
          const assigned = String(lead.assignedTo || "");
          if (
            (uId && assigned === String(uId)) ||
            (uName && assigned.toLowerCase() === uName)
          ) {
            return true;
          }
        }
        const author = String(f.author || "");
        return (
          (uId && author === String(uId)) ||
          (uName && author.toLowerCase() === uName)
        );
      });
    }
    return rawFollowups;
  }, [rawFollowups, rawLeads, currentUser, isRepUser]);

  const stats = useMemo(() => {
    const totalLeads = leads.length;

    // Define what constitutes a Converted lead (strictly status === "Converted")
    const isLeadWon = (lead) => lead.status === "Converted";

    const wonLeads = leads.filter(isLeadWon);
    const totalWonCount = wonLeads.length;
    const convertedCount = totalWonCount;

    // Conversion % (calculated strictly using converted leads)
    const conversionRate =
      totalLeads > 0 ? Math.round((totalWonCount / totalLeads) * 100) : 0;

    // Service Breakdown & Won vs Pipeline counts
    const serviceBreakdown = {};
    const serviceWonLeads = {};

    leads.forEach((lead) => {
      const s = normalizeServices(lead.service);
      serviceBreakdown[s] = (serviceBreakdown[s] || 0) + 1;
      if (isLeadWon(lead)) {
        serviceWonLeads[s] = (serviceWonLeads[s] || 0) + 1;
      }
    });

    // Formatted for Charts
    const leadsByServiceData = Object.keys(serviceBreakdown).map((s) => ({
      name: s,
      value: serviceBreakdown[s],
    }));

    const wonLeadsByServiceData = Object.keys(serviceBreakdown).map((s) => ({
      name: s,
      pipeline: serviceBreakdown[s] || 0,
      won: serviceWonLeads[s] || 0,
    }));

    // Today's Date
    const TODAY = getLocalTodayDateString();
    const todaysFws = followups.filter((fw) => fw.date === TODAY && !fw.done);
    const overdueFws = followups.filter((fw) => fw.date < TODAY && !fw.done);

    // Lead Source Analytics
    const sourceMap = {};
    leads.forEach((lead) => {
      sourceMap[lead.source] = (sourceMap[lead.source] || 0) + 1;
    });
    const leadSourceData = Object.keys(sourceMap).map((src) => ({
      name: src,
      value: sourceMap[src],
    }));

    // Top Performers Leaderboard (Calculated globally so representatives see peer benchmarking)
    const performerMap = {};

    // Seed performerMap with all active salespeople so they exist even with zero assigned leads
    (allUsers || []).forEach((user) => {
      if (user.role === "Sales Representative") {
        const userId = user.id || user._id;
        const userAnalytics =
          todayAnalytics.find(
            (a) =>
              (a.salespersonId && String(a.salespersonId) === String(userId)) ||
              a.salesperson === user.name ||
              a.salesperson === String(userId)
          ) || {};
        performerMap[String(userId)] = {
          id: userId,
          name: user.name,
          email: user.email,
          phone: user.phone || user.mobile || "",
          role: user.role,
          assigned: 0,
          won: 0,
          callsMade: userAnalytics.totalCalls || 0,
        };
      }
    });

    // Fill metrics using raw global leads list
    rawLeads.forEach((lead) => {
      const repAssigned = String(lead.assignedTo || "");
      const matchedPerformer = Object.values(performerMap).find(
        (p) =>
          String(p.id) === repAssigned ||
          (p.name && p.name.toLowerCase() === repAssigned.toLowerCase())
      );

      if (matchedPerformer) {
        matchedPerformer.assigned += 1;
        if (isLeadWon(lead)) {
          matchedPerformer.won += 1;
        }
      }
    });

    const performersList = Object.values(performerMap)
      .map((p) => {
        const convPct =
          p.assigned > 0 ? Math.round((p.won / p.assigned) * 100) : 0;
        // Get completion rate of follow-ups assigned to them
        const repFws = rawFollowups.filter((f) => {
          const leadObj = rawLeads.find((l) => l.id === f.leadId);
          if (!leadObj) return false;
          const assigned = String(leadObj.assignedTo || "");
          return (
            assigned === String(p.id) ||
            assigned.toLowerCase() === p.name.toLowerCase()
          );
        });
        const completedRepFws = repFws.filter((f) => f.done).length;
        const fwCompletionPct =
          repFws.length > 0
            ? Math.round((completedRepFws / repFws.length) * 100)
            : 80; // default average

        let dynamicResponseTime = "--";
        const repLeadsData = rawLeads.filter((l) => {
          const assigned = String(l.assignedTo || "");
          return (
            assigned === String(p.id) ||
            assigned.toLowerCase() === p.name.toLowerCase()
          );
        });
        if (repLeadsData.length > 0) {
          let totalResponseMs = 0;
          let respondedLeadsCount = 0;

          repLeadsData.forEach((lead) => {
            const repActivities = rawFollowups.filter(
              (a) =>
                a.done &&
                a.leadId === lead.id &&
                (a.author === p.name || a.author === String(p.id)),
            );
            if (repActivities.length > 0) {
              repActivities.sort((a, b) => new Date(a.date) - new Date(b.date));
              const firstActivityDate = new Date(repActivities[0].date);

              const leadCreationDate = new Date(lead.createdAt);
              leadCreationDate.setHours(9, 0, 0, 0);

              let diffMs = firstActivityDate - leadCreationDate;
              if (diffMs < 0) diffMs = 0;

              totalResponseMs += diffMs;
              respondedLeadsCount++;
            }
          });

          if (respondedLeadsCount > 0) {
            const avgHours =
              totalResponseMs / respondedLeadsCount / (1000 * 60 * 60);
            if (avgHours < 1) {
              dynamicResponseTime =
                Math.max(1, Math.round(avgHours * 60)) + " mins";
            } else {
              dynamicResponseTime = avgHours.toFixed(1) + " hrs";
            }
          } else {
            dynamicResponseTime = "Pending";
          }
        }

        return {
          ...p,
          conversionRate: convPct,
          fwCompletionRate: fwCompletionPct,
          responseTime: dynamicResponseTime,
          activityScore:
            p.assigned > 0
              ? Number(
                  (
                    Math.min(100, Math.round(convPct * 0.6 + fwCompletionPct * 0.4)) /
                    20
                  ).toFixed(1)
                )
              : 0,
        };
      })
      .sort((a, b) => b.won - a.won);

    const statusMap = {};
    leads.forEach((lead) => {
      const s = lead.status || "New";
      statusMap[s] = (statusMap[s] || 0) + 1;
    });
    const statusBreakdown = Object.keys(statusMap).map((name) => ({
      name,
      value: statusMap[name],
    }));

    const activePipelineCount = leads.filter(
      (l) => !["Converted", "Lost", "Not Interested"].includes(l.status)
    ).length;

    const unassignedLeadsList = isRepUser
      ? []
      : leads
          .filter(
            (l) =>
              !l.assignedTo ||
              String(l.assignedTo).trim() === "" ||
              String(l.assignedTo).toLowerCase() === "unassigned"
          )
          .slice(0, 8)
          .map((l) => ({
            ...l,
            id: l.id || l._id,
          }));

    const newLeadsList = leads
      .filter((l) => l.status === "New")
      .slice(0, 8)
      .map((l) => ({
        ...l,
        id: l.id || l._id,
      }));

    const dueFollowups = [...overdueFws, ...todaysFws]
      .sort((a, b) => String(a.date).localeCompare(String(b.date)))
      .slice(0, 10)
      .map((f) => ({
        ...f,
        id: f.id || f._id,
        isOverdue: Boolean(f.date && f.date < TODAY),
      }));

    const computedStats = {
      range: dateRange,
      periodLabel:
        dateRange === "today"
          ? "Today"
          : dateRange === "7d"
            ? "Last 7 Days"
          : dateRange === "30d"
              ? "Last 30 Days"
              : "All Time",
      totalLeads,
      totalWonCount,
      conversionRate,
      leadsByServiceData,
      wonLeadsByServiceData,
      convertedCount,
      jobsAssignedCount: convertedCount,
      unassignedCount: unassignedLeadsList.length,
      activePipelineCount,
      statusBreakdown,
      allTimeStatusBreakdown: statusBreakdown,
      todaysFollowupsCount: todaysFws.length,
      overdueFollowupsCount: overdueFws.length,
      completedFollowupsCount: followups.filter((f) => f.done).length,
      dueFollowups,
      newLeadsList,
      unassignedLeadsList,
      leadSourceData,
      callsSummary: { totalCalls: 0, connected: 0, missed: 0, talkTime: 0 },
      performersList: isRepUser ? [] : performersList,
      recentActivities: followups.filter((f) => f.done).slice(0, 10),
    };

    const baseStats = serverDashboardData || computedStats;
    const mergedPerformersList = isRepUser
      ? []
      : mergePerformersWithRoster({
          serverPerformersList: serverDashboardData?.performersList,
          computedPerformersList: performersList,
          allUsers,
        });

    return {
      ...baseStats,
      performersList: mergedPerformersList,
      dateRange,
      setDateRange,
      customDateRange,
      setCustomDateRange,
      fetchDashboardSummary,
      refreshDashboard,
      loading,
      error,
      isLoaded: Boolean(serverDashboardData),
    };
  }, [
    serverDashboardData,
    dateRange,
    setDateRange,
    customDateRange,
    setCustomDateRange,
    fetchDashboardSummary,
    refreshDashboard,
    loading,
    error,
    leads,
    followups,
    rawLeads,
    rawFollowups,
    allUsers,
    todayAnalytics,
    isRepUser,
  ]);

  return (
    <DashboardContext.Provider value={stats}>
      {children}
    </DashboardContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDashboard() {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error("useDashboard must be used within a DashboardProvider");
  }
  return context;
}
