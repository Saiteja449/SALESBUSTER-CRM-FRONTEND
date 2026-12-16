/**
 * Returns true only when the organization is on an active, non-expired
 * paid quarterly or yearly subscription (never on a free trial).
 */
export const canPurchaseExtraSeats = (organization) => {
  if (!organization || organization.isTrial) return false;
  if (organization.status !== "active" || organization.isExpired) return false;

  const rawPlan = String(
    organization.subscriptionPlan || organization.plan || ""
  ).toLowerCase();
  const isPaidTerm = ["yearly", "annual", "annually", "quarterly"].some((term) =>
    rawPlan.includes(term)
  );
  if (!isPaidTerm) return false;

  if (!organization.subscriptionEndDate) return false;
  const endDate = new Date(organization.subscriptionEndDate);
  return !Number.isNaN(endDate.getTime()) && endDate > new Date();
};

/**
 * Resolves checkout visibility & gating flags for SubscriptionCheckoutFlow
 * so direct routes (lockedTab) and tabbed checkout behave consistently.
 */
export const getCheckoutFlowState = ({
  organization,
  activeTab = "plans",
  lockedTab = null,
  hasActivePlan: hasActivePlanOverride,
  hasSelectedPlan = true,
  missingOrInvalidAddon = false,
  requestedAddonAlreadyActive = false,
}) => {
  const hasActivePlan =
    typeof hasActivePlanOverride === "boolean"
      ? hasActivePlanOverride
      : canPurchaseExtraSeats(organization);

  const isTrial = Boolean(organization?.isTrial);

  if (activeTab === "addons") {
    const purchaseAvailable =
      hasActivePlan && !missingOrInvalidAddon && !requestedAddonAlreadyActive;
    return {
      mode: "addons",
      hasActivePlan,
      requiresPaidPlan: !hasActivePlan && !missingOrInvalidAddon,
      canConfigurePlanExtras: false,
      purchaseAvailable,
      showOrderSummary: purchaseAvailable,
      showPaymentControls: purchaseAvailable,
    };
  }

  if (activeTab === "extra_reps") {
    const purchaseAvailable = hasActivePlan;
    return {
      mode: "extra_reps",
      hasActivePlan,
      requiresPaidPlan: !hasActivePlan,
      canConfigurePlanExtras: false,
      purchaseAvailable,
      showOrderSummary: purchaseAvailable,
      showPaymentControls: purchaseAvailable,
    };
  }

  // activeTab === "plans"
  // A locked plan route still needs to let customers configure the seats and
  // add-ons that will be bundled into that plan's renewal.
  const canConfigurePlanExtras = activeTab === "plans";
  const purchaseAvailable = Boolean(hasSelectedPlan);
  return {
    mode: "plans",
    hasActivePlan,
    requiresPaidPlan: false,
    canConfigurePlanExtras,
    purchaseAvailable,
    showOrderSummary: purchaseAvailable,
    showPaymentControls: purchaseAvailable,
  };
};

/**
 * Calculates combined plan + extra seats + bundled add-ons totals
 * matching backend resolveAuthoritativePrice.
 */
export const calculatePlanBundleTotals = ({
  planPrice = 0,
  durationMonths = 3,
  additionalReps = 0,
  extraRepMonthlyPrice = 1199,
  selectedAddons = [],
  gstRatePercent = 18,
}) => {
  const months = Number(durationMonths) > 0 ? Number(durationMonths) : 3;
  const reps = Math.max(0, Number(additionalReps) || 0);
  const extraRepTermUnit = Number(extraRepMonthlyPrice) * months;
  const extraRepsCost = reps * extraRepTermUnit;

  const addonItems = (Array.isArray(selectedAddons) ? selectedAddons : []).map(
    (addon) => {
      const quantity =
        addon.id === "call_recording_analysis"
          ? Math.max(0, Number(addon.quantity) || 0)
          : 1;
      const termPrice =
        Math.round(Number(addon.price || 0) * months * quantity * 100) / 100;
      return {
        id: addon.id,
        title: addon.title,
        quantity,
        termPrice,
      };
    }
  );
  const addonsCost = addonItems.reduce((sum, item) => sum + item.termPrice, 0);

  const baseAmount =
    Math.round((Number(planPrice || 0) + extraRepsCost + addonsCost) * 100) /
    100;
  const gstFraction = (Number(gstRatePercent) || 0) / 100;
  const gstAmount = Math.round(baseAmount * gstFraction * 100) / 100;
  const totalPayable = Math.round((baseAmount + gstAmount) * 100) / 100;

  return {
    totalSeats: 5 + reps,
    extraRepTermUnit,
    extraRepsCost,
    addonItems,
    addonsCost,
    baseAmount,
    gstAmount,
    totalPayable,
  };
};

const formatPlanDisplayName = (rawPlan) => {
  const value = String(rawPlan || "").trim().toLowerCase();
  if (!value) return "Paid Plan";
  if (value.includes("year") || value.includes("annual")) return "Yearly Plan";
  if (value.includes("quarter")) return "Quarterly Plan";
  if (value.includes("month")) return "Monthly Plan";
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
};

const parseValidDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

/**
 * Derives a single mutually-exclusive subscription status summary for Dashboard.
 * Handles trial, active paid, expired/inactive, and missing-date cases safely.
 */
