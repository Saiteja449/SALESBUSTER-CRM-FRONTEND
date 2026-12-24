import { useState, useEffect, useCallback, useRef } from "react";
import {
  X,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  MessageSquareText,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Headphones,
  ClipboardCheck,
} from "lucide-react";
import { useSalesCoachDebriefVoice } from "../hooks/useSalesCoachDebriefVoice.js";
import SessionCoachHelperPanel from "./SessionCoachHelperPanel.jsx";

const OUTCOME_LABELS = {
  won_next_step: { label: "Won Next Step", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" },
  callback_scheduled: { label: "Callback Scheduled", cls: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300" },
  undecided: { label: "Undecided", cls: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300" },
  lost: { label: "Lost Call", cls: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300" },
};

const SCORE_COLOR = (score) => {
  if (score >= 80) return "bg-emerald-500";
  if (score >= 65) return "bg-blue-500";
  if (score >= 50) return "bg-amber-500";
  return "bg-rose-500";
};

function ScoreBar({ label, value = 0 }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className="text-slate-700 dark:text-slate-300">{label}</span>
        <span className="text-slate-900 dark:text-white">{value}/100</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className={`h-full rounded-full transition-all duration-500 ${SCORE_COLOR(value)}`}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}

export default function SessionEvaluationDrawer({ session, onClose }) {
  const [showTranscript, setShowTranscript] = useState(false);
  const [activeView, setActiveView] = useState("scorecard"); // scorecard | coach
  const coachVoice = useSalesCoachDebriefVoice();
  const isCoachActiveRef = useRef(false);

  useEffect(() => {
    isCoachActiveRef.current =
      coachVoice.status === "connecting" ||
      coachVoice.status === "listening" ||
      coachVoice.status === "speaking";
  }, [coachVoice.status]);

  // Stop any live coaching session when switching session or unmounting drawer
  useEffect(() => {
    setActiveView("scorecard");
    return () => {
      if (isCoachActiveRef.current) {
        coachVoice.endDebrief();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?._id]);

  const handleOpenCoach = useCallback(() => {
    if (!session?._id) return;
    setActiveView("coach");
    if (
      coachVoice.status !== "connecting" &&
      coachVoice.status !== "listening" &&
      coachVoice.status !== "speaking"
    ) {
      coachVoice.startDebrief(session._id);
    }
  }, [session?._id, coachVoice]);

  const handleRestartCoach = useCallback(() => {
    if (!session?._id) return;
    coachVoice.startDebrief(session._id);
  }, [session?._id, coachVoice]);

  const handleEndCoach = useCallback(() => {
    coachVoice.endDebrief();
  }, [coachVoice]);

  const handleCloseDrawer = useCallback(() => {
    if (isCoachActiveRef.current) {
      coachVoice.endDebrief();
    }
    onClose?.();
  }, [coachVoice, onClose]);

  if (!session) return null;

  const ev = session.evaluation;
  const outcome = OUTCOME_LABELS[ev?.leadOutcome] || OUTCOME_LABELS.undecided;
  const isCoachLive =
    coachVoice.status === "connecting" ||
    coachVoice.status === "listening" ||
    coachVoice.status === "speaking";

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800">
        {/* Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Call Evaluation Scorecard
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Level {session.level} • {session.persona} • {session.durationSeconds || 0}s
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Switch between Scorecard & Live AI Coach Helper */}
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setActiveView("scorecard")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  activeView === "scorecard"
                    ? "bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                <span>Review</span>
              </button>
              <button
                type="button"
                onClick={handleOpenCoach}
                className={`relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  activeView === "coach"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-blue-700 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/40"
                }`}
              >
                <Headphones className="h-3.5 w-3.5" />
                <span>AI Coach</span>
                {isCoachLive && (
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={handleCloseDrawer}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {activeView === "coach" ? (
          <div className="min-h-0 flex-1 overflow-hidden">
            <SessionCoachHelperPanel
              session={session}
              voice={coachVoice}
              onRestart={handleRestartCoach}
              onEnd={handleEndCoach}
            />
          </div>
        ) : (
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Live AI Coach Helper Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 via-indigo-50/60 to-white p-4 dark:border-blue-900/50 dark:from-blue-950/40 dark:via-slate-900 dark:to-slate-900">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
                <Headphones className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isCoachLive ? "Live AI Coach Helper is active" : "Talk to AI Coach Helper"}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Have a live voice conversation about this call to get step-by-step guidance on how to improve.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleOpenCoach}
              className="flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{isCoachLive ? "Resume Coach Chat" : "Start Live Coaching"}</span>
            </button>
          </div>
          {!ev ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
              {session.evaluationError || "No evaluation available for this call yet."}
            </div>
          ) : (
            <>
              {/* Overall Score Card */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-4">
                  <div className="flex h-20 w-20 flex-col items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
                    <span className="text-2xl font-extrabold">{ev.overallScore}</span>
                    <span className="text-[10px] font-semibold opacity-80">/ 100</span>
                  </div>
                  <div>
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${outcome.cls}`}>
                      {outcome.label}
                    </span>
                    <p className="mt-1.5 max-w-md text-sm text-slate-700 dark:text-slate-300">
                      {ev.summary}
                    </p>
                  </div>
                </div>
              </div>

              {/* 4-Pillar Rubric */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900/60">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <TrendingUp className="h-4 w-4 text-blue-600" />
                  Skill Breakdown
                </h3>
                <ScoreBar label="Communication" value={ev.scores?.communication || 0} />
                <ScoreBar label="Product Explanation" value={ev.scores?.productExplanation || 0} />
                <ScoreBar label="Objection Handling" value={ev.scores?.objectionHandling || 0} />
                <ScoreBar label="Closing" value={ev.scores?.closing || 0} />
              </div>

              {/* Strengths */}
              {ev.strengths?.length > 0 && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    What You Did Well
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-slate-700 dark:text-slate-200 list-disc pl-5">
                    {ev.strengths.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Mistakes & Better Responses */}
              {ev.mistakes?.length > 0 && (
                <div className="space-y-3">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    Mistakes & Better Responses
                  </h3>
                  {ev.mistakes.map((m, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {String(m.category || "").replace(/_/g, " ")}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                            m.severity === "high"
                              ? "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                              : m.severity === "medium"
                                ? "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                                : "bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                          }`}
                        >
                          {m.severity}
                        </span>
                      </div>
                      {m.repSaid && (
                        <div className="rounded-lg bg-rose-50/70 p-2.5 text-xs text-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
                          <span className="font-bold">You said: </span>“{m.repSaid}”
                        </div>
                      )}
                      <p className="text-xs text-slate-600 dark:text-slate-300">{m.issue}</p>
                      {m.betterResponse && (
                        <div className="rounded-lg bg-emerald-50/80 p-2.5 text-xs text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                          <span className="font-bold">Better response: </span>“{m.betterResponse}”
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Objections Breakdown */}
              {ev.objectionsBreakdown?.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Objection Handling Review
                  </h3>
                  {ev.objectionsBreakdown.map((ob, i) => (
                    <div
                      key={i}
                      className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">{ob.objection}</p>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{ob.feedback}</p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          ob.handledWell
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                            : "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                        }`}
                      >
                        {ob.handledWell ? "Handled" : "Needs Work"}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Actionable Tips */}
              {ev.actionableTips?.length > 0 && (
                <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-5 dark:border-blue-900/40 dark:bg-blue-950/20">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-blue-800 dark:text-blue-300">
                    <Sparkles className="h-4 w-4" />
                    Actionable Tips for Your Next Call
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-slate-700 dark:text-slate-200 list-disc pl-5">
                    {ev.actionableTips.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          {/* Transcript Toggle */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowTranscript((p) => !p)}
              className="flex w-full items-center justify-between bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <MessageSquareText className="h-4 w-4 text-slate-500" />
                Full Call Transcript ({session.transcript?.length || 0} turns)
              </span>
              {showTranscript ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showTranscript && (
              <div className="p-4 space-y-2.5 bg-white dark:bg-slate-950">
                {(session.transcript || []).map((t, idx) => (
                  <div key={idx} className="text-xs leading-relaxed">
                    <span className={`font-bold ${t.role === "user" ? "text-blue-600 dark:text-blue-400" : "text-slate-700 dark:text-slate-300"}`}>
                      {t.role === "user" ? "You: " : "Lead: "}
                    </span>
                    <span className="text-slate-700 dark:text-slate-300">{t.text}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
