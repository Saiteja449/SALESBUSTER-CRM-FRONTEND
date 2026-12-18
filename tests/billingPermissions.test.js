import test from "node:test";
import assert from "node:assert/strict";
import {
  canPurchaseExtraSeats,
  getCheckoutFlowState,
  calculatePlanBundleTotals,
  getDashboardSubscriptionSummary,
  getExpiredPopupConfig,
  buildCheckoutSourcePath,
  buildCheckoutNavigationState,
  resolveCheckoutBackPath,
} from "../src/features/billing/billingPermissions.js";

const futureDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

test("canPurchaseExtraSeats returns false for free-trial accounts", () => {
  assert.equal(
    canPurchaseExtraSeats({
      isTrial: true,
      status: "active",
      subscriptionPlan: "quarterly",
      subscriptionEndDate: futureDate,
    }),
    false
  );
  assert.equal(
    canPurchaseExtraSeats({
      isTrial: true,
      status: "active",
      trialEndsAt: futureDate,
    }),
    false
  );
});

test("canPurchaseExtraSeats returns true for eligible active paid plans", () => {
  for (const plan of ["quarterly", "yearly", "annual", "annually", "quarterly_plan", "yearly_plan"]) {
    assert.equal(
      canPurchaseExtraSeats({
        isTrial: false,
        status: "active",
        isExpired: false,
        subscriptionPlan: plan,
        subscriptionEndDate: futureDate,
      }),
      true,
      `Expected ${plan} to be eligible`
    );
  }
});

test("canPurchaseExtraSeats returns false for expired, inactive, or non-eligible plans", () => {
  assert.equal(canPurchaseExtraSeats(null), false);
  assert.equal(
    canPurchaseExtraSeats({
      isTrial: false,
      status: "active",
      isExpired: true,
      subscriptionPlan: "yearly",
      subscriptionEndDate: futureDate,
    }),
    false
  );
  assert.equal(
    canPurchaseExtraSeats({
      isTrial: false,
      status: "suspended",
      subscriptionPlan: "quarterly",
      subscriptionEndDate: futureDate,
    }),
    false
  );
  assert.equal(
    canPurchaseExtraSeats({
      isTrial: false,
      status: "active",
      subscriptionPlan: "quarterly",
      subscriptionEndDate: pastDate,
    }),
    false
  );
  assert.equal(
    canPurchaseExtraSeats({
      isTrial: false,
      status: "active",
      subscriptionPlan: "monthly",
      subscriptionEndDate: futureDate,
    }),
    false
  );
});

test("trial user opening Add-ons or Extra Seats hides summary and payment controls", () => {
  const trialOrg = {
    isTrial: true,
    status: "active",
    trialEndsAt: futureDate,
  };

  for (const tab of ["addons", "extra_reps"]) {
    for (const lockedTab of [null, tab]) {
      const state = getCheckoutFlowState({
        organization: trialOrg,
        activeTab: tab,
        lockedTab,
      });
      assert.equal(state.mode, tab);
      assert.equal(state.requiresPaidPlan, true);
      assert.equal(state.purchaseAvailable, false);
      assert.equal(state.showOrderSummary, false);
      assert.equal(state.showPaymentControls, false);
    }
  }
});

test("trial user selecting a plan can configure add-ons and extra seats with combined summary", () => {
  const trialOrg = {
    isTrial: true,
    status: "active",
    trialEndsAt: futureDate,
  };

  for (const lockedTab of [null, "plans"]) {
    const state = getCheckoutFlowState({
      organization: trialOrg,
      activeTab: "plans",
      lockedTab,
      hasSelectedPlan: true,
    });
    assert.equal(state.mode, "plans");
    assert.equal(state.canConfigurePlanExtras, true);
    assert.equal(state.purchaseAvailable, true);
    assert.equal(state.showOrderSummary, true);
    assert.equal(state.showPaymentControls, true);
  }

  const bundle = calculatePlanBundleTotals({
    planPrice: 17985,
    durationMonths: 3,
    additionalReps: 1,
    extraRepMonthlyPrice: 1299,
    selectedAddons: [
      { id: "whatsapp_campaigns", title: "WhatsApp Campaigns", price: 999 },
      { id: "target_intelligence", title: "AI Target Intelligence", price: 499 },
    ],
    gstRatePercent: 18,
  });

  assert.equal(bundle.extraRepsCost, 3897);
  assert.equal(bundle.addonsCost, 4494);
  assert.equal(bundle.baseAmount, 26376);
  assert.equal(bundle.gstAmount, 4747.68);
  assert.equal(bundle.totalPayable, 31123.68);
});

