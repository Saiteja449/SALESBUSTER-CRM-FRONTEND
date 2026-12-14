import { useEffect, useState } from "react";
import { X, RefreshCw, LogOut } from "lucide-react";

export default function WhatsAppConnectModal({ isOpen, onClose, sessions = [], onDisconnect, onRefresh, loadingSessions = {}, organizationName = "", currentUser }) {
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const role = String(currentUser?.role || "").toLowerCase();
  const canManage = Boolean(currentUser?.isOrgOwner || ["sales manager", "super_admin", "super admin", "admin"].includes(role));
  const session = sessions.find((item) => item.isPrimary) || sessions[0];
  const connected = ["connected", "syncing"].includes(session?.status);
  const busy = Boolean(loadingSessions[session?.sessionId]);
  useEffect(() => {
    if (!isOpen) return;
    setConfirmDisconnect(false);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const escape = (event) => { if (event.key === "Escape") onClose?.(); };
    window.addEventListener("keydown", escape);
    return () => { document.body.style.overflow = overflow; window.removeEventListener("keydown", escape); };
  }, [isOpen, onClose]);
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div role="dialog" aria-modal="true" aria-label="Company WhatsApp connection" className="w-full max-w-md rounded-2xl bg-white p-6 space-y-4">
        <div className="flex items-center justify-between"><h2 className="font-bold">Company WhatsApp</h2><button type="button" onClick={onClose} aria-label="Close"><X size={20} /></button></div>
        <p>{organizationName || "Your organization"} uses one WhatsApp connection for the team inbox, approved templates, and campaigns.</p>
        <p className="font-medium">{session?.connectedPhone || session?.connectedName || "Company line"} · {connected ? (session.status === "syncing" ? "Syncing" : "Connected") : "Disconnected"}</p>
        {onRefresh && <button type="button" disabled={busy} onClick={onRefresh} className="inline-flex items-center gap-2"><RefreshCw size={16} />Refresh status</button>}
        {canManage ? <div className="space-y-3">
          <a href="/channels" className="block text-blue-600 font-semibold">Manage connection in Channels</a>
          {connected && onDisconnect && <button type="button" disabled={busy} className="inline-flex items-center gap-2 text-red-600" onClick={() => { if (confirmDisconnect) { onDisconnect(session.sessionId); setConfirmDisconnect(false); } else setConfirmDisconnect(true); }}><LogOut size={16} />{confirmDisconnect ? "Confirm company disconnection" : "Disconnect company WhatsApp"}</button>}
        </div> : <p>Ask your sales manager to manage this connection.</p>}
      </div>
    </div>
  );
}
