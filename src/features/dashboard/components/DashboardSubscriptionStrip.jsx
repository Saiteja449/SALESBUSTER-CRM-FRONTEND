import { CalendarDays, ChevronRight, Crown, Timer } from "lucide-react";

export default function DashboardSubscriptionStrip({ summary, onManage }) {
  if (!summary) return null;
  const endDate = summary.endDate ? new Date(summary.endDate) : null;
  const formattedEnd = endDate && !Number.isNaN(endDate.getTime())
    ? endDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })
    : null;
  const expired = summary.kind === "expired";
  const days = summary.daysRemaining;

  return (
    <section aria-label="Subscription details" className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 via-white to-teal-50 px-4 py-3 shadow-xs dark:border-blue-500/25 dark:from-blue-950/40 dark:via-bg-card dark:to-teal-950/30 sm:px-5">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-white"><Crown className="h-5 w-5" aria-hidden="true" /></span>
        <div>
          <p className="text-xs font-semibold text-text-secondary">Subscription plan</p>
          <p className="text-base font-bold text-text-primary">{summary.planName}</p>
        </div>
      </div>
      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${expired ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"}`}>
        {summary.statusLabel}
      </span>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-text-secondary">
        <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-blue-600" aria-hidden="true" />{formattedEnd ? `Expires ${formattedEnd}` : "Expiry date unavailable"}</span>
        {days != null && <span className="inline-flex items-center gap-1.5 font-semibold text-text-primary"><Timer className="h-4 w-4 text-teal-600" aria-hidden="true" />{days} {days === 1 ? "day" : "days"} left</span>}
      </div>
      {onManage && <button type="button" onClick={onManage} className="ml-auto inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-bg-card px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/40">Manage plan <ChevronRight className="h-4 w-4" aria-hidden="true" /></button>}
    </section>
  );
}
