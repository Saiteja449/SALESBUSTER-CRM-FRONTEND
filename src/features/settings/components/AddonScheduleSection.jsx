import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, CheckCircle2, Clock, Layers, Lock, Sparkles } from "lucide-react";
import { useAuth } from "../../auth/AuthContext.jsx";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import { ADDON_KEY_TO_ID, formatAddonDate, getOrgAddonTimeline } from "../../billing/addons.js";

const ADDON_META = {
  whatsapp_campaigns: {
    title: "WhatsApp Campaigns",
    description: "Bulk messaging, template sync, and audience batches.",
  },
  bi_analyst: {
    title: "AI Business Intelligence Analyst",
    description: "AI CRM intelligence and multimodal voice analytics.",
  },
  target_intelligence: {
    title: "AI Target Data Intelligence",
    description: "Automated target insights and lead intelligence.",
  },
  instagram_automation: {
    title: "Instagram Automation",
    description: "Automated DM replies and comment-to-lead capture.",
  },
  marketing_roi: {
    title: "Campaign & Marketing ROI",
    description: "Track ad spend, lead attribution, and conversion ROI.",
  },
  extra_app_connections: {
    title: "Extra App Connections",
    description: "Connect additional channels and integrations.",
  },
  call_recording_analysis: {
    title: "AI Call Recording & Analysis",
    description: "Record, transcribe, and analyze sales calls.",
  },
};

