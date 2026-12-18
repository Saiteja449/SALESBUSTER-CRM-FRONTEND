import { Mic, MicOff, Phone } from "lucide-react";

export default function VoiceControls({ isMuted, onToggleMute, onEndCall }) {
  const label = isMuted ? "Unmute microphone (Space)" : "Mute microphone (Space)";
  return (
    <div className="vs-controls">
      <button type="button" onClick={onToggleMute} aria-label={label} title={label} aria-pressed={isMuted}>
        {isMuted ? <Mic size={22}/> : <MicOff size={22}/>}
      </button>
      <button type="button" onClick={onEndCall} title="End call (Ctrl+Shift+E)">
        <Phone size={21} fill="currentColor" className="rotate-[135deg]"/> End Call
      </button>
    </div>
  );
}
