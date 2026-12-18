import { Mic, MicOff } from "lucide-react";

const levels = [4, 5, 15, 8, 18, 16, 23, 32, 39, 44, 31, 15, 9];

export default function VoiceOrbCanvas({ status, inputVolume, outputVolume, onInterrupt }) {
  const speaking = status === "speaking";
  const thinking = ["processing", "connecting", "reconnecting", "idle"].includes(status);
  const querying = status === "tool_running";
  const muted = status === "muted";
  const volume = Math.min(1, Math.max(0, (speaking ? outputVolume : inputVolume) || 0));
  const wave = (right) => !querying && !muted && (
    <div aria-hidden="true" className={right ? "vs-wave right-wave" : "vs-wave"}>
      {levels.slice(thinking ? 4 : 0).map((height, i) => (
        <i key={i} style={{
          height: thinking ? 6 : height * (speaking ? 1.3 : 1) * (1 + volume * 0.65),
          animationDelay: `-${i * 0.13}s`,
        }}/>
      ))}
    </div>
  );
  const mic = muted ? <MicOff size={40}/> : <Mic size={44} strokeWidth={1.8}/>;
  return (
    <div className="vs-stage">
      {wave(false)}
      {thinking || querying ? (
        <div className="vs-ring" aria-hidden="true">
          <svg viewBox="0 0 52 52" width="52" height="52" fill="currentColor">
            {querying ? <>
              <ellipse cx="26" cy="14" rx="18" ry="8"/>
              {[17,29].map(y => <path key={y} transform={`translate(8 ${y})`} d="M0 1 Q18 15 36 1 V9 Q18 24 0 9Z"/>)}
            </> : <path d="M25 7 Q27 18 36 20 Q27 22 25 33 Q22 22 12 20 Q22 18 25 7 M38 26 Q40 32 46 34 Q40 35 38 42 Q36 35 30 34 Q36 32 38 26"/>}
          </svg>
        </div>
      ) : speaking && onInterrupt ? (
        <button type="button" className="vs-mic" onClick={onInterrupt} title="Interrupt assistant (I)" aria-label="Interrupt assistant">{mic}</button>
      ) : <div className="vs-mic" aria-hidden="true">{mic}</div>}
      {wave(true)}
    </div>
  );
}
