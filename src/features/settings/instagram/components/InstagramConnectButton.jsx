import { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import { RefreshCw, CheckCircle2, LogOut, Settings2, ArrowLeftRight } from "lucide-react";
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
            "instagram_basic,instagram_manage_messages,pages_messaging,pages_show_list,pages_read_engagement,instagram_manage_comments,pages_manage_metadata,leads_retrieval,pages_manage_ads",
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
    if (!window.confirm("Disconnect your Instagram Professional account from SalesBuster CRM?")) {
      return;
    }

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

  if (!isManager) {
    return null;
  }

  if (account) {
    return (
      <>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setIsRulesModalOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-blue-500/10 to-blue-500/10 hover:from-blue-500/20 hover:to-blue-500/20 text-blue-400 border border-blue-500/30 rounded-xl text-xs font-medium transition cursor-pointer"
            title={
              account.facebookPageName
                ? `Connected Page: ${account.facebookPageName} (${account.facebookPageId || ""})`
                : "Configure Page Webhooks, Content & Inquiry Rules"
            }
          >
            <Instagram className="w-3.5 h-3.5 text-blue-400" />
            <span>@{account.username}</span>
            {account.facebookPageName && (
              <span className="hidden sm:inline text-[10px] px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/25">
                Page: {account.facebookPageName}
              </span>
            )}
            <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />
          </button>

          <button
            onClick={() => setIsRulesModalOpen(true)}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-xl text-xs transition cursor-pointer"
            title="Auto DM Rules"
          >
            <Settings2 className="w-3.5 h-3.5" />
          </button>

          {/* Switch Account Button */}
          <button
            onClick={handleSwitchAccount}
            disabled={isLoading}
            className="p-1.5 bg-slate-800 hover:bg-blue-500/10 text-slate-300 hover:text-blue-400 border border-slate-700 hover:border-blue-500/30 rounded-xl text-xs transition cursor-pointer"
            title="Switch / Change Instagram Account"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>

          {/* Disconnect Button */}
          <button
            onClick={handleDisconnect}
            disabled={isLoading}
            className="p-1.5 bg-slate-800 hover:bg-red-500/10 text-slate-400 hover:text-red-400 border border-slate-700 hover:border-red-500/30 rounded-xl text-xs transition cursor-pointer"
            title="Disconnect Instagram"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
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
        <button
          onClick={() => handleConnectInstagram(true)}
          disabled={isLoading || Boolean(disabledReason)}
          title={disabledReason || "Switch Account (Prompt login with a different Facebook or Instagram account)"}
          className="p-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-slate-400 hover:text-slate-200 border border-slate-700 rounded-xl text-xs transition cursor-pointer"
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
        </button>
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
