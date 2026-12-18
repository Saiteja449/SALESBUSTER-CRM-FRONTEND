import { useState, useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../features/auth/AuthContext.jsx";
import { useNotifications } from "../../features/notifications/NotificationContext.jsx";
import FloatingBIAnalyst from "../../features/bi-analyst/components/FloatingBIAnalyst.jsx";
import { isOrgAddonActive } from "../../features/billing/addons.js";
import Sidebar from "./Sidebar.jsx";
import Header from "./Header.jsx";
import AccountSuspended from "../../features/auth/components/AccountSuspended.jsx";
import NoOrganizationNotice from "../../features/auth/components/NoOrganizationNotice.jsx";

// Set to true to restore the floating BI Analyst shortcut.
const SHOW_FLOATING_BI_ANALYST = false;

export default function AppLayout() {
  const {
    isAuthenticated,
    isOrganizationBlocked,
    isSuperAdmin,
    isManager,
    isSalesPerson,
    currentUser,
    organization,
    logout,
  } = useAuth();
  const isGuest =
    currentUser?.accountType === "guest" ||
    organization?.accountType === "guest";
  const hasNoOrganization =
    !isSuperAdmin &&
    (isGuest || (!organization && !currentUser?.organizationId));

  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem("sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });
  const location = useLocation();
  const isSettingsPage = location.pathname.startsWith("/settings");
  const isCreateCampaignPage = location.pathname.startsWith("/whatsapp/campaigns/create");
  const isTemplatesPage = location.pathname.startsWith("/whatsapp/templates");
  const isBillingFlowPage =
    location.pathname.startsWith("/billing") || location.pathname === "/payment/status";
  const isHeaderDropdownPage =
    location.pathname.startsWith("/organization") ||
    location.pathname.startsWith("/support") ||
    isCreateCampaignPage ||
    isTemplatesPage ||
    isBillingFlowPage;
  const { refreshNotifications } = useNotifications();

  // On-demand route loading: Data is loaded when navigating to specific views.
  // Only initial notification state is checked once when authenticated.
  useEffect(() => {
    if (isAuthenticated && !isOrganizationBlocked && !hasNoOrganization) {
      refreshNotifications();
    }
  }, [isAuthenticated, isOrganizationBlocked, hasNoOrganization]);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleToggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("sidebar_collapsed", String(next));
      } catch {}
      return next;
    });
  };

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (hasNoOrganization) {
    return <NoOrganizationNotice variant="page" onSignOut={logout} />;
  }

  if (isOrganizationBlocked) {
    return <AccountSuspended />;
  }

  return (
    <div className="flex min-h-screen bg-bg-main text-text-primary font-sans">
      {!isHeaderDropdownPage && (
        <Sidebar
          mobileOpen={mobileOpen}
          handleDrawerToggle={handleDrawerToggle}
          isCollapsed={isCollapsed}
          handleToggleCollapse={handleToggleCollapse}
        />
      )}

      <div
        className={`flex-grow flex flex-col min-h-screen transition-all duration-300 min-w-0 ${
          isHeaderDropdownPage ? "" : isCollapsed ? "md:ml-20" : "md:ml-[245px]"
        }`}
      >
        <Header handleDrawerToggle={handleDrawerToggle} handleToggleCollapse={handleToggleCollapse} showNavigationToggle={!isHeaderDropdownPage} />
        <main
          className={`flex-grow flex flex-col min-w-0 min-h-0 w-full ${
            location.pathname.startsWith("/bi-analyst")
              ? "h-[calc(100dvh-61px)] overflow-y-auto overflow-x-hidden pb-0"
              : isSettingsPage
                ? "pb-6"
                : "pb-6 overflow-x-hidden"
          }`}
          style={isSettingsPage ? { overflowX: "clip" } : undefined}
        >
          <Outlet />
        </main>
      </div>
      {SHOW_FLOATING_BI_ANALYST && isManager && !isSalesPerson && isOrgAddonActive(organization, "biAnalyst") && (
        <FloatingBIAnalyst drawerOpen={mobileOpen} />
      )}
    </div>
  );
}
