import { useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
  useParams,
} from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import { useLeads } from "./context/LeadsContext.jsx";
import { useNotifications } from "./context/NotificationContext.jsx";
import RootProvider from "./context/RootProvider.jsx";
import useThemeStore from "./store/themeStore.js";

import Login from "./pages/Login.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Leads from "./pages/Leads.jsx";
import LeadDetails from "./pages/LeadDetails.jsx";
import TeamPerformance from "./pages/TeamPerformance.jsx";
import NotificationsPage from "./pages/NotificationsPage.jsx";
import FollowUpReport from "./pages/FollowUpReport.jsx";
import SalesPersonDetails from "./pages/SalesPersonDetails.jsx";
import WhatsAppChat from "./pages/WhatsAppChat.jsx";
import WhatsAppConnectionGate from "./components/whatsapp/WhatsAppConnectionGate.jsx";
import WhatsAppCampaigns from "./pages/WhatsAppCampaigns.jsx";
import WhatsAppAutomations from "./pages/WhatsAppAutomations.jsx";
import CreateCampaign from "./pages/CreateCampaign.jsx";
import CampaignDetails from "./pages/CampaignDetails.jsx";
import WhatsAppTemplates from "./pages/WhatsAppTemplates.jsx";
import CreateWhatsAppTemplate from "./pages/CreateWhatsAppTemplate.jsx";
import AIFollowUps from "./pages/AIFollowUps.jsx";
import OrganizationProfile from "./pages/OrganizationProfile.jsx";
import BIAnalyst from "./pages/BIAnalyst.jsx";
import EventDashboard from "./pages/EventDashboard.jsx";
import MarketingROI from "./pages/MarketingROI.jsx";
import PaymentStatus from "./pages/PaymentStatus.jsx";
import BillingAdmin from "./pages/BillingAdmin.jsx";
import FloatingBIAnalyst from "./components/FloatingBIAnalyst.jsx";
import { isOrgAddonActive } from "./utils/addons.js";
import BillingCheckout from "./pages/BillingCheckout.jsx";
import WalletHistory from "./pages/WalletHistory.jsx";
import TrialSignup from "./pages/TrialSignup.jsx";
import Settings from "./pages/Settings.jsx";

import Sidebar from "./components/Sidebar.jsx";
import Header from "./components/Header.jsx";
import AccountSuspended from "./components/AccountSuspended.jsx";
import NoOrganizationNotice from "./components/NoOrganizationNotice.jsx";
import AddonUpgradePrompt from "./components/AddonUpgradePrompt.jsx";
import SupportCenter from "./pages/SupportCenter.jsx";

// Set to true to restore the floating BI Analyst shortcut.
const SHOW_FLOATING_BI_ANALYST = false;

