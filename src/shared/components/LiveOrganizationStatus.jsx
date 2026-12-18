import { useEffect, useState } from "react";
import { Check, RefreshCw } from "lucide-react";
import brandMark from "../../assets/images/brand-mark.png";
import "./LiveOrganizationStatus.css";

const LOADING_STAGES = [
  {
    key: "preparing",
    stepLabel: "Preparing",
    title: "Preparing your workspace",
    subtitle: "Loading your CRM and subscription details.",
  },
  {
    key: "setting-up",
    stepLabel: "Setting Up",
    title: "Setting up your workspace",
    subtitle: "Connecting your team and channels.",
  },
  {
    key: "almost-there",
    stepLabel: "Almost There",
    title: "Almost there",
    subtitle: "Finalizing your workspace.",
  },
];

export default function LiveOrganizationStatus({
  status,
  refresh,
  fullScreen = false,
}) {
  const failed = status === "error";
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    if (failed) return;
    const timer = setInterval(() => {
      setStageIndex((prev) =>
        prev < LOADING_STAGES.length - 1 ? prev + 1 : prev
      );
    }, 2400);
    return () => clearInterval(timer);
  }, [failed]);

  const activeIndex = failed ? 0 : stageIndex;
  const stage = LOADING_STAGES[activeIndex];

  return (
    <div
      className={`workspace-loader ${
        fullScreen ? "workspace-loader--screen" : ""
      }`}
    >
      <div
        className="workspace-loader__container"
        role={failed ? "alert" : "status"}
        aria-live="polite"
      >
        {failed ? (
          <div className="workspace-loader__error-card">
            <div className="workspace-loader__error-ring" aria-hidden="true">
              <span>!</span>
            </div>
            <h2>We couldn’t open your workspace</h2>
            <p>Check your connection and try again.</p>
            <button
              type="button"
              className="workspace-loader__retry"
              onClick={refresh}
            >
              <RefreshCw size={16} aria-hidden="true" />
              <span>Try again</span>
            </button>
          </div>
        ) : (
          <>
            <div className="workspace-loader__logo-wrap">
              <img
                src={brandMark}
                alt="SalesBuster"
                className="workspace-loader__logo"
              />
            </div>

            <h2 className="workspace-loader__title">{stage.title}</h2>
            <p className="workspace-loader__subtitle">{stage.subtitle}</p>

            {/* 3-Step Horizontal Stepper */}
            <div className="workspace-loader__stepper" aria-hidden="true">
              {LOADING_STAGES.map((item, idx) => {
                const isDone = idx <= activeIndex && idx === 0 ? true : idx < activeIndex;
                const isCurrent = idx === activeIndex && idx > 0;
                const isCompletedOrCurrentFirst = idx <= activeIndex;

                return (
                  <div key={item.key} className="workspace-loader__step-item">
                    {idx > 0 && (
                      <div
                        className={`workspace-loader__connector ${
                          idx <= activeIndex ? "is-filled" : ""
                        }`}
                      />
                    )}
                    <div className="workspace-loader__step-node">
                      <span
                        className={`workspace-loader__step-circle ${
                          isDone || (activeIndex === 0 && idx === 0)
                            ? "is-done"
                            : isCurrent
                              ? "is-current"
                              : idx === 1 && activeIndex === 0
                                ? "is-next"
                                : "is-pending"
                        }`}
                      >
                        {isDone || (activeIndex === 0 && idx === 0) ? (
                          <Check size={14} strokeWidth={3} />
                        ) : (isCurrent || (idx === 1 && activeIndex === 0)) ? (
                          <span className="workspace-loader__step-dot" />
                        ) : null}
                      </span>
                      <span
                        className={`workspace-loader__step-label ${
                          isCompletedOrCurrentFirst ? "is-active" : ""
                        }`}
                      >
                        {item.stepLabel}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom 3-dot Indicator */}
            <div className="workspace-loader__dots" aria-hidden="true">
              {LOADING_STAGES.map((item, idx) => (
                <span
                  key={item.key}
                  className={idx === activeIndex ? "is-active" : idx === activeIndex + 1 ? "is-mid" : ""}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
