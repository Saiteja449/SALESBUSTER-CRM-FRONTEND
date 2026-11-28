import React from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, CreditCard, Sparkles, Users, Zap } from "lucide-react";
import SubscriptionCheckoutFlow from "../components/payment/SubscriptionCheckoutFlow.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { resolveCheckoutBackPath } from "../utils/billingPermissions.js";
import {
  clearActiveCheckoutOrder,
  clearCheckoutDrafts,
} from "../services/cashfreeCheckout.js";

export default function BillingCheckout({ defaultTab = "plans", lockedTab = null }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { fetchOrganization } = useAuth();
  const backPath = resolveCheckoutBackPath(location.state);
  const backLabel = backPath === "/billing" ? "Back to Billing & Plans" : "Back";

  const tabParam = searchParams.get("tab");
  const addonParam = searchParams.get("addon");
  const planParam = searchParams.get("plan");

  const resolvedTab = lockedTab || tabParam || defaultTab;
  const resolvedSelection = addonParam || planParam || null;
  const hasExplicitIntent = Boolean(lockedTab || tabParam || addonParam || planParam || defaultTab !== "plans");

  const headerMeta = {
    plans: {
      icon: Zap,
      title: "Choose or Renew a Plan",
      subtitle:
        "Select a quarterly or yearly plan and optionally add extra sales rep seats.",
    },
    addons: {
      icon: Sparkles,
      title: "Features & Modular Add-ons",
      subtitle:
        "Unlock WhatsApp Campaigns, AI BI Analyst, Target Intelligence, or Instagram Automation.",
    },
    extra_reps: {
      icon: Users,
      title: "Add Sales Representative Seats",
      subtitle:
        "Expand your team capacity with additional seats aligned to your current billing cycle.",
    },
  }[resolvedTab] || {
    icon: CreditCard,
    title: "Subscription & Add-ons Checkout",
    subtitle: "Review your plan, add-ons, taxes, and billing details.",
  };

  const HeaderIcon = headerMeta.icon;

  const handleBackToBilling = () => {
    clearCheckoutDrafts();
    clearActiveCheckoutOrder();
    navigate(backPath);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Page Header */}
      <div className="bg-bg-card border border-border-main rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handleBackToBilling}
            aria-label={backLabel}
            className="p-2.5 rounded-2xl bg-bg-secondary border border-border-main text-text-secondary hover:text-text-primary hover:border-pilot-blue/40 transition-colors shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="w-12 h-12 rounded-2xl bg-pilot-blue/10 text-pilot-blue flex items-center justify-center shrink-0">
            <HeaderIcon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-text-primary">
              {headerMeta.title}
            </h1>
            <p className="text-xs text-text-secondary mt-0.5">
              {headerMeta.subtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate("/organization")}
          className="px-4 py-2 rounded-xl border border-border-main bg-bg-secondary/50 hover:bg-bg-secondary text-xs font-bold text-text-primary transition-colors self-start sm:self-center cursor-pointer"
        >
          View Subscription &amp; Seats
        </button>
      </div>

      <SubscriptionCheckoutFlow
        initialTab={resolvedTab}
        lockedTab={lockedTab}
        initialSelection={resolvedSelection}
        hasExplicitIntent={hasExplicitIntent}
        onSuccess={() => {
          if (typeof fetchOrganization === "function") {
            fetchOrganization().catch(() => {});
          }
        }}
        onCancel={handleBackToBilling}
        cancelLabel={backLabel}
      />
    </div>
  );
}