export default function AddonScheduleSection({
  orgOverride = null,
  onPurchaseAddons,
  onUnlockAddon,
}) {
  const navigate = useNavigate();
  const { organization: authOrg } = useAuth();
  const organization = orgOverride || authOrg;
  const [addonCatalog, setAddonCatalog] = useState(ADDON_META);

  useEffect(() => {
    const controller = new AbortController();
    fetch(API_ENDPOINTS.PAYMENT.PRICING_CONFIG, { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => {
        if (!Array.isArray(data.config?.addons)) return;
        setAddonCatalog((previous) => {
          const next = { ...previous };
          for (const item of data.config.addons) {
            if (!item?.id) continue;
            next[item.id] = {
              title: item.title || previous[item.id]?.title || "CRM Add-on",
              description:
                item.description ||
                previous[item.id]?.description ||
                "Modular CRM capability for your organization.",
            };
          }
          return next;
        });
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  if (!organization) return null;

  const now = new Date();
  const grants = Array.isArray(organization?.addonEntitlements)
    ? organization.addonEntitlements
    : [];
  const uniqueIds = [
    ...new Set([
      ...Object.values(ADDON_KEY_TO_ID),
      ...grants.map((grant) => grant?.addonId).filter(Boolean),
    ]),
  ];

  const rows = uniqueIds.map((id) => ({
    id,
    title: addonCatalog[id]?.title || "CRM Add-on",
    description: addonCatalog[id]?.description || "",
    ...getOrgAddonTimeline(organization, id, now),
  }));

  const activeRows = rows.filter((row) => row.isActive);
  const inactiveRows = rows.filter((row) => !row.isActive);
  const upcomingItems = rows.flatMap((row) =>
    row.upcoming.map((period, index) => ({
      key: `${row.id}-${period.startsAt.toISOString()}-${index}`,
      title: row.title,
      label: index === 0 && row.renewsWithoutGap ? "Renewal scheduled" : "Starts later",
      startsAt: period.startsAt,
      expiresAt: period.expiresAt,
    }))
  );

  return (
    <section
      className="rounded-2xl border border-slate-200 dark:border-border-main bg-white dark:bg-bg-card p-5 sm:p-6 shadow-sm space-y-5"
      aria-labelledby="addon-schedule-heading"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-border-main pb-4">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400">
            <Layers className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h3
              id="addon-schedule-heading"
              className="text-base font-bold text-slate-900 dark:text-text-primary"
            >
              Add-ons &amp; Schedule
            </h3>
            <p className="text-xs text-slate-600 dark:text-text-secondary mt-0.5">
              Manage active features, scheduled renewals, and unlockable CRM add-ons.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {typeof onPurchaseAddons === "function" && (
            <button
              type="button"
              onClick={onPurchaseAddons}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-100 text-blue-700 dark:text-blue-300 px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Purchase Add-ons</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate("/billing/extend")}
            className="inline-flex items-center justify-center rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
          >
            Manage CRM Renewal
          </button>
        </div>
      </div>

      {/* Active Add-ons */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <h4 className="text-sm font-bold text-slate-900 dark:text-text-primary">
            Active Now ({activeRows.length})
          </h4>
        </div>

        {activeRows.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {activeRows.map((row) => (
              <article
                key={row.id}
                className="rounded-xl border border-emerald-200/80 dark:border-emerald-500/25 bg-emerald-50/40 dark:bg-emerald-500/5 p-4 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h5 className="text-sm font-bold text-slate-900 dark:text-text-primary">
                      {row.title}
                    </h5>
                    <span className="shrink-0 rounded-full bg-emerald-100 dark:bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-300">
                      Active
                    </span>
                  </div>
                  {row.description && (
                    <p className="mt-1 text-xs text-slate-600 dark:text-text-secondary">
                      {row.description}
                    </p>
                  )}
                </div>
                <p className="text-[11px] font-medium text-slate-600 dark:text-text-secondary pt-2 border-t border-emerald-200/60 dark:border-emerald-500/15">
                  {row.expiresAt
                    ? `Valid until ${formatAddonDate(row.expiresAt)}${
                        row.renewsWithoutGap ? " • Renewal scheduled" : ""
                      }`
                    : "Enabled for your organization"}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-200 dark:border-border-main bg-slate-50/60 dark:bg-bg-secondary/20 p-3.5 text-xs text-slate-500 dark:text-text-secondary">
            No add-ons are currently active. Unlock any feature below to get started.
          </p>
        )}
      </div>

      {/* Upcoming Add-ons (only shown if any exist) */}
      {upcomingItems.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-blue-600" aria-hidden="true" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-text-primary">
              Upcoming Scheduled ({upcomingItems.length})
            </h4>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {upcomingItems.map((item) => (
              <article
                key={item.key}
                className="rounded-xl border border-blue-200 dark:border-blue-500/25 bg-blue-50/40 dark:bg-blue-500/5 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h5 className="text-sm font-bold text-slate-900 dark:text-text-primary">
                    {item.title}
                  </h5>
                  <span className="shrink-0 rounded-full bg-blue-100 dark:bg-blue-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-blue-800 dark:text-blue-300">
                    {item.label}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-text-secondary">
                  Starts {formatAddonDate(item.startsAt)} • Ends{" "}
                  {formatAddonDate(item.expiresAt)}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Available to Unlock */}
      {inactiveRows.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-text-primary">
              Available to Unlock ({inactiveRows.length})
            </h4>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {inactiveRows.map((row) => (
              <article
                key={row.id}
                className="rounded-xl border border-slate-200 dark:border-border-main bg-slate-50/70 dark:bg-bg-secondary/30 p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <h5 className="text-xs font-bold text-slate-900 dark:text-text-primary truncate">
                    {row.title}
                  </h5>
                  {row.description && (
                    <p className="mt-0.5 text-[11px] text-slate-600 dark:text-text-secondary line-clamp-2">
                      {row.description}
                    </p>
                  )}
                </div>
                {typeof onUnlockAddon === "function" && (
                  <button
                    type="button"
                    onClick={() => onUnlockAddon(row.id)}
                    className="shrink-0 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-[11px] font-bold text-white transition-colors cursor-pointer"
                  >
                    Unlock
                  </button>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Footer Note */}
      <aside className="flex items-start gap-2.5 rounded-xl border border-blue-200 dark:border-blue-500/25 bg-blue-50/70 dark:bg-blue-500/10 p-3.5 text-xs text-blue-900 dark:text-blue-200">
        <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p className="leading-relaxed">
          Add-ons run through your current plan end date. Mid-cycle purchases are prorated, include applicable GST, and activate immediately after payment confirmation.
        </p>
      </aside>
    </section>
  );
}
