import { useEffect, useRef } from "react";
import {
  Mic,
  MicOff,
  PhoneOff,
  Hand,
  AlertCircle,
  Sparkles,
  RotateCcw,
  Volume2,
} from "lucide-react";
import VoiceOrbCanvas from "../../../shared/voice/components/VoiceOrbCanvas.jsx";

const formatDuration = (sec) => {
  const m = Math.floor((sec || 0) / 60);
  const s = (sec || 0) % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

export default function SessionCoachHelperPanel({
  session,
  voice,
  onRestart,
  onEnd,
}) {
  const {
    status,
    isMuted,
    inputVolume,
    outputVolume,
    liveTranscript,
    turns,
    durationSec,
    error,
    toggleMute,
    interruptAi,
  } = voice;

  const transcriptEndRef = useRef(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns, liveTranscript]);

  const isLive = status === "listening" || status === "speaking" || status === "connecting";
  const topMistake = session?.evaluation?.mistakes?.[0];

  const promptHints = [
    topMistake?.category
      ? `How do I improve ${String(topMistake.category).replace(/_/g, " ")}?`
      : "What was my biggest mistake?",
    "Give me a better response to practice",
    "How can I close more confidently?",
  ];

  return (
    <div className="flex h-full min-h-0 flex-col bg-slate-50/70 dark:bg-slate-900/40">
      {/* Live Stage */}
      <div className="flex shrink-0 flex-col items-center border-b border-slate-200 bg-gradient-to-b from-blue-50/70 via-white to-white px-5 py-5 dark:border-slate-800 dark:from-blue-950/30 dark:via-slate-950 dark:to-slate-950">
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              <Sparkles className="h-3 w-3" />
              Live AI Coach Helper
            </span>
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            <span
              className={`h-2 w-2 rounded-full ${
                status === "listening" || status === "speaking"
                  ? "bg-emerald-500 animate-pulse"
                  : status === "error"
                    ? "bg-rose-500"
                    : "bg-amber-500"
              }`}
            />
            <span>{formatDuration(durationSec)}</span>
          </div>
        </div>

        {/* Constrained Orb */}
        <div className="mt-2 flex h-36 w-full max-w-sm items-center justify-center overflow-hidden">
          <VoiceOrbCanvas
            status={status === "error" ? "idle" : isMuted && status === "listening" ? "muted" : status}
            inputVolume={inputVolume}
            outputVolume={outputVolume}
            onInterrupt={status === "speaking" ? interruptAi : undefined}
          />
        </div>

        <p className="text-center text-sm font-bold text-slate-900 dark:text-white">
          {status === "connecting"
            ? "Connecting to your AI Coach..."
            : status === "speaking"
              ? "Coach is guiding you..."
              : status === "listening"
                ? isMuted
                  ? "Microphone muted"
                  : "Listening — ask how to improve"
                : status === "error"
                  ? "Connection or microphone error"
                  : status === "closed"
                    ? "Coaching session ended"
                    : "Ready to talk"}
        </p>

        {liveTranscript && !error && (
          <div className="mt-2.5 max-w-lg rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-center text-xs leading-relaxed text-slate-700 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
            {liveTranscript}
          </div>
        )}

        {error && (
          <div className="mt-2.5 flex max-w-lg items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          {isLive && (
            <button
              type="button"
              onClick={toggleMute}
              className={`flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                isMuted
                  ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                  : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              }`}
            >
              {isMuted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              <span>{isMuted ? "Unmute" : "Mute"}</span>
            </button>
          )}

          {status === "speaking" && (
            <button
              type="button"
              onClick={interruptAi}
              className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
            >
              <Hand className="h-3.5 w-3.5" />
              <span>Interrupt</span>
            </button>
          )}

          {isLive ? (
            <button
              type="button"
              onClick={onEnd}
              className="flex items-center gap-1.5 rounded-full bg-rose-600 px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-rose-700 cursor-pointer"
            >
              <PhoneOff className="h-3.5 w-3.5" />
              <span>End Coach Chat</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRestart}
              className="flex items-center gap-1.5 rounded-full bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{status === "error" ? "Retry Coach Chat" : "Start Again"}</span>
            </button>
          )}
        </div>

        {/* Spoken Suggestions */}
        <div className="mt-4 flex w-full flex-wrap items-center justify-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 mr-1">
            Try asking:
          </span>
          {promptHints.map((hint, i) => (
            <span
              key={i}
              className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            >
              “{hint}”
            </span>
          ))}
        </div>
      </div>

      {/* Live Coaching Conversation */}
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-5 py-3 dark:border-slate-800 dark:bg-slate-950">
          <Volume2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <h3 className="text-xs font-bold text-slate-900 dark:text-white">
            Coaching Conversation
          </h3>
          <span className="ml-auto text-[11px] font-medium text-slate-500">
            {turns.length} turns
          </span>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5 space-y-3">
          {turns.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center px-6">
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Your AI Coach Helper is reviewing your scorecard and will speak first to guide you on how to improve.
              </p>
            </div>
          ) : (
            turns.map((t, idx) => (
              <div
                key={idx}
                className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  t.role === "user"
                    ? "ml-8 bg-blue-600 text-white"
                    : "mr-8 border border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                }`}
              >
                <div className="mb-1 text-[10px] font-bold uppercase opacity-75">
                  {t.role === "user" ? "You (Sales Rep)" : "AI Coach Helper"}
                </div>
                <p>{t.text}</p>
              </div>
            ))
          )}
          <div ref={transcriptEndRef} />
        </div>
      </div>
    </div>
  );
}
