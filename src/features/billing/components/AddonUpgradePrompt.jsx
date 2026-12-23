import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { buildCheckoutNavigationState } from "../billingPermissions.js";
import { ADDON_KEY_TO_ID } from "../addons.js";
import {
  Sparkles,
  Send,
  Bot,
  Lock,
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  BarChart3,
  Users,
  Zap,
  Calendar,
  Layers,
  Target,
  CreditCard,
  MessageCircle,
  Filter,
} from "lucide-react";

const ADDON_CONFIGS = {
  whatsappCampaigns: {
    title: "WhatsApp Campaigns & Broadcast Marketing",
    subtitle:
      "Scale your outreach with high-converting automated WhatsApp broadcasts, drip sequencing, and deep delivery analytics.",
    badge: "Enterprise Add-on",
    icon: <Send className="w-8 h-8 text-amber-500" />,
    gradient: "from-amber-500/15 via-orange-500/10 to-transparent",
    glowColor: "bg-amber-500/15",
    iconContainer: "bg-amber-500/10 border-amber-500/30",
    buttonClass:
      "bg-amber-500 hover:bg-amber-600 focus-visible:ring-2 focus-visible:ring-amber-400",
    accent: {
      text: "text-amber-800",
      soft: "bg-amber-50",
      border: "border-amber-200",
      strong: "bg-amber-600",
      ring: "focus-visible:ring-amber-500",
    },
    preview: {
      kind: "campaign",
      title: "Campaign preview",
      description:
        "Your campaign content and delivery settings will appear here.",
      chips: ["Audience segment", "Schedule", "Delivery status"],
    },
    meetingContext:
      "Upgrade Request: Activate WhatsApp Campaigns Add-on (Broadcast Marketing & Drip Automations).",
    features: [
      {
        icon: <Zap className="w-5 h-5 text-amber-500" />,
        title: "Meta Cloud Broadcast Engine",
        desc: "Send verified WhatsApp marketing templates at scale with automated rate-limiting and anti-ban safeguards.",
      },
      {
        icon: <Users className="w-5 h-5 text-amber-500" />,
        title: "Dynamic Lead Segmentation",
        desc: "Filter audiences by service, pipeline stage, or custom tags for hyper-personalized messaging.",
      },
      {
        icon: <Calendar className="w-5 h-5 text-amber-500" />,
        title: "Automated Scheduling & Drip Sequences",
        desc: "Set and forget multi-touch outreach campaigns triggered on specific dates and times.",
      },
      {
        icon: <BarChart3 className="w-5 h-5 text-amber-500" />,
        title: "Full Funnel Delivery Analytics",
        desc: "Track real-time delivery rates, read receipts, and response conversions directly in your CRM.",
      },
    ],
  },
  biAnalyst: {
    title: "AI Business Intelligence Analyst",
    subtitle:
      "Unlock conversational AI intelligence over your CRM pipeline, sales rep deal velocity, and revenue forecasting.",
    badge: "AI Add-on",
    icon: <Bot className="w-8 h-8 text-blue-500" />,
    gradient: "from-blue-500/15 via-blue-500/10 to-transparent",
    glowColor: "bg-blue-500/15",
    iconContainer: "bg-blue-500/10 border-blue-500/30",
    buttonClass:
      "bg-blue-600 hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-400",
    accent: {
      text: "text-blue-800",
      soft: "bg-blue-50",
      border: "border-blue-200",
      strong: "bg-blue-600",
      ring: "focus-visible:ring-blue-500",
    },
    preview: {
      kind: "analyst",
      title: "Ask about your CRM",
      description:
        "Conversational insights grounded in your organization’s CRM data.",
      chips: ["Pipeline", "Win/loss", "Executive summary"],
    },
    meetingContext:
      "Upgrade Request: Activate BI Analyst Add-on (Conversational Sales Analytics & Executive Reports).",
    features: [
      {
        icon: <Sparkles className="w-5 h-5 text-blue-500" />,
        title: "Conversational Intelligence",
        desc: "Ask questions in natural English or Hindi and get instant tabular and visual breakdowns of your leads.",
      },
      {
        icon: <TrendingUp className="w-5 h-5 text-blue-500" />,
        title: "Pipeline Velocity & Win/Loss Diagnostics",
        desc: "Spot bottleneck stages, sales rep conversion drops, and lead aging before revenue is lost.",
      },
      {
        icon: <ShieldCheck className="w-5 h-5 text-blue-500" />,
        title: "Executive Summaries & AI Reports",
        desc: "Generate weekly performance summaries and strategic recommendations for board and management reviews.",
      },
      {
        icon: <Layers className="w-5 h-5 text-blue-500" />,
        title: "Data Isolation & Privacy",
        desc: "Tenant-scoped AI analytics ensure strict organization confidentiality with zero data leakage.",
      },
    ],
  },
  targetIntelligence: {
    title: "AI Target Data Intelligence",
    subtitle:
      "Discover high-intent accounts, ideal customer profiles, and decision-maker contacts with transparent AI match scoring and 1-click CRM lead import.",
    badge: "AI Intelligence Add-on",
    icon: <Target className="w-8 h-8 text-emerald-500" />,
    gradient: "from-emerald-500/15 via-blue-500/10 to-transparent",
    glowColor: "bg-emerald-500/15",
    iconContainer: "bg-emerald-500/10 border-emerald-500/30",
    buttonClass:
      "bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-2 focus-visible:ring-emerald-400",
    accent: {
      text: "text-emerald-800",
      soft: "bg-emerald-50",
      border: "border-emerald-200",
      strong: "bg-emerald-600",
      ring: "focus-visible:ring-emerald-500",
    },
    preview: {
      kind: "target",
      title: "Ideal customer profile",
      description:
        "Describe the accounts you want to find, then review transparent match signals.",
      chips: ["Industry", "Location", "Company size", "Decision maker"],
    },
    meetingContext:
      "Upgrade Request: Activate AI Target Data Intelligence Add-on (ICP Discovery & Lead Intelligence).",
    features: [
      {
        icon: <Sparkles className="w-5 h-5 text-emerald-500" />,
        title: "Natural Language ICP Builder",
        desc: "Type requests in plain English ('manufacturing firms in Hyderabad needing ERP') to auto-generate structured filters.",
      },
      {
        icon: <TrendingUp className="w-5 h-5 text-emerald-500" />,
        title: "Relevance Scoring & Explainability",
        desc: "Review 0â€“100 normalized match ratings with transparent rationale and verified company signals.",
      },
      {
        icon: <ShieldCheck className="w-5 h-5 text-emerald-500" />,
        title: "Compliance & Source Provenance",
        desc: "Strictly search organization-approved directories with verified timestamps and permitted outreach tags.",
      },
      {
        icon: <Zap className="w-5 h-5 text-emerald-500" />,
        title: "1-Click CRM Lead Creation",
        desc: "Batch import qualified prospects into SalesBuster with built-in deduplication (skip, update, or create).",
      },
    ],
  },
  marketingRoi: {
    title: "Marketing ROI & Attribution Dashboard",
    subtitle:
      "Track ad spend, campaign-level revenue attribution, cost per lead, and ROAS across Meta, Google, and WhatsApp.",
    badge: "Analytics Add-on",
    icon: <TrendingUp className="w-8 h-8 text-blue-500" />,
    gradient: "from-blue-500/15 via-blue-500/10 to-transparent",
    glowColor: "bg-blue-500/15",
    iconContainer: "bg-blue-500/10 border-blue-500/30",
    buttonClass:
      "bg-blue-600 hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-400",
    accent: {
      text: "text-blue-800",
      soft: "bg-blue-50",
      border: "border-blue-200",
      strong: "bg-blue-600",
      ring: "focus-visible:ring-blue-500",
    },
    preview: {
      kind: "marketing",
      title: "Channel attribution",
      description:
        "Compare campaign activity with CRM outcomes across connected channels.",
      chips: ["Meta", "Google", "Organic"],
    },
    meetingContext:
      "Upgrade Request: Activate Marketing ROI Dashboard Add-on (Ad Spend & Revenue Attribution).",
    features: [
      {
        icon: <TrendingUp className="w-5 h-5 text-blue-500" />,
        title: "End-to-End ROAS & ROI Tracking",
        desc: "Compare campaign spend directly against converted CRM revenue to identify your highest-return channels.",
      },
      {
        icon: <BarChart3 className="w-5 h-5 text-blue-500" />,
        title: "Multi-Platform Campaign Breakdown",
        desc: "Monitor Meta, Google, and organic lead performance with cost-per-lead and conversion metrics.",
      },
      {
        icon: <Zap className="w-5 h-5 text-blue-500" />,
        title: "Live CRM & Ad Platform Sync",
        desc: "Keep campaign metrics and attributed leads synchronized automatically with one-click CSV exports.",
      },
      {
        icon: <ShieldCheck className="w-5 h-5 text-blue-500" />,
        title: "Role-Scoped Executive Reporting",
        desc: "Share accurate marketing attribution insights securely across your organization.",
      },
    ],
  },
  salesCoach: {
    title: "AI Sales Coach & Conversation Intelligence",
    subtitle:
      "Review calls, WhatsApp chats, and Instagram DMs to spot missed opportunities, suggest what to say next, and track coaching needs across your team.",
    badge: "AI Add-on",
    icon: <Sparkles className="w-8 h-8 text-indigo-500" />,
    gradient: "from-indigo-500/15 via-violet-500/10 to-transparent",
    glowColor: "bg-indigo-500/15",
    iconContainer: "bg-indigo-500/10 border-indigo-500/30",
    buttonClass:
      "bg-indigo-600 hover:bg-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-400",
    accent: {
      text: "text-indigo-800",
      soft: "bg-indigo-50",
      border: "border-indigo-200",
      strong: "bg-indigo-600",
      ring: "focus-visible:ring-indigo-500",
    },
    preview: {
      kind: "coach",
      title: "AI Sales Coaching Hub",
      description:
        "Score conversations against your sales playbook across Calls, WhatsApp, and Instagram.",
      chips: ["Missed opportunities", "What to say next", "Team skill matrix"],
    },
    meetingContext:
      "Upgrade Request: Activate AI Sales Coach Add-on (Calls, WhatsApp & Instagram Coaching).",
    features: [
      {
        icon: <Target className="w-5 h-5 text-indigo-500" />,
        title: "Playbook & Rubric Scoring",
        desc: "Automatically check Opening, Discovery, Budget, Authority, Timeline, Objection Handling, and Next Steps with evidence quotes.",
      },
      {
        icon: <MessageCircle className="w-5 h-5 text-indigo-500" />,
        title: "What to Say Next Drafts",
        desc: "Generate copy-ready follow-up messages matched to your customer's language (English, Hindi, Telugu, or mixed).",
      },
      {
        icon: <Users className="w-5 h-5 text-indigo-500" />,
        title: "Team Rep × Skill Matrix",
        desc: "Spot recurring skill gaps across your sales team and filter coaching queues directly by rep and criterion.",
      },
      {
        icon: <ShieldCheck className="w-5 h-5 text-indigo-500" />,
        title: "Works With or Without Call Seats",
        desc: "Coach WhatsApp and Instagram DMs immediately even without Call Recording Analysis seats.",
      },
    ],
  },
};