function PublicRoute({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (isAuthenticated) {
    const from =
      location.state?.from?.pathname &&
      location.state?.from?.pathname !== "/login"
        ? location.state.from.pathname
        : "/dashboard";
    return <Navigate to={from} replace />;
  }

  return children ? children : <Outlet />;
}

function CampaignsRoute({ children }) {
  const { isSalesPerson, isManager, currentUser, hasWhatsAppCampaignsAddon } = useAuth();
  const isAuthorized =
    !isSalesPerson &&
    (isManager ||
      currentUser?.role === "Sales Manager" ||
      currentUser?.role === "Super Admin" ||
      currentUser?.isOrgOwner);

  if (!isAuthorized) {
    return <Navigate to="/dashboard" replace />;
  }

  if (!hasWhatsAppCampaignsAddon) {
    return <AddonUpgradePrompt addon="whatsappCampaigns" />;
  }

  return children ? children : <Outlet />;
}

function BIAnalystRoute({ children }) {
  const { isSalesPerson, isManager, currentUser, hasBIAnalystAddon } = useAuth();
  const isAuthorized =
    !isSalesPerson &&
    (isManager ||
      currentUser?.role === "Sales Manager" ||
      currentUser?.role === "Super Admin" ||
      currentUser?.isOrgOwner);

  if (!isAuthorized) {
    return <Navigate to="/dashboard" replace />;
  }

  if (!hasBIAnalystAddon) {
    return <AddonUpgradePrompt addon="biAnalyst" />;
  }

  return children ? children : <Outlet />;
}

function MarketingRoiRoute({ children }) {
  const { hasMarketingRoiAddon, isSalesPerson } = useAuth();

  if (isSalesPerson) return <Navigate to="/dashboard" replace />;

  if (!hasMarketingRoiAddon) {
    return <AddonUpgradePrompt addon="marketingRoi" />;
  }

  return children ? children : <Outlet />;
}

function ManagerRoute({ children }) {
  const { isSalesPerson, isManager, currentUser } = useAuth();
  const isAuthorized =
    !isSalesPerson &&
    (isManager ||
      currentUser?.role === "Sales Manager" ||
      currentUser?.role === "Super Admin" ||
      currentUser?.isOrgOwner);

  if (!isAuthorized) {
    return <Navigate to="/dashboard" replace />;
  }

  return children ? children : <Outlet />;
}

function AppLayout() {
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

function SalesPersonReportsRedirect() {
  const { id } = useParams();
  const target = id
    ? `/performance?rep=${encodeURIComponent(id)}&tab=daily`
    : "/performance?tab=daily";
  return <Navigate to={target} replace />;
}

export default function App() {
  const theme = useThemeStore((state) => state.theme);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(theme);
  }, [theme]);

  return (
    <BrowserRouter basename="/">
      <RootProvider>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />
          <Route path="/trial-signup" element={<PublicRoute><TrialSignup /></PublicRoute>} />
          <Route
            path="/forgot-password"
            element={
              <PublicRoute>
                <Login initialForgot={true} />
              </PublicRoute>
            }
          />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route
              path="/marketing-roi"
              element={
                <MarketingRoiRoute>
                  <MarketingROI />
                </MarketingRoiRoute>
              }
            />
            <Route path="/payment/status" element={<PaymentStatus />} />
            <Route path="/events" element={<ManagerRoute><EventDashboard /></ManagerRoute>} />

            <Route
              path="/leads"
              element={<Navigate to="/leads/new" replace />}
            />
            <Route path="/leads/:statusParam" element={<Leads />} />
            <Route path="/lead-details/:id" element={<LeadDetails />} />
            <Route
              path="/pipeline"
              element={<Navigate to="/dashboard" replace />}
            />
            <Route
              path="/services"
              element={<Navigate to="/dashboard" replace />}
            />
            <Route path="/followups" element={<FollowUpReport />} />
            <Route
              path="/performance"
              element={
                <ManagerRoute>
                  <TeamPerformance />
                </ManagerRoute>
              }
            />
            <Route
              path="/call-recordings"
              element={
                <ManagerRoute>
                  <Navigate to="/settings/call-recordings" replace />
                </ManagerRoute>
              }
            />
            <Route
              path="/organization"
              element={
                <ManagerRoute>
                  <OrganizationProfile />
                </ManagerRoute>
              }
            />
            <Route path="/settings" element={<Settings />} />
            <Route path="/settings/:section" element={<Settings />} />
            <Route
              path="/addon-schedule"
              element={<Navigate to="/settings/subscription" replace />}
            />
            <Route
              path="/billing"
              element={
                <ManagerRoute>
                  <BillingAdmin />
                </ManagerRoute>
              }
            />
            <Route
              path="/billing/checkout"
              element={
                <ManagerRoute>
                  <BillingCheckout defaultTab="plans" />
                </ManagerRoute>
              }
            />
            <Route
              path="/billing/extend"
              element={
                <ManagerRoute>
                  <BillingCheckout defaultTab="plans" lockedTab="plans" />
                </ManagerRoute>
              }
            />
            <Route
              path="/billing/addons"
              element={
                <ManagerRoute>
                  <BillingCheckout defaultTab="addons" lockedTab="addons" />
                </ManagerRoute>
              }
            />
            <Route
              path="/billing/seats"
              element={
                <ManagerRoute>
                  <BillingCheckout defaultTab="extra_reps" lockedTab="extra_reps" />
                </ManagerRoute>
              }
            />
            <Route
              path="/wallet"
              element={
                <ManagerRoute>
                  <WalletHistory />
                </ManagerRoute>
              }
            />
            <Route path="/salesperson/:id" element={<SalesPersonDetails />} />
            <Route
              path="/salesperson/:id/reports"
              element={<ManagerRoute><SalesPersonReportsRedirect /></ManagerRoute>}
            />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/ai-followups" element={<AIFollowUps />} />
            <Route path="/whatsapp" element={<WhatsAppChat />} />
            <Route
              path="/channels"
              element={<Navigate to="/settings/channels" replace />}
            />
            <Route
              path="/whatsapp/automations"
              element={
                <ManagerRoute>
                  <WhatsAppConnectionGate featureName="WhatsApp Automations">
                    <WhatsAppAutomations />
                  </WhatsAppConnectionGate>
                </ManagerRoute>
              }
            />
            <Route
              path="/whatsapp/campaigns"
              element={
                <CampaignsRoute>
                  <WhatsAppConnectionGate featureName="WhatsApp Campaigns">
                    <WhatsAppCampaigns />
                  </WhatsAppConnectionGate>
                </CampaignsRoute>
              }
            />
            <Route
              path="/whatsapp/campaigns/create"
              element={
                <CampaignsRoute>
                  <WhatsAppConnectionGate featureName="WhatsApp Campaigns">
                    <CreateCampaign />
                  </WhatsAppConnectionGate>
                </CampaignsRoute>
              }
            />
            <Route
              path="/whatsapp/campaigns/:id"
              element={
                <CampaignsRoute>
                  <WhatsAppConnectionGate featureName="WhatsApp Campaigns">
                    <CampaignDetails />
                  </WhatsAppConnectionGate>
                </CampaignsRoute>
              }
            />
            <Route
              path="/whatsapp/templates"
              element={
                <ManagerRoute>
                  <WhatsAppConnectionGate featureName="WhatsApp Templates">
                    <WhatsAppTemplates />
                  </WhatsAppConnectionGate>
                </ManagerRoute>
              }
            />
            <Route
              path="/whatsapp/templates/create"
              element={
                <ManagerRoute>
                  <WhatsAppConnectionGate featureName="WhatsApp Templates">
                    <CreateWhatsAppTemplate />
                  </WhatsAppConnectionGate>
                </ManagerRoute>
              }
            />
            <Route
              path="/bi-analyst"
              element={
                <BIAnalystRoute>
                  <BIAnalyst />
                </BIAnalystRoute>
              }
            />
            <Route path="/support" element={<SupportCenter />} />
            <Route path="/test-ai" element={<Navigate to="/settings/test-ai" replace />} />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </RootProvider>
    </BrowserRouter>
  );
}
