import { useState, useEffect, useRef, useCallback } from "react";
import { socket } from "../../../shared/lib/socket.js";
import { LiveAudioRecorder, LiveAudioPlayer } from "../../../shared/voice/audioStreamer.js";

/**
 * Dedicated live voice calling hook for AI Sales Coach (gemini-4-live).
 * Reuses LiveAudioRecorder & LiveAudioPlayer with isolated coach_voice_* socket events.
 */
export function useSalesCoachVoice() {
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
  const turnsRef = useRef([]);
  const currentAssistantRef = useRef("");
  const currentUserRef = useRef("");
  const startedAtRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    turnsRef.current = turns;
  }, [turns]);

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
    const entry = {
      role,
      text: clean,
      timestamp: new Date().toISOString(),
    };
    setTurns((prev) => {
      const next = [...prev, entry];
      turnsRef.current = next;
      return next;
    });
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
      setError(data?.message || "Live voice call error.");
      setStatus("error");
    };

    socket.on("coach_voice_ready", handleReady);
    socket.on("coach_voice_status", handleStatus);
    socket.on("coach_voice_audio_out", handleAudioOut);
    socket.on("coach_voice_interrupted", handleInterrupted);
    socket.on("coach_voice_transcript", handleAssistantText);
    socket.on("coach_voice_transcript_interim", handleUserInterim);
    socket.on("coach_voice_transcript_final", handleUserFinal);
    socket.on("coach_voice_turn_complete", handleTurnComplete);
    socket.on("coach_voice_error", handleError);

    return () => {
      socket.off("coach_voice_ready", handleReady);
      socket.off("coach_voice_status", handleStatus);
      socket.off("coach_voice_audio_out", handleAudioOut);
      socket.off("coach_voice_interrupted", handleInterrupted);
      socket.off("coach_voice_transcript", handleAssistantText);
      socket.off("coach_voice_transcript_interim", handleUserInterim);
      socket.off("coach_voice_transcript_final", handleUserFinal);
      socket.off("coach_voice_turn_complete", handleTurnComplete);
      socket.off("coach_voice_error", handleError);
    };
  }, [commitTurn]);

  const startCall = useCallback(async (sessionId) => {
    setError(null);
    setTurns([]);
    turnsRef.current = [];
    currentAssistantRef.current = "";
    currentUserRef.current = "";
    setLiveTranscript("");
    setDurationSec(0);
    setStatus("connecting");

    try {
      recorderRef.current = new LiveAudioRecorder({
        onAudioChunk: (base64Chunk) => {
          if (!isMutedRef.current) {
            socket.emit("coach_voice_audio_in", base64Chunk);
          }
        },
        onVolumeChange: (vol) => setInputVolume(isMutedRef.current ? 0 : vol),
      });
      await recorderRef.current.start();
      if (!socket.connected) socket.connect();
      socket.emit("coach_voice_start", { sessionId });
    } catch (err) {
      setError(err?.message || "Microphone access failed. Please allow microphone permissions.");
      setStatus("error");
    }
  }, []);

  const endCall = useCallback(() => {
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
    socket.emit("coach_voice_stop");
    setIsConnected(false);
    setStatus("closed");
    const elapsed = startedAtRef.current
      ? Math.max(0, Math.round((Date.now() - startedAtRef.current) / 1000))
      : durationSec;
    return {
      transcript: turnsRef.current,
      durationSeconds: elapsed,
    };
  }, [commitTurn, durationSec]);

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
    startCall,
    endCall,
    toggleMute,
    interruptAi,
  };
}
