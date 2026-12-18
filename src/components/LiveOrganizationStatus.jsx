import { useEffect, useState } from "react";
import { BarChart3, MessageCircle, Users, RefreshCw } from "lucide-react";
import logo from "../assets/images/Logo.png";
import "./LiveOrganizationStatus.css";

const LOADING_STAGES = [
  {
    key: "preparing",
    title: "Preparing your workspace",
    subtitle: "Loading your CRM and subscription details.",
    indicator: "dots",
  },
  {
    key: "setting-up",
    title: "Setting up your workspace",
    subtitle: "Connecting your team and channels.",
    indicator: "bar",
  },
  {
    key: "almost-there",
    title: "Almost there...",
    subtitle: "Finalizing your workspace.",
    indicator: "bar",
  },
];

function BrandMark({ className = "" }) {
  return (
    <svg
      viewBox="0 0 64 76"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M27 6L12 24H21V48C21 57.941 29.059 66 39 66C48.941 66 57 57.941 57 48C57 38.059 48.941 30 39 30C35.8 30 32.8 30.84 30.2 32.3V24H42L27 6Z"
        fill="#00A39C"
      />
      <circle cx="39" cy="48" r="9.5" fill="var(--bg-card, #ffffff)" />
    </svg>
  );
}

export default function LiveOrganizationStatus({ status, refresh, fullScreen = false }) {
  const failed = status === "error";
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    if (failed) {
      setStageIndex(0);
      return;
    }
    const timer = setInterval(() => {
      setStageIndex((prev) => (prev < LOADING_STAGES.length - 1 ? prev + 1 : prev));
    }, 2600);
    return () => clearInterval(timer);
  }, [failed]);

  const stage = LOADING_STAGES[stageIndex];

  return (
    <div className={`workspace-loader ${fullScreen ? "workspace-loader--screen" : ""}`}>
      <div className="workspace-loader__card" role={failed ? "alert" : "status"} aria-live="polite">
        {failed ? (
          <>
            <div className="workspace-loader__error-wrap" aria-hidden="true">
              <span className="workspace-loader__error-ticks">
                <i />
                <i />
              </span>
              <div className="workspace-loader__error-ring">
                <span>!</span>
              </div>
            </div>
            <h2>We couldn’t open your workspace</h2>
            <p>Check your connection and try again.</p>
            <button type="button" className="workspace-loader__retry" onClick={refresh}>
              <RefreshCw size={16} aria-hidden="true" /> Try again
            </button>
          </>
        ) : (
          <>
            <div className="workspace-loader__wordmark">
              <img src={logo} alt="salesbuster.ai" />
            </div>

            {stage.key === "preparing" && (
              <div className="workspace-loader__visual workspace-loader__visual--ring" aria-hidden="true">
                <div className="workspace-loader__glow" />
                <div className="workspace-loader__ring-track">
                  <span className="workspace-loader__ring-dot workspace-loader__ring-dot--1" />
                  <span className="workspace-loader__ring-dot workspace-loader__ring-dot--2" />
                </div>
                <div className="workspace-loader__emblem">
                  <BrandMark className="workspace-loader__mark" />
                </div>
              </div>
            )}

            {stage.key === "setting-up" && (
              <div className="workspace-loader__visual workspace-loader__visual--laptop" aria-hidden="true">
                <div className="workspace-loader__glow" />
                <div className="workspace-loader__rays workspace-loader__rays--left">
                  <span />
                  <span />
                  <span />
                </div>
                <div className="workspace-loader__laptop">
                  <div className="workspace-loader__laptop-screen">
                    <BrandMark className="workspace-loader__mark workspace-loader__mark--sm" />
                  </div>
                  <div className="workspace-loader__laptop-base" />
                </div>
                <div className="workspace-loader__rays workspace-loader__rays--right">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}

            {stage.key === "almost-there" && (
              <div className="workspace-loader__visual workspace-loader__visual--orbit" aria-hidden="true">
                <div className="workspace-loader__glow" />
                <div className="workspace-loader__orbit">
                  <span className="workspace-loader__satellite workspace-loader__satellite--top">
                    <Users size={15} />
                  </span>
                  <span className="workspace-loader__satellite workspace-loader__satellite--left">
                    <BarChart3 size={15} />
                  </span>
                  <span className="workspace-loader__satellite workspace-loader__satellite--right">
                    <MessageCircle size={15} />
                  </span>
                </div>
                <div className="workspace-loader__emblem workspace-loader__emblem--orbit">
                  <BrandMark className="workspace-loader__mark" />
                </div>
              </div>
            )}

            <h2>{stage.title}</h2>
            <p>{stage.subtitle}</p>

            {stage.indicator === "dots" ? (
              <div className="workspace-loader__dots" aria-hidden="true">
                <span className="is-active" />
                <span />
                <span />
              </div>
            ) : (
              <div className="workspace-loader__track" aria-hidden="true">
                <span />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
