import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Send,
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  XCircle,
  CheckCircle2,
  AlertCircle,
  Clock,
  Search,
  CheckCheck,
  TrendingUp,
  BarChart2,
  AlertTriangle,
  RefreshCw,
  Users,
  X,
  Calendar,
  Layers,
  Phone,
  MessageSquare,
} from "lucide-react";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import { socket } from "../../../shared/lib/socket.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import MetaPaymentBanner from "../components/MetaPaymentBanner.jsx";

export default function CampaignDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { organization } = useAuth();
  const orgId = organization?.id || organization?._id;

  const [campaign, setCampaign] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [recipients, setRecipients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cloudStatus, setCloudStatus] = useState(null);
  const [recheckingPayment, setRecheckingPayment] = useState(false);

  const fetchCloudStatus = useCallback(async (forceRefresh = false) => {
    setRecheckingPayment(forceRefresh);
    try {
      const url = forceRefresh
        ? `${API_ENDPOINTS.WHATSAPP_CLOUD.STATUS}?refresh=true`
        : API_ENDPOINTS.WHATSAPP_CLOUD.STATUS;
      const res = await axios.get(url);
      if (res.data?.success) {
        setCloudStatus(res.data.data);
      }
    } catch (err) {
      console.error("Error loading Cloud API status:", err);
    } finally {
      setRecheckingPayment(false);
    }
  }, []);

  // Recipient filters & pagination
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actionLoading, setActionLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // Confirmation Modals
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showRetryModal, setShowRetryModal] = useState(false);

  const fetchCampaign = useCallback(async () => {
    try {
      const res = await axios.get(API_ENDPOINTS.WHATSAPP_CLOUD.CAMPAIGN(id));
      if (res.data.success) {
        setCampaign(res.data.data);
      }
    } catch (err) {
      console.error("Error loading campaign:", err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchAnalytics = useCallback(async () => {
    try {
      const res = await axios.get(API_ENDPOINTS.WHATSAPP_CLOUD.ANALYTICS(id));
      if (res.data.success) {
        setAnalytics(res.data.data);
      }
    } catch (err) {
      console.error("Error loading analytics:", err);
    }
  }, [id]);

  const fetchRecipients = useCallback(
    async (targetPage = 1) => {
      try {
        const res = await axios.get(
          API_ENDPOINTS.WHATSAPP_CLOUD.RECIPIENTS(id),
          {
            params: {
              page: targetPage,
              limit: 20,
              status: statusFilter !== "All" ? statusFilter : undefined,
              search: search.trim() || undefined,
            },
          },
        );

        if (res.data.success) {
          setRecipients(res.data.data || []);
          setPage(res.data.pagination?.page || 1);
          setTotalPages(res.data.pagination?.totalPages || 1);
        }
      } catch (err) {
        console.error("Error loading recipients:", err);
      }
    },
    [id, statusFilter, search],
  );

  useEffect(() => {
    fetchCampaign();
    fetchAnalytics();
    fetchRecipients(1);
    fetchCloudStatus(false);

    if (orgId) {
      socket.emit("join_organization", orgId);
    }

    // Real-time Socket.IO events
    const handleProgress = (data) => {
      if (data.campaignId === id) {
        fetchCampaign();
        fetchAnalytics();
        fetchRecipients(page);
      }
    };

    const handleRecipientUpdate = (data) => {
      if (data.campaignId === id) {
        setRecipients((prev) =>
          prev.map((r) => {
            if (r._id === data.recipientId) {
              return { ...r, status: data.status };
            }
            return r;
          }),
        );
        fetchAnalytics();
      }
    };

    socket.on("campaign_progress", handleProgress);
    socket.on("recipient_status_updated", handleRecipientUpdate);
    socket.on("campaign_completed", handleProgress);
    socket.on("campaign_paused", handleProgress);
    const handlePaymentStatus = (data) => {
      setCloudStatus((prev) => ({ ...(prev || {}), ...data }));
    };
    socket.on("whatsapp_payment_status_updated", handlePaymentStatus);

    return () => {
      socket.off("campaign_progress", handleProgress);
      socket.off("recipient_status_updated", handleRecipientUpdate);
      socket.off("campaign_completed", handleProgress);
      socket.off("campaign_paused", handleProgress);
      socket.off("whatsapp_payment_status_updated", handlePaymentStatus);
    };
  }, [id, orgId, page, fetchCampaign, fetchAnalytics, fetchRecipients, fetchCloudStatus]);

  const handleStart = async () => {
    setActionLoading(true);
    try {
      await axios.post(API_ENDPOINTS.WHATSAPP_CLOUD.START(id));
      await fetchCampaign();
      setToastMessage("Campaign execution started.");
      setTimeout(() => setToastMessage(""), 4000);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to start campaign.");
    } finally {
      setActionLoading(false);
    }
  };

  const handlePause = async () => {
    setActionLoading(true);
    try {
      await axios.post(API_ENDPOINTS.WHATSAPP_CLOUD.PAUSE(id));
      await fetchCampaign();
      setToastMessage("Campaign paused.");
      setTimeout(() => setToastMessage(""), 4000);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to pause campaign.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleResume = async () => {
    setActionLoading(true);
    try {
      await axios.post(API_ENDPOINTS.WHATSAPP_CLOUD.RESUME(id));
      await fetchCampaign();
      setToastMessage("Campaign resumed.");
      setTimeout(() => setToastMessage(""), 4000);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to resume campaign.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    setActionLoading(true);
    try {
      await axios.post(API_ENDPOINTS.WHATSAPP_CLOUD.CANCEL(id));
      setShowCancelModal(false);
      await fetchCampaign();
      setToastMessage(
        "Campaign cancelled. Remaining queued messages will not be sent.",
      );
      setTimeout(() => setToastMessage(""), 4000);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to cancel campaign.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRetryFailed = async () => {
    setActionLoading(true);
    try {
      const res = await axios.post(
        API_ENDPOINTS.WHATSAPP_CLOUD.RETRY_FAILED(id),
      );
      setShowRetryModal(false);
      setToastMessage(res.data.message || "Failed recipients re-queued.");
      setTimeout(() => setToastMessage(""), 4000);
      await fetchCampaign();
      await fetchRecipients(1);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to retry.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-400 text-xs animate-pulse">
        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />
        <span>Loading campaign details...</span>
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="p-8 text-center max-w-md mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 my-12">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
          Campaign Not Found
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          This campaign may have been removed or you do not have permission to
          view it.
        </p>
        <button
          type="button"
          onClick={() => navigate("/whatsapp/campaigns")}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white cursor-pointer"
        >
          Back to Campaigns
        </button>
      </div>
    );
  }

  const total = campaign.totalRecipients || 1;
  const sent = campaign.sentCount || 0;
  const percent = Math.min(100, Math.round((sent / total) * 100));

  const paymentMissing = cloudStatus?.paymentStatus === "missing";

  return (
    <div className="p-4 md:p-6 space-y-6  mx-auto w-full">
      {paymentMissing && (
        <MetaPaymentBanner
          billingUrl={cloudStatus?.metaBillingUrl}
          wabaSettingsUrl={cloudStatus?.metaWabaSettingsUrl}
          errorMessage={cloudStatus?.paymentErrorMessage}
          onRecheck={() => fetchCloudStatus(true)}
          rechecking={recheckingPayment}
        />
      )}
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate("/whatsapp/campaigns")}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Campaigns</span>
          </button>

          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white truncate">
              {campaign.name}
            </h1>
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1.5 ${
                campaign.status === "Running"
                  ? "bg-blue-500/15 text-blue-600 dark:text-blue-400"
                  : campaign.status === "Scheduled"
                    ? "bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30"
                    : campaign.status === "Completed"
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : campaign.status === "Paused"
                        ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-500"
              }`}
            >
              {campaign.status === "Running" && (
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
              )}
              {campaign.status === "Scheduled" && (
                <Calendar className="w-3 h-3 text-blue-600 dark:text-blue-400" />
              )}
              <span>{campaign.status}</span>
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400 mt-1 flex-wrap">
            <span>Template: {campaign.templateName}</span>
            <span>•</span>
            <span>
              Created: {new Date(campaign.createdAt).toLocaleString()}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {campaign.status === "Scheduled" && (
            <>
              <button
                type="button"
                disabled={actionLoading || paymentMissing}
                title={paymentMissing ? "Enable payment in Meta Business Manager first" : undefined}
                onClick={handleStart}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Run Now (Bypass Schedule)</span>
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setShowCancelModal(true)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Cancel Schedule</span>
              </button>
            </>
          )}

          {campaign.status === "Draft" && (
            <button
              type="button"
              disabled={actionLoading || paymentMissing}
              title={paymentMissing ? "Enable payment in Meta Business Manager first" : undefined}
              onClick={handleStart}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Start Sending</span>
            </button>
          )}

          {campaign.status === "Running" && (
            <button
              type="button"
              disabled={actionLoading}
              onClick={handlePause}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pause</span>
            </button>
          )}

          {campaign.status === "Paused" && (
            <button
              type="button"
              disabled={actionLoading || paymentMissing}
              title={paymentMissing ? "Enable payment in Meta Business Manager first" : undefined}
              onClick={handleResume}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Resume</span>
            </button>
          )}

          {campaign.status === "Running" && (
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => setShowCancelModal(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Cancel Campaign</span>
            </button>
          )}

          {campaign.failedCount > 0 && (
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => setShowRetryModal(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry Failed ({campaign.failedCount})</span>
            </button>
          )}
        </div>
      </div>

      {toastMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300 font-medium flex items-center justify-between gap-2 animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage("")}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Scheduled Campaign Information Card */}
      {campaign.status === "Scheduled" && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-500/10 via-blue-500/5 to-transparent border border-blue-500/30 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>Scheduled Broadcast Automation</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-700 dark:text-blue-300">
                    {campaign.scheduleType === "recurring"
                      ? "Recurring Schedule"
                      : campaign.scheduleType === "specific_dates"
                        ? "Specific Dates"
                        : "One-Time Schedule"}
                  </span>
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  {campaign.scheduleType === "recurring"
                    ? `Runs ${campaign.recurringSchedule?.frequency || "daily"} at ${campaign.recurringSchedule?.time || "10:00"}`
                    : campaign.scheduleType === "specific_dates"
                      ? `Runs on ${campaign.scheduledDates?.length || 0} designated dates at ${campaign.recurringSchedule?.time || "10:00"}`
                      : `Scheduled to run on ${campaign.scheduledAt ? new Date(campaign.scheduledAt).toLocaleString() : "configured date"}`}
                </p>
              </div>
            </div>

            {campaign.recurringSchedule?.nextRunAt && (
              <div className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shrink-0 self-start sm:self-auto shadow-xs flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  Next Run:{" "}
                  {new Date(
                    campaign.recurringSchedule.nextRunAt,
                  ).toLocaleString()}
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-blue-500/20 text-xs">
            <div>
              <span className="text-slate-400 text-[10px] uppercase font-bold block mb-0.5">
                Target Lead Status
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {campaign.audienceCriteria?.leadStatus?.length > 0
                  ? campaign.audienceCriteria.leadStatus.join(", ")
                  : "All Statuses"}
              </span>
            </div>

            <div>
              <span className="text-slate-400 text-[10px] uppercase font-bold block mb-0.5">
                Target Service / Product
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {campaign.audienceCriteria?.services?.length > 0
                  ? campaign.audienceCriteria.services.join(", ")
                  : "All Services"}
              </span>
            </div>

            <div>
              <span className="text-slate-400 text-[10px] uppercase font-bold block mb-0.5">
                Dynamic Deduplication
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {campaign.preventDuplicateLeads !== false
                  ? "Active (Skips previously messaged contacts)"
                  : "Inactive (All matching contacts)"}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Progress & Conversion Funnel Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-6">
        <div>
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-bold text-slate-900 dark:text-white">
              Dispatch Progress: {sent} / {campaign.totalRecipients} Messages
            </span>
            <span className="font-black text-blue-600 dark:text-blue-400">
              {percent}%
            </span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                campaign.status === "Completed"
                  ? "bg-emerald-500"
                  : "bg-gradient-to-r from-blue-500 via-blue-500 to-blue-500"
              }`}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        {/* 5 Funnel Stages */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
          <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/70">
            <div className="text-[10px] uppercase font-bold text-slate-400 mb-1 flex items-center gap-1">
              <Users className="w-3 h-3" />
              <span>Targeted</span>
            </div>
            <div className="text-xl font-black text-slate-900 dark:text-white">
              {campaign.totalRecipients}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-800/60">
            <div className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400 mb-1 flex items-center gap-1">
              <Send className="w-3 h-3" />
              <span>Sent</span>
            </div>
            <div className="text-xl font-black text-blue-700 dark:text-blue-300">
              {campaign.sentCount || 0}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-800/60">
            <div className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400 mb-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>Delivered</span>
            </div>
            <div className="text-xl font-black text-blue-700 dark:text-blue-300 flex items-baseline justify-between">
              <span>{campaign.deliveredCount || 0}</span>
              <span className="text-xs font-semibold text-blue-500">
                {analytics?.deliveryRate || 0}%
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-800/60">
            <div className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 mb-1 flex items-center gap-1">
              <CheckCheck className="w-3 h-3" />
              <span>Read</span>
            </div>
            <div className="text-xl font-black text-emerald-700 dark:text-emerald-300 flex items-baseline justify-between">
              <span>{campaign.readCount || 0}</span>
              <span className="text-xs font-semibold text-emerald-500">
                {analytics?.readRate || 0}%
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-800/60">
            <div className="text-[10px] uppercase font-bold text-rose-600 dark:text-rose-400 mb-1 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              <span>Failed</span>
            </div>
            <div className="text-xl font-black text-rose-700 dark:text-rose-300">
              {campaign.failedCount || 0}
            </div>
          </div>
        </div>
      </div>

      {/* Error Breakdown if any failures */}
      {analytics?.errorBreakdown && analytics.errorBreakdown.length > 0 && (
        <div className="p-4 rounded-2xl bg-rose-50/40 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-900/60 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-rose-700 dark:text-rose-300">
            <AlertTriangle className="w-4 h-4" />
            <span>Delivery Error Breakdown</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {analytics.errorBreakdown.map((e, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-rose-200/60 dark:border-rose-900/40 text-xs"
              >
                <div className="flex items-center justify-between font-bold mb-0.5">
                  <span className="text-rose-600 dark:text-rose-400">
                    Code {e.code}
                  </span>
                  <span className="text-slate-900 dark:text-white">
                    {e.count} failed
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {e.message || "Meta API delivery failure"}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recipient Delivery Log */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        {/* Table Header Controls */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-500" />
            <span>Recipients Dispatch Log</span>
          </h3>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search phone or name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") fetchRecipients(1);
                }}
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
              }}
              className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Queued">Queued</option>
              <option value="Sending">Sending</option>
              <option value="Sent">Sent</option>
              <option value="Delivered">Delivered</option>
              <option value="Read">Read</option>
              <option value="Failed">Failed</option>
              <option value="Skipped">Skipped</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-slate-400 uppercase font-semibold text-[10px]">
                <th className="py-3 px-4">Recipient</th>
                <th className="py-3 px-4">Phone Number</th>
                <th className="py-3 px-4">Variables</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Sent At</th>
                <th className="py-3 px-4">Delivered At</th>
                <th className="py-3 px-4">Read At</th>
                <th className="py-3 px-4">Error / Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {recipients.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No recipients matching filter.
                  </td>
                </tr>
              ) : (
                recipients.map((r) => (
                  <tr
                    key={r._id}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200">
                      {r.recipientName || "Customer"}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400 font-mono">
                      +{r.recipientPhone}
                    </td>
                    <td className="py-3 px-4 text-slate-500 max-w-xs truncate">
                      {Array.isArray(r.renderedParameters)
                        ? r.renderedParameters.join(", ")
                        : "None"}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          r.status === "Read"
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : r.status === "Delivered"
                              ? "bg-blue-500/15 text-blue-600 dark:text-blue-400"
                              : r.status === "Sent"
                                ? "bg-blue-500/15 text-blue-600 dark:text-blue-400"
                                : r.status === "Failed"
                                  ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {r.sentAt ? new Date(r.sentAt).toLocaleTimeString() : "-"}
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {r.deliveredAt
                        ? new Date(r.deliveredAt).toLocaleTimeString()
                        : "-"}
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {r.readAt ? new Date(r.readAt).toLocaleTimeString() : "-"}
                    </td>
                    <td className="py-3 px-4 text-rose-500 max-w-xs truncate">
                      {r.errorMessage || "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-400">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => fetchRecipients(page - 1)}
                className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => fetchRecipients(page + 1)}
                className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Cancel Campaign Confirmation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <XCircle className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Cancel WhatsApp Campaign?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                Cancelling will permanently stop this campaign. Any remaining
                queued or scheduled messages will not be sent to recipients.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Keep Active
              </button>
              <button
                type="button"
                onClick={handleCancel}
                disabled={actionLoading}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {actionLoading && (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>Confirm Cancel</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Retry Failed Confirmation Modal */}
      {showRetryModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Retry Failed Deliveries?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                This will re-queue all {campaign.failedCount} recipient messages
                that encountered errors during the previous dispatch run.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowRetryModal(false)}
                className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRetryFailed}
                disabled={actionLoading}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {actionLoading && (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>Retry Failed</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
