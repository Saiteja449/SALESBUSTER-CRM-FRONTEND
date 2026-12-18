import { ChevronDown, Calendar, Users, BarChart3, FileText } from "lucide-react";

const DATE_RANGE_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7 Days" },
  { value: "30d", label: "30 Days" },
  { value: "all", label: "All Time" },
];

export default function PerformanceFilterBar({
  activeTab = "overview",
  onTabChange,
  salesReps = [],
  selectedRepId = "all",
  onSelectRep,
  dateRange = "30d",
  onDateRangeChange,
}) {
  return (
    <div className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-2xl p-2.5 sm:p-3 shadow-[0_2px_10px_-2px_rgba(30,64,175,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      {/* Left: Clear Segmented View Tabs */}
      <div
        className="inline-flex items-center gap-1 rounded-xl bg-[#F1F5F9] dark:bg-bg-main p-1 border border-[#E2E8F0] dark:border-border-main self-start"
        role="tablist"
        aria-label="Performance and report sections"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "overview"}
          onClick={() => onTabChange?.("overview")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeTab === "overview"
              ? "bg-[#2563EB] text-white shadow-sm"
              : "text-[#475569] dark:text-text-secondary hover:text-[#111827] dark:hover:text-text-primary hover:bg-white/70 dark:hover:bg-bg-secondary"
          }`}
        >
          <BarChart3 className="w-4 h-4 shrink-0" />
          <span>Overview &amp; Leaderboard</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "daily"}
          onClick={() => onTabChange?.("daily")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeTab === "daily"
              ? "bg-[#2563EB] text-white shadow-sm"
              : "text-[#475569] dark:text-text-secondary hover:text-[#111827] dark:hover:text-text-primary hover:bg-white/70 dark:hover:bg-bg-secondary"
          }`}
        >
          <FileText className="w-4 h-4 shrink-0" />
          <span>Daily Call Reports</span>
        </button>
      </div>

      {/* Right: Rep Dropdown (Daily Reports only) + Date Range Filter */}
      <div className="flex flex-wrap items-center justify-end gap-2.5">
        {activeTab === "daily" && (
          <div className="relative min-w-[200px]">
            <Users
              className="w-3.5 h-3.5 text-[#2563EB] pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <select
              value={selectedRepId}
              onChange={(e) => onSelectRep?.(e.target.value)}
              aria-label="Filter daily reports by sales representative"
              className="w-full appearance-none rounded-xl border border-[#CBD5E1] dark:border-border-main bg-[#F8FAFC] dark:bg-bg-main hover:border-[#2563EB] pl-8 pr-8 py-2 text-xs font-semibold text-[#111827] dark:text-text-primary focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] cursor-pointer transition-colors"
            >
              <option value="all">All Representatives ({salesReps.length})</option>
              {salesReps.map((rep) => (
                <option key={rep.id} value={String(rep.id)}>
                  {rep.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-[#475569] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
        )}

        <div
          className="inline-flex items-center rounded-xl border border-[#CBD5E1] dark:border-border-main bg-[#F8FAFC] dark:bg-bg-main p-1 gap-0.5"
          role="group"
          aria-label="Date range filter"
        >
          <Calendar
            className="w-3.5 h-3.5 text-[#64748B] ml-2 mr-1 hidden sm:block shrink-0"
            aria-hidden="true"
          />
          {DATE_RANGE_OPTIONS.map((opt) => {
            const active = dateRange === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onDateRangeChange?.(opt.value)}
                className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold transition-all cursor-pointer ${
                  active
                    ? "bg-[#2563EB] text-white shadow-xs"
                    : "text-[#475569] dark:text-text-secondary hover:text-[#111827] dark:hover:text-text-primary hover:bg-white dark:hover:bg-bg-secondary"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
