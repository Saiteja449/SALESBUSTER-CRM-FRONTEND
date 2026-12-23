import { Navigate, Route, Routes, useParams } from "react-router-dom";
import Login from "../../features/auth/pages/Login.jsx";
import ResetPassword from "../../features/auth/pages/ResetPassword.jsx";
import Dashboard from "../../features/dashboard/pages/Dashboard.jsx";
import Leads from "../../features/leads/pages/Leads.jsx";
import LeadDetails from "../../features/leads/pages/LeadDetails.jsx";
import TeamPerformance from "../../features/performance/pages/TeamPerformance.jsx";
import NotificationsPage from "../../features/notifications/pages/NotificationsPage.jsx";
import FollowUpReport from "../../features/follow-ups/pages/FollowUpReport.jsx";
import SalesPersonDetails from "../../features/performance/pages/SalesPersonDetails.jsx";
import WhatsAppChat from "../../features/whatsapp/pages/WhatsAppChat.jsx";
import WhatsAppConnectionGate from "../../features/whatsapp/components/WhatsAppConnectionGate.jsx";
import WhatsAppCampaigns from "../../features/whatsapp/pages/WhatsAppCampaigns.jsx";
import WhatsAppAutomations from "../../features/whatsapp/pages/WhatsAppAutomations.jsx";
import CreateCampaign from "../../features/whatsapp/pages/CreateCampaign.jsx";
import CampaignDetails from "../../features/whatsapp/pages/CampaignDetails.jsx";
import WhatsAppTemplates from "../../features/whatsapp/pages/WhatsAppTemplates.jsx";
import CreateWhatsAppTemplate from "../../features/whatsapp/pages/CreateWhatsAppTemplate.jsx";
import AIFollowUps from "../../features/follow-ups/pages/AIFollowUps.jsx";
import OrganizationProfile from "../../features/settings/pages/OrganizationProfile.jsx";
import BIAnalyst from "../../features/bi-analyst/pages/BIAnalyst.jsx";
import EventDashboard from "../../features/events/pages/EventDashboard.jsx";
import MarketingROI from "../../features/marketing/pages/MarketingROI.jsx";
import PaymentStatus from "../../features/billing/pages/PaymentStatus.jsx";
import BillingAdmin from "../../features/billing/pages/BillingAdmin.jsx";
import BillingCheckout from "../../features/billing/pages/BillingCheckout.jsx";
import WalletHistory from "../../features/billing/pages/WalletHistory.jsx";
import TrialSignup from "../../features/auth/pages/TrialSignup.jsx";
import Settings from "../../features/settings/pages/Settings.jsx";
import SupportCenter from "../../features/support/pages/SupportCenter.jsx";
import SalesCoachHub from "../../features/sales-coach/pages/SalesCoachHub.jsx";
import AppLayout from "../layouts/AppLayout.jsx";
import { PublicRoute, CampaignsRoute, BIAnalystRoute, MarketingRoiRoute, SalesCoachRoute, ManagerRoute } from "./RouteGuards.jsx";

function SalesPersonReportsRedirect() {
  const { id } = useParams();
  const target = id
    ? `/performance?rep=${encodeURIComponent(id)}&tab=daily`
    : "/performance?tab=daily";
  return <Navigate to={target} replace />;
}

export default function AppRoutes() {
  return (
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
        <Route
          path="/sales-coach"
          element={
            <SalesCoachRoute>
              <SalesCoachHub />
            </SalesCoachRoute>
          }
        />
        <Route path="/test-ai" element={<Navigate to="/settings/test-ai" replace />} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
