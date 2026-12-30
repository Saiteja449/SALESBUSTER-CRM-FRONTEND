import React from "react";
import { Navigate, useParams } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import OrganizationWorkspace from "../components/OrganizationWorkspace.jsx";
import Channels from "./Channels.jsx";
import CallRecordingManagement from "./CallRecordingManagement.jsx";
import TestAI from "./TestAI.jsx";
import CustomFieldsSettingsPage from "../../custom-fields/pages/CustomFieldsSettingsPage.jsx";
import OrgCustomizationPage from "./OrgCustomizationPage.jsx";

export default function Settings() {
  const { section } = useParams();
  const { isManager, isSalesPerson, currentUser } = useAuth();

  const canManageOrg =
    !isSalesPerson &&
    (isManager ||
      currentUser?.role === "Sales Manager" ||
      currentUser?.role === "Super Admin" ||
      currentUser?.isOrgOwner);

  if (!canManageOrg && section !== "channels") {
    return <Navigate to="/settings/channels" replace />;
  }
  const knownSection = ["ai-setup", "subscription", "webhooks", "channels", "call-recordings", "test-ai", "custom-fields", "org-customization"].includes(section);
  if (section && !knownSection) {
    return <Navigate to={canManageOrg ? "/settings/ai-setup" : "/settings/channels"} replace />;
  }
  const activeSection = section || (canManageOrg ? "ai-setup" : "channels");

  const renderSection = () => {
    switch (activeSection) {
      case "ai-setup":
      case "subscription":
      case "webhooks":
        return <OrganizationWorkspace section={activeSection} />;
      case "channels":
        return <Channels />;
      case "call-recordings":
        return <CallRecordingManagement />;
      case "test-ai":
        return <TestAI />;
      case "custom-fields":
        return <CustomFieldsSettingsPage />;
      case "org-customization":
        return <OrgCustomizationPage />;
      default:
        return canManageOrg ? (
          <OrganizationWorkspace section="ai-setup" />
        ) : (
          <Channels />
        );
    }
  };

  return (
    <div className="w-full max-w-none min-w-0 px-4 py-5 sm:px-6 lg:px-8">
      {renderSection()}
    </div>
  );
}
