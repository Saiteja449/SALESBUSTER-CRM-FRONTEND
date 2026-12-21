import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import {
  CalendarCheck,
  CalendarPlus,
  Check,
  Crown,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { useAuth } from "../../auth/AuthContext.jsx";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import { getAuthToken } from "../../billing/cashfreeCheckout.js";
import CallRecordingSeats from "../../billing/components/CallRecordingSeats.jsx";
import {
  ChannelActivityCard,
  GreetingBanner,
  RecentTasksCard,
  SalesPipelineCard,
  SparklineKpiCard,
  formatNumber,
} from "./DashboardShared.jsx";
import {
  AiRobotIllustration,
  GoldCoinsIllustration,
  InstagramBadgeIcon,
  WhatsAppBadgeIcon,
} from "../../../shared/components/DashboardIllustrations.jsx";
import RootCauseAlertStrip from "./RootCauseAlertStrip.jsx";

const AVATAR_COLORS = [
  "bg-blue-600 text-white",
  "bg-blue-600 text-white",
  "bg-emerald-600 text-white",
  "bg-amber-600 text-white",
  "bg-blue-600 text-white",
];

function getInitials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || "U"
  );
}

const PILL_BTN =
  "inline-flex items-center justify-center gap-1 px-4 py-1.5 rounded-full bg-[#EFF6FF] hover:bg-[#E0E9FF] dark:bg-blue-500/15 dark:hover:bg-blue-500/25 border border-[#E2E8F0] dark:border-blue-500/20 text-[#1E3A8A] dark:text-blue-300 text-[12px] font-semibold transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap";

