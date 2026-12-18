import VoiceDock from "../../voice/components/VoiceDock.jsx";

/**
 * Backward-compatible wrapper for InlineLiveVoiceDock.
 * Forwards props to the redesigned VoiceDock.
 */
export default function InlineLiveVoiceDock(props) {
  return <VoiceDock {...props} />;
}