test("paid user opening Add-ons or Extra Seats sees only that purchase flow and summary", () => {
  const paidOrg = {
    isTrial: false,
    status: "active",
    isExpired: false,
    subscriptionPlan: "quarterly_plan",
    subscriptionEndDate: futureDate,
  };

  const addonState = getCheckoutFlowState({
    organization: paidOrg,
    activeTab: "addons",
    lockedTab: "addons",
  });
  assert.equal(addonState.mode, "addons");
  assert.equal(addonState.requiresPaidPlan, false);
  assert.equal(addonState.canConfigurePlanExtras, false);
  assert.equal(addonState.purchaseAvailable, true);
  assert.equal(addonState.showOrderSummary, true);
  assert.equal(addonState.showPaymentControls, true);

  const seatsState = getCheckoutFlowState({
    organization: paidOrg,
    activeTab: "extra_reps",
    lockedTab: "extra_reps",
  });
  assert.equal(seatsState.mode, "extra_reps");
  assert.equal(seatsState.requiresPaidPlan, false);
  assert.equal(seatsState.canConfigurePlanExtras, false);
  assert.equal(seatsState.purchaseAvailable, true);
  assert.equal(seatsState.showOrderSummary, true);
  assert.equal(seatsState.showPaymentControls, true);
});

test("getDashboardSubscriptionSummary handles free-trial accounts with and without dates", () => {
  const now = new Date("2026-11-28T00:00:00Z");
  const trialWithDate = getDashboardSubscriptionSummary(
    {
      isTrial: true,
      status: "active",
      subscriptionPlan: "quarterly",
      trialEndsAt: "2026-12-01T00:00:00Z",
    },
    now
  );
  assert.equal(trialWithDate.kind, "trial");
  assert.equal(trialWithDate.title, "You’re on a Free Trial");
  assert.equal(trialWithDate.daysRemaining, 3);
  assert.equal(trialWithDate.actionLabel, "Upgrade Plan");
  assert.equal(trialWithDate.actionPath, "/billing/extend");

  const trialMissingDate = getDashboardSubscriptionSummary(
    {
      isTrial: true,
      status: "active",
    },
    now
  );
  assert.equal(trialMissingDate.kind, "trial");
  assert.equal(trialMissingDate.title, "You’re on a Free Trial");
  assert.equal(trialMissingDate.endDate, null);
  assert.equal(trialMissingDate.daysRemaining, null);
});

test("getDashboardSubscriptionSummary handles active paid plans and missing end dates", () => {
  const now = new Date("2026-11-28T00:00:00Z");
  const activePaid = getDashboardSubscriptionSummary(
    {
      isTrial: false,
      status: "active",
      subscriptionPlan: "quarterly_plan",
      subscriptionEndDate: "2026-12-28T00:00:00Z",
    },
    now
  );
  assert.equal(activePaid.kind, "active");
  assert.equal(activePaid.planName, "Quarterly Plan");
  assert.equal(activePaid.statusLabel, "Active");
  assert.equal(activePaid.daysRemaining, 30);
  assert.ok(activePaid.endDate);

  const activeMissingDate = getDashboardSubscriptionSummary(
    {
      isTrial: false,
      status: "active",
      subscriptionPlan: "yearly_plan",
      subscriptionEndDate: null,
    },
    now
  );
  assert.equal(activeMissingDate.kind, "active");
  assert.equal(activeMissingDate.planName, "Yearly Plan");
  assert.equal(activeMissingDate.endDate, null);
  assert.equal(activeMissingDate.daysRemaining, null);
});

test("getDashboardSubscriptionSummary handles expired and inactive accounts", () => {
  const now = new Date("2026-11-28T00:00:00Z");

  const expiredTrial = getDashboardSubscriptionSummary(
    {
      isTrial: true,
      status: "active",
      trialEndsAt: "2026-11-25T00:00:00Z",
    },
    now
  );
  assert.equal(expiredTrial.kind, "expired");
  assert.equal(expiredTrial.statusLabel, "Trial Expired");
  assert.equal(expiredTrial.actionLabel, "Upgrade Plan");

  const expiredPaid = getDashboardSubscriptionSummary(
    {
      isTrial: false,
      status: "active",
      isExpired: true,
      subscriptionPlan: "yearly",
      subscriptionEndDate: "2026-11-20T00:00:00Z",
    },
    now
  );
  assert.equal(expiredPaid.kind, "expired");
  assert.equal(expiredPaid.statusLabel, "Expired");
  assert.equal(expiredPaid.actionLabel, "Renew Plan");

  const inactiveOrg = getDashboardSubscriptionSummary(
    {
      isTrial: false,
      status: "suspended",
      subscriptionPlan: "quarterly",
    },
    now
  );
  assert.equal(inactiveOrg.kind, "expired");
  assert.equal(inactiveOrg.statusLabel, "Suspended");
  assert.equal(inactiveOrg.actionLabel, "Renew Plan");

  assert.equal(getDashboardSubscriptionSummary(null, now), null);
});

