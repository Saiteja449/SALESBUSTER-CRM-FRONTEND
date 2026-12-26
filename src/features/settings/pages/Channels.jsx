import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import {
  MessageSquare,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  ArrowRight,
  ArrowUp,
  RefreshCw,
  Lock,
  Phone,
  Building2,
  Crown,
  Bot,
  AtSign,
  Sparkles,
} from "lucide-react";
import { API_ENDPOINTS, BACKEND_URL } from "../../../shared/lib/constants.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import WhatsAppConnectButton from "../../whatsapp/components/WhatsAppConnectButton.jsx";
import InstagramConnectButton from "../instagram/components/InstagramConnectButton.jsx";
import {
  WhatsAppBadgeIcon,
  InstagramBadgeIcon,
} from "../../../shared/components/DashboardIllustrations.jsx";

const InstagramIcon = ({ className = "w-5 h-5" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const getAuthToken = () =>
  localStorage.getItem("salesbuster_token") ||
  localStorage.getItem("kranthi_token") ||
  localStorage.getItem("token") ||
  "";

function StatusBadge({ state }) {
  switch (state) {
    case "connected":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#ECFDF5] text-[#0B7D61] dark:bg-emerald-500/15 dark:text-emerald-300">
          <span className="w-1.5 h-1.5 rounded-full bg-[#0B7D61]" />
          Connected
        </span>
      );
    case "connecting":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF3C7] text-[#B45309] dark:bg-amber-500/15 dark:text-amber-300">
          <Loader2 className="w-3 h-3 animate-spin" />
          Connecting
        </span>
      );
    case "paused":
      return <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">Paused · Add-on required</span>;
    case "needs_attention":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEE2E2] text-[#DC2626] dark:bg-rose-500/15 dark:text-rose-300">
          <AlertCircle className="w-3 h-3" />
          Needs attention
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEE2E2] text-[#DC2626] dark:bg-rose-500/15 dark:text-rose-300">
          <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
          Not Connected
        </span>
      );
  }
}

