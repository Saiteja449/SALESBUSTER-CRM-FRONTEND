import { useEffect, useState, useCallback, useRef } from "react";
import axios from "axios";
import WhatsAppPreScreenModal from "./WhatsAppPreScreenModal.jsx";
import WhatsAppSyncStatusModal from "./WhatsAppSyncStatusModal.jsx";
import ConnectionFlowModal from "../../settings/components/ConnectionFlowModal.jsx";
import { RefreshCw, Smartphone, Link2, Unlink, Info, X } from "lucide-react";
import { API_ENDPOINTS, BACKEND_URL } from "../../../shared/lib/constants.js";
import { useAuth } from "../../auth/AuthContext.jsx";

export default function WhatsAppConnectButton({
  onConnected,
  connectedAccount = null,
  onDisconnect,
  disabledReason = "",
}) {
  const { isManager } = useAuth();
  const [isPreScreenOpen, setIsPreScreenOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isSdkLoaded, setIsSdkLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isDisconnectOpen, setIsDisconnectOpen] = useState(false);
  const disconnectPopoverRef = useRef(null);
  const [activeAccount, setActiveAccount] = useState(connectedAccount);
  const [isFlowOpen, setIsFlowOpen] = useState(false);
  const [flowPhase, setFlowPhase] = useState("progress");
  const [flowError, setFlowError] = useState("");

  useEffect(() => {
    if (connectedAccount) {
      setActiveAccount(connectedAccount);
    }
  }, [connectedAccount]);

  const capturedWabaIdRef = useRef(null);
  const capturedPhoneIdRef = useRef(null);
  const capturedCodeRef = useRef(null);
  const signupCompleteRef = useRef(false);
  const hasOnboardedRef = useRef(false);

  const metaAppId = import.meta.env.VITE_META_APP_ID || "";
  const metaConfigId = import.meta.env.VITE_META_EMBEDDED_SIGNUP_CONFIG_ID || "";
  const metaGraphVersion = import.meta.env.VITE_META_GRAPH_API_VERSION || "v21.0";
  const enableCoexistence = import.meta.env.VITE_WHATSAPP_ENABLE_COEXISTENCE !== "false";

  // 1. Initialize Facebook JS SDK v4
  useEffect(() => {
    if (!metaAppId || metaAppId === "public_meta_app_id") {
      return;
    }

    if (window.FB) {
      try {
        window.FB.init({
          appId: metaAppId,
          cookie: true,
          xfbml: false,
          version: metaGraphVersion,
        });
        setIsSdkLoaded(true);
      } catch (e) {
        console.error("[MetaSDK] Init error:", e);
      }
      return;
    }

    window.fbAsyncInit = function () {
      try {
        window.FB.init({
          appId: metaAppId,
          cookie: true,
          xfbml: false,
          version: metaGraphVersion,
        });
        setIsSdkLoaded(true);
        console.log("[MetaSDK] Facebook JS SDK initialized.");
      } catch (err) {
        console.error("[MetaSDK] Init error:", err);
      }
    };

    const existingScript = document.getElementById("facebook-jssdk");
    if (!existingScript) {
      const script = document.createElement("script");
      script.id = "facebook-jssdk";
      script.src = "https://connect.facebook.net/en_US/sdk.js";
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
    }
  }, [metaAppId, metaGraphVersion]);

  // 2. Complete Onboarding with Backend
  const completeOnboarding = useCallback(
    async (code, wabaId, phoneNumberId) => {
      if (!code || isLoading) return;
      setFlowPhase("progress");
      setFlowError("");
      setIsFlowOpen(true);
      setIsLoading(true);
      try {
        const token = localStorage.getItem("token");
        const res = await axios.post(
          `${BACKEND_URL}/api/whatsapp/coexistence/onboard`,
          { code, wabaId, phoneNumberId },
          {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          }
        );

        if (res.data?.success) {
          setIsPreScreenOpen(false);
          setActiveAccount(res.data.account);
          setFlowPhase("success");
          if (onConnected) onConnected(res.data.account);
        } else {
          throw new Error(res.data?.message || "WhatsApp account linking was not confirmed by the server.");
        }
      } catch (err) {
        console.error("[CoexistenceOnboardError]", err);
        hasOnboardedRef.current = false;
        setFlowError(err.response?.data?.message || err.message || "Failed to complete WhatsApp coexistence connection.");
        setFlowPhase("error");
      } finally {
        setIsLoading(false);
      }
    },
    [isLoading, onConnected]
  );

  // Coordinate authorization code and confirmed signup completion event reliably without arbitrary timeout races
  const checkAndTriggerOnboard = useCallback(() => {
    if (hasOnboardedRef.current) return;
    const code = capturedCodeRef.current;
    const isCompleted = signupCompleteRef.current;

    // Both authorization code and confirmed completion event are strictly required
    if (code && isCompleted) {
      hasOnboardedRef.current = true;
      const wabaId = capturedWabaIdRef.current;
      const phoneId = capturedPhoneIdRef.current;
      completeOnboarding(code, wabaId, phoneId);
    }
  }, [completeOnboarding]);

  // 3. Window Message Listener (Embedded Signup Event Callback)
  useEffect(() => {
    const handleMessage = async (event) => {
      if (typeof event.origin === "string" && !event.origin.includes("facebook.com")) {
        return;
      }

      try {
        const data =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;

        if (data?.type === "WA_EMBEDDED_SIGNUP") {
          console.log("[MetaSDK] WA_EMBEDDED_SIGNUP event:", data);

          if (data.event === "CANCEL") {
            console.log("[MetaSDK] Embedded signup cancelled by user.");
            setIsLoading(false);
            return;
          }

          // Require a valid completion event (FINISH or COMPLETE) with signup data
          if (data.event === "FINISH" || data.event === "COMPLETE" || data.data?.phone_number_id) {
            signupCompleteRef.current = true;
            const { waba_id, phone_number_id } = data.data || {};
            if (waba_id) capturedWabaIdRef.current = waba_id;
            if (phone_number_id) capturedPhoneIdRef.current = phone_number_id;

            checkAndTriggerOnboard();
          }
        }
      } catch (err) {
        // Ignore non-JSON postMessages
      }
    };

    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [checkAndTriggerOnboard]);

  // 4. Launch Embedded Signup v4 Dialog (Coexistence mode)
  const launchEmbeddedSignup = useCallback(() => {
    setIsPreScreenOpen(false);

    if (!metaAppId || metaAppId === "public_meta_app_id" || !metaConfigId || metaConfigId === "public_config_id") {
      alert(
        "Meta App Configuration Missing:\n\nPlease add your VITE_META_APP_ID and VITE_META_EMBEDDED_SIGNUP_CONFIG_ID in your frontend .env file, then restart the frontend dev server."
      );
      return;
    }

    if (window.location.protocol === "http:" && window.location.hostname !== "localhost") {
      alert(
        "Meta Security Requirement:\n\nFacebook Login can only run on HTTPS or http://localhost (not 127.0.0.1 or an IP address).\n\nPlease open your app using http://localhost:5173 or an HTTPS URL."
      );
      return;
    }

    if (!window.FB || typeof window.FB.login !== "function") {
      alert("Facebook SDK is still loading or could not be initialized. Please refresh the page and try again.");
      return;
    }

    hasOnboardedRef.current = false;
    capturedWabaIdRef.current = null;
    capturedPhoneIdRef.current = null;
    capturedCodeRef.current = null;

    try {
      window.FB.login(
        (response) => {
          console.log("[MetaSDK] FB.login response:", response);
          if (response?.authResponse?.code) {
            capturedCodeRef.current = response.authResponse.code;
            checkAndTriggerOnboard();
          }
        },
        {
          config_id: metaConfigId,
          response_type: "code",
          override_default_response_type: true,
          auth_type: "rerequest",
          extras: {
            ...(enableCoexistence
              ? {
                  featureType: "whatsapp_business_app_onboarding",
                  sessionInfoVersion: "3",
                }
              : {}),
            setup: {},
          },
        }
      );
    } catch (fbErr) {
      console.error("[MetaSDK Login Error]", fbErr);
      alert("Could not open Meta Login popup. Please ensure popups are allowed in your browser.");
    }
  }, [metaAppId, metaConfigId, checkAndTriggerOnboard]);

  // 5. Disconnect handler
  const handleDisconnect = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      await axios.post(
        `${BACKEND_URL}/api/whatsapp/coexistence/disconnect`,
        { phoneNumberId: activeAccount?.phoneNumberId },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );
      setIsDisconnectOpen(false);
      setActiveAccount(null);
      if (onDisconnect) onDisconnect();
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Failed to disconnect account.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isDisconnectOpen) return;
    const handleOutsideClick = (e) => {
      if (disconnectPopoverRef.current && !disconnectPopoverRef.current.contains(e.target)) {
        setIsDisconnectOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setIsDisconnectOpen(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [isDisconnectOpen]);

  const isConnected =
    activeAccount?.status === "connected" ||
    activeAccount?.status === "syncing" ||
    connectedAccount?.status === "connected" ||
    connectedAccount?.status === "syncing";

  if (!isManager) {
    return null;
  }

  if (isConnected) {
    return (
      <>
        <div className="flex flex-col gap-2.5 w-full">
          <div className="flex items-center gap-2.5 w-full">
          <button
            type="button"
            onClick={() => setIsSyncModalOpen(true)}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0F52F5] hover:bg-[#0B43CC] text-white rounded-[10px] text-[13px] font-semibold transition shadow-xs cursor-pointer whitespace-nowrap"
            title="View Coexistence Sync Details"
          >
            <Link2 className="w-4 h-4 shrink-0" />
            <span>Manage connection</span>
          </button>

          <div className="relative flex-1" ref={disconnectPopoverRef}>
            <button
              type="button"
              onClick={() => setIsDisconnectOpen((prev) => !prev)}
              disabled={isLoading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white dark:bg-bg-card hover:bg-red-50 dark:hover:bg-red-500/10 text-[#DC2626] dark:text-red-400 border border-[#DC2626]/50 hover:border-[#DC2626] rounded-[10px] text-[13px] font-semibold transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Unlink className="w-4 h-4 shrink-0" />
              <span>Disconnect</span>
            </button>

            {isDisconnectOpen && (
              <div
                role="dialog"
                aria-label="Disconnect WhatsApp"
                className="absolute right-0 top-full mt-2.5 z-40 w-[290px] rounded-[12px] bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main shadow-[0_12px_32px_-4px_rgba(15,23,42,0.18)] p-4 text-left"
              >
                <div className="absolute -top-[7px] right-10 w-3 h-3 rotate-45 bg-white dark:bg-bg-card border-l border-t border-[#E2E8F0] dark:border-border-main" />
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-[14.5px] font-bold text-[#111827] dark:text-text-primary leading-tight">
                    Disconnect WhatsApp?
                  </h4>
                  <button
                    type="button"
                    onClick={() => setIsDisconnectOpen(false)}
                    aria-label="Close confirmation"
                    className="text-[#475569] hover:text-[#111827] dark:text-text-secondary dark:hover:text-text-primary p-0.5 rounded cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[12px] text-[#475569] dark:text-text-secondary mt-1.5 leading-snug">
                  New messages will stop syncing to SalesBuster. Your saved leads stay in CRM.
                </p>
                <div className="flex items-center justify-end gap-2 mt-4">
                  <button
                    type="button"
                    onClick={() => setIsDisconnectOpen(false)}
                    disabled={isLoading}
                    className="px-3.5 py-1.5 rounded-[9px] bg-white dark:bg-bg-secondary border border-[#CBD5E1] dark:border-border-main hover:bg-slate-50 text-[#111827] dark:text-text-primary text-[12.5px] font-semibold transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDisconnect}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[9px] bg-white dark:bg-bg-card hover:bg-red-50 dark:hover:bg-red-500/10 border border-[#DC2626]/60 hover:border-[#DC2626] text-[#DC2626] dark:text-red-400 text-[12.5px] font-semibold transition cursor-pointer disabled:opacity-50"
                  >
                    {isLoading ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Unlink className="w-3.5 h-3.5" />
                    )}
                    <span>{isLoading ? "Disconnecting..." : "Disconnect line"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          </div>

          <div className="flex items-center gap-1.5 text-[11.5px] text-[#475569] dark:text-text-secondary">
            <Info className="w-3.5 h-3.5 shrink-0 text-[#64748B]" />
            <span>Disconnecting stops new messages from syncing.</span>
          </div>
        </div>

        <WhatsAppSyncStatusModal
          isOpen={isSyncModalOpen}
          onClose={() => setIsSyncModalOpen(false)}
          account={activeAccount || connectedAccount}
        />
        <ConnectionFlowModal
          channel="whatsapp"
          isOpen={isFlowOpen}
          phase={flowPhase}
          currentStep={1}
          account={activeAccount}
          error={flowError}
          isOnBizApp={Boolean(activeAccount?.isOnBizApp)}
          onClose={() => setIsFlowOpen(false)}
          onRetry={() => {
            if (capturedCodeRef.current && signupCompleteRef.current) {
              completeOnboarding(capturedCodeRef.current, capturedWabaIdRef.current, capturedPhoneIdRef.current);
            }
          }}
          onViewSync={() => { setIsFlowOpen(false); setIsSyncModalOpen(true); }}
        />
      </>
    );
  }

  return (
    <>
      <button
        onClick={() => {
          if (!disabledReason) launchEmbeddedSignup();
        }}
        disabled={isLoading || Boolean(disabledReason)}
        title={disabledReason || "Connect WhatsApp Business"}
        className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-xs rounded-xl transition shadow-md shadow-emerald-950/20 cursor-pointer"
      >
        {isLoading ? (
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Smartphone className="w-3.5 h-3.5" />
        )}
        Connect WhatsApp Business
      </button>

      <WhatsAppPreScreenModal
        isOpen={isPreScreenOpen}
        onClose={() => setIsPreScreenOpen(false)}
        onProceed={launchEmbeddedSignup}
      />

      <WhatsAppSyncStatusModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        account={activeAccount}
      />
      <ConnectionFlowModal
        channel="whatsapp"
        isOpen={isFlowOpen}
        phase={flowPhase}
        currentStep={1}
        account={activeAccount}
        error={flowError}
        isOnBizApp={Boolean(activeAccount?.isOnBizApp)}
        onClose={() => setIsFlowOpen(false)}
        onRetry={() => {
          if (capturedCodeRef.current && signupCompleteRef.current) {
            completeOnboarding(capturedCodeRef.current, capturedWabaIdRef.current, capturedPhoneIdRef.current);
          }
        }}
        onViewSync={() => { setIsFlowOpen(false); setIsSyncModalOpen(true); }}
      />
    </>
  );
}
