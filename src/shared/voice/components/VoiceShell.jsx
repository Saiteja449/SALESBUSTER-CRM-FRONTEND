import { useState, useEffect, useRef } from "react";
import {
  X,
  Clock, Signal, Lightbulb, ChevronRight,
} from "lucide-react";
import "./VoiceShell.css";
import VoiceOrbCanvas from "./VoiceOrbCanvas.jsx";
import VoiceControls from "./VoiceControls.jsx";
import VoiceSettingsPopover from "./VoiceSettingsPopover.jsx";
import TranscriptPanel from "./TranscriptPanel.jsx";
import VoiceErrorState from "./VoiceErrorState.jsx";
import SessionSummary from "./SessionSummary.jsx";
import EmailConfirmationCard from "../../ai/components/EmailConfirmationCard.jsx";

const SUGGESTED_HINTS = [
  "What is our lead conversion rate this month?",
  "Who is the top performing salesperson this week?",
  "How many follow-ups are overdue today?",
  "How many new leads arrived this morning vs yesterday?",
  "Which active leads have unreplied WhatsApp inquiries?",
];

export default function VoiceShell({
  isOpen,
  onClose,
  onMinimize,
  status = "idle",
  sessionStartedAt = null,
  inputVolume = 0,
  outputVolume = 0,
  liveTranscript = "",
  turns = [],
  error = null,
  voiceName = "Aoede",
  onVoiceChange,
  isMuted = false,
  onToggleMute,
  onInterrupt,
  onRetry,
  onTypeInstead,
  onSaveToChat,
  onDoneSummary,
  summaryData = null,
  leadName = "Acme Enterprises",
  pendingEmailDraft = null,
  onConfirmEmailReport = null,
  onDismissEmailReport = null,
}) {
  const [showTranscript, setShowTranscript] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [hintIndex, setHintIndex] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  const containerRef = useRef(null);

  const active = isOpen && !summaryData && !["idle", "error", "connecting"].includes(status);
  useEffect(() => {
    if (!active) {
      setElapsedSec(0);
      return;
    }
    const start = sessionStartedAt ? new Date(sessionStartedAt).getTime() : Date.now();
    const tick = () => setElapsedSec(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [active, sessionStartedAt]);

  // Keyboard shortcuts (Space = mute, I = interrupt, Esc = minimize/close, ? = help)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;

      if (e.code === "Space" && tag !== "button" && !e.repeat) {
        e.preventDefault();
        onToggleMute?.();
      } else if (e.key === "Escape") {
        e.preventDefault();
        if (onMinimize) onMinimize();
        else onClose?.();
      } else if (e.key === "i" || e.key === "I") {
        if (status === "speaking") {
          e.preventDefault();
          onInterrupt?.();
        }
      } else if (e.key === "?") {
        e.preventDefault();
        setShowHelp((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && (e.key === "e" || e.key === "E")) {
        e.preventDefault();
        onClose?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onToggleMute, onMinimize, onInterrupt, onClose, status]);

  if (!isOpen && !summaryData) return null;

  // Format timer (M:SS)
  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const mode = isMuted ? "muted" : status;
  const connecting = ["idle", "connecting", "reconnecting"].includes(status);
  const [title, subtitle, hint] = {
    processing: ["Thinking...", "Analyzing your query...", 1],
    speaking: ["Analyst Speaking...", "Let me share the information with you.", 2],
    tool_running: ["Querying CRM Database...", "Fetching relevant information", 4],
    muted: ["Microphone Muted", "Unmute or press Space to continue speaking", 0],
    connecting: ["Connecting...", "Starting your voice session", 0],
    reconnecting: ["Reconnecting...", "Restoring your voice session", 0],
    idle: ["Getting ready...", "Starting your voice session", 0],
  }[mode] || ["Live • Listening...", "Speak naturally — I'm here to help!", 0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="SalesBuster AI Live Voice Assistant"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-hidden select-none"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#eef3ff]/90 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
        onClick={onMinimize || onClose}
      />

      {/* Main Pixel-Perfect Card Container */}
      <div
        ref={containerRef}
        data-mode={mode}
        className="voice-shell relative w-full max-w-[640px] max-h-[calc(100dvh-32px)] overflow-y-auto rounded-[24px] border border-slate-200 bg-white text-[#0b1534] z-10"
      >
        <svg aria-hidden="true" viewBox="0 0 640 90" preserveAspectRatio="none" className="voice-hills">
          <path d="M0 14 Q65 45 136 30 T315 36 C500 70 555 -18 640 9 V90 H0Z" opacity=".45"/>
          <path d="M0 12 C115 24 120 101 377 58 S534 60 640 4 V90 H0Z" opacity=".55"/>
          <path d="M0 48 Q62 35 175 80 T490 76 Q568 33 640 57 V90 H0Z" opacity=".6"/>
        </svg>

        {/* Post-Session Summary View */}
        {summaryData ? (
          <div className="relative z-10 w-full flex items-center justify-center py-6">
            <SessionSummary
              durationMs={summaryData.durationMs}
              turns={summaryData.turns}
              onSaveToChat={onSaveToChat}
              onDone={onDoneSummary || onClose}
            />
          </div>
        ) : error && status === "error" ? (
          <div className="relative z-10 w-full flex items-center justify-center py-8">
            <VoiceErrorState
              error={error}
              onRetry={onRetry}
              onTypeInstead={onTypeInstead}
              onClose={onClose}
            />
          </div>
        ) : (
          <>
            <div className="voice-top">
              <div className="flex items-center gap-3">
                <div className="voice-brand" aria-hidden="true">
                  {[13,21,30,19,11].map(height => <i key={height} style={{height}} />)}
                </div>
                <div>
                  <h2 className="text-base font-bold tracking-tight leading-5">SalesBuster AI</h2>
                  <p className="text-[11px] text-slate-600 leading-[14px]">Live Sales Assistant</p>
                </div>
              </div>
              <div className="voice-connection">
                <i />{connecting ? status === "reconnecting" ? "Reconnecting" : "Connecting" : "Connected"}<Signal size={16}/>
              </div>
              <div className="flex gap-3 items-center justify-self-end">
                <div className="voice-time"><Clock size={15}/>{formatTimer(elapsedSec)}</div>
                <button type="button" onClick={onClose} aria-label="Close voice modal"><X size={20}/></button>
              </div>
            </div>

            {/* Email Report Confirmation Card (when staged via voice) */}
            {pendingEmailDraft && (
              <div className="relative z-20 w-full max-w-xl mx-auto my-2 animate-in fade-in zoom-in-95 duration-200">
                <EmailConfirmationCard
                  draft={pendingEmailDraft}
                  onConfirm={onConfirmEmailReport}
                  isVoice={true}
                  onDismiss={onDismissEmailReport}
                />
              </div>
            )}

            <div className="voice-main">
              <VoiceOrbCanvas status={mode} inputVolume={inputVolume} outputVolume={outputVolume} onInterrupt={onInterrupt}/>
              <h3 role="status"><i/>{title}</h3>
              <p title={liveTranscript || undefined}>{subtitle}</p>
              <button type="button" className="voice-hint" aria-label="Show next suggested question"
                onClick={() => setHintIndex(i => (i + 1) % SUGGESTED_HINTS.length)}>
                <span><Lightbulb size={23} strokeWidth={1.5}/></span>
                <span><small>Try asking:</small>"{SUGGESTED_HINTS[(hint + hintIndex) % SUGGESTED_HINTS.length]}"</span>
                <ChevronRight size={21}/>
              </button>
            </div>
            <div className="relative">
              <VoiceControls
                isMuted={isMuted}
                onToggleMute={onToggleMute}
                onEndCall={onClose}
                onOpenSettings={() => setShowSettings((prev) => !prev)}
                onToggleHelp={() => setShowHelp((prev) => !prev)}
              />
            </div>
          </>
        )}

        {/* Slide-over Full Transcript Panel */}
        {showTranscript && (
          <TranscriptPanel
            isOpen={showTranscript}
            onClose={() => setShowTranscript(false)}
            turns={turns}
            onClearTranscript={null}
          />
        )}

        {/* Voice Persona & Audio Settings Popover */}
        {showSettings && (
          <VoiceSettingsPopover
            isOpen={showSettings}
            onClose={() => setShowSettings(false)}
            voiceName={voiceName}
            onVoiceChange={onVoiceChange}
            inputVolume={inputVolume}
          />
        )}

        {/* Shortcuts & Help Popover */}
        {showHelp && (
          <div className="absolute bottom-20 right-8 z-50 bg-white border border-slate-200 rounded-2xl shadow-xl p-4 w-64 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h4 className="text-xs font-bold text-slate-900">Voice Shortcuts</h4>
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-2 mt-2.5 text-xs text-slate-600">
              <div className="flex justify-between items-center">
                <span>Toggle mute</span>
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border text-[10px] font-mono">
                  Space
                </kbd>
              </div>
              <div className="flex justify-between items-center">
                <span>Interrupt assistant</span>
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border text-[10px] font-mono">
                  I
                </kbd>
              </div>
              <div className="flex justify-between items-center">
                <span>Minimise / Close</span>
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border text-[10px] font-mono">
                  Esc
                </kbd>
              </div>
              <div className="flex justify-between items-center">
                <span>End call</span>
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border text-[10px] font-mono">
                  Ctrl+Shift+E
                </kbd>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
