import React, { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Menu,
  Bell,
  Plus,
  Headphones,
  Sparkles,
  User,
  Building2,
  LogOut,
  ChevronDown,
  Mail,
  Phone,
  AlertCircle,
  Bot,
  CreditCard,
  Wallet,
  CalendarDays,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useSupportModal } from "../context/SupportModalContext.jsx";
import { useNotifications } from "../context/NotificationContext.jsx";
import LogoutConfirmModal from "./LogoutConfirmModal.jsx";

export default function Header({ handleDrawerToggle, handleToggleCollapse, onQuickAddLead, showNavigationToggle = true }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { organization, isManager, currentUser, logout } = useAuth();
  const { openInstantAiSupport, openReportIssue, openMyTickets } = useSupportModal();
  const { unreadCount = 0 } = useNotifications();
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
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
    if (path.startsWith("/organization")) return "Organization Setup";
    if (path.startsWith("/billing")) return "Billing & Payments";
    if (path.startsWith("/addon-schedule")) return "My Add-on Schedule";
    if (path.startsWith("/notifications")) return "Alerts Panel";
    if (path.startsWith("/settings")) return "CRM Preferences";
    if (path.startsWith("/salesperson")) return "Representative Details";
    return "SalesBuster CRM";
  };

  const displayName = currentUser?.name || "User";
  const userRole = currentUser?.role || "Team Member";
  const userAvatar =
    currentUser?.avatar ||
    displayName.substring(0, 2).toUpperCase() ||
    "U";
  const userEmail = currentUser?.email || "";
  const userPhone = currentUser?.phone || currentUser?.mobile || "";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.04)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90 dark:text-slate-100">
      <div className="flex min-h-[72px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Left: Mobile Toggle & Page Title */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          {/* {showNavigationToggle && (
            <button
              type="button"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              onClick={() => {
                if (window.matchMedia("(min-width: 768px)").matches) handleToggleCollapse?.();
                else handleDrawerToggle?.();
              }}
              aria-label="Toggle navigation"
              title="Toggle navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
          )} */}
          {/* {showNavigationToggle && <span className="hidden h-8 w-px shrink-0 bg-slate-200 sm:block dark:bg-slate-700" aria-hidden="true" />} */}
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

         

          {/* Differentiated Support Actions: 1. Instant Support (AI) & 2. Report an Issue (Human Support) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openInstantAiSupport}
              title="Instant Support — Ask AI for immediate answers"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-200"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              <span className="hidden sm:inline">Instant Support</span>
              <span className="sm:hidden">AI Help</span>
            </button>

            <button
              type="button"
              onClick={() => openReportIssue()}
              title="Report an Issue — Human Support & Ticket Tracking"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="hidden sm:inline">Report an Issue</span>
              <span className="sm:hidden">Tickets</span>
            </button>
          </div>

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
                className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-xl animate-fadeIn dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 sm:w-80"
              >
                {/* User Identity Header */}
                <div className="border-b border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800 sm:p-4">
                  <div className="flex items-start gap-2.5">
                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white shadow-sm">
                      {userAvatar}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-text-primary truncate">
                        {displayName}
                      </div>
                      <div className="mt-1 inline-block truncate rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-800 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-200">
                        {userRole}
                      </div>
                      {userEmail && (
                        <div
                          className="text-[11px] text-text-secondary truncate flex items-center gap-1.5 mt-1"
                          title={userEmail}
                        >
                          <Mail className="w-3 h-3 text-blue-500/70 shrink-0" />
                          <span className="truncate">{userEmail}</span>
                        </div>
                      )}
                      {userPhone && (
                        <div
                          className="text-[11px] text-text-secondary truncate flex items-center gap-1.5 mt-0.5"
                          title={userPhone}
                        >
                          <Phone className="w-3 h-3 text-blue-500/70 shrink-0" />
                          <span className="truncate">{userPhone}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Menu Action Items */}
                <div className="p-2 space-y-1">
                  {/* Sales Managers Only: Profile Details & Organization Details */}
                  {isManager && (
                    <>
                      

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          navigate("/organization");
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left hover:bg-bg-secondary/70 text-text-primary transition-colors cursor-pointer group focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
                      >
                        <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold leading-tight group-hover:text-blue-600 transition-colors">
                            Organization Details
                          </div>
                          <div className="text-[10px] text-text-secondary truncate mt-0.5">
                            Workspace, AI prompts &amp; team seats
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          navigate("/billing");
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left hover:bg-bg-secondary/70 text-text-primary transition-colors cursor-pointer group focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
                      >
                        <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <CreditCard className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold leading-tight group-hover:text-emerald-600 transition-colors">
                            Billing & Plans
                          </div>
                          <div className="text-[10px] text-text-secondary truncate mt-0.5">
                            Subscription, add-ons &amp; invoices
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          navigate("/addon-schedule");
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left hover:bg-bg-secondary/70 text-text-primary transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
                      >
                        <span className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0"><CalendarDays className="w-4 h-4" /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-bold">My Add-on Schedule</span>
                          <span className="block text-[10px] text-text-secondary mt-0.5">Current access and upcoming dates</span>
                        </span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          navigate("/wallet");
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left hover:bg-bg-secondary/70 text-text-primary transition-colors cursor-pointer group focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
                      >
                        <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                          <Wallet className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold leading-tight group-hover:text-blue-600 transition-colors">
                            AI Wallet &amp; Usage
                          </div>
                          <div className="text-[10px] text-text-secondary truncate mt-0.5">
                            Credits, spend &amp; usage history
                          </div>
                        </div>
                      </button>

                      <hr className="border-border-main my-1" />
                    </>
                  )}

                  {/* Logout Action (Accessible to all authenticated users) */}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      setShowLogoutModal(true);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:outline-none"
                  >
                    <div className="w-7 h-7 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                      <LogOut className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-bold">Logout</div>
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

