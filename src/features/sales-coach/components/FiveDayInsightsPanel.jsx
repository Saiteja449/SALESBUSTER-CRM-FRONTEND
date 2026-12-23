import { useEffect } from "react";
import {
  Sparkles,
  PhoneCall,
  MessageSquare,
  Mic,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from "lucide-react";

export default function FiveDayInsightsPanel({
  activeInsight,
  history = [],
  onMarkViewed,
  onStartRecommendedCall,
}) {
  // Automatically mark pending_review insight as viewed when rep opens the panel
  useEffect(() => {
    if (activeInsight?._id && activeInsight.status === "pending_review") {
      onMarkViewed?.(activeInsight._id);
    }
  }, [activeInsight?._id, activeInsight?.status, onMarkViewed]);

  if (!activeInsight && history.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-10 text-center dark:border-slate-700 dark:bg-slate-900/40">
        <Sparkles className="mx-auto h-10 w-10 text-blue-500/70" />
        <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
          No 5-Day Insights Ready Yet
        </h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-600 dark:text-slate-400">
          Every 5 days, Sales Coach automatically reviews your latest human chat conversations
          (and call recordings if your recording seat is active) and pins personalized improvement
          areas here until you complete the assigned voice call.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {activeInsight && (
        <div className="rounded-2xl border-2 border-blue-200 bg-white p-6 shadow-sm dark:border-blue-900 dark:bg-slate-900 space-y-5">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  <Clock className="h-3 w-3" />
                  {activeInsight.status === "pending_review"
                    ? "Needs Review"
                    : "Pinned — Complete Drill to Clear"}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {new Date(activeInsight.windowStart).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                  {" – "}
                  {new Date(activeInsight.windowEnd).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                </span>
              </div>
              <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                Your 5-Day Real Conversation Review
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {activeInsight.summary}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onStartRecommendedCall?.(activeInsight)}
              className="flex shrink-0 items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 cursor-pointer"
            >
              <PhoneCall className="h-4 w-4" />
              Start Level {activeInsight.recommendedLevel} Voice Drill
            </button>
          </div>

          {/* Sources Chips */}
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <MessageSquare className="h-3.5 w-3.5 text-emerald-500" />
              {activeInsight.sourcesSummary?.chatConversationsCount || 0} Chats ({activeInsight.sourcesSummary?.humanMessagesCount || 0} human msgs)
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <Mic className={`h-3.5 w-3.5 ${activeInsight.sourcesSummary?.recordingSeatActive ? "text-blue-500" : "text-slate-400"}`} />
              {activeInsight.sourcesSummary?.recordingSeatActive
                ? `${activeInsight.sourcesSummary?.recordingsCount || 0} Call Recordings Analyzed`
                : "Chats Only (No active recording seat)"}
            </span>
          </div>

          {/* Top Weaknesses */}
          {activeInsight.topWeaknesses?.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Areas to Improve
              </h4>
              <div className="grid gap-3 md:grid-cols-2">
                {activeInsight.topWeaknesses.map((w, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{w.area}</span>
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        {w.severity}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{w.explanation}</p>
                    {w.evidenceSnippet && (
                      <p className="mt-1.5 text-[11px] italic text-slate-500 dark:text-slate-400">
                        “{w.evidenceSnippet}”
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Chat Insights */}
          {activeInsight.chatInsights?.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                From Your Recent Chats
              </h4>
              <div className="space-y-2.5">
                {activeInsight.chatInsights.map((c, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-slate-200 p-3.5 space-y-2 dark:border-slate-800"
                  >
                    {c.repSent && (
                      <div className="rounded-lg bg-rose-50 p-2 text-xs text-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
                        <strong>You sent:</strong> “{c.repSent}”
                      </div>
                    )}
                    <p className="text-xs text-slate-600 dark:text-slate-300">{c.issue}</p>
                    {c.betterReply && (
                      <div className="rounded-lg bg-emerald-50 p-2 text-xs text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                        <strong>Better reply:</strong> “{c.betterReply}”
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Call Recording Insights (only shown when active seat & items exist) */}
          {activeInsight.sourcesSummary?.recordingSeatActive &&
            activeInsight.recordingInsights?.length > 0 && (
              <div className="space-y-2.5">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  From Your Recent Call Recordings
                </h4>
                <div className="space-y-2.5">
                  {activeInsight.recordingInsights.map((r, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-slate-200 p-3.5 space-y-1.5 dark:border-slate-800"
                    >
                      <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                        {r.callSummarySnippet}
                      </p>
                      <p className="text-xs text-rose-700 dark:text-rose-300">Issue: {r.issue}</p>
                      <p className="text-xs text-emerald-700 dark:text-emerald-300">
                        Try instead: {r.betterApproach}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
        </div>
      )}

      {/* Completed History */}
      {history.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Completed 5-Day Reviews
          </h4>
          {history.map((item) => (
            <div
              key={item._id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {item.topWeaknesses?.[0]?.area || "5-Day Review"}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Completed on{" "}
                  {item.completedAt
                    ? new Date(item.completedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
                    : "—"}
                </p>
              </div>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                Completed
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
