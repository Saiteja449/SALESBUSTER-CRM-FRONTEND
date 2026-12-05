import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  canPurchaseExtraSeats,
  getCheckoutFlowState,
  calculatePlanBundleTotals,
} from "../../utils/billingPermissions.js";
import {
  Check,
  Shield,
  CreditCard,
  Zap,
  Sparkles,
  Lock,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Send,
  Brain,
  Bot,
  Users,
  Plus,
  Minus,
  CheckCircle2,
  Calendar,
  RefreshCw,
  RotateCcw,
  TrendingUp,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import {
  initiateCashfreeCheckout,
  getAuthToken,
  saveActiveCheckoutOrder,
  clearActiveCheckoutOrder,
} from "../../services/cashfreeCheckout.js";
import { API_BASE_URL, API_ENDPOINTS } from "../../utils/constants.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { isOrgAddonActive } from "../../utils/addons.js";

const ADDON_ICONS = {
  whatsapp_campaigns: Send,
  target_intelligence: Brain,
  bi_analyst: Bot,
  instagram_automation: FaInstagram,
  extra_app_connections: Sparkles,
  marketing_roi: TrendingUp,
};

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function SubscriptionCheckoutFlow({
  initialTab = "plans",
  lockedTab = null,
  initialSelection = null,
  hasExplicitIntent = false,
  onSuccess,
  onCancel,
  cancelLabel = "Back",
  allowAddonTab = true,
  allowExtraRepsTab = true,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    user,
    organization,
    currentUser,
    allUsers = [],
    fetchOrganization,
  } = useAuth();

  const draftKey = `sb_checkout_draft_${organization?._id || "default"}`;

  const readDraft = () => {
    try {
      const raw = sessionStorage.getItem(draftKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const rawOrgPlan = String(
    organization?.subscriptionPlan || organization?.plan || ""
  ).toLowerCase();
  const orgCurrentCycle =
    rawOrgPlan.includes("year") || rawOrgPlan.includes("annual")
      ? "yearly"
      : rawOrgPlan.includes("quarter")
      ? "quarterly"
      : "monthly";
  const previousSeatCount = Math.max(
    5,
    Number(organization?.seats ?? organization?.totalSeats) || 5
  );
  const previousExtraReps = organization?.isTrial
    ? 0
    : Math.max(0, previousSeatCount - 5);

  const hasActivePlan = canPurchaseExtraSeats(organization);
  const canBuyExtraReps = allowExtraRepsTab && hasActivePlan;

  const isAddonActive = useCallback(
    (addonId) => isOrgAddonActive(organization, addonId),
    [organization]
  );

  const initialDraft = useMemo(() => readDraft(), [draftKey]);

  const resolveInitialTab = () => {
    if (lockedTab) return lockedTab;
    const candidate = hasExplicitIntent
      ? initialTab
      : initialDraft?.activeTab || initialTab;
    if (candidate === "addons" && !allowAddonTab) return "plans";
    if (candidate === "extra_reps" && !canBuyExtraReps) return "plans";
    return ["plans", "addons", "extra_reps"].includes(candidate)
      ? candidate
      : "plans";
  };

  const [editingContact, setEditingContact] = useState(false);
  const [activeTab, setActiveTab] = useState(resolveInitialTab);
  const [selectedPlanId, setSelectedPlanId] = useState(() => {
    if (hasExplicitIntent && initialTab === "plans" && initialSelection) {
      return initialSelection;
    }
    if (initialDraft?.selectedPlanId) {
      return initialDraft.selectedPlanId;
    }
    return orgCurrentCycle === "quarterly" ? "quarterly" : "yearly";
  });

  const [selectedAddonIds, setSelectedAddonIds] = useState(() => {
    if (hasExplicitIntent && initialTab === "addons" && initialSelection) {
      return [initialSelection];
    }
    if (
      Array.isArray(initialDraft?.selectedAddonIds) &&
      initialDraft.selectedAddonIds.length > 0
    ) {
      return initialDraft.selectedAddonIds;
    }
    return [];
  });

  const [additionalReps, setAdditionalReps] = useState(() =>
    initialDraft?.additionalRepsTouched === true &&
    typeof initialDraft?.additionalReps === "number"
      ? initialDraft.additionalReps
      : previousExtraReps
  );
  const [additionalRepsTouched, setAdditionalRepsTouched] = useState(
    () => initialDraft?.additionalRepsTouched === true
  );
  const [selectedRenewalSeatUserIds, setSelectedRenewalSeatUserIds] =
    useState(() =>
      Array.isArray(initialDraft?.selectedRenewalSeatUserIds)
        ? initialDraft.selectedRenewalSeatUserIds
        : []
    );
  const [renewalSeatSelectionTouched, setRenewalSeatSelectionTouched] =
    useState(() => initialDraft?.renewalSeatSelectionTouched === true);
  const [restoreSeatUserIds, setRestoreSeatUserIds] = useState(() =>
    Array.isArray(initialDraft?.restoreSeatUserIds)
      ? initialDraft.restoreSeatUserIds
      : []
  );
  const [selectedPlanAddonIds, setSelectedPlanAddonIds] = useState(() =>
    Array.isArray(initialDraft?.selectedPlanAddonIds)
      ? initialDraft.selectedPlanAddonIds
      : []
  );
  const [selectedPlanAddonIdsTouched, setSelectedPlanAddonIdsTouched] =
    useState(
      () =>
        initialDraft?.selectedPlanAddonIdsTouched === true ||
        (Array.isArray(initialDraft?.selectedPlanAddonIds) &&
          initialDraft.selectedPlanAddonIds.length > 0)
    );
  const [extraRepsToBuy, setExtraRepsToBuy] = useState(() =>
    typeof initialDraft?.extraRepsToBuy === "number"
      ? Math.max(1, initialDraft.extraRepsToBuy)
      : 1
  );
  const [extraRepCycle, setExtraRepCycle] = useState(() => {
    if (initialDraft?.extraRepCycle) {
      return initialDraft.extraRepCycle;
    }
    return orgCurrentCycle === "yearly" ? "yearly" : "quarterly";
  });

  const [customerName, setCustomerName] = useState(
    () =>
      initialDraft?.customerName ||
      currentUser?.name ||
      user?.name ||
      organization?.name ||
      ""
  );
  const [customerEmail, setCustomerEmail] = useState(
    () =>
      initialDraft?.customerEmail ||
      currentUser?.email ||
      user?.email ||
      organization?.email ||
      ""
  );
  const [customerPhone, setCustomerPhone] = useState(
    () =>
      initialDraft?.customerPhone ||
      currentUser?.phone ||
      user?.phone ||
      organization?.phone ||
      ""
  );

  const [pricingConfig, setPricingConfig] = useState({
    gstRate: 18,
    extraRepMonthlyPriceYearly: 899,
    extraRepMonthlyPriceQuarterly: 1199,
    addons: null,
  });
  const [pricingLoading, setPricingLoading] = useState(true);

  const [addonQuotes, setAddonQuotes] = useState({});
  const [seatQuote, setSeatQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState("");

  const [checkoutPhase, setCheckoutPhase] = useState("idle"); // "idle" | "creating_order" | "opening_checkout"
  const [handoffOrderId, setHandoffOrderId] = useState(null);
  const [trialLoading, setTrialLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successState, setSuccessState] = useState(null);
  const isSubmittingRef = useRef(false);
  const loading = checkoutPhase !== "idle";

  // Clear any stale loading state if user navigates back via browser bfcache
  useEffect(() => {
    const handlePageShow = (event) => {
      if (event.persisted) {
        isSubmittingRef.current = false;
        setCheckoutPhase("idle");
      }
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  // Sync explicit navigation intent when query/props change
  useEffect(() => {
    if (hasExplicitIntent || lockedTab) {
      setActiveTab(resolveInitialTab());
      setErrorMessage("");
      if (initialTab === "plans" && initialSelection) {
        setSelectedPlanId(initialSelection);
      } else if (initialTab === "addons" && initialSelection) {
        setSelectedAddonIds([initialSelection]);
      }
    }
  }, [hasExplicitIntent, lockedTab, initialTab, initialSelection]);

  // Populate customer details if auth context finishes loading later
  useEffect(() => {
    setCustomerName((prev) =>
      prev ? prev : currentUser?.name || user?.name || organization?.name || ""
    );
    setCustomerEmail((prev) =>
      prev
        ? prev
        : currentUser?.email || user?.email || organization?.email || ""
    );
    setCustomerPhone((prev) =>
      prev
        ? prev
        : currentUser?.phone ||
          user?.phone ||
          organization?.phone ||
          "9999999999"
    );
  }, [currentUser, user, organization]);

  // Fetch authoritative pricing config
  useEffect(() => {
    let cancelled = false;
    setPricingLoading(true);
    fetch(API_ENDPOINTS.PAYMENT.PRICING_CONFIG)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && d?.success && d?.config) {
          const loadedPlans = Array.isArray(d.config.planCatalog)
            ? d.config.planCatalog.filter((p) => p && p.isActive !== false)
            : [];
          if (loadedPlans.length > 0) {
            setSelectedPlanId((current) => {
              if (loadedPlans.some((p) => p.id === current)) return current;
              const wantsYearly = ["yearly", "annual", "annually"].includes(
                String(current || "").toLowerCase()
              );
              const matched = loadedPlans.find((p) =>
                wantsYearly
                  ? (Number(p.durationMonths) || 0) >= 12
                  : (Number(p.durationMonths) || 3) < 12
              );
              return matched?.id || loadedPlans[0].id;
            });
          }
          setPricingConfig({
            gstRate: typeof d.config.gstRate === "number" ? d.config.gstRate : 18,
            extraRepMonthlyPriceYearly:
              d.config.extraRepMonthlyPriceYearly || 899,
            extraRepMonthlyPriceQuarterly:
              d.config.extraRepMonthlyPriceQuarterly || 1199,
            addons: Array.isArray(d.config.addons) ? d.config.addons : null,
            plans: Array.isArray(d.config.planCatalog)
              ? d.config.planCatalog
              : null,
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setPricingLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const catalogPlans = useMemo(() => {
    const list = Array.isArray(pricingConfig.plans) ? pricingConfig.plans : [];
    return list.filter((p) => p.isActive !== false);
  }, [pricingConfig.plans]);

  const catalogAddons = useMemo(() => {
    const list = Array.isArray(pricingConfig.addons) ? pricingConfig.addons : [];
    return list.filter((a) => a.isActive !== false);
  }, [pricingConfig.addons]);

  const renewalEligibleSeatUsers = useMemo(
    () =>
      allUsers.filter(
        (member) =>
          member.role === "Sales Representative" &&
          member.status !== "inactive"
      ),
    [allUsers]
  );

  useEffect(() => {
    if (renewalSeatSelectionTouched) return;
    setSelectedRenewalSeatUserIds(
      renewalEligibleSeatUsers
        .filter((member) => !member.seatAccessPaused)
        .map((member) => member.id)
    );
  }, [renewalEligibleSeatUsers, renewalSeatSelectionTouched]);

  const availableAddons = useMemo(
    () =>
      catalogAddons.filter((a) => hasActivePlan && !isAddonActive(a.id)),
    [catalogAddons, hasActivePlan, isAddonActive]
  );

  // Ensure selectedAddonIds only contains valid available add-ons (require explicit user choice)
  useEffect(() => {
    if (activeTab !== "addons" || !hasActivePlan) return;
    setSelectedAddonIds((prev) =>
      prev.filter((id) => availableAddons.some((addon) => addon.id === id))
    );
  }, [activeTab, hasActivePlan, availableAddons]);

  // Persist draft in sessionStorage
  useEffect(() => {
    try {
      sessionStorage.setItem(
        draftKey,
        JSON.stringify({
          activeTab,
          selectedPlanId,
          selectedAddonIds,
          selectedPlanAddonIds,
          selectedPlanAddonIdsTouched,
          additionalReps,
          additionalRepsTouched,
          selectedRenewalSeatUserIds,
          renewalSeatSelectionTouched,
          restoreSeatUserIds,
          extraRepsToBuy,
          extraRepCycle,
          customerName,
          customerEmail,
          customerPhone,
        })
      );
    } catch {}
  }, [
    draftKey,
    activeTab,
    selectedPlanId,
    selectedAddonIds,
    selectedPlanAddonIds,
    selectedPlanAddonIdsTouched,
    additionalReps,
    additionalRepsTouched,
    selectedRenewalSeatUserIds,
    renewalSeatSelectionTouched,
    restoreSeatUserIds,
    extraRepsToBuy,
    extraRepCycle,
    customerName,
    customerEmail,
    customerPhone,
  ]);

  // Fetch authoritative plan-duration and mid-term prorated add-on quotes.
  useEffect(() => {
    if (
      activeTab !== "addons" ||
      !hasActivePlan ||
      selectedAddonIds.length === 0
    ) {
      setAddonQuotes({});
      setQuoteError("");
      setQuoteLoading(false);
      return;
    }

    let cancelled = false;
    setQuoteLoading(true);
    setQuoteError("");

    const token = getAuthToken();
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    Promise.all(
      selectedAddonIds.map((addonId) =>
        axios
          .post(API_ENDPOINTS.PAYMENT.ADDON_QUOTE, { addonId }, { headers })
          .then(({ data }) => ({ addonId, data }))
      )
    )
      .then((results) => {
        if (cancelled) return;
        const nextQuotes = {};
        for (const { addonId, data } of results) {
          if (data?.success && data?.quote) {
            nextQuotes[addonId] = data.quote;
          } else {
            throw new Error(
              data?.message || "Could not calculate the add-on price."
            );
          }
        }
        setAddonQuotes(nextQuotes);
      })
      .catch((err) => {
        if (!cancelled) {
          setQuoteError(
            err.response?.data?.message ||
              err.message ||
              "Could not calculate the add-on price."
          );
          setAddonQuotes({});
        }
      })
      .finally(() => {
        if (!cancelled) setQuoteLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTab, hasActivePlan, selectedAddonIds]);

  // Fetch authoritative prorated extra-seat quote for the remaining paid plan period.
  useEffect(() => {
    if (activeTab !== "extra_reps" || !hasActivePlan || extraRepsToBuy < 1) {
      setSeatQuote(null);
      if (activeTab === "extra_reps") {
        setQuoteError("");
        setQuoteLoading(false);
      }
      return;
    }

    let cancelled = false;
    setQuoteLoading(true);
    setQuoteError("");

    const token = getAuthToken();
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    axios
      .post(
        API_ENDPOINTS.PAYMENT.SEAT_QUOTE,
        { additionalReps: extraRepsToBuy },
        { headers }
      )
      .then(({ data }) => {
        if (cancelled) return;
        if (data?.success && data?.quote) {
          setSeatQuote(data.quote);
        } else {
          throw new Error(
            data?.message || "Could not calculate extra seat price."
          );
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setQuoteError(
            err.response?.data?.message ||
              err.message ||
              "Could not calculate extra seat price."
          );
          setSeatQuote(null);
        }
      })
      .finally(() => {
        if (!cancelled) setQuoteLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTab, hasActivePlan, extraRepsToBuy]);

  const activePlan =
    catalogPlans.find((p) => p.id === selectedPlanId) || catalogPlans[0] || null;

  const selectedAddonsList = availableAddons.filter((a) =>
    selectedAddonIds.includes(a.id)
  );

  const extraRepCycleOptions =
    orgCurrentCycle === "yearly"
      ? [
          {
            id: "yearly",
            label: "Yearly (12 months)",
            price: pricingConfig.extraRepMonthlyPriceYearly * 12,
            sub: "Billed yearly",
          },
        ]
      : [
          {
            id: "quarterly",
            label: "Quarterly (3 months)",
            price: pricingConfig.extraRepMonthlyPriceQuarterly * 3,
            sub: "Billed every 3 months",
          },
        ];

  const gstRatePercent = pricingConfig.gstRate ?? 18;
  const GST_RATE = gstRatePercent / 100;

  const activePlanMonths = Number(activePlan?.durationMonths) || 3;
  const activePlanIsYearly =
    activePlanMonths >= 12 ||
    ["yearly", "yearly_plan", "annual", "annually"].includes(
      String(activePlan?.id || "").toLowerCase()
    );

  const planExtraRepCyclePrice = activePlanIsYearly
    ? pricingConfig.extraRepMonthlyPriceYearly * activePlanMonths
    : pricingConfig.extraRepMonthlyPriceQuarterly * activePlanMonths;

  const standaloneExtraRepUnitPrice =
    extraRepCycle === "yearly"
      ? pricingConfig.extraRepMonthlyPriceYearly * 12
      : pricingConfig.extraRepMonthlyPriceQuarterly * 3;

  const requestedAddon =
    lockedTab === "addons" && initialSelection
      ? catalogAddons.find((a) => a.id === initialSelection) || null
      : null;
  const missingOrInvalidAddon =
    lockedTab === "addons" && (!initialSelection || !requestedAddon);
  const requestedAddonAlreadyActive =
    Boolean(requestedAddon) && hasActivePlan && isAddonActive(requestedAddon.id);

  const flowState = getCheckoutFlowState({
    organization,
    activeTab,
    lockedTab,
    hasActivePlan,
    hasSelectedPlan: Boolean(activePlan),
    missingOrInvalidAddon,
    requestedAddonAlreadyActive,
  });

  // Keep active add-ons visible during renewal so customers can review their
  // renewal price and remove any they do not want to renew.
  const planSelectableAddons = catalogAddons;

  // Include active entitlements in the renewal by default, while preserving
  // explicit choices when checkout is reopened from its saved draft.
  useEffect(() => {
    if (selectedPlanAddonIdsTouched) return;
    setSelectedPlanAddonIds(
      planSelectableAddons
        .filter((addon) => isAddonActive(addon.id))
        .map((addon) => addon.id)
    );
  }, [planSelectableAddons, isAddonActive, selectedPlanAddonIdsTouched]);

  const effectivePlanAddons = useMemo(
    () =>
      flowState.canConfigurePlanExtras
        ? planSelectableAddons.filter((a) =>
            selectedPlanAddonIds.includes(a.id)
          )
        : [],
    [flowState.canConfigurePlanExtras, planSelectableAddons, selectedPlanAddonIds]
  );

  const effectiveAdditionalReps = flowState.canConfigurePlanExtras
    ? additionalReps
    : 0;

  const extraRepMonthlyForPlan = activePlanIsYearly
    ? pricingConfig.extraRepMonthlyPriceYearly
    : pricingConfig.extraRepMonthlyPriceQuarterly;

  const planBundle = calculatePlanBundleTotals({
    planPrice: activePlan?.price || 0,
    durationMonths: activePlanMonths,
    additionalReps: effectiveAdditionalReps,
    extraRepMonthlyPrice: extraRepMonthlyForPlan,
    selectedAddons: effectivePlanAddons,
    gstRatePercent,
  });

  const isSeatRosterLoading =
    renewalEligibleSeatUsers.length === 0 &&
    Number(organization?.usedSeats) > 0 &&
    allUsers.length === 0;
  const needsRenewalSeatSelection =
    flowState.canConfigurePlanExtras &&
    !isSeatRosterLoading &&
    renewalEligibleSeatUsers.length > planBundle.totalSeats;
  const selectedEligibleRenewalUserIds = selectedRenewalSeatUserIds.filter(
    (id) => renewalEligibleSeatUsers.some((member) => member.id === id)
  );
  const renewalSeatSelectionValid =
    !isSeatRosterLoading &&
    (!needsRenewalSeatSelection ||
      selectedEligibleRenewalUserIds.length === planBundle.totalSeats);
  const renewalSeatUserIdsForOrder = needsRenewalSeatSelection
    ? selectedEligibleRenewalUserIds
    : renewalEligibleSeatUsers.map((member) => member.id);
  const pausedRenewalSeatUsers = renewalEligibleSeatUsers.filter(
    (member) => member.seatAccessPaused
  );
  const selectedRestoreSeatUserIds = restoreSeatUserIds.filter((id) =>
    pausedRenewalSeatUsers.some((member) => member.id === id)
  );

  // Compute totals matching backend resolveAuthoritativePrice
  let currentTitle = "";
  let termLabel = "";
  let baseAmount = 0;
  let gstAmount = 0;
  let totalPayable = 0;
  let addonCoverageInfo = null;

  if (activeTab === "plans") {
    const titleExtras = [];
    if (effectiveAdditionalReps > 0) {
      titleExtras.push(
        `${effectiveAdditionalReps} Extra Rep${
          effectiveAdditionalReps > 1 ? "s" : ""
        }`
      );
    }
    if (effectivePlanAddons.length > 0) {
      titleExtras.push(
        `${effectivePlanAddons.length} Add-on${
          effectivePlanAddons.length > 1 ? "s" : ""
        }`
      );
    }
    currentTitle = activePlan
      ? titleExtras.length > 0
        ? `${activePlan.title} + ${titleExtras.join(" + ")}`
        : activePlan.title
      : "Plan unavailable";
    termLabel = activePlanIsYearly
      ? `${activePlanMonths} Months (Yearly)`
      : `${activePlanMonths} Months (Quarterly)`;
    baseAmount = planBundle.baseAmount;
    gstAmount = planBundle.gstAmount;
    totalPayable = planBundle.totalPayable;
  } else if (activeTab === "addons") {
    currentTitle =
      selectedAddonsList.length > 1
        ? `${selectedAddonsList.length} Add-ons (${selectedAddonsList
            .map((a) => a.title)
            .join(", ")})`
        : selectedAddonsList[0]?.title || "Feature Add-on";
    termLabel = "Prorated to plan renewal";
    const quoteList = selectedAddonIds
      .map((id) => addonQuotes[id])
      .filter(Boolean);
    if (quoteList.length === 1) {
      baseAmount = quoteList[0].baseAmount;
      gstAmount = quoteList[0].gstAmount;
      totalPayable = quoteList[0].totalAmount;
      addonCoverageInfo = {
        daysCovered: quoteList[0].daysCovered,
        expiresAt: quoteList[0].expiresAt,
      };
    } else if (quoteList.length > 1) {
      baseAmount =
        Math.round(
          quoteList.reduce((sum, q) => sum + Number(q.baseAmount || 0), 0) * 100
        ) / 100;
      gstAmount = Math.round(baseAmount * GST_RATE * 100) / 100;
      totalPayable = Math.round((baseAmount + gstAmount) * 100) / 100;
      addonCoverageInfo = {
        daysCovered: quoteList[0].daysCovered,
        expiresAt: quoteList[0].expiresAt,
      };
    }
  } else {
    currentTitle = `${extraRepsToBuy} Additional Sales Rep${
      extraRepsToBuy > 1 ? "s" : ""
    } (${extraRepCycle})`;
    termLabel = "Prorated to plan renewal";
    if (seatQuote) {
      baseAmount = seatQuote.baseAmount;
      gstAmount = seatQuote.gstAmount;
      totalPayable = seatQuote.totalAmount;
      addonCoverageInfo = {
        daysCovered: seatQuote.daysCovered,
        expiresAt: seatQuote.expiresAt,
      };
    }
  }

  const allAddonsQuoted =
    activeTab === "addons" &&
    selectedAddonIds.length > 0 &&
    selectedAddonIds.every((id) => Boolean(addonQuotes[id]));

  const canProceedFromStep1 =
    activeTab === "plans"
      ? Boolean(activePlan) && renewalSeatSelectionValid
      : activeTab === "addons"
      ? hasActivePlan &&
        selectedAddonIds.length > 0 &&
        !quoteLoading &&
        allAddonsQuoted &&
        !quoteError
      : hasActivePlan &&
        extraRepsToBuy >= 1 &&
        selectedRestoreSeatUserIds.length <= extraRepsToBuy &&
        !quoteLoading &&
        Boolean(seatQuote) &&
        !quoteError;

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim());
  const isPhoneValid = /^[6-9]\d{9}$/.test(customerPhone.trim());

  const validateBillingDetails = () => {
    if (!customerEmail.trim() || !isEmailValid) {
      setErrorMessage("Please provide a valid billing email address.");
      return false;
    }
    if (!isPhoneValid) {
      setErrorMessage(
        "Please enter a valid 10-digit mobile number starting with 6-9."
      );
      return false;
    }
    return true;
  };

  const handleToggleAddon = (addonId) => {
    setErrorMessage("");
    setSelectedAddonIds((prev) =>
      prev.includes(addonId)
        ? prev.filter((id) => id !== addonId)
        : [...prev, addonId]
    );
  };

  const handleResetDraft = () => {
    try {
      sessionStorage.removeItem(draftKey);
    } catch {}
    clearActiveCheckoutOrder();
    setAdditionalReps(0);
    setExtraRepsToBuy(1);
    setHandoffOrderId(null);
    setErrorMessage("");
    setSuccessState(null);
  };

  const handleStartTrial = async () => {
    try {
      setTrialLoading(true);
      setErrorMessage("");
      const token = getAuthToken();
      await axios.post(
        `${API_BASE_URL}/payment/cashfree/trial/start`,
        {},
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      try {
        sessionStorage.removeItem(draftKey);
      } catch {}
      if (typeof fetchOrganization === "function") {
        await fetchOrganization().catch(() => {});
      }
      setSuccessState({
        title: "3-Day Free Trial Activated!",
        description:
          "Your organization now has full trial access. You can upgrade to a quarterly or yearly plan anytime.",
      });
      if (onSuccess) onSuccess();
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message || "Failed to start 3-day free trial."
      );
    } finally {
      setTrialLoading(false);
    }
  };

  const handlePayNow = async () => {
    if (isSubmittingRef.current || checkoutPhase !== "idle" || trialLoading) {
      return;
    }

    setErrorMessage("");
    setHandoffOrderId(null);
    if (!validateBillingDetails()) {
      setEditingContact(true);
      return;
    }

    isSubmittingRef.current = true;
    setCheckoutPhase("creating_order");

    const currentReturnPath = `${window.location.pathname}${window.location.search}`;
    const resolvedPurpose =
      activeTab === "plans"
        ? "subscription"
        : activeTab === "extra_reps"
        ? "extra_reps"
        : "addon";

    try {
      await initiateCashfreeCheckout({
        purpose: resolvedPurpose,
        planId:
          activeTab === "plans"
            ? activePlan.id
            : activeTab === "extra_reps"
            ? extraRepCycle
            : undefined,
        addonType:
          activeTab === "addons" ? selectedAddonIds[0] : undefined,
        addonIds:
          activeTab === "plans"
            ? effectivePlanAddons.map((a) => a.id)
            : activeTab === "addons"
            ? selectedAddonIds
            : [],
        addonTerm: activeTab === "addons" ? orgCurrentCycle : undefined,
        additionalReps:
          activeTab === "plans"
            ? effectiveAdditionalReps
            : activeTab === "extra_reps"
            ? extraRepsToBuy
            : 0,
        renewalSeatUserIds:
          activeTab === "plans" ? renewalSeatUserIdsForOrder : [],
        restoreSeatUserIds:
          activeTab === "extra_reps" ? selectedRestoreSeatUserIds : [],
        clientAmount: totalPayable,
        customerDetails: {
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
        },
        orderNote: `${
          activeTab === "extra_reps"
            ? "Extra Sales Reps"
            : activeTab === "addons"
            ? "Feature Add-on"
            : "Subscription"
        }: ${currentTitle}`,
        onPhaseChange: (phase, meta) => {
          setCheckoutPhase(phase);
          if (phase === "opening_checkout" && meta?.orderId) {
            setHandoffOrderId(meta.orderId);
            saveActiveCheckoutOrder({
              orderId: meta.orderId,
              returnPath: currentReturnPath,
              purpose: resolvedPurpose,
              planId:
                activeTab === "plans"
                  ? activePlan.id
                  : activeTab === "extra_reps"
                  ? extraRepCycle
                  : null,
              addonIds:
                activeTab === "plans"
                  ? effectivePlanAddons.map((a) => a.id)
                  : activeTab === "addons"
                  ? selectedAddonIds
                  : [],
              additionalReps:
                activeTab === "plans"
                  ? effectiveAdditionalReps
                  : activeTab === "extra_reps"
                  ? extraRepsToBuy
                  : 0,
              renewalSeatUserIds:
                activeTab === "plans" ? renewalSeatUserIdsForOrder : [],
              restoreSeatUserIds:
                activeTab === "extra_reps" ? selectedRestoreSeatUserIds : [],
              title: currentTitle,
              totalPayable,
              createdAt: Date.now(),
            });
          }
        },
      });
    } catch (err) {
      console.error("[SubscriptionCheckoutFlow] Checkout error:", err);
      isSubmittingRef.current = false;
      setCheckoutPhase("idle");
      if (err?.orderId) {
        setHandoffOrderId(err.orderId);
      }
      setErrorMessage(
        err.response?.data?.message ||
          err.message ||
          "Failed to initiate secure checkout. Please try again."
      );
    }
  };

  if (successState) {
    return (
      <div className="bg-bg-card border border-border-main rounded-3xl p-8 sm:p-10 text-center max-w-2xl mx-auto shadow-xs space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-text-primary">
            {successState.title}
          </h2>
          <p className="text-sm text-text-secondary max-w-md mx-auto">
            {successState.description}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-2.5 rounded-xl bg-pilot-blue hover:bg-pilot-blue-hover text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
            >
              Continue to CRM
            </button>
          )}
        </div>
      </div>
    );
  }

  const showBillingForm = editingContact || !isEmailValid || !isPhoneValid;

  return (
    <div className="space-y-6">
      {/* Error Banner */}
      {(errorMessage || quoteError) && (
        <div
          role="alert"
          aria-live="polite"
          className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-3"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="flex-1 space-y-2">
            <div>
              <p className="font-bold">Action Required</p>
              <p className="mt-0.5">{errorMessage || quoteError}</p>
            </div>
            {handoffOrderId && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="font-mono text-[11px] opacity-85">
                  Order: {handoffOrderId}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/payment/status?order_id=${encodeURIComponent(handoffOrderId)}`)
                  }
                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition-colors cursor-pointer"
                >
                  Check Order Status
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main 2-column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left / Primary Content */}
        <div
          className={`space-y-6 ${
            flowState.showOrderSummary ? "lg:col-span-2" : "lg:col-span-3"
          }`}
        >
          <div className="bg-bg-card border border-border-main rounded-3xl p-5 sm:p-6 shadow-xs space-y-6">
            {/* Category Switcher (shown only when not locked to a dedicated route) */}
            {!lockedTab && (
              <div
                role="tablist"
                aria-label="Purchase category"
                className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-bg-secondary/70 border border-border-main"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "plans"}
                  onClick={() => {
                    setActiveTab("plans");
                    setErrorMessage("");
                  }}
                  className={`flex-1 min-w-[140px] py-2.5 px-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    activeTab === "plans"
                      ? "bg-pilot-blue text-white shadow-xs"
                      : "text-text-secondary hover:text-text-primary hover:bg-bg-card/60"
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>
                    {hasActivePlan ? "Choose or Renew Plan" : "Subscription Plans"}
                  </span>
                </button>

                {allowAddonTab && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "addons"}
                    onClick={() => {
                      setActiveTab("addons");
                      setErrorMessage("");
                    }}
                    className={`flex-1 min-w-[140px] py-2.5 px-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      activeTab === "addons"
                        ? "bg-pilot-blue text-white shadow-xs"
                        : "text-text-secondary hover:text-text-primary hover:bg-bg-card/60"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Features &amp; Add-ons</span>
                  </button>
                )}

                {canBuyExtraReps && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "extra_reps"}
                    onClick={() => {
                      setActiveTab("extra_reps");
                      setErrorMessage("");
                    }}
                    className={`flex-1 min-w-[140px] py-2.5 px-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      activeTab === "extra_reps"
                        ? "bg-pilot-blue text-white shadow-xs"
                        : "text-text-secondary hover:text-text-primary hover:bg-bg-card/60"
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Add Sales Reps</span>
                  </button>
                )}
              </div>
            )}

              {/* Tab 1: Plans & Extensions */}
              {activeTab === "plans" && (
                <div className="space-y-5">
                  {hasActivePlan && (
                    <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="space-y-0.5">
                        <span className="font-black text-emerald-700 dark:text-emerald-300 uppercase text-[10px] tracking-wider block">
                          Active Subscription:{" "}
                          {orgCurrentCycle === "yearly"
                            ? "Yearly Plan"
                            : "Quarterly Plan"}
                        </span>
                        <p className="text-emerald-800 dark:text-emerald-200/90">
                          Choose a plan below to renew or switch billing cycles —
                          your new cycle is added to your current end date so no
                          remaining days are lost.
                        </p>
                      </div>
                      {organization?.subscriptionEndDate && (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-bg-card border border-emerald-500/20 text-[11px] font-bold text-text-primary shrink-0">
                          <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                          <span>
                            Ends{" "}
                            {new Date(
                              organization.subscriptionEndDate
                            ).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {catalogPlans.length === 0 && !pricingLoading && (
                      <p className="col-span-full py-8 text-center text-sm text-text-secondary">Plans are not available right now. Please check back later.</p>
                    )}
                    {catalogPlans.map((plan) => {
                      const isSelected = selectedPlanId === plan.id;
                      const isCurrentOrgPlan =
                        hasActivePlan && orgCurrentCycle === plan.id;
                      return (
                        <button
                          key={plan.id}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setSelectedPlanId(plan.id)}
                          className={`relative text-left p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pilot-blue ${
                            isSelected
                              ? "border-pilot-blue ring-2 ring-pilot-blue/20 bg-pilot-blue/5"
                              : "border-border-main hover:border-pilot-blue/40 bg-bg-card"
                          }`}
                        >
                          <div>
                            {isCurrentOrgPlan ? (
                              <span className="absolute -top-2.5 right-4 bg-emerald-600 text-white text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full shadow-xs">
                                Current Plan
                              </span>
                            ) : plan.popular ? (
                              <span className="absolute -top-2.5 right-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full shadow-xs">
                                {plan.saveBadge || "Popular"}
                              </span>
                            ) : null}

                            <div className="flex items-center justify-between gap-2">
                              <h3 className="font-black text-text-primary text-base">
                                {isCurrentOrgPlan
                                  ? `Renew ${plan.title}`
                                  : plan.title}
                              </h3>
                              <div
                                className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                                  isSelected
                                    ? "bg-pilot-blue border-pilot-blue text-white"
                                    : "border-border-main"
                                }`}
                              >
                                {isSelected && <Check className="w-3 h-3" />}
                              </div>
                            </div>

                            <div className="mt-2.5 mb-1.5 flex items-baseline gap-1.5">
                              <span className="text-2xl font-black text-text-primary">
                                ₹{plan.price.toLocaleString("en-IN")}
                              </span>
                              <span className="text-xs text-text-secondary">
                                /{plan.period}
                              </span>
                            </div>

                            <p className="text-xs text-text-secondary mb-4 leading-relaxed">
                              {plan.description}
                            </p>
                          </div>

                          <ul className="space-y-2 text-xs text-text-primary/85 border-t border-border-main pt-3">
                            {plan.features.map((f, i) => (
                              <li key={i} className="flex items-center gap-2">
                                <Check className="w-3.5 h-3.5 text-pilot-blue shrink-0" />
                                <span>{f}</span>
                              </li>
                            ))}
                          </ul>
                        </button>
                      );
                    })}
                  </div>

                  {/* Additional Sales Representatives & Optional Add-ons for Plan Purchase */}
                  {flowState.canConfigurePlanExtras && (
                    <div className="space-y-4">
                      <div className="p-4 sm:p-5 rounded-2xl bg-bg-secondary/50 border border-border-main flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-pilot-blue/10 text-pilot-blue flex items-center justify-center shrink-0">
                            <Users className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-text-primary">
                              Include Additional Sales Representatives
                            </div>
                            <div className="text-[11px] text-text-secondary">
                              5 seats included · Currently licensed: {previousSeatCount} · Renewing with: {planBundle.totalSeats} seats
                              <br />+₹
                              {extraRepMonthlyForPlan.toLocaleString("en-IN")}
                              /mo per extra rep
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          <button
                            type="button"
                            aria-label="Decrease additional sales reps"
                            onClick={() => {
                              setAdditionalRepsTouched(true);
                              setAdditionalReps((p) => Math.max(0, p - 1));
                            }}
                            disabled={additionalReps === 0}
                            className="w-8 h-8 rounded-lg border border-border-main bg-bg-card flex items-center justify-center text-text-primary disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="min-w-16 text-center text-xs font-black text-pilot-blue">
                            {additionalReps > 0
                              ? `+${additionalReps} Extra`
                              : "0 Extra"}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase additional sales reps"
                            onClick={() => {
                              setAdditionalRepsTouched(true);
                              setAdditionalReps((p) => p + 1);
                            }}
                            className="w-8 h-8 rounded-lg border border-border-main bg-bg-card flex items-center justify-center text-text-primary cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {isSeatRosterLoading && (
                        <div className="p-4 rounded-2xl border border-border-main bg-bg-secondary/50 text-xs text-text-secondary">
                          Loading your current sales representatives before confirming renewal seats…
                        </div>
                      )}

                      {needsRenewalSeatSelection && (
                        <div className="p-4 sm:p-5 rounded-2xl border border-amber-300 bg-amber-50/70 dark:bg-amber-950/20 space-y-3">
                          <div>
                            <h3 className="text-xs font-black text-text-primary">
                              Choose who keeps access next term
                            </h3>
                            <p className="text-[11px] text-text-secondary mt-1">
                              Select {planBundle.totalSeats} of {renewalEligibleSeatUsers.length} sales representatives. Anyone left unchecked keeps access through the current plan end date, then access pauses. Their account and data are kept.
                              {organization?.subscriptionEndDate && (
                                <> Current term ends {new Date(organization.subscriptionEndDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.</>
                              )}
                            </p>
                          </div>
                          <div className="text-[11px] font-bold text-text-primary">
                            Selected: {selectedEligibleRenewalUserIds.length} / {planBundle.totalSeats}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {renewalEligibleSeatUsers.map((member) => {
                              const isSelected = selectedEligibleRenewalUserIds.includes(member.id);
                              const isDisabled = !isSelected && selectedEligibleRenewalUserIds.length >= planBundle.totalSeats;
                              return (
                                <button
                                  key={member.id}
                                  type="button"
                                  aria-pressed={isSelected}
                                  disabled={isDisabled}
                                  onClick={() => {
                                    setRenewalSeatSelectionTouched(true);
                                    setSelectedRenewalSeatUserIds((prev) =>
                                      prev.includes(member.id)
                                        ? prev.filter((id) => id !== member.id)
                                        : [...prev, member.id]
                                    );
                                  }}
                                  className={`p-3 rounded-xl border text-left flex items-start justify-between gap-2 disabled:opacity-50 ${isSelected ? "border-pilot-blue bg-bg-card ring-2 ring-pilot-blue/20" : "border-border-main bg-bg-card/70"}`}
                                >
                                  <span className="min-w-0">
                                    <span className="block text-xs font-bold text-text-primary truncate">{member.name}</span>
                                    <span className="block text-[11px] text-text-secondary truncate">{member.email}</span>
                                    {member.seatAccessPaused && (
                                      <span className="block text-[10px] font-semibold text-amber-700 mt-1">Access currently paused</span>
                                    )}
                                  </span>
                                  <span className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${isSelected ? "bg-pilot-blue border-pilot-blue text-white" : "border-border-main"}`}>
                                    {isSelected && <Check className="w-3 h-3" />}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {planSelectableAddons.length > 0 && (
                        <div className="p-4 sm:p-5 rounded-2xl bg-bg-secondary/50 border border-border-main space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Sparkles className="w-4 h-4 text-pilot-blue" />
                              <span className="text-xs font-bold text-text-primary">
                                Add-ons for this plan term ({activePlanMonths} months)
                              </span>
                            </div>
                            <span className="text-[11px] text-text-secondary">
                              Billed with your plan
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {planSelectableAddons.map((addon) => {
                              const isSelected = selectedPlanAddonIds.includes(
                                addon.id
                              );
                              const termAddonPrice =
                                Math.round(
                                  Number(addon.price || 0) *
                                    activePlanMonths *
                                    100
                                ) / 100;
                              return (
                                <button
                                  key={addon.id}
                                  type="button"
                                  aria-pressed={isSelected}
                                  onClick={() => {
                                    setSelectedPlanAddonIdsTouched(true);
                                    setSelectedPlanAddonIds((prev) =>
                                      prev.includes(addon.id)
                                        ? prev.filter((id) => id !== addon.id)
                                        : [...prev, addon.id]
                                    );
                                  }}
                                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-2 ${
                                    isSelected
                                      ? "border-pilot-blue bg-bg-card ring-2 ring-pilot-blue/20"
                                      : "border-border-main bg-bg-card/60 hover:bg-bg-card"
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-text-primary truncate">
                                      {addon.title}
                                    </div>
                                    <div className="text-[11px] text-text-secondary">
                                      +{formatCurrency(termAddonPrice)} (₹
                                      {Number(addon.price || 0).toLocaleString(
                                        "en-IN"
                                      )}
                                      /mo)
                                    </div>
                                    {isAddonActive(addon.id) && (
                                      <div className="mt-1 text-[10px] font-semibold text-teal-700">
                                        Currently active · included when selected
                                      </div>
                                    )}
                                  </div>
                                  <span
                                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                                      isSelected
                                        ? "bg-pilot-blue border-pilot-blue text-white"
                                        : "border-border-main bg-bg-main"
                                    }`}
                                  >
                                    {isSelected && <Check className="w-3 h-3" />}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Features & Add-ons */}
              {activeTab === "addons" && (() => {
                const displayedAddons =
                  lockedTab === "addons"
                    ? requestedAddon
                      ? [requestedAddon]
                      : []
                    : catalogAddons;

                return (
                <div className="space-y-4">
                  {displayedAddons.length === 0 && !missingOrInvalidAddon && !pricingLoading && (
                    <p className="py-8 text-center text-sm text-text-secondary">No add-ons are available right now. Please check back later.</p>
                  )}
                  {missingOrInvalidAddon ? (
                    <div className="p-6 sm:p-8 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-600 flex items-center justify-center mx-auto">
                        <AlertCircle className="w-6 h-6" />
                      </div>
                      <h3 className="text-base font-black text-text-primary">
                        {initialSelection ? "Invalid Add-on Selected" : "No Add-on Selected"}
                      </h3>
                      <p className="text-xs text-text-secondary max-w-md mx-auto leading-relaxed">
                        {initialSelection
                          ? `The add-on "${initialSelection}" could not be found. Please return to Billing and choose a valid add-on.`
                          : "Please select an add-on from Billing or the sidebar before proceeding to checkout."}
                      </p>
                      <button
                        type="button"
                        onClick={() => (onCancel ? onCancel() : navigate("/billing"))}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-pilot-blue hover:bg-pilot-blue-hover text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Back to Billing</span>
                      </button>
                    </div>
                  ) : !hasActivePlan ? (
                    <div className="p-6 sm:p-8 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-600 flex items-center justify-center mx-auto">
                        <Lock className="w-6 h-6" />
                      </div>
                      <h3 className="text-base font-black text-text-primary">
                        Active Paid Plan Required for Add-ons
                      </h3>
                      <p className="text-xs text-text-secondary max-w-md mx-auto leading-relaxed">
                        {organization?.isTrial
                          ? "Paid add-ons become available after you activate a quarterly or yearly subscription plan."
                          : "Your organization needs an active quarterly or yearly subscription to purchase modular add-ons."}
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            lockedTab ? navigate("/billing/extend") : setActiveTab("plans")
                          }
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-pilot-blue hover:bg-pilot-blue-hover text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>Choose a Subscription Plan</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => (onCancel ? onCancel() : navigate("/billing"))}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border-main text-xs font-bold text-text-secondary hover:text-text-primary hover:bg-bg-secondary transition-colors cursor-pointer"
                        >
                          <span>Back to Billing</span>
                        </button>
                      </div>
                    </div>
                  ) : requestedAddonAlreadyActive ? (
                    <div className="p-8 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-3">
                      <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-600 flex items-center justify-center mx-auto">
                        <Check className="w-6 h-6" />
                      </div>
                      <h3 className="text-base font-black text-text-primary">
                        {requestedAddon.title} Is Already Active
                      </h3>
                      <p className="text-xs text-text-secondary max-w-md mx-auto">
                        Your organization already has this add-on enabled on your current plan.
                      </p>
                      <button
                        type="button"
                        onClick={() => (onCancel ? onCancel() : navigate("/billing"))}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-pilot-blue hover:bg-pilot-blue-hover text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Back to Billing</span>
                      </button>
                    </div>
                  ) : catalogAddons.length === 0 && !pricingLoading ? (
                    <p className="py-8 text-center text-sm text-text-secondary">Add-ons are not available right now. Please check back later.</p>
                  ) : availableAddons.length === 0 && lockedTab !== "addons" ? (
                    <div className="p-8 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2">
                      <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-600 flex items-center justify-center mx-auto">
                        <Check className="w-6 h-6" />
                      </div>
                      <h3 className="text-base font-black text-text-primary">
                        All Features &amp; Add-ons Active
                      </h3>
                      <p className="text-xs text-text-secondary">
                        Your organization already has every available add-on
                        enabled.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
                        <span>
                          {lockedTab === "addons"
                            ? "The monthly rate is prorated for the time left in your plan. "
                            : "Add-ons use a monthly rate and follow your plan renewal date. "}
                        </span>
                        {pricingLoading && (
                          <span className="inline-flex items-center gap-1 text-[11px]">
                            <RefreshCw className="w-3 h-3 animate-spin" />
                            Syncing catalog…
                          </span>
                        )}
                      </div>

                      <div className={`grid grid-cols-1 ${lockedTab === "addons" ? "" : "md:grid-cols-2"} gap-4`}>
                        {displayedAddons.map((addon) => {
                          const alreadyActive = isAddonActive(addon.id);
                          const isSelected = selectedAddonIds.includes(addon.id);
                          const IconComp = ADDON_ICONS[addon.id] || Sparkles;
                          const quote = addonQuotes[addon.id];
                          const monthlyPrice = Number(addon.price || 0);

                          return (
                            <button
                              key={addon.id}
                              type="button"
                              disabled={alreadyActive}
                              aria-pressed={isSelected}
                              onClick={() => handleToggleAddon(addon.id)}
                              className={`text-left p-5 rounded-2xl border transition-all flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pilot-blue ${
                                alreadyActive
                                  ? "border-emerald-500/30 bg-emerald-500/5 opacity-80 cursor-not-allowed"
                                  : isSelected
                                  ? "border-pilot-blue ring-2 ring-pilot-blue/20 bg-pilot-blue/5 cursor-pointer"
                                  : "border-border-main hover:border-pilot-blue/40 bg-bg-card cursor-pointer"
                              }`}
                            >
                              <div>
                                <div className="flex items-start justify-between gap-3 mb-2.5">
                                  <div className="flex items-center gap-2.5">
                                    <div className="p-2 rounded-xl bg-pilot-blue/10 text-pilot-blue shrink-0">
                                      <IconComp className="w-4 h-4" />
                                    </div>
                                    <div>
                                      <h3 className="font-black text-text-primary text-sm">
                                        {addon.title}
                                      </h3>
                                      <div className="text-[11px] font-bold text-text-secondary">
                                        ₹
                                        {Number(monthlyPrice).toLocaleString(
                                          "en-IN"
                                        )}{" "}
                                        / month
                                      </div>
                                    </div>
                                  </div>

                                  {alreadyActive ? (
                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-500/15 text-emerald-600 shrink-0">
                                      Active
                                    </span>
                                  ) : (
                                    <div
                                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                                        isSelected
                                          ? "bg-pilot-blue border-pilot-blue text-white"
                                          : "border-border-main bg-bg-card"
                                      }`}
                                    >
                                      {isSelected && (
                                        <Check className="w-3.5 h-3.5" />
                                      )}
                                    </div>
                                  )}
                                </div>

                                <p className="text-xs text-text-secondary mb-3 leading-relaxed">
                                  {addon.description}
                                </p>

                                {isSelected && quote && (
                                  <div className="mb-3 px-3 py-2 rounded-xl bg-pilot-blue/10 border border-pilot-blue/20 text-[11px] text-text-primary flex items-center justify-between">
                                    <span>
                                      Prorated ({quote.daysCovered} days)
                                    </span>
                                    <span className="font-black">
                                      {formatCurrency(quote.baseAmount)} + GST
                                    </span>
                                  </div>
                                )}
                              </div>

                              <ul className="space-y-1.5 text-[11px] text-text-primary/85 border-t border-border-main pt-3">
                                {(addon.features || []).map((f, i) => (
                                  <li
                                    key={i}
                                    className="flex items-center gap-1.5"
                                  >
                                    <Check className="w-3 h-3 text-pilot-blue shrink-0" />
                                    <span>{f}</span>
                                  </li>
                                ))}
                              </ul>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
                );
              })()}

              {/* Tab 3: Additional Sales Reps */}
              {activeTab === "extra_reps" && (
                !hasActivePlan ? (
                  <div className="p-6 sm:p-8 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-600 flex items-center justify-center mx-auto">
                      <Lock className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-black text-text-primary">
                      Active Paid Plan Required for Extra Seats
                    </h3>
                    <p className="text-xs text-text-secondary max-w-md mx-auto leading-relaxed">
                      {organization?.isTrial
                        ? "Additional sales rep seats are available after you upgrade from your free trial to a quarterly or yearly subscription plan."
                        : "Your organization needs an active quarterly or yearly subscription to purchase additional sales rep seats."}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          lockedTab
                            ? navigate("/billing/extend", { state: location.state })
                            : setActiveTab("plans")
                        }
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-pilot-blue hover:bg-pilot-blue-hover text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>Choose a Subscription Plan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => (onCancel ? onCancel() : navigate("/billing"))}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border-main text-xs font-bold text-text-secondary hover:text-text-primary hover:bg-bg-secondary transition-colors cursor-pointer"
                      >
                        <span>Back to Billing</span>
                      </button>
                    </div>
                  </div>
                ) : (
                <div className="space-y-5">
                  <div className="p-5 rounded-2xl bg-bg-secondary/50 border border-border-main space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-pilot-blue/10 text-pilot-blue flex items-center justify-center shrink-0">
                          <Users className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-sm font-black text-text-primary">
                            Purchase Additional Sales Rep Seats
                          </h3>
                          <p className="text-xs text-text-secondary mt-0.5">
                            Current Organization Seats:{" "}
                            <strong className="text-text-primary">
                              {organization?.seats || 1}
                            </strong>{" "}
                            • Seats are added immediately upon payment.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <button
                          type="button"
                          aria-label="Decrease seats"
                          onClick={() =>
                            setExtraRepsToBuy((p) => Math.max(1, p - 1))
                          }
                          disabled={extraRepsToBuy <= 1}
                          className="w-9 h-9 rounded-xl border border-border-main bg-bg-card flex items-center justify-center text-text-primary disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="min-w-20 text-center text-sm font-black text-pilot-blue">
                          +{extraRepsToBuy} Rep{extraRepsToBuy > 1 ? "s" : ""}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase seats"
                          onClick={() => setExtraRepsToBuy((p) => p + 1)}
                          className="w-9 h-9 rounded-xl border border-border-main bg-bg-card flex items-center justify-center text-text-primary cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {pausedRenewalSeatUsers.length > 0 && (
                      <div className="p-4 rounded-2xl border border-amber-300 bg-amber-50/70 dark:bg-amber-950/20 space-y-3">
                        <div>
                          <h3 className="text-xs font-black text-text-primary">
                            Restore access for a paused member
                          </h3>
                          <p className="text-[11px] text-text-secondary mt-1">
                            You can choose up to {extraRepsToBuy} paused member{extraRepsToBuy === 1 ? "" : "s"} to restore with the seat purchase. Their existing account and data are kept.
                          </p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {pausedRenewalSeatUsers.map((member) => {
                            const isSelected = selectedRestoreSeatUserIds.includes(member.id);
                            const isDisabled = !isSelected && selectedRestoreSeatUserIds.length >= extraRepsToBuy;
                            return (
                              <button
                                key={member.id}
                                type="button"
                                aria-pressed={isSelected}
                                disabled={isDisabled}
                                onClick={() =>
                                  setRestoreSeatUserIds((prev) =>
                                    prev.includes(member.id)
                                      ? prev.filter((id) => id !== member.id)
                                      : [...prev, member.id]
                                  )
                                }
                                className={`p-3 rounded-xl border text-left flex items-start justify-between gap-2 disabled:opacity-50 ${isSelected ? "border-pilot-blue bg-bg-card ring-2 ring-pilot-blue/20" : "border-border-main bg-bg-card/70"}`}
                              >
                                <span className="min-w-0">
                                  <span className="block text-xs font-bold text-text-primary truncate">{member.name}</span>
                                  <span className="block text-[11px] text-text-secondary truncate">{member.email}</span>
                                </span>
                                <span className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${isSelected ? "bg-pilot-blue border-pilot-blue text-white" : "border-border-main"}`}>
                                  {isSelected && <Check className="w-3 h-3" />}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {extraRepCycleOptions.map((cycle) => (
                        <button
                          key={cycle.id}
                          type="button"
                          aria-pressed={extraRepCycle === cycle.id}
                          onClick={() => setExtraRepCycle(cycle.id)}
                          className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                            extraRepCycle === cycle.id
                              ? "border-pilot-blue bg-bg-card ring-2 ring-pilot-blue/20"
                              : "border-border-main bg-bg-card/60"
                          }`}
                        >
                          <div className="text-xs font-bold text-text-primary">
                            {cycle.label}
                          </div>
                          <div className="text-base font-black text-pilot-blue mt-1">
                            {quoteLoading
                              ? "Calculating…"
                              : seatQuote
                              ? `${formatCurrency(seatQuote.unitBaseAmount)} / rep`
                              : `₹${cycle.price.toLocaleString("en-IN")} / rep`}
                          </div>
                          <div className="text-[11px] text-text-secondary">
                            {seatQuote
                              ? `Prorated for ${seatQuote.daysCovered} days (full term ₹${cycle.price.toLocaleString("en-IN")})`
                              : cycle.sub}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                )
              )}

          </div>

          {/* Compact Billing Contact Card (hidden when purchase is unavailable) */}
          {flowState.showPaymentControls && (
            <div className="bg-bg-card border border-border-main rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-pilot-blue shrink-0" />
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-text-primary">
                    Billing &amp; Invoice Contact
                  </h3>
                  {!showBillingForm && (
                    <p className="text-xs text-text-secondary mt-0.5">
                      {customerName || "SalesBuster Org"} • {customerEmail} •{" "}
                      {customerPhone}
                    </p>
                  )}
                </div>
              </div>
              {isEmailValid && isPhoneValid && (
                <button
                  type="button"
                  onClick={() => setEditingContact((prev) => !prev)}
                  className="px-3 py-1.5 rounded-xl border border-border-main text-[11px] font-bold text-text-secondary hover:text-text-primary hover:bg-bg-secondary transition-colors cursor-pointer shrink-0"
                >
                  {showBillingForm ? "Done" : "Edit"}
                </button>
              )}
            </div>

            {showBillingForm && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <div>
                  <label
                    htmlFor="checkout-customer-name"
                    className="block text-[11px] font-semibold text-text-secondary mb-1.5"
                  >
                    Full Name / Organization
                  </label>
                  <input
                    id="checkout-customer-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="SalesBuster Org"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-border-main bg-bg-main text-text-primary focus:outline-none focus:ring-2 focus:ring-pilot-blue"
                  />
                </div>
                <div>
                  <label
                    htmlFor="checkout-customer-email"
                    className="block text-[11px] font-semibold text-text-secondary mb-1.5"
                  >
                    Billing Email *
                  </label>
                  <input
                    id="checkout-customer-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="billing@example.com"
                    className={`w-full px-3.5 py-2.5 text-xs rounded-xl border bg-bg-main text-text-primary focus:outline-none focus:ring-2 ${
                      customerEmail && !isEmailValid
                        ? "border-rose-400 focus:ring-rose-500"
                        : "border-border-main focus:ring-pilot-blue"
                    }`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="checkout-customer-phone"
                    className="block text-[11px] font-semibold text-text-secondary mb-1.5"
                  >
                    Billing Phone Number *
                  </label>
                  <input
                    id="checkout-customer-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={customerPhone}
                    onChange={(e) =>
                      setCustomerPhone(
                        e.target.value.replace(/\D/g, "").slice(0, 10)
                      )
                    }
                    placeholder="9876543210"
                    className={`w-full px-3.5 py-2.5 text-xs rounded-xl border bg-bg-main text-text-primary focus:outline-none focus:ring-2 ${
                      customerPhone && !isPhoneValid
                        ? "border-rose-400 focus:ring-rose-500"
                        : "border-border-main focus:ring-pilot-blue"
                    }`}
                  />
                  {customerPhone && !isPhoneValid && (
                    <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                      Enter a valid 10-digit mobile number starting with 6-9.
                    </p>
                  )}
                </div>
              </div>
            )}
            </div>
          )}
        </div>

        {/* Right / Sticky Order Summary (hidden when requested purchase is unavailable) */}
        {flowState.showOrderSummary && (
        <aside
          aria-label="Order summary"
          className="bg-bg-card border border-border-main rounded-3xl p-5 sm:p-6 shadow-xs space-y-4 lg:sticky lg:top-6"
        >
          <div className="flex items-center justify-between pb-3 border-b border-border-main">
            <h3 className="text-sm font-black text-text-primary">
              Order Summary
            </h3>
            <button
              type="button"
              onClick={handleResetDraft}
              disabled={loading}
              className="px-2 py-1 rounded-lg text-[11px] font-semibold text-text-secondary hover:text-text-primary hover:bg-bg-secondary transition-colors flex items-center gap-1 cursor-pointer"
              title="Reset selections"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          <div
            aria-live="polite"
            className="space-y-3 text-xs"
          >
            <div className="space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <span className="text-text-secondary">
                  {activeTab === "plans" && activePlan
                    ? `${activePlan.title} (5 seats)`
                    : currentTitle}
                </span>
                <span className="font-bold text-text-primary shrink-0">
                  {(activeTab === "addons" || activeTab === "extra_reps") && quoteLoading
                    ? "Calculating…"
                    : activeTab === "plans"
                    ? formatCurrency(activePlan?.price || 0)
                    : formatCurrency(baseAmount)}
                </span>
              </div>

              {activeTab === "plans" && effectiveAdditionalReps > 0 && (
                <div className="flex items-start justify-between gap-2">
                  <span className="text-text-secondary">
                    +{effectiveAdditionalReps} Extra Sales Rep
                    {effectiveAdditionalReps > 1 ? "s" : ""}
                  </span>
                  <span className="font-bold text-text-primary shrink-0">
                    {formatCurrency(effectiveAdditionalReps * planExtraRepCyclePrice)}
                  </span>
                </div>
              )}

              {activeTab === "plans" &&
                planBundle.addonItems.map((addonItem) => (
                  <div
                    key={addonItem.id}
                    className="flex items-start justify-between gap-2"
                  >
                    <span className="text-text-secondary">
                      + {addonItem.title}
                    </span>
                    <span className="font-bold text-text-primary shrink-0">
                      {formatCurrency(addonItem.termPrice)}
                    </span>
                  </div>
                ))}
            </div>

            <div>
              <div className="text-[11px] text-text-secondary">Term</div>
              <div className="font-semibold text-text-primary mt-0.5">
                {termLabel}
              </div>
            </div>

            {addonCoverageInfo && (
              <div>
                <div className="text-[11px] text-text-secondary">
                  Coverage Period
                </div>
                <div className="font-semibold text-text-primary mt-0.5">
                  {addonCoverageInfo.daysCovered} days through{" "}
                  {new Date(addonCoverageInfo.expiresAt).toLocaleDateString(
                    "en-IN"
                  )}
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-border-main space-y-2">
              <div className="flex justify-between">
                <span className="text-text-secondary">Subtotal</span>
                <span className="font-semibold text-text-primary">
                  {(activeTab === "addons" || activeTab === "extra_reps") && quoteLoading
                    ? "Calculating…"
                    : formatCurrency(baseAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">
                  GST ({gstRatePercent}%)
                </span>
                <span className="font-semibold text-pilot-blue">
                  {(activeTab === "addons" || activeTab === "extra_reps") && quoteLoading
                    ? "Calculating…"
                    : formatCurrency(gstAmount)}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-border-main">
                <span className="font-black text-text-primary text-sm">
                  Total Due
                </span>
                <span className="text-xl font-black text-text-primary">
                  {(activeTab === "addons" || activeTab === "extra_reps") && quoteLoading
                    ? "Calculating…"
                    : formatCurrency(totalPayable)}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={handlePayNow}
              disabled={!canProceedFromStep1 || loading || trialLoading}
              className="w-full px-5 py-3 text-xs font-bold rounded-xl bg-pilot-blue hover:bg-pilot-blue-hover text-white shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>
                    {checkoutPhase === "opening_checkout"
                      ? "Opening secure payment…"
                      : "Preparing secure checkout…"}
                  </span>
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4" />
                  <span>{`Pay ${formatCurrency(totalPayable)}`}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {activeTab === "plans" &&
              !organization?.trialStartDate &&
              !organization?.isTrial && (
                <button
                  type="button"
                  disabled={loading || trialLoading}
                  onClick={handleStartTrial}
                  className="w-full px-4 py-2.5 text-xs font-bold rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {trialLoading
                    ? "Starting Trial..."
                    : "Start 3-Day Free Trial"}
                </button>
              )}

            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="w-full px-4 py-2 rounded-xl border border-border-main text-xs font-bold text-text-secondary hover:text-text-primary hover:bg-bg-secondary transition-colors cursor-pointer"
              >
                {cancelLabel}
              </button>
            )}
          </div>

          <div className="p-3 rounded-2xl bg-bg-secondary/60 border border-border-main flex items-start gap-2.5 text-[11px] text-text-secondary">
            <Lock className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Payments are processed securely via Cashfree. Tax invoices are
              generated automatically upon confirmation.
            </span>
          </div>
        </aside>
        )}
      </div>
    </div>
  );
}
