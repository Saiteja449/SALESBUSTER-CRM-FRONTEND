import React, { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { useAuth } from "../../auth/AuthContext.jsx";
import { analyzeForCoaching } from "../api/coachingApi.js";
import CoachingReviewDrawer from "./CoachingReviewDrawer.jsx";

/**
 * Reusable trigger button for Lead call recordings, WhatsApp chats, and Instagram DMs.
 * Gracefully hides when the organization does not have the salesCoach add-on active.
 */
export default function CoachConversationButton({
  sourceType,
  leadId = null,
  recordingId = null,
  contactId = null,
  label = "Coach",
  className = "",
}) {
  const { hasSalesCoachAddon, isManager, isSuperAdmin, currentUser } = useAuth();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [review, setReview] = useState(null);

  if (!hasSalesCoachAddon) return null;

  const canManageFeedback =
    isSuperAdmin ||
    isManager ||
    currentUser?.role === "Sales Manager" ||
    currentUser?.isOrgOwner;

  const handleClick = async (e) => {
    e?.stopPropagation?.();
    setOpen(true);
    setLoading(true);
    setError("");
    try {
      const res = await analyzeForCoaching({
        sourceType,
        leadId,
        recordingId,
        contactId,
      });
      setReview(res.review || null);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Could not analyze this conversation for coaching."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          className ||
          "inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100"
        }
        title="Analyze conversation with AI Sales Coach"
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Sparkles className="h-3.5 w-3.5" />
        )}
        {label}
      </button>
      <CoachingReviewDrawer
        open={open}
        onClose={() => setOpen(false)}
        review={review}
        loading={loading}
        error={error}
        canManageFeedback={canManageFeedback}
        onFeedbackSaved={(updated) => setReview(updated)}
      />
    </>
  );
}
