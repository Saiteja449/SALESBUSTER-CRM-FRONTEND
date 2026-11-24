import React, { useState, useEffect } from "react";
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
} from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import {
  CASHFREE_PLANS,
  CASHFREE_ADDONS,
  initiateCashfreeCheckout,
} from "../../services/cashfreeCheckout.js";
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
  const [errorMessage, setErrorMessage] = useState("");

  // Populate initial customer details from context
  useEffect(() => {
    if (isOpen) {
      setCustomerName(currentUser?.name || user?.name || organization?.name || "");
      setCustomerEmail(currentUser?.email || user?.email || organization?.email || "");
      setCustomerPhone(
        currentUser?.phone || user?.phone || organization?.phone || "9999999999"
      );
      setErrorMessage("");
      if (initialTab) setActiveTab(initialTab);
      if (initialSelection) {
        if (initialTab === "addons") setSelectedAddonId(initialSelection);
        else setSelectedPlanId(initialSelection);
      }
    }
  }, [isOpen, initialTab, initialSelection, currentUser, user, organization]);

  if (!isOpen) return null;

  const activePlan = CASHFREE_PLANS.find((p) => p.id === selectedPlanId) || CASHFREE_PLANS[1];
  const activeAddon = CASHFREE_ADDONS.find((a) => a.id === selectedAddonId) || CASHFREE_ADDONS[0];

  const currentItem = activeTab === "plans" ? activePlan : activeAddon;
  const currentAmount = currentItem ? currentItem.price : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!customerEmail.trim()) {
      setErrorMessage("Please provide a valid billing email.");
      return;
    }
    if (!customerPhone.trim()) {
      setErrorMessage("Please provide a valid billing phone number.");
      return;
    }

    try {
      setLoading(true);
      await initiateCashfreeCheckout({
        purpose: activeTab === "plans" ? "plan" : "addon",
        planId: activeTab === "plans" ? activePlan.id : undefined,
        addonType: activeTab === "addons" ? activeAddon.id : undefined,
        clientAmount: currentAmount,
        customerDetails: {
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
        },
        orderNote: `Subscription: ${currentItem.title}`,
      });

      if (onSuccess) onSuccess();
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
            className={`flex-1 py-2.5 px-4 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
              activeTab === "plans"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            Subscription Plans
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("addons");
              setErrorMessage("");
            }}
            className={`flex-1 py-2.5 px-4 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
              activeTab === "addons"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Specialized Add-ons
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {CASHFREE_PLANS.map((plan) => {
                const isSelected = selectedPlanId === plan.id;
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
                    {plan.popular && (
                      <span className="absolute -top-2.5 right-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-black uppercase px-2 py-0.5 rounded-full shadow-xs">
                        Popular
                      </span>
                    )}
                    <h3 className="font-black text-slate-900 dark:text-white text-sm">
                      {plan.title}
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
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {CASHFREE_ADDONS.map((addon) => {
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
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-600"
                />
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
                  ₹{currentAmount.toLocaleString("en-IN")}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">(Taxes Included)</span>
              </div>
              <p className="text-[10px] text-slate-400">
                Item: <span className="font-semibold text-slate-600 dark:text-slate-300">{currentItem.title}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 sm:flex-none px-4 py-2.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="flex-1 sm:flex-none px-6 py-2.5 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Connecting to Cashfree...</span>
                </>
              ) : (
                <>
                  <span>Pay ₹{currentAmount.toLocaleString("en-IN")}</span>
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
