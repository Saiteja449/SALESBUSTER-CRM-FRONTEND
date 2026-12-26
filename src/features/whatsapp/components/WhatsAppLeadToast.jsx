import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { X, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Web Audio API notification chime generator (D5 -> A5 pleasant chord)
export const playLeadAlertChime = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;

    // Tone 1: 587.33 Hz (D5)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0.18, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.3);

    // Tone 2: 880.00 Hz (A5)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(880.0, now + 0.1);
    gain2.gain.setValueAtTime(0.22, now + 0.1);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.1);
    osc2.stop(now + 0.6);
  } catch (err) {
    console.debug("[Toast] Audio chime error:", err);
  }
};

const WhatsAppIcon = ({ className = "w-4 h-4" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm.01 1.67c2.2 0 4.26.86 5.82 2.42a8.2 8.2 0 0 1 2.41 5.82c0 4.54-3.7 8.24-8.24 8.24-1.46 0-2.89-.39-4.15-1.13l-.3-.18-3.1.81.83-3.02-.19-.31A8.2 8.2 0 0 1 3.8 11.91c0-4.54 3.7-8.24 8.25-8.24zm4.51 11.66c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.65.81-.8 1-.15.18-.3.2-.55.08-.25-.13-1.07-.39-2.03-1.25-.75-.67-1.26-1.5-1.4-1.75-.15-.25-.02-.39.11-.51.11-.11.25-.3.38-.45.13-.15.17-.25.25-.42.08-.17.04-.32-.02-.45-.06-.13-.56-1.35-.77-1.85-.2-.49-.41-.42-.56-.43h-.48c-.16 0-.43.06-.66.31-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.57.13.17 1.75 2.67 4.24 3.75.59.26 1.06.41 1.42.53.6.19 1.14.16 1.57.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.11-.23-.18-.48-.3z" />
  </svg>
);

const InstagramIcon = ({ className = "w-4 h-4" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
  </svg>
);

// Helper to sanitize display strings
const cleanStr = (val, fallback = "") => {
  if (val === null || val === undefined) return fallback;
  const s = String(val).trim();
  if (
    !s ||
    s.toLowerCase() === "null" ||
    s.toLowerCase() === "undefined" ||
    s.toLowerCase() === "none" ||
    s.toLowerCase() === "n/a"
  ) {
    return fallback;
  }
  return s;
};

// Formats timestamp cleanly into "11:42 AM" or "Just now"
const formatArrivalTime = (timestamp) => {
  if (!timestamp) return "Just now";
  try {
    const d = new Date(timestamp);
    if (isNaN(d.getTime())) return "Just now";
    return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  } catch {
    return "Just now";
  }
};

export function WhatsAppLeadToastItem({ toast, onDismiss }) {
  const navigate = useNavigate();
  const [progress, setProgress] = useState(100);
  const [isPaused, setIsPaused] = useState(false);
  const duration = 10000; // 10 seconds auto-dismiss
  const intervalRef = useRef(null);

  useEffect(() => {
    if (isPaused) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    const stepMs = 100;
    const decrement = (stepMs / duration) * 100;

    intervalRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev <= 0) {
          clearInterval(intervalRef.current);
          onDismiss(toast.id);
          return 0;
        }
        return Math.max(0, prev - decrement);
      });
    }, stepMs);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPaused, toast.id, onDismiss]);

  const isInstagram =
    toast.source === "Instagram" ||
    toast.lead?.source === "Instagram" ||
    toast.channel === "instagram";

  const handleOpenChat = () => {
    onDismiss(toast.id);
    const leadId = toast.lead?.id || toast.lead?._id;
    if (isInstagram) {
      navigate(`/whatsapp?channel=instagram&leadId=${leadId}`, {
        state: { selectLeadId: leadId, defaultTab: "instagram" },
      });
    } else {
      navigate(`/whatsapp?leadId=${leadId}`, {
        state: { selectLeadId: leadId },
      });
    }
  };

  const leadName =
    cleanStr(toast.lead?.name) ||
    cleanStr(toast.lead?.phone) ||
    (isInstagram ? "New Instagram Lead" : "New WhatsApp Lead");
  const leadPhone = cleanStr(toast.lead?.phone, "");
  const service = cleanStr(
    toast.lead?.service || toast.lead?.services?.[0],
    "General Enquiry",
  );
  const assignedRep = cleanStr(toast.assignedRepName, "Unassigned");
  const messagePreview = cleanStr(
    toast.message,
    isInstagram
      ? "New interaction captured on Instagram"
      : "New conversation initiated on WhatsApp",
  );
  const arrivalTime = formatArrivalTime(toast.timestamp);
  const detailLine = [
    leadName,
    leadPhone,
    messagePreview,
    service,
    assignedRep,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 16, scale: 0.96, transition: { duration: 0.18 } }}
      transition={{ type: "spring", stiffness: 420, damping: 30 }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape") onDismiss(toast.id);
      }}
      className={`relative pointer-events-auto w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/70 shadow-[0_8px_28px_-6px_rgba(15,23,42,0.14),0_2px_8px_-2px_rgba(15,23,42,0.08)] rounded-2xl pl-5 pr-3.5 py-3 overflow-hidden text-slate-800 dark:text-slate-100 focus-within:ring-2 ${
        isInstagram
          ? "focus-within:ring-rose-500/50"
          : "focus-within:ring-emerald-600/40"
      }`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {/* Left Accent Bar */}
      <div
        className={`absolute left-0 top-0 bottom-0 w-1.5 ${
          isInstagram
            ? "bg-gradient-to-b from-amber-500 via-rose-500 to-purple-600"
            : "bg-[#00875a]"
        }`}
      />

      <div className="flex items-center gap-3.5 min-w-0">
        {/* Channel Icon */}
        <span
          className={`flex items-center justify-center w-9 h-9 rounded-full text-white shrink-0 ${
            isInstagram
              ? "bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600"
              : "bg-[#25D366]"
          }`}
        >
          {isInstagram ? (
            <InstagramIcon className="w-[18px] h-[18px]" />
          ) : (
            <WhatsAppIcon className="w-5 h-5" />
          )}
        </span>

        {/* Middle Content */}
        <div className="min-w-0 flex-1 pr-2">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-bold uppercase tracking-wide text-slate-900 dark:text-white leading-tight truncate">
              {isInstagram ? "NEW INSTAGRAM LEAD" : "NEW WHATSAPP LEAD"}
            </span>
            <span className="text-[11.5px] font-medium text-slate-400 dark:text-slate-400 shrink-0 tabular-nums">
              {arrivalTime}
            </span>
          </div>

          <p
            className="text-[12.5px] text-slate-700 dark:text-slate-300 truncate leading-snug mt-0.5"
            title={detailLine}
          >
            {detailLine}
          </p>
        </div>

        {/* Right Actions: Close & Open Button */}
        <div className="flex flex-col items-end justify-between shrink-0 gap-1">
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="p-0.5 -mt-1 -mr-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
            title={`Dismiss notification for ${leadName}`}
            aria-label={`Dismiss notification for ${leadName}`}
          >
            <X className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleOpenChat}
            className={`px-4 py-1.5 rounded-lg text-[12.5px] font-semibold text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:outline-none ${
              isInstagram
                ? "bg-gradient-to-r from-rose-500 to-purple-600 hover:from-rose-600 hover:to-purple-700 focus-visible:ring-rose-500"
                : "bg-[#00875a] hover:bg-[#006f4a] active:bg-[#005f3f] focus-visible:ring-emerald-500"
            }`}
          >
            Open
          </button>
        </div>
      </div>

      {/* Subtle auto-dismiss progress line */}
      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-transparent overflow-hidden">
        <div
          className={`h-full transition-all ease-linear ${
            isInstagram ? "bg-rose-500/70" : "bg-[#00875a]/50"
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </motion.div>
  );
}

export function AIFollowUpToastItem({ toast, onDismiss }) {
  const navigate = useNavigate();
  const [progress, setProgress] = useState(100);
  const [isPaused, setIsPaused] = useState(false);
  const duration = 10000; // 10 seconds auto-dismiss
  const intervalRef = useRef(null);

  useEffect(() => {
    if (isPaused) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    const stepMs = 100;
    const decrement = (stepMs / duration) * 100;

    intervalRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev <= 0) {
          clearInterval(intervalRef.current);
          onDismiss(toast.id);
          return 0;
        }
        return Math.max(0, prev - decrement);
      });
    }, stepMs);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPaused, toast.id, onDismiss]);

  const handleViewFollowups = () => {
    onDismiss(toast.id);
    navigate("/ai-followups");
  };

  const leadName =
    cleanStr(toast.followup?.leadName) ||
    cleanStr(toast.lead?.name) ||
    cleanStr(toast.lead?.phone) ||
    "Lead";
  const leadPhone = cleanStr(toast.lead?.phone, "");
  const followupType = cleanStr(toast.followup?.type, "Call");
  const followupDate = cleanStr(toast.followup?.date, "");
  const followupTime = cleanStr(toast.followup?.time, "10:00 AM");
  const priority = cleanStr(toast.followup?.priority, "Medium");
  const assignedRep = cleanStr(toast.assignedRepName, "Unassigned");
  const notesPreview =
    cleanStr(toast.message) ||
    cleanStr(toast.followup?.notes) ||
    (toast.lead?.service
      ? `Follow-up scheduled for ${cleanStr(toast.lead.service)}`
      : "Follow-up scheduled by AI Agent");
  const arrivalTime = formatArrivalTime(toast.timestamp);
  const scheduleStr = [followupDate, followupTime].filter(Boolean).join(" ");
  const detailLine = [
    leadName,
    leadPhone,
    scheduleStr,
    followupType,
    priority,
    notesPreview,
    assignedRep,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 16, scale: 0.96, transition: { duration: 0.18 } }}
      transition={{ type: "spring", stiffness: 420, damping: 30 }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape") onDismiss(toast.id);
      }}
      className="relative pointer-events-auto w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/70 shadow-[0_8px_28px_-6px_rgba(15,23,42,0.14),0_2px_8px_-2px_rgba(15,23,42,0.08)] rounded-2xl pl-5 pr-3.5 py-3 overflow-hidden text-slate-800 dark:text-slate-100 focus-within:ring-2 focus-within:ring-blue-500/40"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {/* Left Accent Bar */}
      <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-blue-600" />

      <div className="flex items-center gap-3.5 min-w-0">
        {/* Follow-up Icon */}
        <span className="flex items-center justify-center w-9 h-9 rounded-full bg-blue-500 text-white shrink-0">
          <Sparkles className="w-[18px] h-[18px]" />
        </span>

        {/* Middle Content */}
        <div className="min-w-0 flex-1 pr-2">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-bold uppercase tracking-wide text-slate-900 dark:text-white leading-tight truncate">
              AI FOLLOW-UP SCHEDULED
            </span>
            <span className="text-[11.5px] font-medium text-slate-400 dark:text-slate-400 shrink-0 tabular-nums">
              {arrivalTime}
            </span>
          </div>

          <p
            className="text-[12.5px] text-slate-700 dark:text-slate-300 truncate leading-snug mt-0.5"
            title={detailLine}
          >
            {detailLine}
          </p>
        </div>

        {/* Right Actions: Close & Open Button */}
        <div className="flex flex-col items-end justify-between shrink-0 gap-1">
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="p-0.5 -mt-1 -mr-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
            title={`Dismiss notification for ${leadName}`}
            aria-label={`Dismiss notification for ${leadName}`}
          >
            <X className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleViewFollowups}
            className="px-4 py-1.5 rounded-lg text-[12.5px] font-semibold bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
          >
            Open
          </button>
        </div>
      </div>

      {/* Subtle auto-dismiss progress line */}
      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-transparent overflow-hidden">
        <div
          className="h-full bg-blue-600/50 transition-all ease-linear"
          style={{ width: `${progress}%` }}
        />
      </div>
    </motion.div>
  );
}

export default function WhatsAppLeadToastContainer({
  toasts = [],
  onDismiss,
}) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 sm:w-[calc(100%-2.5rem)] sm:max-w-[660px] z-[9999] flex flex-col-reverse gap-2 pointer-events-none"
      aria-live="polite"
      aria-label="Real-time Alert Notifications"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) =>
          toast.toastType === "ai_followup" ? (
            <AIFollowUpToastItem
              key={toast.id}
              toast={toast}
              onDismiss={onDismiss}
            />
          ) : (
            <WhatsAppLeadToastItem
              key={toast.id}
              toast={toast}
              onDismiss={onDismiss}
            />
          ),
        )}
      </AnimatePresence>
    </div>
  );
}
