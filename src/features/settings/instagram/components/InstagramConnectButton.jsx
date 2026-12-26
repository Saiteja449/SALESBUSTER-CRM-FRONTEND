import { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import { RefreshCw, Settings, ArrowLeftRight, Unlink, Info, X } from "lucide-react";
import { BACKEND_URL } from "../../../../shared/lib/constants.js";
import { useAuth } from "../../../auth/AuthContext.jsx";
import InstagramAutomationModal from "./InstagramAutomationModal.jsx";
import InstagramAccountSelectModal from "./InstagramAccountSelectModal.jsx";
import ConnectionFlowModal from "../../components/ConnectionFlowModal.jsx";

const Instagram = ({ className = "w-4 h-4" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

// Helper to get active JWT token supporting all SalesBuster storage keys
const getAuthToken = () =>
  localStorage.getItem("salesbuster_token") ||
  localStorage.getItem("kranthi_token") ||
  localStorage.getItem("token") ||
  "";

export default function InstagramConnectButton({
  onConnected,
  onDisconnect,
  onStatusChange,
  disabledReason = "",
}) {
  const { isManager } = useAuth();
  const [account, setAccount] = useState(() => {
    try {
      const cached = localStorage.getItem("salesbuster_instagram_account");
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isRulesModalOpen, setIsRulesModalOpen] = useState(false);
  const [isDisconnectOpen, setIsDisconnectOpen] = useState(false);
  const disconnectPopoverRef = useRef(null);

  // Multi-account selection state
  const [availableAccounts, setAvailableAccounts] = useState([]);
  const [capturedAccessToken, setCapturedAccessToken] = useState("");
  const [isSelectModalOpen, setIsSelectModalOpen] = useState(false);
  const [isFlowOpen, setIsFlowOpen] = useState(false);
  const [flowPhase, setFlowPhase] = useState("progress");
  const [flowError, setFlowError] = useState("");
  const [pendingTargetId, setPendingTargetId] = useState(null);
  const flowCancelledRef = useRef(false);

  const metaAppId = import.meta.env.VITE_META_APP_ID || "";

  // 1. Fetch current status
  const fetchStatus = useCallback(async () => {
    try {
      const token = getAuthToken();
      const res = await axios.get(`${BACKEND_URL}/api/instagram/status`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.data?.success && res.data?.isConnected) {
        setAccount(res.data.account);
        try {
          localStorage.setItem("salesbuster_instagram_account", JSON.stringify(res.data.account));
        } catch {}
      } else if (res.data?.success && res.data?.isConnected === false) {
        setAccount(null);
        try {
          localStorage.removeItem("salesbuster_instagram_account");
        } catch {}
      }
    } catch {
      // Do not clear account on transient network errors or temporary API glitches
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    if (onStatusChange) {
      onStatusChange(Boolean(account));
    }
  }, [account, onStatusChange]);

  // Helper to clear Facebook's local SDK session so next login doesn't auto-bypass
  const clearFacebookSession = () => {
    return new Promise((resolve) => {
      try {
        if (window.FB && typeof window.FB.getLoginStatus === "function") {
          window.FB.getLoginStatus((statusRes) => {
            if (statusRes.status === "connected" && typeof window.FB.logout === "function") {
              window.FB.logout(() => resolve());
            } else {
              resolve();
            }
          });
        } else {
          resolve();
        }
      } catch {
        resolve();
      }
    });
  };

  // 2. Complete onboarding with a chosen account
  const completeOnboardingWithTarget = async (userAccessToken, targetInstagramId = null) => {
    if (isLoading) return;
    setCapturedAccessToken(userAccessToken);
    setPendingTargetId(targetInstagramId);
    setFlowPhase("progress");
    setFlowError("");
    setIsFlowOpen(true);
    setIsLoading(true);
    try {
      const token = getAuthToken();
      const res = await axios.post(
        `${BACKEND_URL}/api/instagram/onboard`,
        {
          accessToken: userAccessToken,
          targetInstagramId,
        },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );

      if (res.data?.requiresSelection && Array.isArray(res.data?.availableAccounts)) {
        // Multiple Instagram accounts found: open selection modal
        setCapturedAccessToken(userAccessToken);
        setAvailableAccounts(res.data.availableAccounts);
        setIsSelectModalOpen(true);
        setIsFlowOpen(false);
        setIsLoading(false);
        return;
      }

      if (res.data?.success) {
        setIsSelectModalOpen(false);
        setAccount(res.data.account);
        setFlowPhase("success");
        try {
          localStorage.setItem("salesbuster_instagram_account", JSON.stringify(res.data.account));
        } catch {}
        if (onConnected) onConnected(res.data.account);
      } else {
        throw new Error(res.data?.message || "Instagram account connection was not confirmed by the server.");
      }
    } catch (onboardErr) {
      setFlowError(onboardErr.response?.data?.message || onboardErr.message || "Failed to connect Instagram account.");
      setFlowPhase("error");
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Launch Meta Facebook Login for Instagram (supports forceReauth to switch accounts)
  const handleConnectInstagram = async (forceReauth = false) => {
    if (isLoading) return;
    if (disabledReason && !account) {
      return;
    }
    if (!metaAppId || metaAppId === "public_meta_app_id") {
      alert("Meta App ID is missing. Please configure VITE_META_APP_ID in your frontend .env.");
      return;
    }

    if (window.location.protocol === "http:") {
      const httpsUrl = window.location.href.replace(/^http:/, "https:");
      const switchNow = window.confirm(
        "Meta Security Requirement (HTTPS Enforced):\n\n" +
          "Meta strictly blocks FB.login from HTTP pages.\n\n" +
          "Would you like to switch to HTTPS now? (" +
          httpsUrl +
          ")\n\n" +
          "(Make sure VITE_ENABLE_HTTPS=true is enabled in your frontend .env file and restart npm run dev)."
      );
      if (switchNow) {
        window.location.href = httpsUrl;
      }
      return;
    }

    if (!window.FB || typeof window.FB.login !== "function") {
      alert("Facebook SDK is still loading. Please refresh and try again.");
      return;
    }

    setIsLoading(true);
    flowCancelledRef.current = false;
    setFlowPhase("authorization");
    setFlowError("");
    setIsFlowOpen(true);
    setCapturedAccessToken("");
    setPendingTargetId(null);

    if (forceReauth) {
      // Clear previous cached session before opening login dialog
      await clearFacebookSession();
    }
    if (flowCancelledRef.current) return;

    const handleAuthResponse = (response) => {
      if (flowCancelledRef.current) return;
      if (response?.authResponse?.accessToken) {
        const userAccessToken = response.authResponse.accessToken;
        completeOnboardingWithTarget(userAccessToken, null);
      } else {
        setIsLoading(false);
        setIsFlowOpen(false);
      }
    };

    try {
      window.FB.login(
        function (response) {
          handleAuthResponse(response);
        },
        {
          scope:
            "instagram_basic,pages_show_list,pages_read_engagement,instagram_manage_comments,pages_manage_metadata",
          return_scopes: true,
          // Re-prompts permissions / password and displays "Log into another account"
          auth_type: forceReauth ? "reauthenticate,rerequest" : "rerequest",
        }
      );
    } catch (fbErr) {
      console.error("[MetaSDK Login Error]", fbErr);
      setIsLoading(false);
      setFlowError("Could not open the Meta sign-in window. Allow popups for this site, then try again.");
      setFlowPhase("error");
    }
  };

  const retryConnection = () => {
    if (capturedAccessToken) {
      completeOnboardingWithTarget(capturedAccessToken, pendingTargetId);
    } else {
      handleConnectInstagram(false);
    }
  };

  // 4. Switch Account Trigger
  const handleSwitchAccount = () => {
    const confirmSwitch = window.confirm(
      "Switch Instagram Account:\n\n" +
        "This will let you connect a different Instagram account or log in with different Facebook credentials.\n\n" +
        "Continue?"
    );
    if (!confirmSwitch) return;
    handleConnectInstagram(true);
  };

  // 5. Disconnect
  const handleDisconnect = async () => {
    setIsLoading(true);
    try {
      const token = getAuthToken();
      await axios.post(
        `${BACKEND_URL}/api/instagram/disconnect`,
        {},
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );
      await clearFacebookSession();
      setIsDisconnectOpen(false);
      setAccount(null);
      try {
        localStorage.removeItem("salesbuster_instagram_account");
      } catch {}
      if (onDisconnect) onDisconnect();
    } catch (err) {
      alert("Failed to disconnect Instagram.");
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

  if (!isManager) {
    return null;
  }

  if (account) {
    return (
      <>
        <div className="flex flex-col gap-2.5 w-full">
          <div className="flex items-center gap-2.5 w-full">
          <button
            type="button"
            onClick={() => setIsRulesModalOpen(true)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-[#0F52F5] hover:bg-[#0B43CC] text-white rounded-[10px] text-[13px] font-semibold transition shadow-xs cursor-pointer whitespace-nowrap"
            title={
              account.facebookPageName
                ? `Connected Page: ${account.facebookPageName} (${account.facebookPageId || ""})`
                : "Configure Page Webhooks, Content & Inquiry Rules"
            }
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span>Settings</span>
          </button>

          {/* Switch Account Button */}
          {/* <button
            type="button"
            onClick={handleSwitchAccount}
            disabled={isLoading}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-white dark:bg-bg-secondary hover:bg-slate-50 dark:hover:bg-bg-main text-[#111827] dark:text-text-primary border border-[#CBD5E1] dark:border-border-main rounded-[10px] text-[13px] font-semibold transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
            title="Switch / Change Instagram Account"
          >
            <ArrowLeftRight className="w-4 h-4 shrink-0 text-[#334155] dark:text-text-secondary" />
            <span>Switch account</span>
          </button> */}

          {/* Disconnect Button + Anchored Confirmation Popover */}
          <div className="relative flex-1" ref={disconnectPopoverRef}>
            <button
              type="button"
              onClick={() => setIsDisconnectOpen((prev) => !prev)}
              disabled={isLoading}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-white dark:bg-bg-card hover:bg-red-50 dark:hover:bg-red-500/10 text-[#DC2626] dark:text-red-400 border border-[#DC2626]/50 hover:border-[#DC2626] rounded-[10px] text-[13px] font-semibold transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
              title="Disconnect Instagram"
            >
              <Unlink className="w-4 h-4 shrink-0" />
              <span>Disconnect</span>
            </button>

            {isDisconnectOpen && (
              <div
                role="dialog"
                aria-label="Disconnect Instagram"
                className="absolute right-0 top-full mt-2.5 z-40 w-[290px] rounded-[12px] bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main shadow-[0_12px_32px_-4px_rgba(15,23,42,0.18)] p-4 text-left"
              >
                <div className="absolute -top-[7px] right-10 w-3 h-3 rotate-45 bg-white dark:bg-bg-card border-l border-t border-[#E2E8F0] dark:border-border-main" />
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-[14.5px] font-bold text-[#111827] dark:text-text-primary leading-tight">
                    Disconnect Instagram?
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
                    <span>{isLoading ? "Disconnecting..." : "Disconnect account"}</span>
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

        <InstagramAutomationModal
          isOpen={isRulesModalOpen}
          onClose={() => setIsRulesModalOpen(false)}
          account={account}
        />

        <InstagramAccountSelectModal
          isOpen={isSelectModalOpen}
          onClose={() => setIsSelectModalOpen(false)}
          accounts={availableAccounts}
          isLoading={isLoading}
          onSelectAccount={(acc) => { setIsSelectModalOpen(false); completeOnboardingWithTarget(capturedAccessToken, acc.instagramId); }}
        />
        <ConnectionFlowModal
          channel="instagram"
          isOpen={isFlowOpen}
          phase={flowPhase}
          currentStep={1}
          account={account}
          error={flowError}
          onClose={() => {
            if (flowPhase === "authorization") { flowCancelledRef.current = true; setIsLoading(false); }
            setIsFlowOpen(false);
          }}
          onRetry={retryConnection}
        />
      </>
    );
  }

  return (
    <>
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => handleConnectInstagram(false)}
          disabled={isLoading || Boolean(disabledReason)}
          title={disabledReason || "Connect Instagram"}
          className="flex items-center gap-2 px-3.5 py-1.5 bg-gradient-to-r from-blue-600 to-blue-600 hover:from-blue-500 hover:to-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-xs rounded-xl transition shadow-md shadow-blue-950/20 cursor-pointer"
        >
          {isLoading ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Instagram className="w-3.5 h-3.5" />
          )}
          Connect Instagram
        </button>

        {/* Switch Account Quick Option */}
        {/* <button
          onClick={() => handleConnectInstagram(true)}
          disabled={isLoading || Boolean(disabledReason)}
          title={disabledReason || "Switch Account (Prompt login with a different Facebook or Instagram account)"}
          className="p-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-slate-400 hover:text-slate-200 border border-slate-700 rounded-xl text-xs transition cursor-pointer"
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
        </button> */}
      </div>

      <InstagramAccountSelectModal
        isOpen={isSelectModalOpen}
        onClose={() => setIsSelectModalOpen(false)}
        accounts={availableAccounts}
        isLoading={isLoading}
        onSelectAccount={(acc) => { setIsSelectModalOpen(false); completeOnboardingWithTarget(capturedAccessToken, acc.instagramId); }}
      />
      <ConnectionFlowModal
        channel="instagram"
        isOpen={isFlowOpen}
        phase={flowPhase}
        currentStep={1}
        account={account}
        error={flowError}
        onClose={() => {
          if (flowPhase === "authorization") { flowCancelledRef.current = true; setIsLoading(false); }
          setIsFlowOpen(false);
        }}
        onRetry={retryConnection}
      />
    </>
  );
}
