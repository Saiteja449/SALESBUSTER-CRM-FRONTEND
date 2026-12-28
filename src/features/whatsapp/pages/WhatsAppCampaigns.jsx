import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Send,
  Plus,
  Radio,
  FileText,
  Clock,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Search,
  SlidersHorizontal,
  ChevronRight,
  TrendingUp,
  BarChart2,
  Users,
  ShieldAlert,
  Calendar,
  X,
  ArrowUpDown,
  RefreshCw,
  Layers,
  Megaphone,
  ChevronDown,
  ChevronLeft,
  MoreHorizontal,
} from "lucide-react";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import { socket } from "../../../shared/lib/socket.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import CloudSettingsModal from "../components/CloudSettingsModal.jsx";
import MetaPaymentBanner from "../components/MetaPaymentBanner.jsx";
import WhatsAppConnectButton from "../components/WhatsAppConnectButton.jsx";
import { WhatsAppBadgeIcon } from "../../../shared/components/DashboardIllustrations.jsx";

export default function WhatsAppCampaigns() {
  const navigate = useNavigate();
  const { organization } = useAuth();
  const orgId = organization?.id || organization?._id;

  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest"); // "newest", "oldest", "recipients", "delivery"
  const [search, setSearch] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cloudStatus, setCloudStatus] = useState(null);
  const [checkingCloudStatus, setCheckingCloudStatus] = useState(true);

  // Custom action confirmation modal state: { type: 'run_now'|'pause'|'resume', campaign: Object }
  const [actionConfirm, setActionConfirm] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    checkCloudStatus(false);
    fetchCampaigns();

    if (orgId) {
      socket.emit("join_organization", orgId);
    }

    // Real-time Socket.IO updates
    socket.on("campaign_started", () => fetchCampaigns());
    socket.on("campaign_scheduled", () => fetchCampaigns());
    socket.on("campaign_scheduled_run", () => fetchCampaigns());
    socket.on("campaign_rescheduled", () => fetchCampaigns());
    socket.on("campaign_paused", () => fetchCampaigns());
    socket.on("campaign_resumed", () => fetchCampaigns());
    socket.on("campaign_completed", () => fetchCampaigns());
    socket.on("campaign_cancelled", () => fetchCampaigns());
    socket.on("whatsapp_payment_status_updated", (data) => {
      setCloudStatus((prev) => ({ ...(prev || {}), ...data }));
    });

    socket.on("campaign_progress", (data) => {
      setCampaigns((prev) =>
        prev.map((c) => {
          if (c._id === data.campaignId) {
            return {
              ...c,
              sentCount: (c.sentCount || 0) + 1,
              queuedCount: Math.max(0, (c.queuedCount || 1) - 1),
            };
          }
          return c;
        })
      );
    });

    socket.on("recipient_status_updated", (data) => {
      setCampaigns((prev) =>
        prev.map((c) => {
          if (c._id === data.campaignId) {
            if (data.status === "Delivered") {
              return { ...c, deliveredCount: (c.deliveredCount || 0) + 1 };
            }
            if (data.status === "Read") {
              return { ...c, readCount: (c.readCount || 0) + 1 };
            }
          }
          return c;
        })
      );
    });

    return () => {
      socket.off("campaign_started");
      socket.off("campaign_scheduled");
      socket.off("campaign_scheduled_run");
      socket.off("campaign_rescheduled");
      socket.off("campaign_paused");
      socket.off("campaign_resumed");
      socket.off("campaign_completed");
      socket.off("campaign_cancelled");
      socket.off("whatsapp_payment_status_updated");
      socket.off("campaign_progress");
      socket.off("recipient_status_updated");
    };
  }, [orgId]);

  const checkCloudStatus = async (autoPrompt = false, forceRefresh = false) => {
    setCheckingCloudStatus(true);
    try {
      const url = forceRefresh
        ? `${API_ENDPOINTS.WHATSAPP_CLOUD.STATUS}?refresh=true`
        : API_ENDPOINTS.WHATSAPP_CLOUD.STATUS;
      const res = await axios.get(url);
      if (res.data.success) {
        const data = res.data.data;
        setCloudStatus(data);
        if (!data.isConfigured && autoPrompt) {
          setSettingsOpen(true);
        }
        return data;
      }
    } catch (err) {
      console.error("Error checking Cloud API status:", err);
    } finally {
      setCheckingCloudStatus(false);
    }
    return null;
  };

  const fetchCampaigns = async () => {
    try {
      const res = await axios.get(API_ENDPOINTS.WHATSAPP_CLOUD.CAMPAIGNS);
      if (res.data.success) {
        setCampaigns(res.data.data || []);
      }
    } catch (err) {
      console.error("Error loading campaigns:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleNewCampaign = () => {
    if (!cloudStatus?.isConfigured) {
      setSettingsOpen(true);
      return;
    }
    navigate("/whatsapp/campaigns/create");
  };

  const executeConfirmedAction = async () => {
    if (!actionConfirm) return;
    const { type, campaign } = actionConfirm;
    setActionLoading(true);

    try {
      if (type === "run_now" || type === "start") {
        await axios.post(API_ENDPOINTS.WHATSAPP_CLOUD.START(campaign._id));
      } else if (type === "pause") {
        await axios.post(API_ENDPOINTS.WHATSAPP_CLOUD.PAUSE(campaign._id));
      } else if (type === "resume") {
        await axios.post(API_ENDPOINTS.WHATSAPP_CLOUD.RESUME(campaign._id));
      }
      setActionConfirm(null);
      await fetchCampaigns();
    } catch (err) {
      alert(err.response?.data?.message || `Failed to ${type} campaign.`);
    } finally {
      setActionLoading(false);
    }
  };

  // KPIs
  const totalCampaigns = campaigns.length;
  const totalSent = campaigns.reduce((acc, c) => acc + (c.sentCount || 0), 0);
  const totalDelivered = campaigns.reduce(
    (acc, c) => acc + (c.deliveredCount || 0),
    0
  );
  const totalRead = campaigns.reduce((acc, c) => acc + (c.readCount || 0), 0);

  const avgDeliveryRate =
    totalSent > 0 ? Math.round((totalDelivered / totalSent) * 100) : 0;
  const avgReadRate =
    totalDelivered > 0 ? Math.round((totalRead / totalDelivered) * 100) : 0;

  // Counts by status
  const counts = useMemo(() => {
    const map = {
      All: campaigns.length,
      Scheduled: 0,
      Running: 0,
      Draft: 0,
      Completed: 0,
      Paused: 0,
      Cancelled: 0,
    };
    campaigns.forEach((c) => {
      if (map[c.status] !== undefined) {
        map[c.status] += 1;
      }
    });
    return map;
  }, [campaigns]);

  const [page, setPage] = useState(0);
  const pageSize = 10;

  // Filtering & Sorting
  const filteredAndSortedCampaigns = useMemo(() => {
    let list = campaigns.filter((c) => {
      const matchStatus = statusFilter === "All" || c.status === statusFilter;
      const matchSearch =
        !search ||
        c.name?.toLowerCase().includes(search.toLowerCase()) ||
        c.templateName?.toLowerCase().includes(search.toLowerCase());
      return matchStatus && matchSearch;
    });

    return list.sort((a, b) => {
      if (sortBy === "newest") {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      if (sortBy === "oldest") {
        return new Date(a.createdAt) - new Date(b.createdAt);
      }
      if (sortBy === "recipients") {
        return (b.totalRecipients || 0) - (a.totalRecipients || 0);
      }
      if (sortBy === "delivery") {
        const rateA = a.sentCount ? (a.deliveredCount || 0) / a.sentCount : 0;
        const rateB = b.sentCount ? (b.deliveredCount || 0) / b.sentCount : 0;
        return rateB - rateA;
      }
      return 0;
    });
  }, [campaigns, statusFilter, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedCampaigns.length / pageSize));
  const paginatedCampaigns = useMemo(() => {
    const start = page * pageSize;
    return filteredAndSortedCampaigns.slice(start, start + pageSize);
  }, [filteredAndSortedCampaigns, page]);

  const renderStatusPill = (status) => {
    switch (status) {
      case "Scheduled":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#EFF6FF] text-[#7C3AED] dark:bg-blue-500/15 dark:text-blue-300 whitespace-nowrap">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>Scheduled</span>
          </span>
        );
      case "Completed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#ECFDF5] text-[#0B7D61] dark:bg-emerald-500/15 dark:text-emerald-300 whitespace-nowrap">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Completed</span>
          </span>
        );
      case "Running":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#EFF6FF] text-[#1D4ED8] dark:bg-blue-500/15 dark:text-blue-300 whitespace-nowrap">
            <Play className="w-3.5 h-3.5 shrink-0" />
            <span>Running</span>
          </span>
        );
      case "Paused":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#FEF3C7] text-[#B45309] dark:bg-amber-500/15 dark:text-amber-300 whitespace-nowrap">
            <Pause className="w-3.5 h-3.5 shrink-0" />
            <span>Paused</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#F1F5F9] text-[#475569] dark:bg-slate-500/15 dark:text-slate-300 whitespace-nowrap">
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span>{status || "Draft"}</span>
          </span>
        );
    }
  };

  return (
    <div className="min-h-full bg-bg-main">
      <div className="p-4 sm:p-6 space-y-4 max-w-[1320px] mx-auto w-full">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <WhatsAppBadgeIcon className="w-11 h-11 shrink-0" />
            <div>
              <h1 className="text-[22px] sm:text-[24px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.02em] leading-tight">
                WhatsApp Campaigns
              </h1>
              <p className="text-[12.5px] text-[#64748B] dark:text-text-secondary mt-0.5">
                Manage, schedule and track your WhatsApp campaigns.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => navigate("/whatsapp/templates")}
              className="px-3.5 py-2 rounded-xl text-[12px] font-semibold border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card text-[#1E293B] dark:text-text-primary hover:bg-[#F8FAFC] transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
            >
              <Layers className="w-3.5 h-3.5 text-[#334155] dark:text-text-secondary" />
              <span>Manage Templates</span>
            </button>

            <button
              type="button"
              onClick={handleNewCampaign}
              className="px-4 py-2 rounded-xl text-[12px] font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-all shadow-[0_2px_8px_rgba(37,99,235,0.28)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Campaign</span>
            </button>
          </div>
        </header>

        {cloudStatus?.isConfigured && cloudStatus?.paymentStatus === "missing" && (
          <MetaPaymentBanner
            billingUrl={cloudStatus?.metaBillingUrl}
            wabaSettingsUrl={cloudStatus?.metaWabaSettingsUrl}
            errorMessage={cloudStatus?.paymentErrorMessage}
            onRecheck={() => checkCloudStatus(false, true)}
            rechecking={checkingCloudStatus}
          />
        )}

        {/* Setup Required Banner if Cloud API is not configured */}
        {!checkingCloudStatus && !cloudStatus?.isConfigured && (
          <div className="p-4 sm:p-5 rounded-[16px] bg-gradient-to-r from-amber-500/15 via-blue-500/10 to-transparent border border-amber-500/30 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fadeIn">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                <Radio className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-[#111827] dark:text-white">
                    WhatsApp Cloud API Not Configured
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300">
                    Action Required
                  </span>
                </div>
                <p className="text-xs text-[#475569] dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
                  Connect your official Meta WhatsApp Business Account (WABA) to send bulk campaigns, broadcast templates, and track delivery rates.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
              <WhatsAppConnectButton
                onConnected={async () => {
                  await checkCloudStatus(false);
                  fetchCampaigns();
                }}
              />
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] bg-white text-[#1E293B] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
              >
                Manual Settings
              </button>
            </div>
          </div>
        )}

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            {
              label: "Total Campaigns",
              value: totalCampaigns,
              Icon: Megaphone,
              badgeBg: "bg-[#EFF6FF] dark:bg-blue-500/15",
              badgeText: "text-[#2563EB] dark:text-blue-400",
              waveColor: "#DBEAFE",
            },
            {
              label: "Active",
              value: counts.Running,
              Icon: Play,
              badgeBg: "bg-[#ECFDF5] dark:bg-emerald-500/15",
              badgeText: "text-[#0F9D78] dark:text-emerald-400",
              waveColor: "#D1FAE5",
            },
            {
              label: "Scheduled",
              value: counts.Scheduled,
              Icon: Calendar,
              badgeBg: "bg-[#EFF6FF] dark:bg-blue-500/15",
              badgeText: "text-[#9333EA] dark:text-blue-400",
              waveColor: "#DBEAFE",
            },
            {
              label: "Completed",
              value: counts.Completed,
              Icon: CheckCircle2,
              badgeBg: "bg-[#ECFDF5] dark:bg-emerald-500/15",
              badgeText: "text-[#0F9D78] dark:text-emerald-400",
              waveColor: "#D1FAE5",
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="relative overflow-hidden p-4 rounded-[16px] bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main shadow-[0_2px_10px_-2px_rgba(30,64,175,0.04)] flex items-center gap-3.5"
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 relative z-10 ${kpi.badgeBg} ${kpi.badgeText}`}
              >
                <kpi.Icon className="w-5 h-5" />
              </div>
              <div className="relative z-10 min-w-0">
                <div className="text-[12px] font-medium text-[#64748B] dark:text-text-secondary truncate">
                  {kpi.label}
                </div>
                <div className="text-[22px] font-bold text-[#111827] dark:text-text-primary tabular-nums leading-tight mt-0.5">
                  {kpi.value}
                </div>
              </div>
              {/* Subtle Decorative Wave */}
              <svg
                viewBox="0 0 120 40"
                className="absolute right-0 bottom-0 w-28 h-10 pointer-events-none opacity-65"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M0 40 C25 32, 45 14, 72 22 C92 28, 108 8, 120 6 L120 40 Z"
                  fill={kpi.waveColor}
                />
              </svg>
            </div>
          ))}
        </div>

        {/* Unified Tabs, Filters, Responsive Table & Pagination Card */}
        <div className="bg-white dark:bg-bg-card rounded-[16px] border border-[#E2E8F0] dark:border-border-main shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)] overflow-hidden">
          {/* Status Tabs */}
          <div className="px-4 border-b border-[#F1F5F9] dark:border-border-main flex items-center gap-1 overflow-x-auto no-scrollbar">
            {[
              { id: "All", label: "All Campaigns" },
              { id: "Draft", label: "Draft" },
              { id: "Scheduled", label: "Scheduled" },
              { id: "Running", label: "Running" },
              { id: "Completed", label: "Completed" },
              { id: "Paused", label: "Paused" },
            ].map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.id);
                    setPage(0);
                  }}
                  className={`py-3 px-3.5 text-[12.5px] border-b-[2.5px] whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? "border-[#2563EB] bg-[#F8FAFC] dark:bg-blue-500/10 text-[#1D4ED8] dark:text-blue-400 font-semibold"
                      : "border-transparent text-[#475569] dark:text-text-secondary hover:text-[#111827] font-medium"
                  }`}
                >
                  {tab.label} ({counts[tab.id] || 0})
                </button>
              );
            })}
          </div>

          {/* Search & Filter Controls */}
          <div className="p-4 border-b border-[#F1F5F9] dark:border-border-main flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search campaign name..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                className="w-full pl-9 pr-8 py-2 text-[12.5px] rounded-xl border border-[#E2E8F0] dark:border-border-main bg-[#EFF6FF] dark:bg-bg-main text-[#111827] dark:text-text-primary placeholder:text-[#94A3B8] outline-none focus:border-[#2563EB]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setPage(0);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#111827] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[12px] text-[#64748B] font-medium">Status</span>
                <div className="relative">
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setPage(0);
                    }}
                    className="appearance-none pl-3 pr-8 py-2 text-[12px] font-medium rounded-xl border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-main text-[#1E293B] dark:text-text-primary outline-none cursor-pointer"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Running">Running</option>
                    <option value="Completed">Completed</option>
                    <option value="Paused">Paused</option>
                    <option value="Draft">Draft</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-[#64748B] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[12px] text-[#64748B] font-medium">Sort</span>
                <div className="relative">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="appearance-none pl-3 pr-8 py-2 text-[12px] font-medium rounded-xl border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-main text-[#1E293B] dark:text-text-primary outline-none cursor-pointer"
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="recipients">Most Recipients</option>
                    <option value="delivery">Highest Delivery Rate</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-[#64748B] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>
            </div>
          </div>

          {/* Campaigns Table / Empty / Loading */}
          {loading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-14 rounded-xl bg-[#EFF6FF] dark:bg-slate-800 animate-pulse border border-[#E2E8F0] dark:border-slate-700"
                />
              ))}
            </div>
          ) : filteredAndSortedCampaigns.length === 0 ? (
            <div className="text-center py-14 p-8">
              {!cloudStatus?.isConfigured ? (
                <>
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-600 mx-auto flex items-center justify-center mb-3">
                    <Radio className="w-6 h-6 animate-pulse" />
                  </div>
                  <h3 className="text-base font-bold text-[#111827] dark:text-white mb-1">
                    WhatsApp Cloud API Setup Required
                  </h3>
                  <p className="text-xs text-[#64748B] max-w-md mx-auto mb-4 leading-relaxed">
                    Connect your Meta WhatsApp Business Account ID, Phone Number ID, and Access Token to start broadcasting campaigns to your leads.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-all inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Radio className="w-3.5 h-3.5" />
                    <span>Setup WhatsApp Cloud API</span>
                  </button>
                </>
              ) : (
                <>
                  <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] text-[#2563EB] mx-auto flex items-center justify-center mb-3">
                    <Send className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-[#111827] dark:text-white mb-1">
                    No Campaigns Found
                  </h3>
                  <p className="text-xs text-[#64748B] max-w-md mx-auto mb-4">
                    {search || statusFilter !== "All"
                      ? "No campaigns match your current filters. Try resetting search or status tabs."
                      : "Start a new broadcast campaign to reach your leads using official approved WhatsApp templates."}
                  </p>
                  <button
                    type="button"
                    onClick={handleNewCampaign}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-all inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create First Campaign</span>
                  </button>
                </>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Responsive Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[920px]">
                  <thead>
                    <tr className="bg-[#EFF6FF] dark:bg-bg-main/60 border-b border-[#E2E8F0] dark:border-border-main text-[12px] font-semibold text-[#334155] dark:text-text-secondary">
                      <th className="py-3 px-4">Campaign Name</th>
                      <th className="py-3 px-4">Template</th>
                      <th className="py-3 px-4">Audience</th>
                      <th className="py-3 px-4">Schedule</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Sent / Delivered / Read</th>
                      <th className="py-3 px-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] dark:divide-border-main/50 text-[12.5px]">
                    {paginatedCampaigns.map((campaign) => {
                      const total = campaign.totalRecipients || 1;
                      const sent = campaign.sentCount || 0;
                      const delivered = campaign.deliveredCount || 0;
                      const read = campaign.readCount || 0;
                      const percent = Math.min(100, Math.round((sent / total) * 100));

                      return (
                        <tr
                          key={campaign._id}
                          onClick={() => navigate(`/whatsapp/campaigns/${campaign._id}`)}
                          className="hover:bg-[#EFF6FF] dark:hover:bg-bg-secondary/30 transition-colors cursor-pointer"
                        >
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <WhatsAppBadgeIcon className="w-8 h-8 shrink-0" />
                              <div className="min-w-0">
                                <div className="font-bold text-[#111827] dark:text-text-primary truncate max-w-[210px]">
                                  {campaign.name}
                                </div>
                                <div className="text-[11px] text-[#64748B] dark:text-text-secondary truncate max-w-[210px]">
                                  By {campaign.createdByName || "Sales Team"}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="inline-flex items-center gap-1.5 text-[#334155] dark:text-text-secondary font-medium">
                              <FileText className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                              <span className="truncate max-w-[150px]">
                                {campaign.templateName || "—"}
                              </span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="inline-flex items-center gap-1.5 text-[#334155] dark:text-text-secondary font-medium tabular-nums">
                              <Users className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                              <span>{(campaign.totalRecipients || 0).toLocaleString("en-IN")} customers</span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-[#334155] dark:text-text-secondary font-medium">
                            {campaign.status === "Scheduled" && campaign.scheduledAt ? (
                              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                                <Calendar className="w-3.5 h-3.5 text-[#64748B]" />
                                {new Date(campaign.scheduledAt).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })}
                              </span>
                            ) : campaign.createdAt ? (
                              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                                <Calendar className="w-3.5 h-3.5 text-[#64748B]" />
                                {new Date(campaign.createdAt).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })}
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            {renderStatusPill(campaign.status)}
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="w-40 space-y-1">
                              <div className="flex items-center justify-between text-[11.5px] tabular-nums">
                                <span className="font-semibold text-[#111827] dark:text-text-primary">
                                  {sent.toLocaleString()} / {delivered.toLocaleString()} / {read.toLocaleString()}
                                </span>
                                <span className="text-[#64748B] font-medium">
                                  {percent}%
                                </span>
                              </div>
                              <div className="w-full h-1.5 bg-[#E2E8F0] dark:bg-bg-secondary rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#22C55E] rounded-full transition-all duration-500"
                                  style={{ width: `${percent}%` }}
                                />
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <div className="inline-flex items-center justify-center gap-1.5">
                              {campaign.status === "Scheduled" && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActionConfirm({ type: "run_now", campaign });
                                  }}
                                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer"
                                >
                                  Run
                                </button>
                              )}
                              {campaign.status === "Draft" && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActionConfirm({ type: "start", campaign });
                                  }}
                                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#0B7D61] hover:bg-[#0B7D61] text-white cursor-pointer"
                                >
                                  Start
                                </button>
                              )}
                              {campaign.status === "Running" && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActionConfirm({ type: "pause", campaign });
                                  }}
                                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#F59E0B] hover:bg-[#D97706] text-white cursor-pointer"
                                >
                                  Pause
                                </button>
                              )}
                              {campaign.status === "Paused" && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActionConfirm({ type: "resume", campaign });
                                  }}
                                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer"
                                >
                                  Resume
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigate(`/whatsapp/campaigns/${campaign._id}`);
                                }}
                                className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-main text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
                                aria-label={`View ${campaign.name}`}
                              >
                                <MoreHorizontal className="w-4 h-4" />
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
                {paginatedCampaigns.map((campaign) => {
                  const total = campaign.totalRecipients || 1;
                  const sent = campaign.sentCount || 0;
                  const percent = Math.min(100, Math.round((sent / total) * 100));

                  return (
                    <div
                      key={campaign._id}
                      onClick={() => navigate(`/whatsapp/campaigns/${campaign._id}`)}
                      className="p-4 space-y-2.5 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <WhatsAppBadgeIcon className="w-8 h-8 shrink-0" />
                          <div className="min-w-0">
                            <div className="font-bold text-[#111827] dark:text-text-primary text-sm truncate">
                              {campaign.name}
                            </div>
                            <div className="text-[11px] text-[#64748B] truncate">
                              {campaign.templateName}
                            </div>
                          </div>
                        </div>
                        {renderStatusPill(campaign.status)}
                      </div>
                      <div className="flex items-center justify-between text-xs text-[#64748B]">
                        <span>{(campaign.totalRecipients || 0).toLocaleString()} customers</span>
                        <span className="font-semibold text-[#111827]">{percent}% sent</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination Footer */}
              <div className="px-4 py-3 border-t border-[#F1F5F9] dark:border-border-main flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
                <span>
                  Showing {page * pageSize + 1} –{" "}
                  {Math.min((page + 1) * pageSize, filteredAndSortedCampaigns.length)} of{" "}
                  {filteredAndSortedCampaigns.length} campaigns
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPage(Math.max(0, page - 1))}
                    disabled={page === 0}
                    className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] disabled:opacity-40 cursor-pointer"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {Array.from({ length: Math.min(3, totalPages) }, (_, i) => i).map((pIdx) => (
                    <button
                      key={pIdx}
                      type="button"
                      onClick={() => setPage(pIdx)}
                      className={`w-8 h-8 inline-flex items-center justify-center rounded-lg text-xs font-semibold cursor-pointer ${
                        page === pIdx
                          ? "bg-[#2563EB] text-white"
                          : "border border-[#E2E8F0] bg-white text-[#334155]"
                      }`}
                    >
                      {pIdx + 1}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                    disabled={page >= totalPages - 1}
                    className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] disabled:opacity-40 cursor-pointer"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

      {/* Cloud Settings Modal */}
      <CloudSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onUpdated={async () => {
          await checkCloudStatus(false);
          fetchCampaigns();
        }}
      />

      {/* Action Confirmation Modal */}
      {actionConfirm && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
              {actionConfirm.type === "pause" ? (
                <Pause className="w-6 h-6" />
              ) : (
                <Play className="w-6 h-6" />
              )}
            </div>
            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900 dark:text-white capitalize">
                {actionConfirm.type === "run_now"
                  ? "Launch Scheduled Campaign Now?"
                  : `${actionConfirm.type} Campaign?`}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                {actionConfirm.type === "run_now"
                  ? `This will bypass the scheduled run time and immediately dispatch "${actionConfirm.campaign.name}" to matching leads at safe sending speed.`
                  : actionConfirm.type === "pause"
                  ? `Pausing "${actionConfirm.campaign.name}" will temporarily halt outgoing message dispatches. You can resume at any time.`
                  : `Resume dispatching messages for "${actionConfirm.campaign.name}".`}
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActionConfirm(null)}
                className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeConfirmedAction}
                disabled={actionLoading}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {actionLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {actionConfirm.type === "run_now"
                    ? "Confirm Run Now"
                    : `Confirm ${actionConfirm.type}`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