test("getExpiredPopupConfig shows Free Trial Ended for expired trials and Renew Subscription for expired paid accounts", () => {
  const trialPopup = getExpiredPopupConfig(
    { isTrial: true, status: "active", isExpired: true, subscriptionPlan: "quarterly" },
    true
  );
  assert.equal(trialPopup.variant, "trial_ended");
  assert.equal(trialPopup.badge, "Free Trial Ended");
  assert.equal(trialPopup.ctaLabel, "Choose a Plan");
  assert.equal(trialPopup.checkoutTitle, "Choose a Plan");

  const paidPopup = getExpiredPopupConfig(
    { isTrial: false, status: "active", isExpired: true, subscriptionPlan: "yearly" },
    true
  );
  assert.equal(paidPopup.variant, "paid_renewal");
  assert.equal(paidPopup.badge, "Subscription Renewal Needed");
  assert.equal(paidPopup.checkoutTitle, "Renew Subscription");
  assert.notEqual(paidPopup.badge, "Free Trial Ended");
});

test("buildCheckoutNavigationState captures source path including query params", () => {
  assert.deepEqual(
    buildCheckoutNavigationState({ pathname: "/whatsapp-campaigns", search: "", hash: "" }),
    { from: "/whatsapp-campaigns" }
  );
  assert.deepEqual(
    buildCheckoutNavigationState({ pathname: "/organization", search: "?tab=billing", hash: "#addons" }),
    { from: "/organization?tab=billing#addons" }
  );
  assert.deepEqual(buildCheckoutNavigationState({ pathname: "/team" }), { from: "/team" });
  assert.equal(buildCheckoutSourcePath(null), null);
  assert.equal(buildCheckoutNavigationState(null), undefined);
});

test("resolveCheckoutBackPath returns saved source path and falls back to /billing for direct links", () => {
  assert.equal(resolveCheckoutBackPath({ from: "/whatsapp-campaigns" }), "/whatsapp-campaigns");
  assert.equal(resolveCheckoutBackPath({ from: "/organization" }), "/organization");
  assert.equal(resolveCheckoutBackPath({ from: "/team?filter=active" }), "/team?filter=active");
  assert.equal(
    resolveCheckoutBackPath({ from: { pathname: "/bi-analyst", search: "?view=overview" } }),
    "/bi-analyst?view=overview"
  );

  // Direct URL visits (no navigation state) fall back to /billing
  assert.equal(resolveCheckoutBackPath(null), "/billing");
  assert.equal(resolveCheckoutBackPath(undefined), "/billing");
  assert.equal(resolveCheckoutBackPath({}), "/billing");

  // Unsafe or checkout-loop paths fall back to /billing
  assert.equal(resolveCheckoutBackPath({ from: "https://evil.com" }), "/billing");
  assert.equal(resolveCheckoutBackPath({ from: "//evil.com" }), "/billing");
  assert.equal(resolveCheckoutBackPath({ from: "/billing/addons?addon=bi_analyst" }), "/billing");
  assert.equal(resolveCheckoutBackPath({ from: "/billing/seats" }), "/billing");
});

test("calculatePlanBundleTotals scales call_recording_analysis by selected rep quantity", () => {
  const totals = calculatePlanBundleTotals({
    planPrice: 4999,
    durationMonths: 3,
    selectedAddons: [
      { id: "whatsapp_campaigns", title: "WhatsApp Campaigns", price: 499 },
      { id: "call_recording_analysis", title: "AI Call Recording", price: 299, quantity: 6 },
    ],
    gstRatePercent: 18,
  });

  assert.equal(totals.addonItems[0].termPrice, 1497);
  assert.equal(totals.addonItems[1].termPrice, 299 * 3 * 6);
  assert.equal(totals.addonsCost, 1497 + 5382);
  assert.equal(totals.baseAmount, 4999 + 1497 + 5382);
});
