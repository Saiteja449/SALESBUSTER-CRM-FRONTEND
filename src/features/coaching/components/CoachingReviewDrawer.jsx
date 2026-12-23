import React, { useState, useEffect } from "react";
import {
  X,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  MinusCircle,
  Copy,
  Check,
  Phone,
  MessageCircle,
  Sparkles,
  Loader2,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa6";
import { updateCoachingFeedback } from "../api/coachingApi.js";

const CHANNEL_META = {
  call_recording: { label: "Call", icon: Phone, className: "bg-blue-50 text-blue-700 border-blue-200" },
  whatsapp_thread: { label: "WhatsApp", icon: MessageCircle, className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  instagram_thread: { label: "Instagram", icon: FaInstagram, className: "bg-pink-50 text-pink-700 border-pink-200" },
  meeting_conversation: { label: "Meeting", icon: Sparkles, className: "bg-indigo-50 text-indigo-700 border-indigo-200" },
};

const STATUS_META = {
  hit: { label: "Hit", icon: CheckCircle2, className: "text-emerald-600 bg-emerald-50 border-emerald-200" },
  partial: { label: "Partial", icon: AlertTriangle, className: "text-amber-600 bg-amber-50 border-amber-200" },
  missed: { label: "Missed", icon: XCircle, className: "text-rose-600 bg-rose-50 border-rose-200" },
  not_applicable: { label: "N/A", icon: MinusCircle, className: "text-slate-500 bg-slate-50 border-slate-200" },
};

const SEVERITY_BADGE = {
  high: "bg-rose-100 text-rose-700",
  medium: "bg-amber-100 text-amber-700",
  low: "bg-slate-100 text-slate-600",
};

function getScoreStyle(score) {
  if (score >= 85) return "bg-emerald-100 text-emerald-800 border-emerald-300";
  if (score >= 70) return "bg-blue-100 text-blue-800 border-blue-300";
  if (score >= 50) return "bg-amber-100 text-amber-800 border-amber-300";
  return "bg-rose-100 text-rose-800 border-rose-300";
}

export default function CoachingReviewDrawer({
  open,
  onClose,
  review,
  loading = false,
  error = "",
  onFeedbackSaved,
  canManageFeedback = true,
}) {
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [fbStatus, setFbStatus] = useState("unreviewed");
  const [fbNote, setFbNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  useEffect(() => {
    if (review) {
      setFbStatus(review.managerFeedback?.status || "unreviewed");
      setFbNote(review.managerFeedback?.note || "");
      setSaveMsg("");
    }
  }, [review]);

  if (!open) return null;

  const channelInfo = CHANNEL_META[review?.sourceType] || CHANNEL_META.whatsapp_thread;
  const ChannelIcon = channelInfo.icon;

  const handleCopy = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // Clipboard API may be blocked in non-HTTPS contexts
    }
  };

  const handleSaveFeedback = async () => {
    if (!review?.id && !review?._id) return;
    setSaving(true);
    setSaveMsg("");
    try {
      const id = review.id || review._id;
      const res = await updateCoachingFeedback(id, { status: fbStatus, note: fbNote });
      setSaveMsg("Saved");
      if (onFeedbackSaved && res?.review) {
        onFeedbackSaved(res.review);
      }
    } catch (err) {
      setSaveMsg(err?.response?.data?.message || "Failed to save feedback");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
      <div className="relative flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-600" />
              <h2 className="text-lg font-semibold text-slate-900">AI Sales Coach Review</h2>
              {review?.sourceType && (
                <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${channelInfo.className}`}>
                  <ChannelIcon className="h-3 w-3" />
                  {channelInfo.label}
                </span>
              )}
              {review?.detectedLanguage && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium uppercase text-slate-600">
                  {review.detectedLanguage}
                </span>
              )}
            </div>
            {review && (
              <p className="text-xs text-slate-500">
                {review.contactName || "Customer"} • Rep: <span className="font-medium text-slate-700">{review.salespersonName || "Unassigned"}</span>
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close coaching review"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-500">
              <Loader2 className="mb-3 h-8 w-8 animate-spin text-indigo-600" />
              <p className="text-sm font-medium">Analyzing conversation against your sales playbook...</p>
            </div>
          ) : error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {error}
            </div>
          ) : !review ? (
            <div className="py-16 text-center text-sm text-slate-500">
              No coaching review available yet.
            </div>
          ) : (
            <>
              {/* Score & Summary */}
              <div className="flex items-start gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl border-2 ${getScoreStyle(review.overallScore)}`}>
                  <span className="text-2xl font-bold leading-none">{review.overallScore}</span>
                  <span className="text-[10px] font-medium uppercase opacity-75">/100</span>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-slate-800">{review.summary}</p>
                  {Array.isArray(review.strengths) && review.strengths.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {review.strengths.map((s, i) => (
                        <span key={i} className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs text-emerald-700">
                          ✓ {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Missed Opportunities */}
              {Array.isArray(review.missedOpportunities) && review.missedOpportunities.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-sm font-semibold text-slate-900">Missed Opportunities</h3>
                  <div className="space-y-2.5">
                    {review.missedOpportunities.map((m, idx) => (
                      <div key={idx} className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900">{m.title}</span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${SEVERITY_BADGE[m.severity] || SEVERITY_BADGE.medium}`}>
                            {m.severity}
                          </span>
                        </div>
                        {m.explanation && <p className="text-xs text-slate-600">{m.explanation}</p>}
                        {m.suggestedFollowUp && (
                          <div className="mt-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-800">
                            <span className="font-semibold text-indigo-600">Try asking: </span>
                            “{m.suggestedFollowUp}”
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* What to Say Next */}
              {Array.isArray(review.nextBestActions) && review.nextBestActions.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-sm font-semibold text-slate-900">
                    What to Say Next
                    <span className="ml-2 text-xs font-normal text-slate-500">Matched to conversation language</span>
                  </h3>
                  <div className="space-y-2.5">
                    {review.nextBestActions.map((action, idx) => (
                      <div key={idx} className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-indigo-900">{action.label || "Suggested Follow-up"}</span>
                            <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-500 border border-slate-200">
                              {action.channel}
                            </span>
                          </div>
                          <button
                            onClick={() => handleCopy(action.draftMessage, idx)}
                            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                          >
                            {copiedIdx === idx ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                            {copiedIdx === idx ? "Copied" : "Copy"}
                          </button>
                        </div>
                        <p className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-800">
                          {action.draftMessage}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Playbook Checklist */}
              {Array.isArray(review.criteriaResults) && review.criteriaResults.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Playbook Checklist
                    <span className="ml-2 text-xs font-normal text-slate-500">{review.playbookName}</span>
                  </h3>
                  <div className="divide-y divide-slate-200 rounded-xl border border-slate-200">
                    {review.criteriaResults.map((c, idx) => {
                      const meta = STATUS_META[c.status] || STATUS_META.missed;
                      const Icon = meta.icon;
                      return (
                        <div key={idx} className="p-3.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-slate-900">{c.label}</span>
                            <div className="flex items-center gap-2">
                              {c.status !== "not_applicable" && (
                                <span className="text-xs font-semibold text-slate-600">{c.score}/100</span>
                              )}
                              <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${meta.className}`}>
                                <Icon className="h-3 w-3" />
                                {meta.label}
                              </span>
                            </div>
                          </div>
                          {c.feedback && <p className="text-xs text-slate-600">{c.feedback}</p>}
                          {c.evidenceQuote && (
                            <blockquote className="border-l-2 border-slate-300 pl-2.5 text-xs italic text-slate-500">
                              “{c.evidenceQuote}”
                            </blockquote>
                          )}
                          {c.suggestedQuestion && c.status !== "hit" && c.status !== "not_applicable" && (
                            <p className="text-xs text-indigo-700">
                              <span className="font-medium">Suggested: </span>“{c.suggestedQuestion}”
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Manager Feedback */}
              {canManageFeedback && (
                <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <h3 className="text-sm font-semibold text-slate-900">Manager Coaching Feedback</h3>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { value: "unreviewed", label: "Unreviewed" },
                      { value: "needs_coaching", label: "Needs Coaching" },
                      { value: "good_example", label: "Good Example" },
                      { value: "acknowledged", label: "Acknowledged" },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => setFbStatus(opt.value)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                          fbStatus === opt.value
                            ? "border-indigo-600 bg-indigo-600 text-white"
                            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={fbNote}
                    onChange={(e) => setFbNote(e.target.value)}
                    rows={3}
                    placeholder="Add a coaching note for this rep..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">{saveMsg}</span>
                    <button
                      onClick={handleSaveFeedback}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Save Feedback
                    </button>
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
