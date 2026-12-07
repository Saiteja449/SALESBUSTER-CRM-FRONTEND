import { useState, useEffect, useMemo, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  AlertTriangle,
  CheckCheck,
  User,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useDashboard } from "../context/DashboardContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { getDashboardSubscriptionSummary } from "../utils/billingPermissions.js";
import { API_ENDPOINTS } from "../utils/constants.js";
import { socket } from "../utils/socket.js";
import {
  DashboardSkeleton,
  DateRangeSelector,
} from "../components/dashboard/DashboardShared.jsx";
import SalesRepDashboard from "../components/dashboard/SalesRepDashboard.jsx";
import ManagerDashboard from "../components/dashboard/ManagerDashboard.jsx";

export default function Dashboard() {
  const location = useLocation();
  const navigate = useNavigate();
  const stats = useDashboard();

  const { fetchDashboardSummary } = stats;

  useEffect(() => {
    if (typeof fetchDashboardSummary === "function") {
      fetchDashboardSummary();
      const interval = setInterval(() => {
        if (document.visibilityState === "visible") {
          fetchDashboardSummary(true);
        }
      }, 60000);
      return () => clearInterval(interval);
    }
  }, [fetchDashboardSummary]);

  const {
    currentUser,
    organization,
    isAiConfigured,
    hasSalesPerson,
    isOrgSetupComplete,
    isManager,
    isSalesPerson,
    addSalesPerson,
  } = useAuth();

  const isRepUser =
    Boolean(isSalesPerson) ||
    ["sales person", "sales representative", "sales_person"].includes(
      (currentUser?.role || "").toLowerCase(),
    );

  const isManagerRole = Boolean(
    !isRepUser &&
    (isManager ||
      ["sales manager", "super_admin", "admin", "super admin"].includes(
        (currentUser?.role || "").toLowerCase(),
      ) ||
      currentUser?.isOrgOwner),
  );

  // ── Organization-Level WhatsApp Status ────────────────────────────────
  const [orgWaStatus, setOrgWaStatus] = useState(null);
  const [waWidgetLoading, setWaWidgetLoading] = useState(false);
  const [waWidgetError, setWaWidgetError] = useState(null);

  const fetchWaWidget = useCallback(async () => {
    setWaWidgetLoading(true);
    setWaWidgetError(null);
    try {
      const res = await axios.get(API_ENDPOINTS.WHATSAPP.STATUS);
      const sessions = res.data?.sessions || [];
      setOrgWaStatus(sessions[0] || null);
    } catch (err) {
      console.error("Failed to load WhatsApp status:", err);
      const errMsg =
        err.response?.data?.message ||
        err.message ||
        "Failed to load WhatsApp status.";
      setWaWidgetError(errMsg);
    } finally {
      setWaWidgetLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    axios
      .get(API_ENDPOINTS.WHATSAPP.STATUS)
      .then((res) => {
        if (!active) return;
        const sessions = res.data?.sessions || [];
        setOrgWaStatus(sessions[0] || null);
        setWaWidgetError(null);
      })
      .catch((err) => {
        if (!active) return;
        console.error("Failed to load WhatsApp status:", err);
        setWaWidgetError(
          err.response?.data?.message ||
            err.message ||
            "Failed to load WhatsApp status.",
        );
      });
    return () => {
      active = false;
    };
  }, [currentUser]);

  // ── AI Auto-Reply & Welcome Settings ──────────────────────────────────
  const [globalSettings, setGlobalSettings] = useState({
    globalAIEnabled: true,
    repAIEnabled: true,
    welcomeMessageEnabled: false,
    welcomeTemplateName: "",
  });

  useEffect(() => {
    if (!currentUser) return;

    const fetchGlobalSettings = async () => {
      try {
        const res = await axios.get(API_ENDPOINTS.WHATSAPP.SETTINGS);
        if (res.data?.success && res.data?.data) {
          setGlobalSettings(res.data.data);
        }
      } catch (err) {
        console.error("Failed to fetch AI settings:", err);
      }
    };

    fetchGlobalSettings();

    const handleSettingsUpdate = (data) => {
      if (data) {
        setGlobalSettings((prev) => ({
          ...prev,
          ...data,
          effectiveAIEnabled: Boolean(
            (data.globalAIEnabled !== undefined
              ? data.globalAIEnabled
              : prev.globalAIEnabled) && prev.repAIEnabled !== false,
          ),
        }));
      }
    };

    const handleRepAISettingsUpdate = (data) => {
      if (data && (!data.userId || data.userId === currentUser?._id)) {
        setGlobalSettings((prev) => ({
          ...prev,
          repAIEnabled: data.aiAutoReplyEnabled,
          effectiveAIEnabled: Boolean(
            prev.globalAIEnabled && data.aiAutoReplyEnabled,
          ),
        }));
      }
    };

    const handleWaStatusUpdate = (data) => {
      if (!data) return;
      setOrgWaStatus((prev) => ({
        ...(prev || {}),
        status: data.status ?? prev?.status,
        connectedPhone:
          data.connectedPhone !== undefined
            ? data.connectedPhone
            : prev?.connectedPhone,
        connectedName:
          data.connectedName !== undefined
            ? data.connectedName
            : prev?.connectedName,
      }));
    };

    socket.on("global_settings_updated", handleSettingsUpdate);
    socket.on("rep_ai_settings_updated", handleRepAISettingsUpdate);
    socket.on("whatsapp_status", handleWaStatusUpdate);

    return () => {
      socket.off("global_settings_updated", handleSettingsUpdate);
      socket.off("rep_ai_settings_updated", handleRepAISettingsUpdate);
      socket.off("whatsapp_status", handleWaStatusUpdate);
    };
  }, [currentUser]);

  const handleToggleGlobalAI = async () => {
    const newVal = !globalSettings.globalAIEnabled;
    setGlobalSettings((prev) => ({
      ...prev,
      globalAIEnabled: newVal,
      effectiveAIEnabled: Boolean(newVal && prev.repAIEnabled !== false),
    }));
    try {
      await axios.post(API_ENDPOINTS.WHATSAPP.SETTINGS, {
        globalAIEnabled: newVal,
      });
    } catch (err) {
      console.error("Failed to update global AI setting:", err);
      setGlobalSettings((prev) => ({
        ...prev,
        globalAIEnabled: !newVal,
        effectiveAIEnabled: Boolean(!newVal && prev.repAIEnabled !== false),
      }));
    }
  };

  const handleToggleRepAI = async () => {
    if (!globalSettings.globalAIEnabled) return;

    const currentRepVal = globalSettings.repAIEnabled !== false;
    const newVal = !currentRepVal;
    setGlobalSettings((prev) => ({
      ...prev,
      repAIEnabled: newVal,
      effectiveAIEnabled: Boolean(prev.globalAIEnabled && newVal),
    }));
    try {
      await axios.post(API_ENDPOINTS.WHATSAPP.MY_AI_TOGGLE, {
        enabled: newVal,
      });
    } catch (err) {
      console.error("Failed to update rep AI setting:", err);
      setGlobalSettings((prev) => ({
        ...prev,
        repAIEnabled: currentRepVal,
        effectiveAIEnabled: Boolean(prev.globalAIEnabled && currentRepVal),
      }));
    }
  };

  // ── Quick Add Sales Person Modal State (Manager Only) ─────────────────
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUser, setNewUser] = useState({ name: "", email: "", mobile: "" });
  const [addUserLoading, setAddUserLoading] = useState(false);
  const [addUserError, setAddUserError] = useState("");
  const [addUserSuccess, setAddUserSuccess] = useState("");

  const handleQuickAddUser = async (e) => {
    e?.preventDefault();
    setAddUserError("");
    setAddUserSuccess("");

    if (
      !newUser.name.trim() ||
      !newUser.email.trim() ||
      !newUser.mobile.trim()
    ) {
      setAddUserError("Please provide name, email, and mobile number.");
      return;
    }

    const digitsOnly = newUser.mobile.replace(/\D/g, "");
    if (digitsOnly.length !== 10) {
      setAddUserError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    try {
      setAddUserLoading(true);
      await addSalesPerson(
        newUser.name.trim(),
        newUser.email.trim(),
        `+91${digitsOnly}`,
      );
      if (typeof stats.refreshDashboard === "function") {
        await stats.refreshDashboard();
      } else if (typeof stats.fetchDashboardSummary === "function") {
        await stats.fetchDashboardSummary(true);
      }
      setAddUserSuccess(
        "Sales representative added! Login credentials sent via email.",
      );
      setNewUser({ name: "", email: "", mobile: "" });
      setTimeout(() => {
        setShowAddUserModal(false);
        setAddUserSuccess("");
      }, 1500);
    } catch (err) {
      setAddUserError(err.message || "Failed to add sales representative.");
    } finally {
      setAddUserLoading(false);
    }
  };

  const subscriptionSummary = useMemo(
    () => getDashboardSubscriptionSummary(organization),
    [organization],
  );

  return (
    <div className="min-h-full bg-bg-main">
      <div className="p-4 sm:p-5 space-y-3.5 max-w-[1280px] mx-auto">
        {/* ── 1. Header Banner ─────────────────────────────────────────────── */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-0.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#E8F0FE] dark:bg-blue-500/15 border border-[#E2E8F0] dark:border-blue-500/20 flex items-center justify-center text-[#2563EB] dark:text-blue-400 shadow-[0_2px_8px_-2px_rgba(37,99,235,0.16)] shrink-0">
              {isRepUser ? (
                <User className="w-[18px] h-[18px]" />
              ) : (
                <Users className="w-[18px] h-[18px]" />
              )}
            </div>
            <div>
              <h1 className="text-[20px] sm:text-[21px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.02em] leading-tight">
                {isRepUser ? "Salesperson Dashboard" : "Sales Manager Dashboard"}
              </h1>
              <p className="text-[12px] text-[#64748B] dark:text-text-secondary mt-0.5">
                {isRepUser
                  ? "Manage your leads and boost your sales"
                  : "Track your team performance and business growth"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-auto">
            <DateRangeSelector
              value={stats.dateRange || "30d"}
              onChange={(val) => stats.setDateRange?.(val)}
            />
          </div>
        </header>

        {/* ── 2. Role-Focused Dashboard Body ───────────────────────────────── */}
        {stats.loading && !stats.isLoaded ? (
          <DashboardSkeleton />
        ) : isRepUser ? (
          <SalesRepDashboard
            stats={stats}
            orgWaStatus={orgWaStatus}
            waLoading={waWidgetLoading}
            waError={waWidgetError}
            onRefreshWa={fetchWaWidget}
            globalSettings={globalSettings}
            onToggleRepAI={handleToggleRepAI}
            onNavigate={navigate}
          />
        ) : (
          <ManagerDashboard
            stats={stats}
            orgWaStatus={orgWaStatus}
            waLoading={waWidgetLoading}
            waError={waWidgetError}
            onRefreshWa={fetchWaWidget}
            globalSettings={globalSettings}
            onToggleGlobalAI={handleToggleGlobalAI}
            subscriptionSummary={subscriptionSummary}
            isOrgSetupComplete={isOrgSetupComplete}
            hasSalesPerson={hasSalesPerson}
            isAiConfigured={isAiConfigured}
            onOpenAddUser={() => setShowAddUserModal(true)}
            onNavigate={navigate}
          />
        )}
      </div>

      {/* ── 4. Quick Add Sales Representative Modal (Manager Only) ───────── */}
      {isManagerRole && showAddUserModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-rep-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn"
        >
          <div className="bg-bg-card border border-border-main rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
            <div className="flex justify-between items-center pb-4 border-b border-border-main">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3
                    id="add-rep-modal-title"
                    className="text-base font-bold text-text-primary"
                  >
                    Create Sales Representative
                  </h3>
                  <p className="text-xs text-text-secondary">
                    Create a sales team member to assign incoming leads
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddUserModal(false);
                  setAddUserError("");
                  setAddUserSuccess("");
                }}
                className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-secondary transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-pilot-blue focus-visible:outline-none"
                aria-label="Close add sales representative modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {addUserError && (
              <div
                role="alert"
                className="mt-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-semibold text-red-500 flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{addUserError}</span>
              </div>
            )}

            {addUserSuccess && (
              <div
                role="alert"
                className="mt-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-semibold text-emerald-500 flex items-center gap-2"
              >
                <CheckCheck className="w-4 h-4 shrink-0" />
                <span>{addUserSuccess}</span>
              </div>
            )}

            <form onSubmit={handleQuickAddUser} className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="new-rep-name"
                  className="text-xs font-bold text-text-primary block mb-1"
                >
                  Full Name
                </label>
                <input
                  id="new-rep-name"
                  type="text"
                  placeholder="e.g. Ramesh Kumar"
                  value={newUser.name}
                  onChange={(e) =>
                    setNewUser({ ...newUser, name: e.target.value })
                  }
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-bg-secondary border border-border-main text-xs text-text-primary focus:outline-none focus:border-pilot-blue focus-visible:ring-2 focus-visible:ring-pilot-blue"
                />
              </div>

              <div>
                <label
                  htmlFor="new-rep-email"
                  className="text-xs font-bold text-text-primary block mb-1"
                >
                  Email Address
                </label>
                <input
                  id="new-rep-email"
                  type="email"
                  placeholder="ramesh@company.com"
                  value={newUser.email}
                  onChange={(e) =>
                    setNewUser({ ...newUser, email: e.target.value })
                  }
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-bg-secondary border border-border-main text-xs text-text-primary focus:outline-none focus:border-pilot-blue focus-visible:ring-2 focus-visible:ring-pilot-blue"
                />
              </div>

              <div>
                <label
                  htmlFor="new-rep-mobile"
                  className="text-xs font-bold text-text-primary block mb-1"
                >
                  Mobile Number
                </label>
                <div className="flex rounded-xl bg-bg-secondary border border-border-main focus-within:border-pilot-blue">
                  <span className="px-3.5 py-2.5 text-xs font-semibold text-text-secondary border-r border-border-main">
                    +91
                  </span>
                  <input
                    id="new-rep-mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="98765 43210"
                    value={newUser.mobile}
                    onChange={(e) =>
                      setNewUser({
                        ...newUser,
                        mobile: e.target.value.replace(/\D/g, "").slice(0, 10),
                      })
                    }
                    required
                    className="w-full min-w-0 px-3.5 py-2.5 rounded-r-xl bg-transparent text-xs text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-pilot-blue"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-600 dark:text-blue-400 flex items-start gap-2">
                <span className="leading-relaxed">
                  A secure login password will be automatically generated and
                  sent to this email address.
                </span>
              </div>

              <div className="pt-3 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="px-4 py-2 rounded-xl border border-border-main text-xs font-bold text-text-secondary hover:bg-bg-secondary transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-pilot-blue focus-visible:outline-none"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addUserLoading}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all disabled:opacity-60 cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
                >
                  {addUserLoading
                    ? "Creating & Sending..."
                    : "Add & Send Credentials"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