export const getDashboardSubscriptionSummary = (
  organization,
  now = new Date()
) => {
  if (!organization) return null;

  const isTrial = Boolean(organization.isTrial);
  const statusRaw = String(organization.status || "active").toLowerCase();
  const targetDate = isTrial
    ? parseValidDate(organization.trialEndsAt || organization.subscriptionEndDate)
    : parseValidDate(organization.subscriptionEndDate);

  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  const isDatePast = Boolean(targetDate && targetDate.getTime() <= nowMs);
  const isInactiveStatus = statusRaw !== "active";
  const isExpired = Boolean(organization.isExpired) || isDatePast || isInactiveStatus;

  const daysRemaining =
    targetDate && targetDate.getTime() > nowMs
      ? Math.max(1, Math.ceil((targetDate.getTime() - nowMs) / 86400000))
      : targetDate
      ? 0
      : null;

  if (isExpired) {
    const statusLabel = isTrial
      ? "Trial Expired"
      : statusRaw === "suspended"
      ? "Suspended"
      : isInactiveStatus
      ? "Inactive"
      : "Expired";

    return {
      kind: "expired",
      statusLabel,
      title: isTrial
        ? "Your Free Trial Has Expired"
        : statusRaw === "suspended"
        ? "Workspace Subscription Suspended"
        : isInactiveStatus
        ? "Subscription Inactive"
        : "Your Subscription Has Expired",
      planName: isTrial
        ? "Free Trial"
        : formatPlanDisplayName(organization.subscriptionPlan || organization.plan),
      endDate: targetDate ? targetDate.toISOString() : null,
      daysRemaining: targetDate ? 0 : null,
      actionLabel: isTrial ? "Upgrade Plan" : "Renew Plan",
      actionPath: "/billing/extend",
    };
  }

  if (isTrial) {
    return {
      kind: "trial",
      statusLabel: "Free Trial",
      title: "You’re on a Free Trial",
      planName: "Free Trial",
      endDate: targetDate ? targetDate.toISOString() : null,
      daysRemaining,
      actionLabel: "Upgrade Plan",
      actionPath: "/billing/extend",
    };
  }

  return {
    kind: "active",
    statusLabel: "Active",
    title: formatPlanDisplayName(organization.subscriptionPlan || organization.plan),
    planName: formatPlanDisplayName(organization.subscriptionPlan || organization.plan),
    endDate: targetDate ? targetDate.toISOString() : null,
    daysRemaining,
    actionLabel: "Manage Plan",
    actionPath: "/billing/extend",
  };
};

/**
 * Selects the popup variant for AccountSuspended when an organization is blocked.
 * Expired free-trial accounts get a concise "Free Trial Ended" prompt with "Choose a Plan",
 * while expired paid accounts keep the existing Renew Subscription experience.
 */
export const getExpiredPopupConfig = (organization, isSubscriptionExpired = false) => {
  const status = String(organization?.status || "active").toLowerCase();
  const isSuspended = status === "suspended";
  const isInactive = status === "inactive";
  const isTrial = Boolean(organization?.isTrial);
  const isExpired = Boolean(isSubscriptionExpired || organization?.isExpired);

  if (isExpired && !isSuspended && isTrial) {
    return {
      variant: "trial_ended",
      badge: "Free Trial Ended",
      title: "Free Trial Ended",
      ctaLabel: "Choose a Plan",
      checkoutTitle: "Choose a Plan",
    };
  }

  if (isExpired && !isSuspended) {
    return {
      variant: "paid_renewal",
      badge: "Subscription Renewal Needed",
      title: "Subscription Plan Awaiting Renewal",
      ctaLabel: "Choose quarterly or yearly plan",
      checkoutTitle: "Renew Subscription",
    };
  }

  if (isInactive && !isSuspended) {
    return {
      variant: "inactive",
      badge: "Workspace Setup Pending",
      title: "Workspace Activation Pending",
      ctaLabel: null,
      checkoutTitle: "Renew Subscription",
    };
  }

  return {
    variant: "suspended",
    badge: "Workspace Access Paused",
    title: "Your Workspace is Temporarily on Pause",
    ctaLabel: null,
    checkoutTitle: "Renew Subscription",
  };
};

const CHECKOUT_ROUTE_PREFIXES = [
  "/billing/checkout",
  "/billing/extend",
  "/billing/addons",
  "/billing/seats",
];

const isSafeInternalPath = (path) =>
  typeof path === "string" && path.startsWith("/") && !path.startsWith("//");

const isCheckoutRoute = (path) => {
  if (typeof path !== "string") return false;
  const pathname = path.split(/[?#]/)[0];
  return CHECKOUT_ROUTE_PREFIXES.some((prefix) => pathname === prefix);
};

/**
 * Formats a React Router location (or path string) into a relative URL path
 * suitable for storing in navigation state.
 */
export const buildCheckoutSourcePath = (location) => {
  if (typeof location === "string") {
    return isSafeInternalPath(location) ? location : null;
  }
  if (!location || !isSafeInternalPath(location.pathname)) {
    return null;
  }
  return `${location.pathname}${location.search || ""}${location.hash || ""}`;
};

/**
 * Builds React Router navigation state carrying the source path when navigating
 * to a billing checkout route.
 */
export const buildCheckoutNavigationState = (location) => {
  const from = buildCheckoutSourcePath(location);
  return from ? { from } : undefined;
};

/**
 * Resolves the back destination for BillingCheckout from React Router location state,
 * falling back to /billing for direct URL visits or invalid/checkout-loop paths.
 */
export const resolveCheckoutBackPath = (locationState, fallback = "/billing") => {
  const candidate = buildCheckoutSourcePath(locationState?.from);
  if (!candidate || isCheckoutRoute(candidate)) {
    return fallback;
  }
  return candidate;
};
