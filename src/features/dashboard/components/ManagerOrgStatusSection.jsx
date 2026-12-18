import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Wallet,
  Users,
  ArrowUpRight,
  Loader2,
  AlertTriangle,
  RefreshCw,
  Plug,
  MessageCircle,
} from "lucide-react";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import { useAuth } from "../../auth/AuthContext.jsx";

const InstagramIcon = ({ className = "w-4 h-4" }) => (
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

export default function ManagerOrgStatusSection({
  orgWaStatus = null,
  waLoading = false,
  waError = "",
  onRefreshWa,
}) {
  const navigate = useNavigate();
  const {
    usedSeats = 0,
    totalSeats = 1,
    hasExtraAppConnectionsAddon,
  } = useAuth();

  const [walletLoading, setWalletLoading] = useState(true);
  const [walletError, setWalletError] = useState(false);
  const [walletBalance, setWalletBalance] = useState(null);

  const [igLoading, setIgLoading] = useState(true);
  const [igError, setIgError] = useState(false);
  const [igStatus, setIgStatus] = useState({ isConnected: false, account: null });

  const fetchWallet = useCallback(async () => {
    setWalletLoading(true);
    setWalletError(false);
    try {
      const res = await axios.get(API_ENDPOINTS.WALLET.SUMMARY);
      const data = res.data?.data || res.data;
      const bal =
        typeof data?.aiWallet?.balanceInr === "number"
          ? data.aiWallet.balanceInr
          : typeof data?.balanceInr === "number"
            ? data.balanceInr
            : typeof data?.balance === "number"
              ? data.balance
              : null;
      if (bal === null) {
        setWalletError(true);
      } else {
        setWalletBalance(bal);
      }
    } catch {
      setWalletError(true);
    } finally {
      setWalletLoading(false);
    }
  }, []);

  const fetchInstagram = useCallback(async () => {
    setIgLoading(true);
    setIgError(false);
    try {
      const res = await axios.get(API_ENDPOINTS.INSTAGRAM.STATUS);
      if (res.data?.success) {
        setIgStatus({
          isConnected: Boolean(res.data.isConnected),
          account: res.data.account || null,
        });
      } else {
        setIgError(true);
      }
    } catch {
      setIgError(true);
    } finally {
      setIgLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWallet();
    fetchInstagram();
  }, [fetchWallet, fetchInstagram]);

  const handleRetryChannels = () => {
    if (waError && onRefreshWa) onRefreshWa();
    if (igError) fetchInstagram();
  };

  const isWaConnected = Boolean(
    !waError &&
      orgWaStatus &&
      (orgWaStatus.status === "connected" || orgWaStatus.status === "syncing")
  );
  const isIgConnected = Boolean(!igError && igStatus.isConnected);

  const connectedCount = (isWaConnected ? 1 : 0) + (isIgConnected ? 1 : 0);
  const maxConnections = hasExtraAppConnectionsAddon ? 2 : 1;

  const remainingSeats = Math.max(0, totalSeats - usedSeats);
  const igAccountName = igStatus.account?.username
    ? `@${igStatus.account.username}`
    : igStatus.account?.name || "Connected";
  const waStatusLabel = waError
    ? "Status unavailable"
    : waLoading
      ? "Checking…"
      : orgWaStatus?.status === "syncing"
        ? "Syncing"
        : isWaConnected
          ? "Connected"
          : "Not connected";
  const igStatusLabel = igError
    ? "Status unavailable"
    : igLoading
      ? "Checking…"
      : isIgConnected
        ? igAccountName
        : "Not connected";
  // Determine channel alert state
  const hasChannelStatusError = Boolean(waError || igError);
  let channelAlert = null;

  if (!waLoading && !igLoading) {
    if (hasChannelStatusError) {
      channelAlert = {
        tone: "amber",
        title: "Channel status unavailable",
        message: "Could not verify one or more channel connections.",
        actionLabel: "Retry",
        onAction: handleRetryChannels,
      };
    } else if (!hasExtraAppConnectionsAddon) {
      if (connectedCount === 0) {
        channelAlert = {
          tone: "amber",
          title: "No messaging channel connected",
          message:
            "Your base plan includes 1 app connection (WhatsApp or Instagram). Connect a channel to start messaging.",
          actionLabel: "Go to Channels",
          onAction: () => navigate("/channels"),
        };
      }
    } else {
      // Extra App Connections add-on active (up to 2 channels)
      if (!isWaConnected && !isIgConnected) {
        channelAlert = {
          tone: "amber",
          title: "WhatsApp and Instagram are not connected",
          message:
            "Your plan supports both channels. Connect WhatsApp Business and Instagram Professional in Channels.",
          actionLabel: "Go to Channels",
          onAction: () => navigate("/channels"),
        };
      } else if (!isWaConnected) {
        channelAlert = {
          tone: "amber",
          title: "Organization WhatsApp is not connected",
          message:
            "Your shared WhatsApp Business line is offline. Connect or reconnect it in Channels.",
          actionLabel: "Go to Channels",
          onAction: () => navigate("/channels"),
        };
      } else if (!isIgConnected) {
        channelAlert = {
          tone: "amber",
          title: "Instagram is not connected",
          message:
            "Your plan includes a second channel. Connect Instagram Professional in Channels.",
          actionLabel: "Go to Channels",
          onAction: () => navigate("/channels"),
        };
      }
    }
  }

  return (
    <section aria-label="Organization status" className="space-y-3">
      {/* Channel Allowance & Single Prominent Alert */}
      <div className="rounded-xl bg-bg-card border border-border-main px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Plug className="w-4 h-4 text-text-secondary shrink-0" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-text-primary">
                Messaging channels
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-bg-secondary text-text-secondary border border-border-main">
                <Plug className="w-3 h-3" />
                {hasChannelStatusError ? "—" : connectedCount} of {maxConnections} included channel{maxConnections === 1 ? "" : "s"} connected
              </span>
              <span className="text-[10px] font-medium text-text-secondary">
                {hasExtraAppConnectionsAddon ? "Extra connection add-on active" : "Base plan · 1 connection"}
              </span>
            </div>
            <p className="text-xs text-text-secondary mt-0.5">
              One place to check your organization’s messaging connections.
            </p>
          </div>
        </div>

      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {[{
          label: "WhatsApp",
          status: waStatusLabel,
          connected: isWaConnected,
          loading: waLoading,
          error: Boolean(waError),
          icon: <MessageCircle className="w-4 h-4" />,
          color: "text-emerald-600 bg-emerald-500/10",
        }, {
          label: "Instagram",
          status: igStatusLabel,
          connected: isIgConnected,
          loading: igLoading,
          error: igError,
          icon: <InstagramIcon />,
          color: "text-blue-500 bg-blue-500/10",
        }].map((channel) => (
          <div key={channel.label} className="rounded-xl bg-bg-card border border-border-main px-4 py-3 flex items-center gap-3 min-w-0">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${channel.color}`}>
              {channel.icon}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium text-text-secondary">{channel.label}</p>
              <p className={`text-sm font-bold truncate ${channel.error ? "text-amber-600 dark:text-amber-400" : "text-text-primary"}`}>
                {channel.loading ? <Loader2 className="w-3.5 h-3.5 animate-spin inline" /> : channel.status}
              </p>
            </div>
            <span className={`text-[10px] font-semibold px-2 py-1 rounded-full shrink-0 ${channel.error ? "bg-amber-500/10 text-amber-700 dark:text-amber-300" : channel.connected ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-bg-secondary text-text-secondary"}`}>
              {channel.error ? "Check status" : channel.connected ? "Online" : "Not connected"}
            </span>
          </div>
        ))}
      </div>

      {/* Single channel alert, shown only when action is needed */}
      {channelAlert && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-text-primary">{channelAlert.title}</p>
              <p className="text-xs text-text-secondary mt-0.5">{channelAlert.message}</p>
            </div>
          </div>
          <button type="button" onClick={channelAlert.onAction} className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/30 transition cursor-pointer">
            {hasChannelStatusError && <RefreshCw className="w-3.5 h-3.5" />}
            <span>{channelAlert.actionLabel}</span>
            {!hasChannelStatusError && <ArrowUpRight className="w-3.5 h-3.5" />}
          </button>
        </div>
      )}

      {/* Organization resources */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* AI Wallet Balance */}
        <div className="rounded-xl bg-bg-card border border-border-main px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-text-secondary">
                AI Wallet
              </p>
              <p className="text-sm font-bold text-text-primary truncate">
                {walletLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin inline" />
                ) : walletError ? (
                  <span className="text-amber-600 dark:text-amber-400 text-xs font-semibold">
                    Status unavailable
                  </span>
                ) : (
                  `₹${Number(walletBalance).toLocaleString("en-IN", {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 2,
                  })}`
                )}
              </p>
            </div>
          </div>
          {walletError ? (
            <button
              type="button"
              onClick={fetchWallet}
              className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate("/wallet")}
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-0.5 shrink-0 cursor-pointer"
            >
              <span>Wallet</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Team Seat Usage */}
        <div className="rounded-xl bg-bg-card border border-border-main px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-text-secondary">
                Team Seats
              </p>
              <p className="text-sm font-bold text-text-primary truncate">
                {usedSeats} / {totalSeats} · {remainingSeats} remaining
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate("/performance")}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
            >
              <span>Team</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => navigate("/billing")}
              className="text-xs font-semibold text-text-secondary hover:text-text-primary hover:underline cursor-pointer"
            >
              Billing
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