export default function AddonUpgradePrompt({ addon = "whatsappCampaigns" }) {
  const location = useLocation();
  const navigate = useNavigate();

  const config = ADDON_CONFIGS[addon] || ADDON_CONFIGS.whatsappCampaigns;
  const addonSelection = ADDON_KEY_TO_ID[addon] || "whatsapp_campaigns";

  return (
    <main className="mx-auto w-full  px-4 py-6 sm:px-6 sm:py-10">
      <div
        className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border ${config.accent.border} ${config.accent.soft} px-4 py-3`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-lg border ${config.iconContainer}`}
            aria-hidden="true"
          >
            {React.cloneElement(config.icon, { className: "h-5 w-5" })}
          </div>
          <span className={`text-sm font-bold ${config.accent.text}`}>
            {config.title}
          </span>
        </div>
        <span className="text-xs font-medium text-brand-primary/60">
          SalesBuster CRM <span aria-hidden="true">/</span> Add-on upgrade
        </span>
      </div>

      <section className="overflow-hidden rounded-2xl border border-brand-secondary bg-brand-light shadow-sm">
        <header className="border-b border-brand-secondary/80 bg-gradient-to-br from-brand-light via-brand-light to-brand-secondary/20 p-5 sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div
              className={`inline-flex items-center gap-2 rounded-full border ${config.accent.border} ${config.accent.soft} px-3 py-1.5 text-xs font-semibold ${config.accent.text}`}
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{config.badge}</span>
              <span
                className="h-1 w-1 rounded-full bg-current opacity-50"
                aria-hidden="true"
              />
              <span>Upgrade to use</span>
            </div>
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-brand-primary/70 transition hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pilot-blue"
            >
              <ArrowRight className="h-4 w-4 rotate-180" aria-hidden="true" />{" "}
              Back to Dashboard
            </button>
          </div>

          <div className="flex items-start gap-4 sm:gap-5">
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${config.iconContainer} sm:h-16 sm:w-16`}
              aria-hidden="true"
            >
              {config.icon}
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-extrabold tracking-tight text-brand-primary sm:text-3xl">
                {config.title}
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-brand-primary/70 sm:text-base">
                {config.subtitle}
              </p>
            </div>
          </div>
        </header>

        <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[minmax(230px,0.8fr)_minmax(0,1.5fr)]">
          <section
            aria-labelledby="addon-preview-title"
            className={`rounded-xl border ${config.accent.border} ${config.accent.soft} p-4 sm:p-5`}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p
                  className={`text-xs font-bold uppercase tracking-wider ${config.accent.text}`}
                >
                  A quick look
                </p>
                <h2
                  id="addon-preview-title"
                  className="mt-1 text-base font-bold text-brand-primary"
                >
                  {config.preview.title}
                </h2>
              </div>
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-lg bg-brand-light ${config.accent.text}`}
                aria-hidden="true"
              >
                {config.preview.kind === "campaign" ? (
                  <MessageCircle className="h-5 w-5" />
                ) : config.preview.kind === "analyst" ? (
                  <Sparkles className="h-5 w-5" />
                ) : config.preview.kind === "target" ? (
                  <Filter className="h-5 w-5" />
                ) : (
                  <BarChart3 className="h-5 w-5" />
                )}
              </div>
            </div>
            <p className="text-sm leading-5 text-brand-primary/70">
              {config.preview.description}
            </p>
            <div className="mt-5 rounded-lg border border-brand-secondary bg-brand-light p-3">
              {config.preview.kind === "campaign" && (
                <div className="mb-3 flex items-center gap-2 border-b border-brand-secondary pb-2">
                  <MessageCircle
                    className={`h-4 w-4 ${config.accent.text}`}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold text-brand-primary">
                    WhatsApp campaign
                  </span>
                </div>
              )}
              {config.preview.kind === "analyst" && (
                <div className="mb-3 flex items-start gap-2 rounded-md bg-brand-secondary/30 p-2">
                  <Sparkles
                    className={`mt-0.5 h-4 w-4 shrink-0 ${config.accent.text}`}
                    aria-hidden="true"
                  />
                  <span className="text-xs text-brand-primary">
                    Ask a question about your CRM
                  </span>
                </div>
              )}
              {config.preview.kind === "target" && (
                <div className="mb-3 flex items-center gap-2 border-b border-brand-secondary pb-2">
                  <Target
                    className={`h-4 w-4 ${config.accent.text}`}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold text-brand-primary">
                    Target profile
                  </span>
                </div>
              )}
              {config.preview.kind === "marketing" && (
                <div className="mb-3 flex h-16 items-end gap-2 border-b border-brand-secondary px-2">
                  <span
                    className={`h-6 flex-1 rounded-t ${config.accent.strong} opacity-40`}
                  />
                  <span
                    className={`h-10 flex-1 rounded-t ${config.accent.strong} opacity-60`}
                  />
                  <span
                    className={`h-8 flex-1 rounded-t ${config.accent.strong} opacity-80`}
                  />
                  <span
                    className={`h-12 flex-1 rounded-t ${config.accent.strong}`}
                  />
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {config.preview.chips.map((chip) => (
                  <span
                    key={chip}
                    className={`rounded-full border ${config.accent.border} px-2.5 py-1 text-[11px] font-medium ${config.accent.text}`}
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </div>
          </section>

          <section aria-labelledby="addon-features-title">
            <div className="mb-4">
              <h2
                id="addon-features-title"
                className="text-lg font-bold text-brand-primary"
              >
                Everything included
              </h2>
              <p className="mt-1 text-sm text-brand-primary/65">
                Explore the tools available with this add-on.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {config.features.map((feature) => (
                <article
                  key={feature.title}
                  className="flex items-start gap-3 rounded-xl border border-brand-secondary bg-brand-light p-4 transition-shadow hover:shadow-sm"
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${config.accent.soft}`}
                    aria-hidden="true"
                  >
                    {feature.icon}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold leading-5 text-brand-primary">
                      {feature.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-5 text-brand-primary/65">
                      {feature.desc}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>

        <footer className="border-t border-brand-secondary bg-brand-secondary/10 p-5 sm:p-8">
          <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="flex items-start gap-3 rounded-xl border border-brand-secondary bg-brand-light p-4">
              <ShieldCheck
                className={`mt-0.5 h-5 w-5 shrink-0 ${config.accent.text}`}
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-brand-primary">
                  Administrator approval required
                </p>
                <p className="mt-1 text-xs leading-5 text-brand-primary/65">
                  Activation follows organization administrator approval of your
                  request.
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/billing")}
                  className={`mt-2 inline-flex min-h-8 items-center gap-1 text-xs font-bold ${config.accent.text} hover:underline focus-visible:outline-none focus-visible:ring-2 ${config.accent.ring}`}
                >
                  View Plans &amp; Billing{" "}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row lg:justify-end">
              <button
                type="button"
                onClick={() => navigate("/billing")}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-brand-secondary bg-brand-light px-4 py-2.5 text-sm font-semibold text-brand-primary transition hover:bg-brand-secondary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pilot-blue"
              >
                <CreditCard className="h-4 w-4" aria-hidden="true" /> Manage
                Billing &amp; Invoices
              </button>
              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/billing/addons?addon=${encodeURIComponent(addonSelection)}`,
                    { state: buildCheckoutNavigationState(location) },
                  )
                }
                className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${config.buttonClass}`}
              >
                Checkout &amp; Activate Add-on{" "}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </footer>
      </section>
    </main>
  );
}
