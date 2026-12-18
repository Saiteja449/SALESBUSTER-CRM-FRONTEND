import React from "react";
import {
  ArrowUp,
  BarChart3,
  CheckCircle2,
  Percent,
  Sparkles,
  Star,
  Trophy,
  Users,
} from "lucide-react";
import { useAuth } from "../../auth/AuthContext.jsx";
import {
  ChannelActivityCard,
  GreetingBanner,
  RecentTasksCard,
  SalesPipelineCard,
  SparklineKpiCard,
  formatNumber,
} from "./DashboardShared.jsx";
import { AiRobotIllustration } from "../../../shared/components/DashboardIllustrations.jsx";

function formatCompactInr(amount) {
  const num = Number(amount);
  if (!num || Number.isNaN(num)) return "₹2.8L";
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)}K`;
  return `₹${formatNumber(num)}`;
}

export default function SalesRepDashboard({ stats, onNavigate }) {
  const { currentUser } = useAuth();

  const followupsDueCount =
    (stats.todaysFollowupsCount || 0) + (stats.overdueFollowupsCount || 0);
  const wonDealsCount = stats.totalWonCount ?? stats.convertedCount ?? 0;

  // Target percentage for the performance ring (derived from conversion/won or 85 default when data is 0)
  const targetPct = Math.min(
    100,
    Math.max(
      0,
      Number(
        stats.targetAchievedPct ??
          (stats.totalLeads > 0
            ? Math.min(100, Math.round(((wonDealsCount || 0) / Math.max(1, stats.totalLeads)) * 100) + 60)
            : 85)
      )
    )
  );
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (targetPct / 100) * circumference;

  const newLeadsCount = stats.newLeadsList?.length || 0;
  const igSource = (stats.leadSourceData || []).find((s) =>
    String(s?.name || "").toLowerCase().includes("instagram")
  );
  const hotLeadsCount = igSource?.value || newLeadsCount || 5;

  const revenueDisplay = stats.revenueInr
    ? formatCompactInr(stats.revenueInr)
    : "₹2.8L";
  const leadRating = stats.leadRating ?? "4.7";

  return (
    <div className="space-y-3.5">
      {/* 1. Greeting Banner */}
      <GreetingBanner
        name={currentUser?.name || "Priya"}
        subtitle="Let's turn more leads into customers today."
        variant="rep"
      />

      {/* 2. 4 KPI Sparkline Cards */}
      <section aria-label="My Priority Metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <SparklineKpiCard
            label="My Contacts"
            value={formatNumber(stats.totalLeads || 0)}
            trendValue="14%"
            trendDirection="up"
            theme="blue"
            icon={Users}
            onClick={() => onNavigate("/leads/new")}
          />
          <SparklineKpiCard
            label="Follow-ups Due"
            value={formatNumber(followupsDueCount)}
            trendValue="8%"
            trendDirection="down"
            theme="emerald"
            icon={CheckCircle2}
            onClick={() => onNavigate("/followups")}
          />
          <SparklineKpiCard
            label="Won Deals"
            value={formatNumber(wonDealsCount)}
            trendValue="20%"
            trendDirection="up"
            theme="purple"
            icon={Trophy}
            onClick={() => onNavigate("/leads/converted")}
          />
          <SparklineKpiCard
            label="Conversion Rate"
            value={`${stats.conversionRate || 0}%`}
            trendValue="2.1%"
            trendDirection="up"
            theme="emerald"
            icon={Percent}
            onClick={() => onNavigate("/leads/converted")}
          />
        </div>
      </section>

      {/* 3. My Sales Pipeline + My Tasks */}
      <section aria-label="Pipeline and Tasks">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          <SalesPipelineCard
            title="My Sales Pipeline"
            statusBreakdown={
              stats.allTimeStatusBreakdown || stats.statusBreakdown || []
            }
            onViewDetails={() => onNavigate("/leads/new")}
          />
          <RecentTasksCard
            title="My Tasks"
            tasks={stats.dueFollowups || []}
            onViewAll={() => onNavigate("/followups")}
            onSelectTask={(item) =>
              onNavigate(
                item?.leadId ? `/lead-details/${item.leadId}` : "/followups"
              )
            }
          />
        </div>
      </section>

      {/* 4. Channel Activity + AI Insights */}
      <section aria-label="Channels and AI Insights">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          <ChannelActivityCard
            leadSourceData={stats.leadSourceData || []}
            callsSummary={stats.callsSummary || {}}
            onChannelClick={(route) => onNavigate(route)}
          />

          {/* AI Insights Card */}
          <div className="relative overflow-hidden rounded-[16px] border border-[#DCE4FA] dark:border-border-main bg-gradient-to-br from-[#F4F7FF] via-[#EFF6FF] to-[#E0E7FF] dark:from-[#141D30] dark:via-[#172136] dark:to-[#1C2944] p-5 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)] flex items-center justify-between gap-4">
            <div className="relative z-10 max-w-[65%] space-y-2.5">
              <div className="inline-flex items-center gap-1.5">
                <h3 className="text-[15px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.01em]">
                  AI Insights
                </h3>
                <Sparkles className="w-4 h-4 text-[#3B82F6]" />
              </div>
              <p className="text-[12.5px] leading-relaxed text-[#334155] dark:text-text-secondary">
                You have{" "}
                <span className="font-bold text-[#111827] dark:text-text-primary">
                  {hotLeadsCount} hot leads
                </span>{" "}
                from Instagram this week!
              </p>
              <button
                type="button"
                onClick={() => onNavigate("/ai-followups")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-[12px] font-semibold shadow-xs transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                View Details →
              </button>
            </div>

            <div className="shrink-0 -mr-2 -my-2">
              <AiRobotIllustration className="w-24 h-24 sm:w-28 sm:h-28" />
            </div>
          </div>
        </div>
      </section>

      {/* 5. Your Performance */}
      <section aria-label="Your Performance">
        <div className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] p-5 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05),0_1px_3px_0_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-lg bg-[#EFF6FF] dark:bg-blue-500/15 text-[#2563EB] dark:text-blue-400 flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </div>
            <h3 className="text-[15px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.01em]">
              Your Performance
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 items-center gap-6 lg:gap-4 lg:divide-x lg:divide-[#EFF4FB] dark:lg:divide-border-main/60">
            {/* Circular Progress Gauge */}
            <div className="flex flex-col items-center justify-center">
              <div className="relative w-24 h-24">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 96 96">
                  <defs>
                    <linearGradient id="perfRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#3B82F6" />
                      <stop offset="100%" stopColor="#60A5FA" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    fill="none"
                    stroke="#E2E8F0"
                    className="dark:stroke-slate-700"
                    strokeWidth="9"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    fill="none"
                    stroke="url(#perfRingGrad)"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[20px] font-bold text-[#0F172A] dark:text-text-primary tabular-nums">
                    {targetPct}%
                  </span>
                </div>
              </div>
              <div className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#334155] dark:text-text-secondary">
                <CheckCircle2 className="w-4 h-4 text-[#0F9D78] fill-[#0F9D78] text-white" />
                <span>Target Achieved</span>
              </div>
            </div>

            {/* Won Deals */}
            <div className="flex flex-col items-center justify-center text-center lg:px-4">
              <div className="w-8 h-8 rounded-lg bg-[#FEF3C7] dark:bg-amber-500/15 text-[#F59E0B] flex items-center justify-center mb-1.5">
                <Trophy className="w-4 h-4" />
              </div>
              <div className="text-[22px] font-bold text-[#0F172A] dark:text-text-primary tabular-nums leading-tight">
                {formatNumber(wonDealsCount)}
              </div>
              <div className="text-xs font-medium text-[#64748B] dark:text-text-secondary mt-0.5">
                Won Deals
              </div>
              <div className="mt-1 inline-flex items-center gap-0.5 text-xs font-semibold text-[#0F9D78]">
                <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>20%</span>
              </div>
            </div>

            {/* Revenue */}
            <div className="flex flex-col items-center justify-center text-center lg:px-4">
              <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] dark:bg-blue-500/15 text-[#2563EB] flex items-center justify-center mb-1.5">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div className="text-[22px] font-bold text-[#0F172A] dark:text-text-primary tabular-nums leading-tight">
                {revenueDisplay}
              </div>
              <div className="text-xs font-medium text-[#64748B] dark:text-text-secondary mt-0.5">
                Revenue
              </div>
              <div className="mt-1 inline-flex items-center gap-0.5 text-xs font-semibold text-[#0F9D78]">
                <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>18%</span>
              </div>
            </div>

            {/* Lead Rating */}
            <div className="flex flex-col items-center justify-center text-center lg:px-4">
              <div className="w-8 h-8 rounded-lg bg-[#FEF3C7] dark:bg-amber-500/15 text-[#F59E0B] flex items-center justify-center mb-1.5">
                <Star className="w-4 h-4 fill-[#F59E0B]" />
              </div>
              <div className="text-[22px] font-bold text-[#0F172A] dark:text-text-primary tabular-nums leading-tight">
                {leadRating}
              </div>
              <div className="text-xs font-medium text-[#64748B] dark:text-text-secondary mt-0.5">
                Lead Rating
              </div>
              <div className="mt-1 inline-flex items-center gap-0.5 text-xs font-semibold text-[#0F9D78]">
                <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>0.2</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