export default function Channels() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const { isManager, organization, hasExtraAppConnectionsAddon } = useAuth();

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [waSession, setWaSession] = useState(null);
  const [igAccount, setIgAccount] = useState(null);
  const [isIgConnected, setIsIgConnected] = useState(false);

  const fetchChannelStatuses = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const token = getAuthToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const [waRes, igRes] = await Promise.allSettled([
        axios.get(API_ENDPOINTS.WHATSAPP.STATUS, { headers }),
        axios.get(`${BACKEND_URL}/api/instagram/status`, { headers }),
      ]);

      if (waRes.status === "fulfilled" && waRes.value.data) {
        const data = waRes.value.data;
        const sessions = Array.isArray(data.sessions)
          ? data.sessions
          : Array.isArray(data)
            ? data
            : [];
        const orgId = organization?._id || organization?.id;
        const primaryId = orgId ? `org_${orgId}` : "device_1";
        const isConnectedStatus = (s) =>
          s?.status === "connected" || s?.status === "syncing";
        const primary =
          sessions.find(
            (s) => (s.sessionId === primaryId || s.isPrimary) && isConnectedStatus(s)
          ) ||
          sessions.find(isConnectedStatus) ||
          sessions.find((s) => s.sessionId === primaryId || s.isPrimary) ||
          sessions[0] ||
          null;
        setWaSession(primary);
      }

      if (igRes.status === "fulfilled" && igRes.value.data?.success) {
        const igData = igRes.value.data;
        setIsIgConnected(Boolean(igData.isConnected));
        setIgAccount(igData.isConnected ? igData.account : null);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load channel connection status. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, [organization?._id, organization?.id]);

  useEffect(() => {
    fetchChannelStatuses();
  }, [fetchChannelStatuses]);

  const isWaConnected =
    waSession?.status === "connected" || waSession?.status === "syncing";
  const isWaConnecting =
    waSession?.status === "connecting" || waSession?.status === "pairing";
  const waNeedsAttention =
    waSession?.status === "error" || waSession?.status === "needs_attention";

  const schedule = organization?.channelAccessSchedule;
  const scheduledChannel = schedule?.effectiveAt && new Date(schedule.effectiveAt) <= new Date()
    ? schedule.allowedChannel : schedule?.previousChannel;
  const scheduledConnected = scheduledChannel === "whatsapp" ? isWaConnected :
    scheduledChannel === "instagram" ? isIgConnected : false;
  const allowedChannel = hasExtraAppConnectionsAddon ? null : scheduledConnected ? scheduledChannel :
    isWaConnected && isIgConnected ? "whatsapp" : null;
  const waPaused = isWaConnected && allowedChannel && allowedChannel !== "whatsapp";
  const igPaused = isIgConnected && allowedChannel && allowedChannel !== "instagram";
  const waState = waPaused ? "paused" : isWaConnected
    ? "connected"
    : isWaConnecting
      ? "connecting"
      : waNeedsAttention
        ? "needs_attention"
        : "not_connected";

  const igState = igPaused ? "paused" : isIgConnected ? "connected" : "not_connected";

  const whatsappBlockedReason =
    !hasExtraAppConnectionsAddon && isIgConnected && !isWaConnected
      ? "Your base plan includes 1 app connection (Instagram is currently connected). Disconnect Instagram first or upgrade with the Extra App Connections add-on."
      : "";

  const instagramBlockedReason =
    !hasExtraAppConnectionsAddon && isWaConnected && !isIgConnected
      ? "Your base plan includes 1 app connection (WhatsApp is currently connected). Disconnect WhatsApp first or upgrade with the Extra App Connections add-on."
      : "";

  const connectedCount = (isWaConnected ? 1 : 0) + (isIgConnected ? 1 : 0);
  const maxConnections = hasExtraAppConnectionsAddon ? 2 : 1;

  return (
    <div className="min-h-full bg-bg-main">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 space-y-4">
        {/* Page Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-[22px] sm:text-[24px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.02em] leading-tight">
              Messaging Channels
            </h1>
            <p className="text-[12.5px] text-[#64748B] dark:text-text-secondary mt-0.5">
              Connect and manage your organization&apos;s official WhatsApp Business and Instagram Professional channels.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={fetchChannelStatuses}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12px] font-semibold bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main text-[#1E293B] dark:text-text-primary hover:bg-[#F8FAFC] shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/whatsapp")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12px] font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition cursor-pointer shadow-[0_2px_8px_rgba(37,99,235,0.28)]"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Open Unified Inbox</span>
            </button>
          </div>
        </header>

        {/* Return-to-task banner */}
        {returnTo && isWaConnected && (
          <div className="rounded-[16px] bg-emerald-500/10 border border-emerald-500/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 font-medium">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
              <span>WhatsApp is connected! You can now continue where you left off.</span>
            </div>
            <button
              type="button"
              onClick={() => navigate(returnTo)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer shrink-0"
            >
              <span>Return to Task</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Plan Entitlement Banner */}
        <div className="rounded-[16px] bg-gradient-to-r from-[#F0F5FF] via-[#F8FAFC] to-[#EBF1FF] dark:from-[#131C2E] dark:to-[#1B2840] border border-[#E2E8F0] dark:border-border-main px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_2px_10px_-2px_rgba(30,64,175,0.04)]">
          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-white/80 dark:bg-blue-500/15 border border-[#E2E8F0] dark:border-blue-500/20 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5 fill-[#2563EB] text-[#2563EB]" />
            </div>
            <div>
              <h2 className="text-[13px] font-bold text-[#111827] dark:text-text-primary">
                Plan Channel Allowance:{" "}
                <span className="text-[#2563EB] dark:text-blue-400">
                  {connectedCount - Number(Boolean(waPaused)) - Number(Boolean(igPaused))} of {maxConnections} active
                </span>
              </h2>
              <p className="text-[11.5px] text-[#64748B] dark:text-text-secondary mt-0.5">
                {hasExtraAppConnectionsAddon
                  ? "Extra App Connections add-on is active, allowing both WhatsApp Business and Instagram Professional simultaneously."
                  : "Base Plan (1 Channel) allows either WhatsApp or Instagram. Extra App Connections add-on allows both."}
              </p>
            </div>
          </div>

          {!hasExtraAppConnectionsAddon && isManager && (
            <button
              type="button"
              onClick={() => navigate("/billing")}
              className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[12px] font-semibold bg-[#EFF6FF] hover:bg-[#E0E9FF] dark:bg-blue-500/15 text-[#1D4ED8] dark:text-blue-300 border border-[#E2E8F0] dark:border-blue-500/20 transition cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span>Upgrade Plan</span>
            </button>
          )}
        </div>

        {!isManager && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 px-4 py-3 flex items-center gap-2.5 text-xs text-amber-700 dark:text-amber-300">
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              Channel connections are managed at the organization level. Only a Sales Manager or Organization Owner can connect, switch, or disconnect channels.
            </span>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-600 dark:text-rose-400">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchChannelStatuses}
              className="font-semibold underline cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Channel Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* WhatsApp Business Card */}
          <div className="rounded-[16px] bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main p-6 flex flex-col justify-between gap-5 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)]">
            <div className="space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-full bg-[#ECFDF5] dark:bg-emerald-500/15 flex items-center justify-center shrink-0">
                  <WhatsAppBadgeIcon className="w-9 h-9" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h3 className="text-[16px] font-bold text-[#111827] dark:text-text-primary">
                      WhatsApp Business
                    </h3>
                    <StatusBadge state={waState} />
                  </div>
                  <p className="text-[12px] text-[#64748B] dark:text-text-secondary mt-0.5">
                    {waPaused ? "This connection is paused. Purchase Extra App Connections to restore access." : isWaConnected
                      ? "Your official WhatsApp Business number is connected and ready."
                      : "Organization-level Meta Embedded Signup & Coexistence"}
                  </p>
                </div>
              </div>

              {/* Connected Details or Setup Prerequisites */}
              {isWaConnected ? (
                <div className="space-y-3.5">
                  <div className="rounded-xl bg-[#ECFDF5]/60 dark:bg-emerald-500/10 border border-[#D1FAE5] dark:border-emerald-500/20 p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="text-[#475569] dark:text-text-secondary flex items-center gap-2">
                        <Phone className="w-4 h-4 text-[#0F9D78]" />
                        <span>Business Phone</span>
                      </span>
                      <span className="font-bold text-[#111827] dark:text-text-primary">
                        {waSession?.phone ||
                          waSession?.displayPhoneNumber ||
                          waSession?.displayPhone ||
                          waSession?.connectedPhone ||
                          "Connected"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="text-[#475569] dark:text-text-secondary flex items-center gap-2">
                        <RefreshCw className="w-4 h-4 text-[#0F9D78]" />
                        <span>Sync Status</span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#0B7D61] dark:bg-emerald-500/15 dark:text-emerald-300 text-[11.5px] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {waSession?.status === "syncing"
                          ? "Syncing chat history..."
                          : "Active & synced"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="text-[#475569] dark:text-text-secondary flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-[#0F9D78]" />
                        <span>Scope</span>
                      </span>
                      <span className="font-bold text-[#111827] dark:text-text-primary">
                        Shared across organization
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#ECFDF5] dark:bg-emerald-500/10 border border-[#D1FAE5] dark:border-emerald-500/20 p-3.5 flex items-center gap-3">
                    <ShieldCheck className="w-6 h-6 text-[#0F9D78] shrink-0" />
                    <div>
                      <div className="text-[12.5px] font-bold text-[#111827] dark:text-text-primary">
                        Official Connection
                      </div>
                      <div className="text-[11.5px] text-[#475569] dark:text-text-secondary">
                        Connected via Meta Embedded Signup &amp; Coexistence
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-[13px] font-bold text-[#111827] dark:text-text-primary">
                    Setup Prerequisites:
                  </p>
                  <ul className="space-y-2 text-[12px] text-[#475569] dark:text-text-secondary">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#60A5FA] shrink-0" />
                      <span>A Meta Business Portfolio with admin access</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#60A5FA] shrink-0" />
                      <span>An active phone number for WhatsApp Business</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#60A5FA] shrink-0" />
                      <span>Pop-ups enabled for Meta Embedded Signup</span>
                    </li>
                  </ul>
                </div>
              )}

              {whatsappBlockedReason && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 text-xs text-amber-700 dark:text-amber-300 space-y-2">
                  <p>{whatsappBlockedReason}</p>
                  {isManager && (
                    <button
                      type="button"
                      onClick={() => navigate("/billing")}
                      className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
                    >
                      Manage Add-ons in Billing <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className={`pt-2 flex items-center gap-3 ${isWaConnected && isManager ? "justify-start" : "justify-center"}`}>
              {isManager ? (
                <WhatsAppConnectButton
                  connectedAccount={isWaConnected ? waSession : null}
                  onConnected={() => fetchChannelStatuses()}
                  onDisconnect={() => fetchChannelStatuses()}
                  disabledReason={whatsappBlockedReason}
                />
              ) : (
                <span className="text-xs text-[#64748B] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  Managed by your Sales Manager
                </span>
              )}
            </div>
          </div>

          {/* Instagram Professional Card */}
          <div className="rounded-[16px] bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main p-6 flex flex-col justify-between gap-5 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)]">
            <div className="space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0">
                  <InstagramBadgeIcon className="w-11 h-11" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h3 className="text-[16px] font-bold text-[#111827] dark:text-text-primary">
                      Instagram Professional
                    </h3>
                    <StatusBadge state={igState} />
                  </div>
                  <p className="text-[12px] text-[#64748B] dark:text-text-secondary mt-0.5">
                    {igPaused
                      ? "This connection is paused. Purchase Extra App Connections to restore access."
                      : isIgConnected
                      ? "Your Instagram Professional account is connected and ready."
                      : "Connect your Instagram Professional account for DMs & comments."}
                  </p>
                </div>
              </div>

              {isIgConnected && igAccount ? (
                <div className="space-y-3.5">
                  <div className="rounded-xl bg-[#EFF6FF]/70 dark:bg-blue-500/10 border border-[#DBEAFE] dark:border-blue-500/20 p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="text-[#475569] dark:text-text-secondary flex items-center gap-2">
                        <AtSign className="w-4 h-4 text-[#2563EB]" />
                        <span>Connected Account</span>
                      </span>
                      <span className="font-bold text-[#111827] dark:text-text-primary">
                        @{igAccount.username || igAccount.name || "Instagram"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="text-[#475569] dark:text-text-secondary flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#2563EB]" />
                        <span>Capabilities</span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] dark:bg-blue-500/15 dark:text-blue-300 text-[11.5px] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        DMs, Comments &amp; Automation
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="text-[#475569] dark:text-text-secondary flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-[#2563EB]" />
                        <span>Scope</span>
                      </span>
                      <span className="font-bold text-[#111827] dark:text-text-primary">
                        Shared across organization
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#EFF6FF] dark:bg-blue-500/10 border border-[#DBEAFE] dark:border-blue-500/20 p-3.5 flex items-center gap-3">
                    <ShieldCheck className="w-6 h-6 text-[#2563EB] shrink-0" />
                    <div>
                      <div className="text-[12.5px] font-bold text-[#111827] dark:text-text-primary">
                        Official Connection
                      </div>
                      <div className="text-[11.5px] text-[#475569] dark:text-text-secondary">
                        Connected via Meta Graph API &amp; Instagram Messaging
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <p className="text-[13px] font-bold text-[#111827] dark:text-text-primary mb-2.5">
                      Setup Prerequisites:
                    </p>
                    <ul className="space-y-2 text-[12px] text-[#475569] dark:text-text-secondary">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#60A5FA] shrink-0" />
                        <span>Instagram Professional (Business or Creator) account</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#60A5FA] shrink-0" />
                        <span>Linked Facebook Page</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#60A5FA] shrink-0" />
                        <span>Grant message and comment permissions during Meta login</span>
                      </li>
                    </ul>
                  </div>

                  {/* 3-Column Feature Strip */}
                  <div className="rounded-xl bg-[#EFF6FF] dark:bg-bg-secondary/40 border border-[#E2E8F0] dark:border-border-main grid grid-cols-3 divide-x divide-[#E2E8F0] dark:divide-border-main py-2.5 px-2 text-center">
                    <div className="flex items-center justify-center gap-1.5 px-1">
                      <span className="w-6 h-6 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                        <MessageCircle className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-[12px] font-semibold text-[#111827] dark:text-text-primary">
                        DMs
                      </span>
                    </div>
                    <div className="flex items-center justify-center gap-1.5 px-1">
                      <span className="w-6 h-6 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                        <MessageSquare className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-[12px] font-semibold text-[#111827] dark:text-text-primary">
                        Comments
                      </span>
                    </div>
                    <div className="flex items-center justify-center gap-1.5 px-1">
                      <span className="w-6 h-6 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                        <Bot className="w-3.5 h-3.5" />
                      </span>
                      <div className="text-left leading-tight">
                        <div className="text-[11.5px] font-semibold text-[#111827] dark:text-text-primary">
                          Automation
                        </div>
                        <div className="text-[10px] text-[#64748B]">(No Publishing)</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {instagramBlockedReason && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 text-xs text-amber-700 dark:text-amber-300 space-y-2">
                  <p>{instagramBlockedReason}</p>
                  {isManager && (
                    <button
                      type="button"
                      onClick={() => navigate("/billing")}
                      className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
                    >
                      Manage Add-ons in Billing <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className={`pt-2 flex items-center gap-3 ${isIgConnected && isManager ? "justify-start" : "justify-center"}`}>
              {isManager ? (
                <InstagramConnectButton
                  onConnected={() => fetchChannelStatuses()}
                  onDisconnect={() => fetchChannelStatuses()}
                  onStatusChange={(connected) => setIsIgConnected(connected)}
                  disabledReason={instagramBlockedReason}
                />
              ) : (
                <span className="text-xs text-[#64748B] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-blue-500" />
                  Managed by your Sales Manager
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
