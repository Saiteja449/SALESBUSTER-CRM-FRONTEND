import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Smartphone,
  CheckCircle2,
  Check,
  RefreshCw,
  X,
  MessageCircleMore,
  MessageCircle,
  Users,
  Info,
} from "lucide-react";
import { WhatsAppBadgeIcon } from "../../../shared/components/DashboardIllustrations.jsx";

export default function WhatsAppSyncStatusModal({
  isOpen,
  onClose,
  account = null,
}) {
  const navigate = useNavigate();

  if (!isOpen) return null;

  const phone = account?.displayPhone || "Your phone";
  const historyProgress = account?.historyProgress || {};
  const chunksReceived = historyProgress.chunksReceived || 0;
  const messagesImported = historyProgress.messagesImported || 0;
  const isComplete = historyProgress.isComplete || account?.status === "connected";

  const handleContinueToInbox = () => {
    if (onClose) onClose();
    navigate("/whatsapp");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4">
      <div className="bg-white dark:bg-slate-900 border border-[#E5EBF0] dark:border-slate-800 rounded-[20px] max-w-[560px] w-full shadow-2xl overflow-hidden text-[#0F172A] dark:text-slate-100">
        {/* Header */}
        <div className="px-6 pt-5 pb-4 border-b border-[#EEF2F6] dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-full bg-[#E7F8EE] dark:bg-emerald-500/15 flex items-center justify-center shrink-0">
              <WhatsAppBadgeIcon className="w-10 h-10" />
            </div>
            <div className="min-w-0 pt-0.5">
              <h3 className="text-[19px] sm:text-[20px] font-bold text-[#0F172A] dark:text-white tracking-[-0.015em] leading-tight">
                WhatsApp Business Coexistence
              </h3>
              <span
                className={`mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-semibold ${
                  isComplete
                    ? "bg-[#E7F8EE] text-[#15803D] dark:bg-emerald-500/15 dark:text-emerald-300"
                    : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isComplete ? "bg-[#16A34A]" : "bg-amber-500 animate-pulse"
                  }`}
                />
                {isComplete ? "Connected & synced" : "24-hour initial sync active"}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-[#334155] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 p-1.5 rounded-lg transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-4 space-y-3">
          {/* Connected mobile number */}
          <div className="rounded-[14px] bg-[#FAFCFB] dark:bg-slate-800/40 border border-[#E5EBF0] dark:border-slate-700 px-4 py-3.5 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-[10px] bg-[#E7F8EE] dark:bg-emerald-500/15 text-[#16A34A] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <span className="h-8 w-px bg-[#E5E7EB] dark:bg-slate-700 shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="text-[12px] text-[#475569] dark:text-slate-400 leading-tight">
                Connected mobile number
              </div>
              <div className="text-[15.5px] font-bold text-[#0F172A] dark:text-white mt-0.5 truncate">
                {phone}
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E7F8EE] text-[#15803D] dark:bg-emerald-500/15 dark:text-emerald-300 text-[12px] font-semibold shrink-0">
              <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-emerald-400" />
              <span>Coexistence active</span>
            </span>
          </div>

          {/* Phone address book */}
          <div className="rounded-[14px] bg-white dark:bg-slate-800/40 border border-[#E5EBF0] dark:border-slate-700 px-4 py-3.5 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-[10px] bg-[#E7F8EE] dark:bg-emerald-500/15 text-[#16A34A] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <span className="h-8 w-px bg-[#E5E7EB] dark:bg-slate-700 shrink-0" />
            <div className="flex-1 min-w-0">
              <h4 className="text-[14px] font-bold text-[#0F172A] dark:text-white leading-tight">
                Phone address book
              </h4>
              <p className="text-[12px] text-[#475569] dark:text-slate-400 mt-0.5">
                Contacts are synced to your CRM
              </p>
            </div>
            <div className="w-6 h-6 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0">
              <Check className="w-4 h-4 stroke-[2.75]" />
            </div>
          </div>

          {/* Chat history backfill */}
          <div className="rounded-[14px] bg-white dark:bg-slate-800/40 border border-[#E5EBF0] dark:border-slate-700 px-4 py-3.5 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-[10px] bg-[#E7F8EE] dark:bg-emerald-500/15 text-[#16A34A] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <MessageCircleMore className="w-5 h-5" />
            </div>
            <span className="h-8 w-px bg-[#E5E7EB] dark:bg-slate-700 shrink-0" />
            <div className="flex-1 min-w-0">
              <h4 className="text-[14px] font-bold text-[#0F172A] dark:text-white leading-tight">
                Chat history backfill
              </h4>
              <p className="text-[12px] text-[#475569] dark:text-slate-400 mt-0.5">
                {messagesImported > 0
                  ? `${messagesImported} messages imported (${chunksReceived} chunks)`
                  : isComplete
                  ? "Recent conversations are synced"
                  : "Syncing recent conversations..."}
              </p>
            </div>
            {isComplete ? (
              <div className="w-6 h-6 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                <Check className="w-4 h-4 stroke-[2.75]" />
              </div>
            ) : (
              <RefreshCw className="w-5 h-5 text-amber-500 animate-spin shrink-0" />
            )}
          </div>

          {/* Info banner */}
          <div className="rounded-[14px] bg-[#EEF7FF] dark:bg-blue-950/30 border border-[#DCEBFA] dark:border-blue-900/50 px-4 py-4 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-[#E0F0FF] dark:bg-blue-500/20 text-[#0284C7] dark:text-blue-400 flex items-center justify-center shrink-0 mt-1">
              <Info className="w-5 h-5" />
            </div>
            <span className="h-14 w-px bg-[#D5E6F7] dark:bg-blue-900/50 shrink-0 self-center" />
            <div className="flex-1 min-w-0">
              <h4 className="text-[14px] font-bold text-[#0F172A] dark:text-white leading-tight">
                Keep using WhatsApp on your phone
              </h4>
              <p className="text-[12px] text-[#334155] dark:text-slate-300 mt-1 leading-relaxed">
                You can continue chatting from your phone as usual. Replies sent from your phone appear in the CRM inbox with a &lsquo;Sent from phone&rsquo; label. The AI pauses for 60 minutes after a phone reply so you stay in control.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#EEF2F6] dark:border-slate-800 flex items-center justify-end gap-5">
          <button
            type="button"
            onClick={onClose}
            className="text-[14px] font-semibold text-[#0F172A] dark:text-slate-200 hover:text-[#475569] px-2 py-1.5 transition cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleContinueToInbox}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#14A44D] hover:bg-[#118C41] text-white text-[14px] font-semibold shadow-xs transition cursor-pointer"
          >
            <MessageCircle className="w-4.5 h-4.5" />
            <span>Continue to inbox</span>
          </button>
        </div>
      </div>
    </div>
  );
}
