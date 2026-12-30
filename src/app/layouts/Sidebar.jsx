import React, { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  BarChart2,
  Bell,
  Bot,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  FileText,
  Send,
  X,
  TrendingUp,
  MessageCircle,
  Lock,
  Settings as SettingsIcon,
  CreditCard,
  CalendarDays,
  Globe,
  Link2,
  Mic,
  LifeBuoy,
  Headphones,
  Database,
} from "lucide-react";
import { useAuth } from "../../features/auth/AuthContext.jsx";
import { useNotifications } from "../../features/notifications/NotificationContext.jsx";
import brandLogo from "../../assets/images/Logo.png";
import { FaMeta, FaWhatsapp } from "react-icons/fa6";

const sidebarDrawerWidth = 245;

export default function Sidebar({
  mobileOpen,
  handleDrawerToggle,
  isCollapsed = false,
  handleToggleCollapse,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    currentUser,
    isManager,
    isSalesPerson,
    hasWhatsAppCampaignsAddon,
    hasBIAnalystAddon,
    hasMarketingRoiAddon,
    hasSalesCoachAddon,
  } = useAuth();
  const { unreadCount } = useNotifications();
  const [isSettingsOpen, setIsSettingsOpen] = useState(() =>
    /^\/(settings|billing|addon-schedule)/.test(location.pathname)
  );
  const navRef = useRef(null);
  const settingsMenuRef = useRef(null);
  const prevSettingsOpenRef = useRef(isSettingsOpen);

  useEffect(() => {
    const justOpened = !prevSettingsOpenRef.current && isSettingsOpen;
    prevSettingsOpenRef.current = isSettingsOpen;

    if (justOpened && !isCollapsed) {
      requestAnimationFrame(() => {
        if (settingsMenuRef.current) {
          settingsMenuRef.current.scrollIntoView({
            behavior: "smooth",
            block: "end",
          });
        } else if (navRef.current) {
          navRef.current.scrollTo({
            top: navRef.current.scrollHeight,
            behavior: "smooth",
          });
        }
      });
    }
  }, [isSettingsOpen, isCollapsed]);

  const isOrgOwner =
    isManager || currentUser?.role === "Sales Manager" || currentUser?.role === "Super Admin" || currentUser?.isOrgOwner;

  // Grouped navigation structure
  const navigationSections = [
    {
      title: "Home",
      items: [
        {
          text: "Dashboard",
          icon: <LayoutDashboard className="w-5 h-5" />,
          path: "/dashboard",
        },
      ],
    },
    {
      title: "Sales",
      items: [
        {
          text: "Leads Directory",
          icon: <Users className="w-5 h-5" />,
          path: "/leads",
        },
        {
          text: "AI-Prioritized Leads",
          icon: <Sparkles className="w-5 h-5" />,
          path: "/ai-followups",
        },
      ],
    },
    {
      title: "Messaging",
      items: [
        {
          text: "Unified Inbox",
          icon: <FaMeta className="w-5 h-5 text-blue-600" />,
          path: "/whatsapp",
        },
        ...(!isSalesPerson && isOrgOwner
          ? [
              {
                text: "Automations",
                icon: <FaWhatsapp className="w-5 h-5 text-emerald-500" />,
                path: "/whatsapp/automations",
              },
              {
                text: "WhatsApp Campaigns",
                icon: <Send className="w-5 h-5" />,
                path: "/whatsapp/campaigns",
                isUpgradeTab: !hasWhatsAppCampaignsAddon,
              },
            ]
          : []),
      ],
    },
    {
      title: "Insights",
      items: [
        {
          text: "Sales Coach",
          icon: <Headphones className="w-5 h-5" />,
          path: "/sales-coach",
          isUpgradeTab: !hasSalesCoachAddon,
        },
        ...(!isSalesPerson ? [{
          text: "Marketing ROI",
          icon: <TrendingUp className="w-5 h-5 text-blue-500" />,
          path: "/marketing-roi",
          isUpgradeTab: !hasMarketingRoiAddon,
        }] : []),
        ...(isOrgOwner
          ? [
              {
                text: "Sales Insights",
                icon: <BarChart2 className="w-5 h-5" />,
                path: "/performance",
              },
              {
                text: "BI Analyst",
                icon: <Bot className="w-5 h-5" />,
                path: "/bi-analyst",
                isUpgradeTab: !hasBIAnalystAddon,
              },
            ]
          : []),
      ],
    },
    {
      title: "Preferences & Notifications",
      items: [
        {
          text: "Notifications",
          icon: <Bell className="w-5 h-5" />,
          path: "/notifications",
          badge: unreadCount,
        },
        {
          text: "Help & Support",
          icon: <LifeBuoy className="w-5 h-5" />,
          path: "/support",
        },
        {
          text: "Settings",
          icon: <SettingsIcon className="w-5 h-5" />,
          isSettingsMenu: true,
        },
      ],
    },
  ];

  const settingsNavigation = [
    ...(isOrgOwner
      ? [
          { text: "AI Setup Journey", path: "/settings/ai-setup", icon: <Bot className="w-4 h-4" /> },
        ]
      : []),
    { text: "Channels", path: "/settings/channels", icon: <Link2 className="w-4 h-4" /> },
    ...(isOrgOwner
      ? [
          { text: "Custom Fields", path: "/settings/custom-fields", icon: <Database className="w-4 h-4" /> },
          { text: "CRM Customization", path: "/settings/org-customization", icon: <Sparkles className="w-4 h-4" /> },
          { text: "Call Recording Access", path: "/settings/call-recordings", icon: <Mic className="w-4 h-4" /> },
          { text: "Webhooks", path: "/settings/webhooks", icon: <Globe className="w-4 h-4" /> },
          { text: "Subscription & Seats", path: "/settings/subscription", icon: <CreditCard className="w-4 h-4" /> },
          { text: "Billing & Plans", path: "/billing", icon: <CreditCard className="w-4 h-4" /> },
          ...(import.meta.env.VITE_PROD === "true"
            ? []
            : [{ text: "Test AI", path: "/settings/test-ai", icon: <Bot className="w-4 h-4" /> }]),
        ]
      : []),
  ];

  const handleNav = (item) => {
    if (item?.isSettingsMenu) {
      if (isCollapsed && handleToggleCollapse) {
        handleToggleCollapse();
        setIsSettingsOpen(true);
      } else {
        setIsSettingsOpen((prev) => !prev);
      }
      return;
    }
    if (typeof item === "object" && item.onClick) {
      item.onClick();
      return;
    } else {
      const path = typeof item === "string" ? item : item?.path;
      if (path === "/leads") {
        const storedPath =
          sessionStorage.getItem("lastLeadsPath") || "/leads/new";
        navigate(storedPath);
      } else if (path) {
        navigate(path);
      }
    }
    if (handleDrawerToggle && mobileOpen) {
      handleDrawerToggle();
    }
  };

  const isItemActive = (item) => {
    if (item?.isSettingsMenu) {
      return /^\/(settings|billing|addon-schedule)/.test(location.pathname);
    }
    if (!item?.path) return false;
    if (location.pathname === item.path) return true;
    if (
      item.path === "/events" &&
      location.pathname.startsWith("/events")
    ) {
      return true;
    }

    if (
      item.path === "/leads" &&
      (location.pathname.startsWith("/leads") ||
        location.pathname.startsWith("/lead-details"))
    ) {
      return true;
    }
    if (
      item.path === "/whatsapp" &&
      location.pathname.startsWith("/whatsapp") &&
      !location.pathname.startsWith("/whatsapp/automations") &&
      !location.pathname.startsWith("/whatsapp/campaigns") &&
      !location.pathname.startsWith("/whatsapp/templates")
    ) {
      return true;
    }
    if (
      item.path === "/whatsapp/campaigns" &&
      location.pathname.startsWith("/whatsapp/campaigns")
    ) {
      return true;
    }
    if (
      item.path === "/bi-analyst" &&
      location.pathname.startsWith("/bi-analyst")
    ) {
      return true;
    }
    if (
      item.path === "/billing" &&
      location.pathname.startsWith("/billing")
    ) {
      return true;
    }
    return false;
  };

  const drawerContent = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100">
      {/* ── 1. Brand Logo & Collapse Header ────────────────────────────── */}
      <div
        className={`flex shrink-0 items-center border-b border-slate-100 px-4 py-4 dark:border-slate-800 ${
          isCollapsed ? "flex-col gap-2.5 justify-center" : "justify-between gap-2"
        }`}
      >
        {isCollapsed ? (
          <>
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-900"
              title="SalesBuster AI"
            >
              <img src="/assets/images/LOGO-FAVICON.png" alt="SalesBuster" className="h-7 w-7 object-contain" />
            </div>
            {handleToggleCollapse && (
              <button
                type="button"
                onClick={handleToggleCollapse}
                title="Expand sidebar"
                aria-label="Expand sidebar width"
                className="hidden md:flex p-1.5 rounded-lg text-brand-primary/70 hover:text-brand-primary hover:bg-brand-secondary/40 transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-pilot-blue focus-visible:outline-none"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </>
        ) : (
          <>
            <div className="flex  flex-1 items-center gap-2.5">
              <img src={brandLogo} alt="SalesBuster" className="h-10 w-auto max-w-[200px] object-contain " />
            </div>

            <div className="flex items-center gap-1">
              {/* Mobile Close Button */}
              {mobileOpen && handleDrawerToggle && (
                <button
                  type="button"
                  onClick={handleDrawerToggle}
                  title="Close sidebar menu"
                  aria-label="Close mobile sidebar menu"
                  className="flex md:hidden p-1.5 rounded-lg text-brand-primary/70 hover:text-brand-primary hover:bg-brand-secondary/50 transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-pilot-blue focus-visible:outline-none"
                >
                  <X className="w-5 h-5" />
                </button>
              )}

              {/* Desktop Collapse Button */}
              {handleToggleCollapse && (
                <button
                  type="button"
                  onClick={handleToggleCollapse}
                  title="Collapse sidebar"
                  aria-label="Collapse sidebar width"
                  className="hidden md:flex p-1.5 rounded-lg text-brand-primary/70 hover:text-brand-primary hover:bg-brand-secondary/50 transition-colors shrink-0 cursor-pointer focus-visible:ring-2 focus-visible:ring-pilot-blue focus-visible:outline-none"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}
            </div>
          </>
        )}
      </div>

      <hr className="hidden shrink-0 border-slate-100 dark:border-slate-800" />

      {/* ── 3. Grouped Navigation Links ─────────────────────────────────── */}
      <nav
        ref={navRef}
        aria-label="Main sidebar navigation"
        className={`flex-1 py-3 ${
          isCollapsed
            ? "px-2 overflow-visible"
            : "px-3 overflow-y-auto overflow-x-hidden"
        } space-y-4`}
      >
        {navigationSections.map((section, sIdx) => {
          if (!section.items || section.items.length === 0) return null;

          return (
            <div key={section.title} className="space-y-1.5">
              {/* Section Header */}
              {!isCollapsed ? (
                <div className="flex items-center gap-2 px-2 pb-1 pt-1 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500 select-none dark:text-slate-400">
                  <span className="whitespace-nowrap">{section.title}</span>
                  <span className="h-px flex-1 min-w-2 bg-slate-100 dark:bg-slate-800" aria-hidden="true" />
                </div>
              ) : sIdx > 0 ? (
                <div className="my-2 border-t border-brand-secondary/50 mx-2" />
              ) : null}

              {/* Section Items */}
              <ul className="space-y-1" role="list">
                {section.items.map((item) => {
                  const isActive = isItemActive(item);

                  return (
                    <li key={item.text} className="relative group">
                      <button
                        type="button"
                        onClick={() => handleNav(item)}
                        aria-current={isActive ? "page" : undefined}
                        aria-label={
                          item.badge !== undefined && item.badge > 0
                            ? `${item.text}, ${item.badge} unread notifications`
                            : item.text
                        }
                        className={`w-full flex items-center ${
                          isCollapsed
                            ? "justify-center px-2 py-2.5"
                            : "gap-3 px-3 py-2"
                        } rounded-xl border transition-colors relative cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${
                          isActive
                            ? "border-blue-200 bg-blue-50 text-blue-800 font-semibold dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200"
                            : "border-transparent bg-transparent text-slate-700 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-950 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-900 dark:hover:text-white font-medium"
                        }`}
                      >
                        {/* Non-color Left Edge Active Indicator */}
                        {isActive && (
                          <span
                            className="absolute bottom-2 left-0 top-2 w-1 rounded-r-md bg-blue-600 dark:bg-blue-400"
                            aria-hidden="true"
                          />
                        )}

                        <span className="shrink-0">{item.icon}</span>

                        {!isCollapsed && (
                          <span className="text-xs md:text-sm flex-1 text-left truncate">
                            {item.text}
                          </span>
                        )}

                        {!isCollapsed && item.isSettingsMenu && (
                          <span className="text-brand-primary/50 shrink-0">
                            {isSettingsOpen ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </span>
                        )}

                        {/* Add-on Badge */}
                        {!isCollapsed && item.isUpgradeTab && (
                          <span
                            title="This feature is available as an add-on"
                            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[9px] font-bold text-blue-700 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300"
                          >
                            <span>Add-on</span>
                            <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                          </span>
                        )}

                        {/* Collapsed Upgrade Indicator */}
                        {isCollapsed && item.isUpgradeTab && (
                          <span
                            className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-blue-500 ring-2 ring-white dark:ring-slate-950"
                            aria-hidden="true"
                          />
                        )}

                        {/* Notification Badge */}
                        {item.badge !== undefined && item.badge > 0 && (
                          isCollapsed ? (
                            <span
                              className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-brand-light"
                              aria-hidden="true"
                            />
                          ) : (
                            <span
                              title={`${item.badge} unread notifications`}
                              className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[11px] font-bold text-white shrink-0 shadow-sm"
                            >
                              {item.badge > 99 ? "99+" : item.badge}
                            </span>
                          )
                        )}
                      </button>

                      {/* Collapsed Mode Floating Hover Tooltip */}
                      {isCollapsed && (
                        <div
                          role="tooltip"
                          className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-slate-900 text-white text-xs font-semibold rounded-lg shadow-xl whitespace-nowrap z-50 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5"
                        >
                          <span>{item.text}</span>
                          {item.isUpgradeTab && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-900 text-[9px] font-extrabold uppercase">
                              Add-on
                            </span>
                          )}
                          {item.badge !== undefined && item.badge > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full bg-red-500 text-white text-[10px] font-bold">
                              {item.badge}
                            </span>
                          )}
                        </div>
                      )}

                      {!isCollapsed && item.isSettingsMenu && isSettingsOpen && (
                        <ul
                          ref={settingsMenuRef}
                          className="mt-1 ml-4 pl-3 border-l border-brand-secondary/70 space-y-1"
                        >
                          {settingsNavigation.map((entry) => {
                            const active = location.pathname === entry.path ||
                              (entry.path === "/billing" && location.pathname.startsWith("/billing")) ||
                              (entry.path.startsWith("/settings/") && location.pathname === entry.path);
                            return (
                              <li key={entry.path}>
                                <button
                                  type="button"
                                  onClick={() => handleNav(entry)}
                                  aria-current={active ? "page" : undefined}
                                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                                    active
                                      ? "bg-blue-500/10 text-blue-700 dark:text-blue-300 font-bold"
                                      : "text-brand-primary/70 hover:bg-brand-secondary/40 hover:text-brand-primary font-medium"
                                  }`}
                                >
                                  {entry.icon}
                                  <span className="truncate text-left">{entry.text}</span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 md:hidden transition-opacity animate-fadeIn"
          onClick={handleDrawerToggle}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        aria-label="Application Sidebar"
        className={`fixed inset-y-0 left-0 z-50 transform border-r border-slate-200 bg-white transition-all duration-300 ease-in-out md:translate-x-0 dark:border-slate-800 dark:bg-slate-950 ${
          isCollapsed ? "md:w-20 w-[245px]" : "w-[245px]"
        } ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {drawerContent}
      </aside>
    </>
  );
}
export { sidebarDrawerWidth };
