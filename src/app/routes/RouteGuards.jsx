import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../features/auth/AuthContext.jsx";
import AddonUpgradePrompt from "../../features/billing/components/AddonUpgradePrompt.jsx";

export function PublicRoute({ children }) {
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

export function CampaignsRoute({ children }) {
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

export function BIAnalystRoute({ children }) {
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

export function MarketingRoiRoute({ children }) {
  const { hasMarketingRoiAddon, isSalesPerson } = useAuth();

  if (isSalesPerson) return <Navigate to="/dashboard" replace />;

  if (!hasMarketingRoiAddon) {
    return <AddonUpgradePrompt addon="marketingRoi" />;
  }

  return children ? children : <Outlet />;
}

export function SalesCoachRoute({ children }) {
  const { hasSalesCoachAddon } = useAuth();

  if (!hasSalesCoachAddon) {
    return <AddonUpgradePrompt addon="salesCoach" />;
  }

  return children ? children : <Outlet />;
}

export function ManagerRoute({ children }) {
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