export default function ManagerDashboard({
  stats,
  orgWaStatus,
  waError,
  subscriptionSummary,
  onOpenAddUser,
  onNavigate,
}) {
  const {
    currentUser,
    organization,
    usedSeats = 0,
    totalSeats = 5,
  } = useAuth();

  const [walletBalance, setWalletBalance] = useState(null);
  const [igConnected, setIgConnected] = useState(false);

  const fetchWalletAndIg = useCallback(async () => {
    try {
      const [walletRes, igRes] = await Promise.allSettled([
        axios.get(API_ENDPOINTS.WALLET.SUMMARY),
        axios.get(API_ENDPOINTS.INSTAGRAM.STATUS),
      ]);

      if (walletRes.status === "fulfilled") {
        const data = walletRes.value.data?.data || walletRes.value.data;
        const bal =
          typeof data?.aiWallet?.balanceInr === "number"
            ? data.aiWallet.balanceInr
            : typeof data?.balanceInr === "number"
              ? data.balanceInr
              : typeof data?.balance === "number"
                ? data.balance
                : null;
        if (bal !== null) setWalletBalance(bal);
      }

      if (igRes.status === "fulfilled" && igRes.value.data?.success) {
        setIgConnected(Boolean(igRes.value.data.isConnected));
      }
    } catch {
      // Non-blocking secondary status fetch
    }
  }, []);

  useEffect(() => {
    fetchWalletAndIg();
  }, [fetchWalletAndIg]);

  const isWaConnected = Boolean(
    !waError &&
    orgWaStatus &&
    (orgWaStatus.status === "connected" || orgWaStatus.status === "syncing"),
  );

  const performers = stats.performersList || [];
  const visibleTeam = performers.slice(0, 4);
  const extraTeamCount = Math.max(0, performers.length - visibleTeam.length);

  const followupsDueCount =
    (stats.todaysFollowupsCount || 0) + (stats.overdueFollowupsCount || 0);
  const newInquiriesCount =
    stats.newInquiriesCount ?? (stats.newLeadsList?.length || 0);

  const isFreeTrial = subscriptionSummary?.kind === "trial";
  const planName = isFreeTrial
    ? "Free Trial"
    : organization?.planName || subscriptionSummary?.title || "Basic Plan";
  const planPrice = isFreeTrial
    ? "₹0 · Free trial"
    : organization?.planPriceInr != null
      ? `₹${formatNumber(organization.planPriceInr)} / Month`
      : "₹5,995 / Month";

  return (
    <div className="space-y-3.5">
      {/* 1. Greeting Banner */}
      <GreetingBanner
        name={currentUser?.name || "Admin"}
        subtitle="Here's what's happening with your team today."
        variant="manager"
      />

      {/* 2. 4 KPI Sparkline Cards */}
      <section aria-label="Team Summary Metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <SparklineKpiCard
            label="Total Contacts"
            value={formatNumber(stats.totalLeads || 0)}
            trendValue="12%"
            trendDirection="up"
            theme="blue"
            icon={Users}
            onClick={() => onNavigate("/leads/new")}
          />
          <SparklineKpiCard
            label="New Inquiries"
            value={formatNumber(newInquiriesCount)}
            trendValue="18%"
            trendDirection="up"
            theme="purple"
            icon={CalendarPlus}
            onClick={() => onNavigate("/leads/new")}
          />
          <SparklineKpiCard
            label="Follow-ups Due"
            value={formatNumber(followupsDueCount)}
            trendValue="6%"
            trendDirection="down"
            theme="amber"
            icon={CalendarCheck}
            onClick={() => onNavigate("/followups")}
          />
          <SparklineKpiCard
            label="Conversion Rate"
            value={`${stats.conversionRate || 0}%`}
            trendValue="2.1%"
            trendDirection="up"
            theme="emerald"
            icon={TrendingUp}
            onClick={() => onNavigate("/leads/converted")}
          />
        </div>
      </section>

      {/* Top Root Causes Teaser Strip */}
      <RootCauseAlertStrip
        dateRange={stats.dateRange || "30d"}
        customDateRange={stats.customDateRange}
        onNavigate={onNavigate}
      />

      <section aria-label="Account and AI Controls">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* AI Wallet Credits */}
          <div className="relative overflow-hidden bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] p-4 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05),0_1px_3px_0_rgba(15,23,42,0.03)] flex flex-col justify-between min-h-[164px]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#EFF6FF] dark:bg-blue-500/15 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
                <Wallet className="w-3.5 h-3.5" />
              </div>
              <span className="text-[13px] font-bold text-[#111827] dark:text-text-primary truncate">
                AI Wallet Credits
              </span>
            </div>

            <div className="my-2">
              <div className="text-[22px] font-bold text-[#111827] dark:text-text-primary tabular-nums leading-tight">
                {walletBalance == null
                  ? "—"
                  : `₹${formatNumber(walletBalance)}`}
              </div>
              <div className="text-[11.5px] font-medium text-[#64748B] dark:text-text-secondary mt-0.5">
                {walletBalance == null
                  ? "Balance unavailable"
                  : "Available AI wallet balance"}
              </div>
            </div>

            <div className="flex items-end justify-between gap-2">
              <button
                type="button"
                onClick={() => onNavigate("/wallet")}
                className={PILL_BTN}
              >
                Manage Wallet →
              </button>
              <GoldCoinsIllustration className="w-12 h-12 -mb-1 -mr-1 shrink-0" />
            </div>
          </div>

          {/* App Connections */}
          <div className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] p-4 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05),0_1px_3px_0_rgba(15,23,42,0.03)] flex flex-col justify-between min-h-[164px]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#EFF6FF] dark:bg-blue-500/15 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
                <Users className="w-3.5 h-3.5" />
              </div>
              <span className="text-[13px] font-bold text-[#111827] dark:text-text-primary truncate">
                App Connections
              </span>
            </div>

            <div className="flex items-center justify-around gap-2 my-2">
              <div className="flex flex-col items-center gap-1">
                <WhatsAppBadgeIcon className="w-8 h-8" />
                <span
                  className={`inline-flex items-center gap-0.5 text-[10.5px] font-semibold ${
                    isWaConnected
                      ? "text-[#0F9D78] dark:text-emerald-400"
                      : "text-[#64748B] dark:text-text-secondary"
                  }`}
                >
                  {isWaConnected && <Check className="w-3 h-3 stroke-[2.5]" />}
                  {isWaConnected ? "Connected" : "Offline"}
                </span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <InstagramBadgeIcon className="w-8 h-8" />
                <span
                  className={`inline-flex items-center gap-0.5 text-[10.5px] font-semibold ${
                    igConnected
                      ? "text-[#0F9D78] dark:text-emerald-400"
                      : "text-[#64748B] dark:text-text-secondary"
                  }`}
                >
                  {igConnected && <Check className="w-3 h-3 stroke-[2.5]" />}
                  {igConnected ? "Connected" : "Offline"}
                </span>
              </div>
            </div>

            <div className="flex items-end justify-between gap-2">
              <button
                type="button"
                onClick={() => onNavigate("/channels")}
                className={`${PILL_BTN} w-full`}
              >
                Manage Connections →
              </button>
            </div>
          </div>

          {/* Subscription Plan */}
          <div className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] p-4 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05),0_1px_3px_0_rgba(15,23,42,0.03)] flex flex-col justify-between min-h-[164px]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#FEF3C7] dark:bg-amber-500/15 text-[#D97706] dark:text-amber-400 flex items-center justify-center shrink-0">
                <Crown className="w-3.5 h-3.5" />
              </div>
              <span className="text-[13px] font-bold text-[#111827] dark:text-text-primary truncate">
                Subscription Plan
              </span>
            </div>

            <div className="text-left my-1">
              <div className="text-[14.5px] font-bold text-[#111827] dark:text-text-primary truncate">
                {planName}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold ${
                    isFreeTrial
                      ? "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                      : "bg-[#ECFDF5] text-[#0B7D61] dark:bg-emerald-500/15 dark:text-emerald-300"
                  }`}
                >
                  <Check className="w-2.5 h-2.5 stroke-[2.5]" />
                  {isFreeTrial ? "Free Trial" : "Active"}
                </span>
                {isFreeTrial && subscriptionSummary.daysRemaining != null && (
                  <span className="text-[10.5px] font-medium text-[#64748B] dark:text-text-secondary">
                    {subscriptionSummary.daysRemaining}{" "}
                    {subscriptionSummary.daysRemaining === 1 ? "day" : "days"}{" "}
                    left
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-end justify-between gap-2">
              <button
                type="button"
                onClick={() => onNavigate("/billing")}
                className={PILL_BTN}
              >
                View Plan →
              </button>

              <svg
                viewBox="0 0 120 80"
                className="w-24 h-12 shrink-0 -mb-1"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id="walletGold"
                    x1="15"
                    y1="10"
                    x2="105"
                    y2="70"
                  >
                    <stop offset="0%" stopColor="#FEF08A" />
                    <stop offset="55%" stopColor="#FACC15" />
                    <stop offset="100%" stopColor="#EAB308" />
                  </linearGradient>

                  <linearGradient
                    id="walletCoin"
                    x1="42"
                    y1="18"
                    x2="78"
                    y2="58"
                  >
                    <stop offset="0%" stopColor="#FFFDE7" />
                    <stop offset="100%" stopColor="#FDE68A" />
                  </linearGradient>
                </defs>

                <g transform="rotate(-9 60 40)">
                  {/* Back card */}
                  <rect
                    x="10"
                    y="19"
                    width="98"
                    height="51"
                    rx="9"
                    fill="#0F766E"
                  />

                  {/* Main card */}
                  <rect
                    x="10"
                    y="11"
                    width="98"
                    height="53"
                    rx="9"
                    fill="url(#walletGold)"
                    stroke="#B45309"
                    strokeWidth="1.5"
                  />

                  {/* Inner border */}
                  <rect
                    x="16"
                    y="17"
                    width="86"
                    height="41"
                    rx="6"
                    stroke="#0F766E"
                    strokeWidth="1.5"
                    opacity=".65"
                  />

                  {/* Decorative lines */}
                  <path
                    d="M23 25 H39 M23 30 H33"
                    stroke="#B45309"
                    strokeWidth="2"
                    strokeLinecap="round"
                    opacity=".5"
                  />

                  {/* Coin */}
                  <circle cx="65" cy="38" r="19" fill="#B45309" opacity=".25" />
                  <circle
                    cx="63"
                    cy="35"
                    r="19"
                    fill="url(#walletCoin)"
                    stroke="#0F766E"
                    strokeWidth="2.5"
                  />

                  <circle
                    cx="63"
                    cy="35"
                    r="14.5"
                    stroke="#D97706"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />

                  <text
                    x="63"
                    y="43"
                    textAnchor="middle"
                    fontSize="25"
                    fontWeight="700"
                    fill="#0F766E"
                  >
                    ₹
                  </text>

                  {/* Shine */}
                  <path
                    d="M45 15 Q55 11 68 13"
                    stroke="white"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    opacity=".8"
                  />
                </g>

                {/* Sparkles */}
                <path
                  d="M110 10 L112 15 L117 17 L112 19 L110 24 L108 19 L103 17 L108 15 Z"
                  fill="#F59E0B"
                />
              </svg>
            </div>
          </div>

          {/* AI Controls */}
          <div className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] p-4 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05),0_1px_3px_0_rgba(15,23,42,0.03)] flex flex-col justify-between min-h-[164px]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#1E40AF] to-[#7C3AED] text-white flex items-center justify-center text-[11px] font-extrabold tracking-tight shrink-0 shadow-xs">
                AI
              </div>
              <span className="text-[13px] font-bold text-[#111827] dark:text-text-primary truncate">
                AI Controls
              </span>
            </div>

            <p className="text-[11.5px] leading-relaxed text-[#64748B] dark:text-text-secondary my-2">
              Configure AI features, limits and response behaviour.
            </p>

            <div className="flex items-end justify-between gap-2">
              <button
                type="button"
                onClick={() => onNavigate("/whatsapp/automations")}
                className={PILL_BTN}
              >
                Configure →
              </button>
              <AiRobotIllustration className="w-24 h-16 shrink-0 -mb-2 -mr-1" />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Sales Pipeline + Recent Follow-up Tasks */}
      <section aria-label="Pipeline and Follow-ups">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          <SalesPipelineCard
            title="Sales Pipeline"
            statusBreakdown={
              stats.allTimeStatusBreakdown || stats.statusBreakdown || []
            }
            onViewDetails={() => onNavigate("/leads/new")}
          />
          <RecentTasksCard
            title="Recent Follow-up Tasks"
            tasks={stats.dueFollowups || []}
            onViewAll={() => onNavigate("/followups")}
            onSelectTask={(item) =>
              onNavigate(
                item?.leadId ? `/lead-details/${item.leadId}` : "/followups",
              )
            }
          />
        </div>
      </section>

      {/* 4. Channel Activity + Team Snapshot */}
      <section aria-label="Channels and Team">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          <ChannelActivityCard
            leadSourceData={stats.leadSourceData || []}
            callsSummary={stats.callsSummary || {}}
            onChannelClick={(route) => onNavigate(route)}
          />

          <div className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] p-5 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05),0_1px_3px_0_rgba(15,23,42,0.03)] flex flex-col justify-between">
            <h3 className="text-[15px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.01em] mb-3">
              Team Snapshot
            </h3>

            <div className="flex items-center justify-between gap-4">
              {/* Overlapping Avatars + +N */}
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  {visibleTeam.length > 0 ? (
                    visibleTeam.map((rep, idx) => (
                      <button
                        key={rep.id || idx}
                        type="button"
                        title={rep.name}
                        onClick={() => onNavigate(`/salesperson/${rep.id}`)}
                        className={`w-11 h-11 rounded-full ring-2 ring-white dark:ring-bg-card flex items-center justify-center text-xs font-bold shadow-xs cursor-pointer transition-transform hover:-translate-y-0.5 ${
                          AVATAR_COLORS[idx % AVATAR_COLORS.length]
                        }`}
                      >
                        {getInitials(rep.name)}
                      </button>
                    ))
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenAddUser}
                      className="w-11 h-11 rounded-full ring-2 ring-white dark:ring-bg-card bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center text-sm font-bold cursor-pointer"
                    >
                      +
                    </button>
                  )}
                </div>
                {extraTeamCount > 0 && (
                  <span className="w-10 h-10 rounded-full bg-[#F1F5F9] dark:bg-bg-secondary text-[#1E293B] dark:text-text-primary flex items-center justify-center text-xs font-bold">
                    +{extraTeamCount}
                  </span>
                )}
              </div>

              {/* Seats Used & Manage Team */}
              <div className="flex flex-col items-center text-center shrink-0">
                <div className="w-7 h-7 rounded-lg bg-[#EFF6FF] dark:bg-blue-500/15 text-[#2563EB] dark:text-blue-400 flex items-center justify-center mb-1">
                  <Users className="w-3.5 h-3.5" />
                </div>
                <div className="text-[17px] font-bold text-[#111827] dark:text-text-primary leading-tight tabular-nums">
                  {usedSeats}/{totalSeats}
                </div>
                <div className="text-[11px] font-medium text-[#64748B] dark:text-text-secondary">
                  Seats Used
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("/performance")}
                  className="mt-1 text-[11.5px] font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
                >
                  Manage Team →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
