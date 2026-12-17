import React, { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Menu,
  Bell,
  Plus,
  Sparkles,
  User,
  Settings as SettingsIcon,
  LifeBuoy,
  LogOut,
  ChevronDown,
  ChevronRight,
  AlertCircle,
  MessageSquare,
  CreditCard,
  CalendarDays,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useSupportModal } from "../context/SupportModalContext.jsx";
import { useNotifications } from "../context/NotificationContext.jsx";
import LogoutConfirmModal from "./LogoutConfirmModal.jsx";

export default function Header({ handleDrawerToggle, handleToggleCollapse, onQuickAddLead, showNavigationToggle = true }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { organization, isManager, isSalesPerson, currentUser, logout } = useAuth();
  const { openInstantAiSupport, openReportIssue } = useSupportModal();
  const { unreadCount = 0 } = useNotifications();
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isHelpSubmenuOpen, setIsHelpSubmenuOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const profileMenuRef = useRef(null);

  // Close profile menu when clicking outside or pressing Escape
  useEffect(() => {
    if (!isProfileMenuOpen) return;

    const handleClickOutside = (e) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target)
      ) {
        setIsProfileMenuOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsProfileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isProfileMenuOpen]);

  // Close menu on route change
  useEffect(() => {
    setIsProfileMenuOpen(false);
    setIsHelpSubmenuOpen(false);
  }, [location.pathname]);

  // Get dynamic title based on path
  const getPageTitle = () => {
    const path = location.pathname;
    if (path.startsWith("/dashboard")) return "Dashboard";
    if (path.startsWith("/leads")) return "Leads Repository";
    if (path.startsWith("/lead-details")) return "Lead Workspace";
    if (path.startsWith("/pipeline")) return "Interactive Pipelines";
    if (path.startsWith("/services")) return "Service Offerings & Workflows";
    if (path.startsWith("/ai-followups")) return "AI Follow-ups";
    if (path.startsWith("/followups")) return "Follow-Up Agenda";
    if (path.startsWith("/performance")) return "Sales Leaderboard";
    if (path.startsWith("/call-recordings")) return "Call Recording Management";
    if (path.startsWith("/bi-analyst")) return "BI Analyst";
    if (path.startsWith("/organization")) return "Organization Profile";
    if (path.startsWith("/billing")) return "Billing & Payments";
    if (path.startsWith("/addon-schedule")) return "My Add-on Schedule";
    if (path.startsWith("/notifications")) return "Alerts Panel";
    if (path.startsWith("/settings")) return "Settings";
    if (path.startsWith("/support")) return "Help & Support";
    if (path.startsWith("/salesperson")) return "Representative Details";
    return "SalesBuster CRM";
  };

  const displayName = currentUser?.name || "User";
  const userRole = currentUser?.role || "Team Member";
  const userSubtitle = organization?.isTrial
    ? "Free Trial"
    : organization?.subscriptionPlan
    ? `${organization.subscriptionPlan} Plan`
    : userRole;
  const userAvatar =
    currentUser?.avatar ||
    displayName.substring(0, 2).toUpperCase() ||
    "U";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.04)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90 dark:text-slate-100">
      <div className="flex min-h-[72px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Left: Back Icon (when sidebar hidden) & Page Title */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {!showNavigationToggle && (
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              aria-label="Back to Dashboard"
              title="Back to Dashboard"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <div className="flex min-w-0 items-center gap-3 truncate">
            <h1 className="truncate text-lg font-bold tracking-tight text-slate-950 sm:text-xl dark:text-white">
              {getPageTitle()}
            </h1>
          </div>
        </div>

        {/* Right: Quick Action Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          {/* Quick Add Lead */}
          {onQuickAddLead && (
            <>
              <button
                type="button"
                onClick={onQuickAddLead}
                className="hidden min-h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 sm:flex"
              >
                <Plus className="w-4 h-4" />
                New Lead
              </button>
              <button
                type="button"
                onClick={onQuickAddLead}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:hidden"
                aria-label="New Lead"
              >
                <Plus className="w-5 h-5" />
              </button>
            </>
          )}

         

          {/* Notifications */}
          <button type="button" onClick={() => navigate("/notifications")} aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"} title="Notifications" className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800">
            <Bell className="h-5 w-5" aria-hidden="true" />
            {unreadCount > 0 && <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-950">{unreadCount > 99 ? "99+" : unreadCount}</span>}
          </button>


          {/* ── Profile Icon Trigger & Dropdown Menu ──────────────────── */}
          <div className="relative" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => setIsProfileMenuOpen((prev) => !prev)}
              aria-haspopup="true"
              aria-expanded={isProfileMenuOpen}
              aria-label={`Account menu for ${displayName}`}
              title={`Profile & account options (${displayName})`}
              className="flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white py-1 pl-1 pr-2.5 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white shadow-sm ring-2 ring-blue-100 dark:ring-blue-950">
                {userAvatar}
              </div>
              <span className="hidden min-w-0 text-left sm:block">
                <span className="block max-w-32 truncate text-xs font-semibold leading-4 text-slate-900 dark:text-slate-100">{displayName}</span>
                <span className="block max-w-32 truncate text-[10px] leading-4 text-slate-500 dark:text-slate-400">{userRole}</span>
              </span>
              <ChevronDown
                className={`hidden h-4 w-4 text-slate-500 transition-transform duration-200 sm:block dark:text-slate-400 ${
                  isProfileMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {/* Profile Dropdown Menu */}
            {isProfileMenuOpen && (
              <div
                role="menu"
                aria-label="User profile options"
                className="absolute right-0 top-full z-50 mt-2 w-64 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 text-slate-900 shadow-2xl animate-fadeIn dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-100"
              >
                {/* User Identity Header */}
                <div className="flex items-center gap-3 px-3 py-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white shadow-sm">
                    {userAvatar}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold leading-tight text-slate-900 dark:text-white">
                      {displayName}
                    </div>
                    <div className="mt-0.5 truncate text-xs capitalize text-slate-500 dark:text-slate-400">
                      {userSubtitle}
                    </div>
                  </div>
                </div>

                <div className="my-1 border-t border-slate-200/80 dark:border-slate-800" />
                <div className="space-y-0.5">
                  {isManager && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        navigate("/organization");
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                    >
                      <User className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                      <span>Profile</span>
                    </button>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      navigate("/settings/ai-setup");
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                  >
                    <SettingsIcon className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                    <span>Settings</span>
                  </button>

                  {isManager && (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          navigate("/billing");
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                      >
                        <CreditCard className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                        <span>Billing &amp; Plans</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          navigate("/addon-schedule");
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                      >
                        <CalendarDays className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                        <span>My Add-on Schedule</span>
                      </button>
                    </>
                  )}
                </div>

                <div className="my-1 border-t border-slate-200/80 dark:border-slate-800" />

                <div className="space-y-0.5">
                  {/* Help & Support */}
                  <button
                    type="button"
                    role="menuitem"
                    aria-expanded={isHelpSubmenuOpen}
                    onClick={() => setIsHelpSubmenuOpen((prev) => !prev)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                  >
                    <span className="flex items-center gap-3">
                      <LifeBuoy className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                      <span>Help &amp; Support</span>
                    </span>
                    <ChevronRight
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${
                        isHelpSubmenuOpen ? "rotate-90" : ""
                      }`}
                    />
                  </button>

                  {isHelpSubmenuOpen && (
                    <div className="ml-4 space-y-0.5 border-l border-slate-200 pl-2.5 py-1 dark:border-slate-800">
                      {!isSalesPerson && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsProfileMenuOpen(false);
                            setIsHelpSubmenuOpen(false);
                            navigate("/support");
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                        >
                          <MessageSquare className="h-3.5 w-3.5 shrink-0 text-blue-500" />
                          <span>Support Center</span>
                        </button>
                      )}
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          setIsHelpSubmenuOpen(false);
                          openInstantAiSupport();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                      >
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-blue-500" />
                        <span>Instant AI Support</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          setIsHelpSubmenuOpen(false);
                          openReportIssue();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                        <span>Report an Issue</span>
                      </button>
                    </div>
                  )}

                  {/* Log out */}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      setShowLogoutModal(true);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:text-rose-400 dark:hover:bg-rose-500/10 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4 shrink-0" />
                    <span>Log out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>



      {/* Logout Confirmation Modal */}
      <LogoutConfirmModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={() => {
          setShowLogoutModal(false);
          logout();
        }}
        currentUser={currentUser}
        organization={organization}
      />
    </header>
  );
}

