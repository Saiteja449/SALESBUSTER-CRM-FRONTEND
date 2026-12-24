import { useState, useEffect, useRef, useCallback } from "react";
import { socket } from "../../../shared/lib/socket.js";
import { LiveAudioRecorder, LiveAudioPlayer } from "../../../shared/voice/audioStreamer.js";

/**
 * Dedicated live voice hook for the post-call AI Coach Helper inside the
 * Detailed Review / Evaluation Scorecard drawer.
 * Uses isolated coach_debrief_* socket events so it never collides with live roleplay calls.
 */
export function useSalesCoachDebriefVoice() {
  const [status, setStatus] = useState("idle"); // idle | connecting | listening | speaking | error | closed
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [inputVolume, setInputVolume] = useState(0);
  const [outputVolume, setOutputVolume] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [turns, setTurns] = useState([]);
  const [durationSec, setDurationSec] = useState(0);
  const [error, setError] = useState(null);

  const recorderRef = useRef(null);
  const playerRef = useRef(null);
  const isMutedRef = useRef(false);
  const currentAssistantRef = useRef("");
  const currentUserRef = useRef("");
  const startedAtRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    playerRef.current = new LiveAudioPlayer({
      onVolumeChange: (vol) => setOutputVolume(vol),
      onPlaybackEnded: () => {
        setOutputVolume(0);
        setStatus((prev) => (prev === "speaking" ? "listening" : prev));
      },
    });
    return () => {
      playerRef.current?.stop();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const commitTurn = useCallback((role, text) => {
    const clean = String(text || "").trim();
    if (!clean) return;
    setTurns((prev) => [
      ...prev,
      { role, text: clean, timestamp: new Date().toISOString() },
    ]);
  }, []);

  useEffect(() => {
    const handleReady = () => {
      setIsConnected(true);
      setStatus("listening");
      setError(null);
      startedAtRef.current = Date.now();
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        if (startedAtRef.current) {
          setDurationSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
        }
      }, 1000);
    };

    const handleStatus = (data) => {
      if (data?.state === "speaking") setStatus("speaking");
      else if (data?.state === "listening") setStatus("listening");
      else if (data?.state === "closed") {
        setIsConnected(false);
        setStatus("closed");
      }
    };

    const handleAudioOut = (data) => {
      if (data?.data && playerRef.current) {
        playerRef.current.enqueueAudioChunk(data.data);
      }
    };

    const handleInterrupted = () => {
      playerRef.current?.stop();
      setStatus("listening");
    };

    const handleAssistantText = (data) => {
      if (!data?.text) return;
      currentAssistantRef.current += (currentAssistantRef.current ? " " : "") + data.text;
      setLiveTranscript(currentAssistantRef.current);
    };

    const handleUserInterim = (data) => {
      if (data?.text) {
        setLiveTranscript(`You: ${data.text}`);
      }
    };

    const handleUserFinal = (data) => {
      if (data?.text) {
        currentUserRef.current += (currentUserRef.current ? " " : "") + data.text;
        setLiveTranscript(`You: ${currentUserRef.current}`);
      }
    };

    const handleTurnComplete = () => {
      if (currentUserRef.current.trim()) {
        commitTurn("user", currentUserRef.current);
        currentUserRef.current = "";
      }
      if (currentAssistantRef.current.trim()) {
        commitTurn("assistant", currentAssistantRef.current);
        currentAssistantRef.current = "";
      }
      setStatus("listening");
    };

    const handleError = (data) => {
      setError(data?.message || "Live Coach Helper error.");
      setStatus("error");
    };

    socket.on("coach_debrief_ready", handleReady);
    socket.on("coach_debrief_status", handleStatus);
    socket.on("coach_debrief_audio_out", handleAudioOut);
    socket.on("coach_debrief_interrupted", handleInterrupted);
    socket.on("coach_debrief_transcript", handleAssistantText);
    socket.on("coach_debrief_transcript_interim", handleUserInterim);
    socket.on("coach_debrief_transcript_final", handleUserFinal);
    socket.on("coach_debrief_turn_complete", handleTurnComplete);
    socket.on("coach_debrief_error", handleError);

    return () => {
      socket.off("coach_debrief_ready", handleReady);
      socket.off("coach_debrief_status", handleStatus);
      socket.off("coach_debrief_audio_out", handleAudioOut);
      socket.off("coach_debrief_interrupted", handleInterrupted);
      socket.off("coach_debrief_transcript", handleAssistantText);
      socket.off("coach_debrief_transcript_interim", handleUserInterim);
      socket.off("coach_debrief_transcript_final", handleUserFinal);
      socket.off("coach_debrief_turn_complete", handleTurnComplete);
      socket.off("coach_debrief_error", handleError);
    };
  }, [commitTurn]);

  const startDebrief = useCallback(async (sessionId) => {
    setError(null);
    setTurns([]);
    currentAssistantRef.current = "";
    currentUserRef.current = "";
    setLiveTranscript("");
    setDurationSec(0);
    setStatus("connecting");

    try {
      recorderRef.current = new LiveAudioRecorder({
        onAudioChunk: (base64Chunk) => {
          if (!isMutedRef.current) {
            socket.emit("coach_debrief_audio_in", base64Chunk);
          }
        },
        onVolumeChange: (vol) => setInputVolume(isMutedRef.current ? 0 : vol),
      });
      await recorderRef.current.start();
      if (!socket.connected) socket.connect();
      socket.emit("coach_debrief_start", { sessionId });
    } catch (err) {
      setError(err?.message || "Microphone access failed. Please allow microphone permissions.");
      setStatus("error");
    }
  }, []);

  const endDebrief = useCallback(() => {
    if (currentUserRef.current.trim()) {
      commitTurn("user", currentUserRef.current);
      currentUserRef.current = "";
    }
    if (currentAssistantRef.current.trim()) {
      commitTurn("assistant", currentAssistantRef.current);
      currentAssistantRef.current = "";
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    recorderRef.current?.stop();
    recorderRef.current = null;
    playerRef.current?.stop();
    socket.emit("coach_debrief_stop");
    setIsConnected(false);
    setStatus("closed");
  }, [commitTurn]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const interruptAi = useCallback(() => {
    playerRef.current?.stop();
    setStatus("listening");
  }, []);

  return {
    status,
    isConnected,
    isMuted,
    inputVolume,
    outputVolume,
    liveTranscript,
    turns,
    durationSec,
    error,
    startDebrief,
    endDebrief,
    toggleMute,
    interruptAi,
  };
}
