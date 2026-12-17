import React from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import {
  Bot,
  CreditCard,
  Globe,
  Link2,
  Mic,
  Settings as SettingsIcon,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import OrganizationWorkspace from "../components/settings/OrganizationWorkspace.jsx";
import Channels from "./Channels.jsx";
import CallRecordingManagement from "./CallRecordingManagement.jsx";

const SETTINGS_SECTIONS = [
  {
    id: "ai-setup",
    label: "AI Setup Journey",
    description: "AI pilot, catalog & knowledge",
    icon: Bot,
    managerOnly: true,
  },
  {
    id: "subscription",
    label: "Subscription & Seats",
    description: "Plan, seats & usage",
    icon: CreditCard,
    managerOnly: true,
  },
  {
    id: "webhooks",
    label: "Webhooks",
    description: "Website & API integrations",
    icon: Globe,
    managerOnly: true,
  },
  {
    id: "channels",
    label: "Channels",
    description: "WhatsApp & Instagram",
    icon: Link2,
    managerOnly: false,
  },
  {
    id: "call-recordings",
    label: "Call Recordings",
    description: "Recording seats & roster",
    icon: Mic,
    managerOnly: true,
  },
];

export default function Settings() {
  const { section } = useParams();
  const navigate = useNavigate();
  const { isManager, isSalesPerson, currentUser } = useAuth();

  const canManageOrg =
    !isSalesPerson &&
    (isManager ||
      currentUser?.role === "Sales Manager" ||
      currentUser?.role === "Super Admin" ||
      currentUser?.isOrgOwner);

  const visibleSections = SETTINGS_SECTIONS.filter(
    (item) => !item.managerOnly || canManageOrg
  );

  const fallbackSection = visibleSections[0]?.id || "channels";
  if (!canManageOrg && section !== "channels") {
    return <Navigate to="/settings/channels" replace />;
  }
  const knownSection = SETTINGS_SECTIONS.some((item) => item.id === section);
  if (section && !knownSection) {
    return <Navigate to={canManageOrg ? "/settings/ai-setup" : "/settings/channels"} replace />;
  }
  const activeSection = visibleSections.some((item) => item.id === section)
    ? section
    : fallbackSection;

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
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Left Settings Navigation Rail */}
        <aside
          aria-label="Settings navigation"
          className="sticky top-0 z-30 w-full shrink-0 lg:w-64"
        >
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-2.5 flex items-center gap-2 px-2.5 pt-1">
              <SettingsIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Settings
              </span>
            </div>

            <nav className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
              {visibleSections.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(`/settings/${item.id}`)}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer lg:w-full ${
                      isActive
                        ? "bg-blue-600 text-white shadow-xs"
                        : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive
                          ? "text-white"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold leading-tight">
                        {item.label}
                      </div>
                      <div
                        className={`hidden truncate text-[11px] lg:block mt-0.5 ${
                          isActive
                            ? "text-blue-100"
                            : "text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {item.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Settings Content Viewport */}
        <section className="min-w-0 flex-1">{renderSection()}</section>
      </div>
    </div>
  );
}
