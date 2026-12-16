import { BarChart3, MessageCircle, Users, AlertCircle, RefreshCw } from "lucide-react";
import logo from "../assets/images/Logo.png";
import "./LiveOrganizationStatus.css";

export default function LiveOrganizationStatus({ status, refresh, fullScreen = false }) {
  const failed = status === "error";
  return (
    <div className={`workspace-loader ${fullScreen ? "workspace-loader--screen" : ""}`}>
      <div className="workspace-loader__card" role={failed ? "alert" : "status"} aria-live="polite">
        {failed ? (
          <>
            <span className="workspace-loader__error-icon"><AlertCircle size={28} aria-hidden="true" /></span>
            <h2>We couldn’t open your workspace</h2>
            <p>Check your connection and try again.</p>
            <button type="button" className="workspace-loader__retry" onClick={refresh}>
              <RefreshCw size={16} aria-hidden="true" /> Try again
            </button>
          </>
        ) : (
          <>
            <div className="workspace-loader__visual" aria-hidden="true">
              <div className="workspace-loader__glow" />
              <div className="workspace-loader__orbit">
                <span className="workspace-loader__satellite workspace-loader__satellite--top"><Users size={16} /></span>
                <span className="workspace-loader__satellite workspace-loader__satellite--right"><MessageCircle size={16} /></span>
                <span className="workspace-loader__satellite workspace-loader__satellite--bottom"><BarChart3 size={16} /></span>
              </div>
              <div className="workspace-loader__logo"><img src={logo} alt="" /></div>
            </div>
            <h2>Preparing your workspace</h2>
            <p>Loading your CRM and subscription details.</p>
            <div className="workspace-loader__track" aria-hidden="true"><span /></div>
          </>
        )}
      </div>
    </div>
  );
}
