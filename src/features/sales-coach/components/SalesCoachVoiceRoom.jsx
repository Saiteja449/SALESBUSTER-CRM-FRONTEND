import { useEffect, useRef } from "react";
import { Mic, MicOff, PhoneOff, Volume2, Hand, Loader2, AlertCircle, X } from "lucide-react";
import VoiceOrbCanvas from "../../../shared/voice/components/VoiceOrbCanvas.jsx";
import { useSalesCoachVoice } from "../hooks/useSalesCoachVoice.js";

const formatDuration = (sec) => {
  const m = Math.floor((sec || 0) / 60);
  const s = (sec || 0) % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

const LEVEL_BADGE = {
  1: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  2: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  3: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
};

export default function SalesCoachVoiceRoom({
  session,
  isEvaluating = false,
  onEndAndEvaluate,
  onCancel,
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
    startCall,
    endCall,
    toggleMute,
    interruptAi,
  } = useSalesCoachVoice();

  const startedRef = useRef(false);
  const transcriptEndRef = useRef(null);

  useEffect(() => {
    if (session?._id && !startedRef.current) {
      startedRef.current = true;
      startCall(session._id);
    }
  }, [session?._id, startCall]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns, liveTranscript]);

  const handleHangup = () => {
    const result = endCall();
    onEndAndEvaluate?.(session._id, result);
  };

  const handleAbort = () => {
    endCall();
    onCancel?.();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm md:p-6">
      <div className="grid h-[90vh] max-h-[780px] w-full max-w-6xl grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950 md:grid-cols-[minmax(0,1fr)_380px]">
        {/* Left: Live Call Stage */}
        <div className="flex min-h-0 min-w-0 flex-col justify-between overflow-hidden bg-gradient-to-b from-slate-50 via-white to-slate-50 p-6 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900 md:p-8">
          {/* Header */}
          <div className="flex shrink-0 flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex whitespace-nowrap items-center rounded-full px-3 py-0.5 text-xs font-bold ${LEVEL_BADGE[session?.level] || LEVEL_BADGE[1]}`}
                >
                  Level {session?.level || 1}
                </span>
                <span className="whitespace-nowrap text-xs font-medium text-slate-500 dark:text-slate-400">
                  {session?.persona || "Customer"} • English Voice Call
                </span>
              </div>
              <h2 className="mt-2 truncate text-xl font-extrabold text-slate-900 dark:text-white">
                {session?.targetService ? `Pitching: ${session.targetService}` : "Live Sales Roleplay Call"}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="flex items-center gap-2 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-semibold text-slate-800 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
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
              <button
                type="button"
                onClick={handleAbort}
                title="Close call window"
                aria-label="Close call window"
                className="rounded-full border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Center Orb (properly constrained & clipped so waves never bleed into transcript) */}
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden py-4">
            <div className="flex w-full max-w-md items-center justify-center overflow-hidden py-4">
              <VoiceOrbCanvas
                status={status === "error" ? "idle" : status}
                inputVolume={inputVolume}
                outputVolume={outputVolume}
              />
            </div>

            <p className="mt-2 text-center text-sm font-bold text-slate-800 dark:text-slate-100">
              {isEvaluating
                ? "Evaluating your call..."
                : status === "connecting"
                  ? "Connecting to AI lead..."
                  : status === "speaking"
                    ? "Customer is speaking..."
                    : status === "listening"
                      ? isMuted
                        ? "Microphone muted"
                        : "Listening — speak naturally"
                      : status === "error"
                        ? "Microphone or connection error"
                        : "Call ready"}
            </p>

            {liveTranscript && !error && (
              <div className="mt-3 max-w-md rounded-xl border border-slate-200 bg-white/95 px-4 py-2.5 text-center text-sm text-slate-700 shadow-xs dark:border-slate-800 dark:bg-slate-900/95 dark:text-slate-200">
                {liveTranscript}
              </div>
            )}

            {error && (
              <div className="mt-3 flex max-w-md items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Bottom Controls */}
          <div className="flex shrink-0 flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={toggleMute}
              disabled={isEvaluating}
              className={`flex whitespace-nowrap items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold transition cursor-pointer ${
                isMuted
                  ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                  : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              }`}
            >
              {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              <span>{isMuted ? "Unmute" : "Mute"}</span>
            </button>

            {status === "speaking" && (
              <button
                type="button"
                onClick={interruptAi}
                disabled={isEvaluating}
                className="flex whitespace-nowrap items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
              >
                <Hand className="h-4 w-4" />
                <span>Interrupt</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleHangup}
              disabled={isEvaluating}
              className="flex whitespace-nowrap items-center gap-2 rounded-full bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
            >
              {isEvaluating ? <Loader2 className="h-4 w-4 animate-spin" /> : <PhoneOff className="h-4 w-4" />}
              <span>{isEvaluating ? "Scoring Call..." : "End Call & Evaluate"}</span>
            </button>

            {error && (
              <button
                type="button"
                onClick={handleAbort}
                className="whitespace-nowrap rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
              >
                Close
              </button>
            )}
          </div>
        </div>

        {/* Right: Fixed-width Live Transcript Panel */}
        <div className="flex min-h-0 flex-col border-t border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/50 md:border-l md:border-t-0">
          <div className="flex shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-950">
            <Volume2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Live Transcript</h3>
            <span className="ml-auto text-xs font-medium text-slate-500">{turns.length} turns</span>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-3">
            {turns.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-4 text-center">
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Transcript will appear here as you and the AI lead speak.
                </p>
              </div>
            ) : (
              turns.map((t, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    t.role === "user"
                      ? "ml-6 bg-blue-600 text-white"
                      : "mr-6 border border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  }`}
                >
                  <div className="mb-1 text-[10px] font-bold uppercase opacity-75">
                    {t.role === "user" ? "You (Sales Rep)" : "Lead (Customer)"}
                  </div>
                  <p>{t.text}</p>
                </div>
              ))
            )}
            <div ref={transcriptEndRef} />
          </div>

          {Array.isArray(session?.objectionFocus) && session.objectionFocus.length > 0 && (
            <div className="shrink-0 border-t border-slate-200 bg-white px-5 py-3.5 dark:border-slate-800 dark:bg-slate-950">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Scenario Focus
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {session.objectionFocus.map((tag) => (
                  <span
                    key={tag}
                    className="whitespace-nowrap rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {tag.replace(/_/g, " ")}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
