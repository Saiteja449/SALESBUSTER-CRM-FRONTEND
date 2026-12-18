import React, { useMemo } from "react";
import { ChevronDown, ArrowUp, ArrowDown, CheckCircle2 } from "lucide-react";
import { DATE_RANGE_OPTIONS } from "../dashboardConstants.js";
import {
  SunGlowIcon,
  ManagerTeamIllustration,
  TargetArrowIllustration,
  WhatsAppBadgeIcon,
  InstagramBadgeIcon,
  PhoneBadgeIcon,
  WebsiteBadgeIcon,
  MailQuoteBadgeIcon,
} from "../../../shared/components/DashboardIllustrations.jsx";

export function formatNumber(val) {
  const num = Number(val || 0);
  if (Number.isNaN(num)) return "0";
  return num.toLocaleString("en-IN");
}

function getGreetingPrefix() {
  const hr = new Date().getHours();
  if (hr < 12) return "Good Morning";
  if (hr < 17) return "Good Afternoon";
  return "Good Evening";
}

export function DateRangeSelector({ value, onChange }) {
  const currentLabel =
    DATE_RANGE_OPTIONS.find((o) => o.value === value)?.label || "Last 30 Days";

  return (
    <div className="relative inline-flex items-center">
      <select
        aria-label="Select dashboard metrics time period"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main hover:border-[#B8C9EA] text-[#1E293B] dark:text-text-primary text-[12px] font-semibold rounded-xl pl-3.5 pr-8 py-2 shadow-[0_1px_4px_rgba(15,23,42,0.04)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors"
      >
        {DATE_RANGE_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.value === "30d"
              ? "Last 30 Days"
              : opt.value === "7d"
                ? "Last 7 Days"
                : opt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="w-3.5 h-3.5 text-[#64748B] dark:text-text-secondary pointer-events-none absolute right-2.5"
        aria-hidden="true"
      />
      <span className="sr-only">{currentLabel}</span>
    </div>
  );
}

export function GreetingBanner({ name, subtitle, variant = "manager" }) {
  const firstName = (name || (variant === "manager" ? "Admin" : "Priya"))
    .trim()
    .split(/\s+/)[0];

  return (
    <section
      aria-label="Welcome banner"
      className="relative overflow-hidden rounded-[16px] border border-[#E2EAF9] dark:border-border-main bg-gradient-to-r from-[#F3F6FF] via-[#EFF6FF] to-[#E8F0FF] dark:from-[#131C2E] dark:via-[#162033] dark:to-[#1B2840] px-5 py-4 sm:px-6 min-h-[88px] flex items-center shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)]"
    >
      <div className="relative z-10 w-full flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <SunGlowIcon className="w-10 h-10 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-[19px] sm:text-[21px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.02em] leading-snug truncate">
              {getGreetingPrefix()}, {firstName}!
            </h2>
            <p className="text-[12.5px] font-normal text-[#64748B] dark:text-text-secondary mt-0.5 truncate">
              {subtitle}
            </p>
          </div>
        </div>
      </div>

      <div className="hidden sm:block absolute right-3 bottom-0 pointer-events-none">
        {variant === "manager" ? (
          <ManagerTeamIllustration className="w-[225px] h-[90px]" />
        ) : (
          <TargetArrowIllustration className="w-[175px] h-[88px]" />
        )}
      </div>
    </section>
  );
}

const SPARKLINE_THEMES = {
  blue: {
    badgeBg: "bg-[#EFF6FF] dark:bg-blue-500/15",
    badgeText: "text-[#2563EB] dark:text-blue-400",
    stroke: "#3B82F6",
    fillTop: "#93C5FD",
    points: "0,24 22,19 42,22 65,13 88,16 112,9 132,12 150,4",
  },
  purple: {
    badgeBg: "bg-[#EFF6FF] dark:bg-blue-500/15",
    badgeText: "text-[#9333EA] dark:text-blue-400",
    stroke: "#1D4ED8",
    fillTop: "#93C5FD",
    points: "0,23 20,17 44,20 68,14 90,18 115,8 135,11 150,4",
  },
  amber: {
    badgeBg: "bg-[#FEF3C7] dark:bg-amber-500/15",
    badgeText: "text-[#D97706] dark:text-amber-400",
    stroke: "#F59E0B",
    fillTop: "#FCD34D",
    points: "0,18 24,21 48,14 70,19 95,23 118,16 136,21 150,24",
  },
  emerald: {
    badgeBg: "bg-[#ECFDF5] dark:bg-emerald-500/15",
    badgeText: "text-[#0F9D78] dark:text-emerald-400",
    stroke: "#0F9D78",
    fillTop: "#6EE7B7",
    points: "0,24 24,20 46,22 70,14 94,17 118,9 136,11 150,4",
  },
};

export function SparklineKpiCard({
  label,
  value,
  trendValue,
  trendDirection = "up",
  theme = "blue",
  icon: Icon,
  onClick,
}) {
  const palette = SPARKLINE_THEMES[theme] || SPARKLINE_THEMES.blue;
  const gradId = `spark-${theme}-${label.replace(/\s+/g, "").toLowerCase()}`;
  const isUp = trendDirection !== "down";
  const Wrapper = onClick ? "button" : "div";

  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`relative overflow-hidden w-full text-left bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] pt-4 px-4 pb-0 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05),0_1px_3px_0_rgba(15,23,42,0.03)] transition-all flex flex-col justify-between ${
        onClick
          ? "hover:border-[#C2D3F2] hover:shadow-[0_6px_20px_-4px_rgba(37,99,235,0.1)] cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
          : ""
      }`}
    >
      {/* Top Content: Icon on left, Label + Number + Trend aligned cleanly */}
      <div className="flex items-start gap-3">
        {Icon && (
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${palette.badgeBg} ${palette.badgeText}`}
          >
            <Icon className="w-[18px] h-[18px]" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="text-[12.5px] font-medium text-[#334155] dark:text-text-secondary truncate leading-snug">
            {label}
          </div>
          <div className="text-[23px] sm:text-[24px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.02em] tabular-nums leading-tight mt-0.5">
            {value}
          </div>
          {trendValue !== undefined && trendValue !== null && (
            <div
              className={`mt-1 inline-flex items-center gap-0.5 text-[12px] font-semibold ${
                isUp
                  ? "text-[#0F9D78] dark:text-emerald-400"
                  : "text-[#EF4444] dark:text-rose-400"
              }`}
            >
              {isUp ? (
                <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" />
              ) : (
                <ArrowDown className="w-3.5 h-3.5 stroke-[2.5]" />
              )}
              <span>{trendValue}</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Angular Sparkline */}
      <div className="-mx-4 mt-2 h-6 w-[calc(100%+2rem)] pointer-events-none">
        <svg
          viewBox="0 0 150 26"
          preserveAspectRatio="none"
          className="w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.fillTop} stopOpacity="0.35" />
              <stop offset="100%" stopColor={palette.fillTop} stopOpacity="0.03" />
            </linearGradient>
          </defs>
          <polygon
            points={`${palette.points} 150,26 0,26`}
            fill={`url(#${gradId})`}
          />
          <polyline
            points={palette.points}
            fill="none"
            stroke={palette.stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity="0.75"
          />
        </svg>
      </div>
    </Wrapper>
  );
}

export function SalesPipelineCard({
  title = "Sales Pipeline",
  statusBreakdown = [],
  onViewDetails,
}) {
  const stages = useMemo(() => {
    const map = new Map();
    (statusBreakdown || []).forEach((item) => {
      if (item?.name) {
        map.set(item.name.toLowerCase(), Number(item.value || 0));
      }
    });

    const newLeads = map.get("new") || 0;
    const contacted =
      (map.get("follow up") || 0) +
      (map.get("contacted") || 0) +
      (map.get("missed call") || 0);
    const qualified =
      (map.get("qualified") || 0) + (map.get("not attended") || 0);
    const proposal =
      (map.get("proposal") || 0) + (map.get("price issue") || 0);
    const won = (map.get("converted") || 0) + (map.get("won") || 0);

    return [
      { label: "New Leads", count: newLeads },
      { label: "Contacted", count: contacted },
      { label: "Qualified", count: qualified },
      { label: "Proposal", count: proposal },
      { label: "Won", count: won },
    ];
  }, [statusBreakdown]);

  return (
    <div className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] p-5 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05),0_1px_3px_0_rgba(15,23,42,0.03)] flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h3 className="text-[15px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.01em]">
          {title}
        </h3>
        {onViewDetails && (
          <button
            type="button"
            onClick={onViewDetails}
            className="text-[12px] font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
          >
            View Details →
          </button>
        )}
      </div>

      <div className="flex items-center gap-6 sm:gap-8">
        {/* 5-Layer Tapered Funnel SVG */}
        <div className="w-[155px] sm:w-[170px] shrink-0">
          <svg
            viewBox="0 0 180 156"
            fill="none"
            className="w-full h-auto drop-shadow-[0_4px_10px_rgba(59,130,246,0.12)]"
            aria-label="Sales pipeline funnel"
          >
            <defs>
              <linearGradient id="funnel1" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#4F8DFD" />
                <stop offset="50%" stopColor="#60A5FA" />
                <stop offset="100%" stopColor="#3B82F6" />
              </linearGradient>
              <linearGradient id="funnel2" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#7C83FD" />
                <stop offset="50%" stopColor="#9399FF" />
                <stop offset="100%" stopColor="#2563EB" />
              </linearGradient>
              <linearGradient id="funnel3" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#C084FC" />
                <stop offset="50%" stopColor="#D8B4FE" />
                <stop offset="100%" stopColor="#1E40AF" />
              </linearGradient>
              <linearGradient id="funnel4" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FDBA74" />
                <stop offset="50%" stopColor="#FED7AA" />
                <stop offset="100%" stopColor="#FB923C" />
              </linearGradient>
              <linearGradient id="funnel5" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="50%" stopColor="#FEF08A" />
                <stop offset="100%" stopColor="#FACC15" />
              </linearGradient>
            </defs>
            {/* Stage 1: New Leads */}
            <path d="M6 4 C6 2, 174 2, 174 4 L158 29 L22 29 Z" fill="url(#funnel1)" />
            {/* Stage 2: Contacted */}
            <path d="M24 33 L156 33 L142 58 L38 58 Z" fill="url(#funnel2)" />
            {/* Stage 3: Qualified */}
            <path d="M40 62 L140 62 L126 87 L54 87 Z" fill="url(#funnel3)" />
            {/* Stage 4: Proposal */}
            <path d="M56 91 L124 91 L110 116 L70 116 Z" fill="url(#funnel4)" />
            {/* Stage 5: Won */}
            <path d="M72 120 L108 120 L101 146 C99 152, 81 152, 79 146 Z" fill="url(#funnel5)" />
          </svg>
        </div>

        {/* Stage Counts */}
        <div className="flex-1 min-w-0 space-y-2.5">
          {stages.map((stage) => (
            <div
              key={stage.label}
              className="flex items-center justify-between gap-3 text-[13px]"
            >
              <span className="text-[#475569] dark:text-text-secondary font-medium truncate">
                {stage.label}
              </span>
              <span className="font-bold text-[#111827] dark:text-text-primary tabular-nums text-[13.5px]">
                {formatNumber(stage.count)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function getTaskChannelIcon(item) {
  const text = `${item?.type || ""} ${item?.notes || ""} ${item?.title || ""}`.toLowerCase();
  if (text.includes("whatsapp") || text.includes("proposal")) {
    return <WhatsAppBadgeIcon className="w-8 h-8 shrink-0" />;
  }
  if (text.includes("instagram") || text.includes("dm")) {
    return <InstagramBadgeIcon className="w-8 h-8 shrink-0" />;
  }
  if (text.includes("quote") || text.includes("email") || text.includes("mail")) {
    return <MailQuoteBadgeIcon className="w-8 h-8 shrink-0" />;
  }
  return <PhoneBadgeIcon className="w-8 h-8 shrink-0" />;
}

function formatTaskWhen(item) {
  if (!item?.date) return item?.time || "Today";
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const todayStr = `${yyyy}-${mm}-${dd}`;
  const dateLabel = item.date === todayStr ? "Today" : item.date;
  return item.time ? `${dateLabel}, ${item.time}` : dateLabel;
}

export function RecentTasksCard({
  title = "Recent Follow-up Tasks",
  tasks = [],
  onViewAll,
  onSelectTask,
}) {
  const visibleTasks = (tasks || []).slice(0, 3);

  return (
    <div className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] p-5 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05),0_1px_3px_0_rgba(15,23,42,0.03)] flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-[15px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.01em]">
          {title}
        </h3>
        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-[12px] font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
          >
            View All →
          </button>
        )}
      </div>

      {visibleTasks.length > 0 ? (
        <ul className="divide-y divide-[#F1F5F9] dark:divide-border-main/60">
          {visibleTasks.map((item, idx) => {
            const label = item.leadName
              ? `${item.notes || item.type || "Follow up"} - ${item.leadName}`
              : item.notes || item.type || "Follow-up task";
            return (
              <li key={item.id || item._id || idx} className="py-3 first:pt-1.5 last:pb-1">
                <button
                  type="button"
                  onClick={() => onSelectTask?.(item)}
                  className="w-full flex items-center justify-between gap-3 text-left group cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {getTaskChannelIcon(item)}
                    <span className="text-[13px] font-semibold text-[#1E293B] dark:text-text-primary group-hover:text-[#2563EB] truncate transition-colors">
                      {label}
                    </span>
                  </div>
                  <span className="text-[11.5px] font-medium text-[#64748B] dark:text-text-secondary shrink-0">
                    {formatTaskWhen(item)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="py-8 text-center">
          <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
          <p className="mt-2 text-xs font-semibold text-[#475569] dark:text-text-secondary">
            All follow-up tasks are up to date
          </p>
        </div>
      )}
    </div>
  );
}

export function ChannelActivityCard({
  leadSourceData = [],
  callsSummary = {},
  onChannelClick,
}) {
  const counts = useMemo(() => {
    const map = new Map();
    (leadSourceData || []).forEach((s) => {
      if (s?.name) map.set(s.name.toLowerCase(), Number(s.value || 0));
    });
    const whatsapp =
      (map.get("whatsapp") || 0) + (map.get("wa") || 0);
    const instagram =
      (map.get("instagram") || 0) + (map.get("ig") || 0);
    const calls =
      Number(callsSummary?.totalCalls || 0) ||
      (map.get("phone") || 0) + (map.get("call") || 0) + (map.get("calls") || 0);
    const website =
      (map.get("website") || 0) +
      (map.get("web") || 0) +
      (map.get("direct") || 0);

    return { whatsapp, instagram, calls, website };
  }, [leadSourceData, callsSummary]);

  const channels = [
    {
      key: "whatsapp",
      value: counts.whatsapp,
      label: "Messages",
      Icon: WhatsAppBadgeIcon,
      route: "/whatsapp",
    },
    {
      key: "instagram",
      value: counts.instagram,
      label: "DMs",
      Icon: InstagramBadgeIcon,
      route: "/channels",
    },
    {
      key: "calls",
      value: counts.calls,
      label: "Calls",
      Icon: PhoneBadgeIcon,
      route: "/leads/new",
    },
    {
      key: "website",
      value: counts.website,
      label: "Website Leads",
      Icon: WebsiteBadgeIcon,
      route: "/leads/new",
    },
  ];

  return (
    <div className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] p-5 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05),0_1px_3px_0_rgba(15,23,42,0.03)] flex flex-col justify-between">
      <h3 className="text-[15px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.01em] mb-3">
        Channel Activity
      </h3>

      <div className="grid grid-cols-4 divide-x divide-[#F1F5F9] dark:divide-border-main/60 text-center">
        {channels.map((ch) => (
          <button
            key={ch.key}
            type="button"
            onClick={() => onChannelClick?.(ch.route)}
            className="flex flex-col items-center gap-1 px-1.5 py-1.5 hover:bg-[#F8FAFC] dark:hover:bg-bg-secondary/50 transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
          >
            <ch.Icon className="w-9 h-9" />
            <span className="text-[16px] font-bold text-[#111827] dark:text-text-primary tabular-nums leading-tight mt-1">
              {formatNumber(ch.value)}
            </span>
            <span className="text-[11px] font-medium text-[#64748B] dark:text-text-secondary leading-tight">
              {ch.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-3.5 animate-pulse" aria-label="Loading dashboard">
      <div className="h-[88px] rounded-[16px] bg-[#EFF6FF] dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-[16px] bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <div className="h-56 rounded-[16px] bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main" />
        <div className="h-56 rounded-[16px] bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <div className="h-36 rounded-[16px] bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main" />
        <div className="h-36 rounded-[16px] bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main" />
      </div>
    </div>
  );
}
