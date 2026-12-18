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

export default function BillingCheckout({
  defaultTab = "plans",
  lockedTab = null,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { fetchOrganization } = useAuth();
  const backPath = resolveCheckoutBackPath(location.state);
  const backLabel = backPath.startsWith("/performance")
    ? "Back to Team Performance"
    : location.state?.checkoutSource === "addons"
      ? "Back to Add-ons"
      : backPath.startsWith("/billing/addons")
        ? "Back to Add-ons"
        : backPath === "/billing"
          ? "Back to Billing & Plans"
          : "Back";

  const tabParam = searchParams.get("tab");
  const addonParam = searchParams.get("addon");
  const planParam = searchParams.get("plan");

  const resolvedTab = lockedTab || tabParam || defaultTab;
  const resolvedSelection = addonParam || planParam || null;
  const hasExplicitIntent = Boolean(
    lockedTab || tabParam || addonParam || planParam || defaultTab !== "plans",
  );

  const headerMeta = {
    plans: {
      icon: Zap,
      title: "Choose or Extend Plan",
      subtitle:
        "Follow the steps below to select your plan, optional add-ons, and seats.",
    },
    addons: {
      icon: Sparkles,
      title: addonParam ? "Buy Add-on" : "Features & Modular Add-ons",
      subtitle: addonParam
        ? "Complete the purchase for the selected add-on."
        : "Unlock supported features for your organization.",
    },
    extra_reps: {
      icon: Users,
      title: "Add Sales Rep Seats",
      subtitle:
        "Increase your sales team capacity by adding more sales rep seats.",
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
    <div className="min-h-screen w-full max-w-none bg-[#F3F7FC] p-3 sm:p-5 xl:px-8 xl:py-6 space-y-5 animate-fadeIn">
      {/* Unified Single Top Header */}
      <div className="mx-auto  space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBackToBilling}
            aria-label={backLabel}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#0F9D78] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{backLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/organization")}
            className="px-3.5 py-1.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#172033] transition-colors shadow-2xs cursor-pointer"
          >
            View Subscription &amp; Seats
          </button>
        </div>

        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#ECFDF5] border border-[#D1FAE5] text-[#0F9D78] flex items-center justify-center shrink-0">
            <HeaderIcon className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#172033] tracking-tight">
              {headerMeta.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              {headerMeta.subtitle}
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto ">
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
    </div>
  );
}
