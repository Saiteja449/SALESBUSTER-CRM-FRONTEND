import { useEffect, useState, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { Lock, AlertCircle, Info, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import { useAuth } from "../../auth/AuthContext.jsx";

export default function WhatsAppConnectionGate({
  featureName = "this WhatsApp feature",
  children,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { isManager, organization } = useAuth();
  const [checking, setChecking] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState("");

  const checkConnection = useCallback(async () => {
    setChecking(true);
    setError("");
    try {
      const [waRes, cloudRes] = await Promise.allSettled([
        axios.get(API_ENDPOINTS.WHATSAPP.STATUS),
        axios.get(API_ENDPOINTS.WHATSAPP_CLOUD.STATUS),
      ]);

      let connected = false;
      if (waRes.status === "fulfilled" && waRes.value.data?.success !== false) {
        const sessions = Array.isArray(waRes.value.data.sessions)
          ? waRes.value.data.sessions
          : [];
        const orgId = organization?._id || organization?.id;
        const primaryId = orgId ? `org_${orgId}` : "device_1";
        const primary =
          sessions.find((s) => s.sessionId === primaryId || s.isPrimary) ||
          sessions[0];
        if (primary?.status === "connected" || primary?.status === "syncing") {
          connected = true;
        }
      }
      if (
        !connected &&
        cloudRes.status === "fulfilled" &&
        cloudRes.value.data?.data?.isConfigured
      ) {
        connected = true;
      }
      setIsConnected(connected);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to verify WhatsApp connection status."
      );
    } finally {
      setChecking(false);
    }
  }, [organization?._id, organization?.id]);

  useEffect(() => {
    checkConnection();
  }, [checkConnection]);

  if (checking) {
    return (
      <div
        className="min-h-[65vh] flex flex-col items-center justify-center p-6 text-center"
        role="status"
        aria-live="polite"
      >
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-[#25D366] flex items-center justify-center mb-5 shadow-xs">
          <FaWhatsapp className="w-9 h-9" aria-hidden="true" />
        </div>
        <div
          className="w-10 h-10 rounded-full border-[3.5px] border-emerald-100 dark:border-emerald-950 border-t-emerald-500 animate-spin mb-5"
          aria-hidden="true"
        />
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-text-primary tracking-tight">
          Checking WhatsApp connection...
        </h2>
        <p className="mt-1.5 text-sm font-medium text-slate-500 dark:text-text-secondary">
          Please wait while we verify your WhatsApp status.
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-lg mx-auto my-12 p-6 rounded-2xl bg-bg-card border border-border-main text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-text-primary">
          Could not check WhatsApp status
        </h2>
        <p className="text-xs text-text-secondary">{error}</p>
        <button
          type="button"
          onClick={checkConnection}
          className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!isConnected) {
    const returnTo = encodeURIComponent(location.pathname + location.search);
    const featureLabel = String(featureName || "this WhatsApp feature");
    const steps = [
      "Connect your Meta account",
      "Choose a WhatsApp Business account",
      "Confirm connection",
    ];

    return (
      <div className="min-h-[calc(100vh-5.5rem)] flex items-center justify-center px-4 py-3">
        <div className="w-full max-w-md p-5 sm:p-6 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm relative space-y-3.5">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            aria-label="Close"
            className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="w-12 h-12 rounded-2xl bg-[#E8F8F0] text-[#0F9D78] flex items-center justify-center mx-auto">
            <FaWhatsapp className="w-6 h-6" />
          </div>

          <div className="text-center space-y-1.5">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#172033] leading-snug px-4">
              Connect WhatsApp to use {featureLabel}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Connecting the official WhatsApp Business account enables you to use {featureLabel.toLowerCase()} with your contacts.
            </p>
          </div>

          <ol className="space-y-2.5 py-0.5 pl-1">
            {steps.map((stepText, idx) => (
              <li key={stepText} className="relative flex items-center gap-3">
                {idx < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute left-3 top-6 h-3.5 w-px bg-[#CBEAD9]"
                  />
                )}
                <span className="w-6 h-6 rounded-full bg-[#E5F7F1] text-[#0B8A75] text-[11px] font-extrabold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span className="text-xs sm:text-sm font-bold text-[#172033]">{stepText}</span>
              </li>
            ))}
          </ol>

          <div className="rounded-xl bg-[#EEF6F8] border border-[#D8EBF0] px-3 py-2.5 flex items-center gap-2 text-xs text-[#1E3A5F]">
            <Info className="w-4 h-4 text-[#0B8A75] shrink-0" />
            <span>
              {featureLabel} will be available after the connection is verified.
            </span>
          </div>

          {isManager ? (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => navigate(`/settings/channels?returnTo=${returnTo}`)}
                className="w-full py-2.5 px-4 rounded-xl text-sm font-bold bg-[#0B8A75] hover:bg-[#097361] text-white transition cursor-pointer shadow-xs flex items-center justify-center gap-2"
              >
                <FaWhatsapp className="w-4 h-4" />
                <span>Connect WhatsApp</span>
              </button>
              <div className="flex items-center justify-center gap-4 text-xs font-semibold">
                <button
                  type="button"
                  onClick={checkConnection}
                  className="text-[#0B8A75] hover:underline cursor-pointer"
                >
                  I&apos;ve connected it
                </button>
                <span className="text-slate-300" aria-hidden="true">•</span>
                <button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  className="text-slate-500 hover:text-[#172033] transition-colors cursor-pointer"
                >
                  Maybe later
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 text-xs text-slate-600 flex items-center justify-center gap-2">
              <Lock className="w-4 h-4 text-amber-500 shrink-0" />
              <span>
                Only a Sales Manager or Organization Owner can connect WhatsApp for your organization.
              </span>
            </div>
          )}

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <Lock className="w-3.5 h-3.5" />
            <span>Secure connection through Meta</span>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
