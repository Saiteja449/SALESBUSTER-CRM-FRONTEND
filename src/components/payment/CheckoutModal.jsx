import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  X,
  Check,
  Shield,
  CreditCard,
  Zap,
  Sparkles,
  Lock,
  ArrowRight,
  AlertCircle,
  Send,
  Brain,
  Bot,
  ChevronRight,
  Users,
  Plus,
  Minus,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import {
  CASHFREE_PLANS,
  CASHFREE_ADDONS,
  initiateCashfreeCheckout,
} from "../../services/cashfreeCheckout.js";
import { API_ENDPOINTS } from "../../utils/constants.js";
import { useAuth } from "../../context/AuthContext.jsx";

const ADDON_ICONS = {
  whatsapp_campaigns: Send,
  target_intelligence: Brain,
  bi_analyst: Bot,
  instagram_automation: FaInstagram,
};

export default function CheckoutModal({
  isOpen,
  onClose,
  initialTab = "plans",
  initialSelection = null,
  onSuccess,
}) {
  const { user, organization, currentUser } = useAuth();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [selectedPlanId, setSelectedPlanId] = useState(
    initialTab === "plans" && initialSelection ? initialSelection : "yearly"
  );
  const [selectedAddonId, setSelectedAddonId] = useState(
    initialTab === "addons" && initialSelection
      ? initialSelection
      : "whatsapp_campaigns"
  );

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [trialLoading, setTrialLoading] = useState(false);
  const [useAutopay, setUseAutopay] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [additionalReps, setAdditionalReps] = useState(0);
  const [extraRepsToBuy, setExtraRepsToBuy] = useState(1);
  const [extraRepCycle, setExtraRepCycle] = useState("yearly");
  const [pricingConfig, setPricingConfig] = useState({
    gstRate: 18,
    extraRepMonthlyPriceYearly: 899,
    extraRepMonthlyPriceQuarterly: 1199,
    addons: null,
  });

  const rawOrgPlan = String(organization?.subscriptionPlan || organization?.plan || "").toLowerCase();
  const orgCurrentCycle =
    rawOrgPlan.includes("year") || rawOrgPlan.includes("annual")
      ? "yearly"
      : rawOrgPlan.includes("quarter")
      ? "quarterly"
      : "monthly";
  const hasActivePlan = Boolean(
    organization && organization.status === "active" && !organization.isExpired && rawOrgPlan
  );

  const isAddonActive = (addonId) =>
    (addonId === "whatsapp_campaigns" &&
      Boolean(organization?.addons?.whatsappCampaigns || organization?.hasWhatsAppCampaignsAddon)) ||
    (addonId === "target_intelligence" && Boolean(organization?.addons?.targetIntelligence)) ||
    (addonId === "bi_analyst" && Boolean(organization?.addons?.biAnalyst)) ||
    (addonId === "instagram_automation" &&
      Boolean(organization?.hasInstagramAddon || organization?.addons?.instagramAutomation)) ||
    Boolean(organization?.addons?.[addonId]);

  const catalogAddons =
    Array.isArray(pricingConfig.addons) && pricingConfig.addons.length > 0
      ? pricingConfig.addons
      : CASHFREE_ADDONS;
  const availableAddons = catalogAddons.filter(
    (a) => a.isActive !== false && !isAddonActive(a.id)
  );

  // Populate initial customer details from context
  useEffect(() => {
    if (isOpen) {
      setCustomerName(currentUser?.name || user?.name || organization?.name || "");
      setCustomerEmail(currentUser?.email || user?.email || organization?.email || "");
      setCustomerPhone(
        currentUser?.phone || user?.phone || organization?.phone || "9999999999"
      );
      setErrorMessage("");
      setExtraRepCycle(orgCurrentCycle);
      if (initialTab) setActiveTab(initialTab);
      if (initialSelection) {
        if (initialTab === "addons") setSelectedAddonId(initialSelection);
        else setSelectedPlanId(initialSelection);
      } else {
        if (orgCurrentCycle === "yearly" || orgCurrentCycle === "quarterly") {
          setSelectedPlanId(orgCurrentCycle);
        }
        if (availableAddons.length > 0 && isAddonActive(selectedAddonId)) {
          setSelectedAddonId(availableAddons[0].id);
        }
      }
      fetch(API_ENDPOINTS.PAYMENT.PRICING_CONFIG)
        .then((r) => r.json())
        .then((d) => {
          if (d?.success && d?.config) {
            setPricingConfig({
              gstRate: typeof d.config.gstRate === "number" ? d.config.gstRate : 18,
              extraRepMonthlyPriceYearly: d.config.extraRepMonthlyPriceYearly || 899,
              extraRepMonthlyPriceQuarterly: d.config.extraRepMonthlyPriceQuarterly || 1199,
              addons: Array.isArray(d.config.addons) ? d.config.addons : null,
            });
          }
        })
        .catch(() => {});
    }
  }, [isOpen, initialTab, initialSelection, currentUser, user, organization]);

  if (!isOpen) return null;

  const activePlan = CASHFREE_PLANS.find((p) => p.id === selectedPlanId) || CASHFREE_PLANS[0];
  const activeAddon =
    availableAddons.find((a) => a.id === selectedAddonId) || availableAddons[0] || null;
  const nothingToPurchaseInTab = activeTab === "addons" && !activeAddon;

  const extraRepCycleOptions =
    orgCurrentCycle === "yearly"
      ? [
          {
            id: "yearly",
            label: "Current Plan (Yearly)",
            price: pricingConfig.extraRepMonthlyPriceYearly * 12,
            sub: `₹${pricingConfig.extraRepMonthlyPriceYearly}/mo × 12`,
          },
          {
            id: "monthly",
            label: "Monthly",
            price: pricingConfig.extraRepMonthlyPriceQuarterly,
            sub: `₹${pricingConfig.extraRepMonthlyPriceQuarterly}/mo`,
          },
        ]
      : orgCurrentCycle === "quarterly"
      ? [
          {
            id: "quarterly",
            label: "Current Plan (Quarterly)",
            price: pricingConfig.extraRepMonthlyPriceQuarterly * 3,
            sub: `₹${pricingConfig.extraRepMonthlyPriceQuarterly}/mo × 3`,
          },
          {
            id: "monthly",
            label: "Monthly",
            price: pricingConfig.extraRepMonthlyPriceQuarterly,
            sub: `₹${pricingConfig.extraRepMonthlyPriceQuarterly}/mo`,
          },
        ]
      : [
          {
            id: "monthly",
            label: "Monthly",
            price: pricingConfig.extraRepMonthlyPriceQuarterly,
            sub: `₹${pricingConfig.extraRepMonthlyPriceQuarterly}/mo`,
          },
        ];

  const gstRatePercent = pricingConfig.gstRate ?? 18;
  const planExtraRepCyclePrice =
    selectedPlanId === "yearly"
      ? pricingConfig.extraRepMonthlyPriceYearly * 12
      : pricingConfig.extraRepMonthlyPriceQuarterly * 3;
  const standaloneExtraRepUnitPrice =
    extraRepCycle === "yearly"
      ? pricingConfig.extraRepMonthlyPriceYearly * 12
      : extraRepCycle === "quarterly"
      ? pricingConfig.extraRepMonthlyPriceQuarterly * 3
      : pricingConfig.extraRepMonthlyPriceQuarterly;

  let currentTitle = "";
  let baseAmount = 0;

  if (activeTab === "plans") {
    currentTitle =
      additionalReps > 0
        ? `${activePlan.title} + ${additionalReps} Extra Rep${additionalReps > 1 ? "s" : ""}`
        : activePlan.title;
    baseAmount = (activePlan?.price || 0) + additionalReps * planExtraRepCyclePrice;
  } else if (activeTab === "addons") {
    currentTitle = activeAddon?.title || "Feature Add-on";
    baseAmount = activeAddon?.price || 0;
  } else {
    currentTitle = `${extraRepsToBuy} Additional Sales Rep${extraRepsToBuy > 1 ? "s" : ""} (${extraRepCycle})`;
    baseAmount = extraRepsToBuy * standaloneExtraRepUnitPrice;
  }

  const GST_RATE = gstRatePercent / 100;
  const gstAmount = Math.round(baseAmount * GST_RATE * 100) / 100;
  const totalPayable = Math.round((baseAmount + gstAmount) * 100) / 100;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!customerEmail.trim()) {
      setErrorMessage("Please provide a valid billing email.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(customerPhone.trim())) {
      setErrorMessage("Please enter a valid 10-digit mobile number starting with 6-9.");
      return;
    }

    try {
      setLoading(true);
      if (activeTab === "plans" && useAutopay) {
        try {
          const res = await axios.post("/api/payment/cashfree/autopay/create", {
            planId: activePlan.id,
            withTrial: false,
            customerName: customerName.trim(),
            customerEmail: customerEmail.trim(),
            customerPhone: customerPhone.trim(),
          });
          const authLink = res.data?.data?.authLink;
          if (authLink) {
            window.location.href = authLink;
            return;
          }
        } catch (autopayErr) {
          console.warn(
            "[CheckoutModal] Autopay create unavailable, falling back to standard Cashfree checkout:",
            autopayErr?.response?.data?.message || autopayErr.message
          );
        }
      }

      await initiateCashfreeCheckout({
        purpose:
          activeTab === "plans"
            ? "subscription"
            : activeTab === "extra_reps"
            ? "extra_reps"
            : "addon",
        planId:
          activeTab === "plans"
            ? activePlan.id
            : activeTab === "extra_reps"
            ? extraRepCycle
            : undefined,
        addonType: activeTab === "addons" ? activeAddon.id : undefined,
        additionalReps:
          activeTab === "plans"
            ? additionalReps
            : activeTab === "extra_reps"
            ? extraRepsToBuy
            : 0,
        clientAmount: totalPayable,
        customerDetails: {
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
        },
        orderNote: `${activeTab === "extra_reps" ? "Extra Sales Reps" : activeTab === "addons" ? "Feature Add-on" : "Subscription"}: ${currentTitle}`,
      });
    } catch (err) {
      console.error("[CheckoutModal] Checkout error:", err);
      setErrorMessage(
        err.response?.data?.message ||
          err.message ||
          "Failed to initiate secure checkout. Please try again."
      );
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fadeIn overflow-y-auto">
      <div className="relative w-full max-w-3xl my-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center font-bold">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">
                Upgrade & Add-ons Checkout
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Fast, 256-bit encrypted checkout powered by Cashfree Payments
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="px-6 pt-4 pb-2 flex gap-2 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab("plans");
              setErrorMessage("");
            }}
            className={`flex-1 py-2.5 px-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === "plans"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Plans</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("addons");
              setErrorMessage("");
            }}
            className={`flex-1 py-2.5 px-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === "addons"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Features &amp; Add-ons</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("extra_reps");
              setErrorMessage("");
            }}
            className={`flex-1 py-2.5 px-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === "extra_reps"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Add Sales Reps</span>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-grow">
          {errorMessage && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-3">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Catalog Selection */}
          {activeTab === "plans" ? (
            <div className="space-y-4">
              {hasActivePlan && (
                <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-black text-emerald-800 dark:text-emerald-300 uppercase text-[10px] tracking-wider block">
                      Active Subscription: {orgCurrentCycle === "yearly" ? "Yearly Plan" : orgCurrentCycle === "quarterly" ? "Quarterly Plan" : "Monthly Plan"}
                    </span>
                    <span className="text-emerald-700 dark:text-emerald-400">
                      Extend your current plan or switch billing cycles — unused time is preserved and extended automatically.
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {CASHFREE_PLANS.map((plan) => {
                  const isSelected = selectedPlanId === plan.id;
                  const isCurrentOrgPlan = hasActivePlan && orgCurrentCycle === plan.id;
                  return (
                    <div
                      key={plan.id}
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`relative p-4 rounded-2xl border cursor-pointer transition-all ${
                        isSelected
                          ? "border-indigo-600 ring-2 ring-indigo-600/20 bg-indigo-50/40 dark:bg-indigo-950/20"
                          : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                      }`}
                    >
                      {isCurrentOrgPlan ? (
                        <span className="absolute -top-2.5 right-4 bg-emerald-600 text-white text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full shadow-xs">
                          Extend Current Plan
                        </span>
                      ) : plan.popular ? (
                        <span className="absolute -top-2.5 right-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-black uppercase px-2 py-0.5 rounded-full shadow-xs">
                          Popular
                        </span>
                      ) : null}
                      <h3 className="font-black text-slate-900 dark:text-white text-sm">
                        {isCurrentOrgPlan ? `Extend ${plan.title}` : plan.title}
                      </h3>
                      <div className="mt-2 mb-1 flex items-baseline gap-1">
                        <span className="text-xl font-black text-slate-900 dark:text-white">
                          ₹{plan.price.toLocaleString("en-IN")}
                        </span>
                        <span className="text-[11px] text-slate-400">/{plan.period}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3 min-h-[30px]">
                        {plan.description}
                      </p>
                      <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800/80 pt-2.5">
                        {plan.features.map((f, i) => (
                          <li key={i} className="flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            <span className="truncate">{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>

              {/* Additional Sales Representatives Stepper */}
              <div className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      Additional Sales Representatives
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      5 seats included • +₹
                      {(selectedPlanId === "yearly"
                        ? pricingConfig.extraRepMonthlyPriceYearly
                        : pricingConfig.extraRepMonthlyPriceQuarterly
                      ).toLocaleString("en-IN")}
                      /mo per extra rep
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setAdditionalReps((p) => Math.max(0, p - 1))}
                    disabled={additionalReps === 0}
                    className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="min-w-14 text-center text-xs font-black text-indigo-600 dark:text-indigo-400">
                    {additionalReps > 0 ? `+${additionalReps} Extra` : "0 Extra"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAdditionalReps((p) => p + 1)}
                    className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : activeTab === "addons" ? (
            availableAddons.length === 0 ? (
              <div className="p-8 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 text-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto">
                  <Check className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  All Features &amp; Add-ons Active
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Your organization already has every available feature unlocked. You can extend your plan or add extra sales reps anytime.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {availableAddons.map((addon) => {
                  const isSelected = selectedAddonId === addon.id;
                  const IconComp = ADDON_ICONS[addon.id] || Sparkles;
                  return (
                    <div
                      key={addon.id}
                      onClick={() => setSelectedAddonId(addon.id)}
                      className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                        isSelected
                          ? "border-indigo-600 ring-2 ring-indigo-600/20 bg-indigo-50/40 dark:bg-indigo-950/20"
                          : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div className="p-2 rounded-xl bg-indigo-600/10 text-indigo-600">
                              <IconComp className="w-4 h-4" />
                            </div>
                            <h3 className="font-black text-slate-900 dark:text-white text-sm">
                              {addon.title}
                            </h3>
                          </div>
                          <div className="text-right">
                            <span className="text-base font-black text-slate-900 dark:text-white">
                              ₹{addon.price.toLocaleString("en-IN")}
                            </span>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                          {addon.description}
                        </p>
                      </div>
                      <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800/80 pt-2">
                        {addon.features.map((f, i) => (
                          <li key={i} className="flex items-center gap-1.5">
                            <Check className="w-3 h-3 text-indigo-600 shrink-0" />
                            <span className="truncate">{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800/60 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center shrink-0">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900 dark:text-white">
                        Purchase Additional Sales Rep Seats
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Current Organization Seats: <strong>{organization?.seats || 1}</strong> • Seats are added immediately upon payment.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setExtraRepsToBuy((p) => Math.max(1, p - 1))}
                      disabled={extraRepsToBuy <= 1}
                      className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="min-w-16 text-center text-sm font-black text-indigo-600 dark:text-indigo-400">
                      +{extraRepsToBuy} Rep{extraRepsToBuy > 1 ? "s" : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => setExtraRepsToBuy((p) => p + 1)}
                      className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className={`grid grid-cols-1 ${extraRepCycleOptions.length > 1 ? "sm:grid-cols-2" : ""} gap-2.5 pt-2`}>
                  {extraRepCycleOptions.map((cycle) => (
                    <button
                      key={cycle.id}
                      type="button"
                      onClick={() => setExtraRepCycle(cycle.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        extraRepCycle === cycle.id
                          ? "border-indigo-600 bg-white dark:bg-slate-900 ring-2 ring-indigo-600/20"
                          : "border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40"
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900 dark:text-white">{cycle.label}</div>
                      <div className="text-sm font-black text-indigo-600 dark:text-indigo-400 mt-0.5">
                        ₹{cycle.price.toLocaleString("en-IN")} / rep
                      </div>
                      <div className="text-[10px] text-slate-500">{cycle.sub}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Billing & Contact Information */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-2">
              <Shield className="w-3.5 h-3.5 text-indigo-600" />
              Customer Contact & Invoice Details
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Full Name / Organization
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="SalesBuster Org"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Billing Email *
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="billing@example.com"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Billing Phone Number *
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={customerPhone}
                  onChange={(e) =>
                    setCustomerPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                  }
                  placeholder="9876543210"
                  className={`w-full px-3 py-2 text-xs rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 ${
                    customerPhone && !/^[6-9]\d{9}$/.test(customerPhone)
                      ? "border-rose-400 focus:ring-rose-500"
                      : "border-slate-300 dark:border-slate-700 focus:ring-indigo-600"
                  }`}
                />
                {customerPhone && !/^[6-9]\d{9}$/.test(customerPhone) && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    Enter a valid 10-digit mobile number starting with 6-9.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer / Checkout Action */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs text-slate-500 dark:text-slate-400">Total Due:</span>
                <span className="text-xl font-black text-slate-900 dark:text-white">
                  ₹{totalPayable.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </span>
                <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold bg-indigo-50 dark:bg-indigo-950/40 px-1.5 py-0.5 rounded-sm border border-indigo-200 dark:border-indigo-800">
                  Incl. {gstRatePercent}% GST (₹{gstAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })})
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                Item: <span className="font-semibold text-slate-600 dark:text-slate-300">{currentTitle}</span> (Base: ₹{baseAmount.toLocaleString("en-IN")})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={loading || trialLoading}
              className="flex-1 sm:flex-none px-4 py-2.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
            >
              Cancel
            </button>
            {activeTab === "plans" && !organization?.trialStartDate && !organization?.isTrial && (
              <button
                type="button"
                disabled={loading || trialLoading}
                onClick={async () => {
                  try {
                    setTrialLoading(true);
                    setErrorMessage("");
                    await axios.post("/api/payment/cashfree/trial/start");
                    if (onSuccess) onSuccess();
                  } catch (err) {
                    setErrorMessage(err?.response?.data?.message || "Failed to start 3-day free trial.");
                  } finally {
                    setTrialLoading(false);
                  }
                }}
                className="flex-1 sm:flex-none px-4 py-2.5 text-xs font-bold rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {trialLoading ? "Starting Trial..." : "Start 3-Day Free Trial"}
              </button>
            )}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading || trialLoading || nothingToPurchaseInTab}
              className="flex-1 sm:flex-none px-6 py-2.5 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Connecting to Cashfree...</span>
                </>
              ) : (
                <>
                  <span>
                    {activeTab === "plans"
                      ? hasActivePlan
                        ? `Extend with Autopay ₹${totalPayable.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`
                        : `Pay with Autopay ₹${totalPayable.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`
                      : `Pay ₹${totalPayable.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
