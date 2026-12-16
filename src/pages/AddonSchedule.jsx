import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, CheckCircle2, Clock, History, Layers } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useLiveOrganization } from "../hooks/useLiveOrganization.js";
import LiveOrganizationStatus from "../components/LiveOrganizationStatus.jsx";
import { API_ENDPOINTS } from "../utils/constants.js";
import { ADDON_KEY_TO_ID, formatAddonDate, getOrgAddonTimeline } from "../utils/addons.js";

const ADDON_NAMES = {
  whatsapp_campaigns: "WhatsApp Campaigns",
  bi_analyst: "AI Business Intelligence Analyst",
  target_intelligence: "AI Target Data Intelligence",
  instagram_automation: "Instagram Automation",
  marketing_roi: "Campaign & Marketing ROI",
  extra_app_connections: "Extra App Connections",
  call_recording_analysis: "AI Call Recording & Analysis",
};

function PeriodCard({ title, label, description, tone }) {
  return (
    <article className="rounded-2xl border border-border-main bg-bg-card p-4 shadow-xs">
      <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{label}</span>
      <h3 className="mt-3 text-base font-bold text-text-primary">{title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-text-secondary">{description}</p>
    </article>
  );
}

function ScheduleSection({ icon: Icon, title, help, children, empty }) {
  return (
    <section className="space-y-3">
      <div className="flex items-start gap-3">
        <span className="rounded-xl bg-blue-500/10 p-2 text-blue-600"><Icon className="h-5 w-5" aria-hidden="true" /></span>
        <div>
          <h2 className="text-lg font-bold text-text-primary">{title}</h2>
          <p className="text-sm text-text-secondary">{help}</p>
        </div>
      </div>
      {children.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
        : <p className="rounded-xl border border-dashed border-border-main p-4 text-sm text-text-secondary">{empty}</p>}
    </section>
  );
}

export default function AddonSchedule() {
  const live = useLiveOrganization();
  const { organization } = useAuth();
  const [names, setNames] = useState(ADDON_NAMES);

  useEffect(() => {
    const controller = new AbortController();
    fetch(API_ENDPOINTS.PAYMENT.PRICING_CONFIG, { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => {
        if (!Array.isArray(data.config?.addons)) return;
        setNames((previous) => ({ ...previous, ...Object.fromEntries(
          data.config.addons.filter((item) => item.id && item.title).map((item) => [item.id, item.title])
        ) }));
      }).catch(() => {});
    return () => controller.abort();
  }, []);

  if (live.status !== "ready") return <LiveOrganizationStatus {...live} />;
  const now = new Date();
  const grants = Array.isArray(organization?.addonEntitlements) ? organization.addonEntitlements : [];
  const ids = [...new Set([...Object.values(ADDON_KEY_TO_ID), ...grants.map((grant) => grant?.addonId).filter(Boolean)])];
  const rows = ids.map((id) => ({ id, title: names[id] || "CRM add-on", ...getOrgAddonTimeline(organization, id, now) }));
  const active = rows.filter((row) => row.isActive).map((row) => (
    <PeriodCard key={row.id} title={row.title} label="Available now" tone="bg-emerald-100 text-emerald-800"
      description={row.expiresAt
        ? `You can use this until ${formatAddonDate(row.expiresAt)}. ${row.renewsWithoutGap ? "Your next period is already scheduled." : "Access ends on this date unless you renew."}`
        : "You currently have access. An end date is not available."} />
  ));
  const upcoming = rows.flatMap((row) => row.upcoming.map((period, index) => (
    <PeriodCard key={`${row.id}-${period.startsAt.toISOString()}-${index}`} title={row.title}
      label={index === 0 && row.renewsWithoutGap ? "Renewal scheduled" : "Starts later"} tone="bg-blue-100 text-blue-800"
      description={`Starts ${formatAddonDate(period.startsAt)} and ends ${formatAddonDate(period.expiresAt)}. Access begins automatically on the start date.`} />
  )));
  const ended = rows.filter((row) => !row.isActive && row.expiresAt && row.expiresAt <= now).map((row) => (
    <PeriodCard key={row.id} title={row.title} label="Access ended" tone="bg-slate-100 text-slate-700"
      description={`The last access period ended on ${formatAddonDate(row.expiresAt)}.`} />
  ));

  return (
    <main className="mx-auto max-w-6xl space-y-7 p-4 sm:p-6">
      <header className="rounded-2xl border border-border-main bg-bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2 text-blue-600"><Layers className="h-5 w-5" aria-hidden="true" /><span className="text-sm font-semibold">Subscription details</span></div>
        <h1 className="mt-2 text-2xl font-bold text-text-primary">My add-on schedule</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-secondary">See what your team can use today, what starts in the next billing period, and when access ends.</p>
        <Link to="/billing/extend" className="mt-4 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">Manage CRM renewal</Link>
      </header>
      <ScheduleSection icon={CheckCircle2} title="Available now" help="These add-ons are currently enabled for your organization." empty="No add-ons are active right now.">{active}</ScheduleSection>
      <ScheduleSection icon={CalendarDays} title="Upcoming add-ons" help="Paid add-ons scheduled for a future billing period appear here." empty="There are no upcoming add-on periods scheduled.">{upcoming}</ScheduleSection>
      <ScheduleSection icon={History} title="Previous access" help="These add-ons have ended and are currently unavailable." empty="No ended add-on access to show.">{ended}</ScheduleSection>
      <aside className="flex gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
        <Clock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p>Renewing CRM early keeps your current add-ons available until their access ends. Add-ons selected for the next term start on their scheduled date. Separate mid-cycle purchases start after payment confirmation.</p>
      </aside>
    </main>
  );
}
