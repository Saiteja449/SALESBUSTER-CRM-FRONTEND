import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  canPurchaseExtraSeats,
  getCheckoutFlowState,
  calculatePlanBundleTotals,
} from "../billingPermissions.js";
import {
  Check,
  Shield,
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
  PhoneCall,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import {
  initiateCashfreeCheckout,
  getAuthToken,
  saveActiveCheckoutOrder,
  clearActiveCheckoutOrder,
} from "../cashfreeCheckout.js";
import { API_BASE_URL, API_ENDPOINTS } from "../../../shared/lib/constants.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { formatAddonDate, getOrgAddonTimeline, getRenewalAddonStart, hasPreviouslySelectedAddon, isOrgAddonActive } from "../addons.js";
import { useLiveOrganization } from "../../auth/useLiveOrganization.js";
import LiveOrganizationStatus from "../../../shared/components/LiveOrganizationStatus.jsx";

const ADDON_ICONS = {
  whatsapp_campaigns: Send,
  target_intelligence: Brain,
  bi_analyst: Bot,
  instagram_automation: FaInstagram,
  extra_app_connections: Sparkles,
  marketing_roi: TrendingUp,
  call_recording_analysis: PhoneCall,
};

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

import CallRecordingSeats, { CALL_RECORDING_ADDON } from "./CallRecordingSeats.jsx";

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
  const liveOrganization = useLiveOrganization();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    user,
    organization,
    currentUser,
    allUsers = [],
    usersFetchStatus,
    fetchUsers,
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

  const [editingContact, setEditingContact] = useState(true);
  const [activeTab, setActiveTab] = useState(resolveInitialTab);
  const [channelOptions, setChannelOptions] = useState(null);
  const [channelError, setChannelError] = useState("");
  const [channelReload, setChannelReload] = useState(0);
  const [renewalChannel, setRenewalChannel] = useState("");
  const organizationId = organization?._id || organization?.id;
  useEffect(() => {
    if (activeTab !== "plans" || !organizationId) return;
    const controller = new AbortController();
    const token = getAuthToken();
    setChannelOptions(null);
    setChannelError("");
    axios.get(API_ENDPOINTS.PAYMENT.RENEWAL_CHANNELS, {
      signal: controller.signal,
      ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
    }).then(({ data }) => setChannelOptions(data)).catch((error) => {
      if (!axios.isCancel(error)) setChannelError(error.response?.data?.message || "Could not load connected channels. Refresh to try again.");
    });
    return () => controller.abort();
  }, [activeTab, organizationId, channelReload]);
  const [planStep, setPlanStep] = useState(() => {
    const saved = Number(initialDraft?.planStep);
    return saved >= 1 && saved <= 4 ? saved : 1;
  });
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
  const [selectedPlanAddonIds, setSelectedPlanAddonIds] = useState([]);
  const [selectedPlanAddonIdsTouched, setSelectedPlanAddonIdsTouched] =
    useState(false);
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
    gstRate: null,
    extraRepMonthlyPriceYearly: null,
    extraRepMonthlyPriceQuarterly: null,
    addons: null,
  });
  const [pricingLoading, setPricingLoading] = useState(true);
  const [pricingError, setPricingError] = useState("");

  const [addonQuotes, setAddonQuotes] = useState({});
  const [recordingUserIds, setRecordingUserIds] = useState(() =>
    Array.isArray(initialDraft?.recordingUserIds) ? initialDraft.recordingUserIds : []
  );
  const [planRecordingUserIds, setPlanRecordingUserIds] = useState([]);
  const [planRecordingUserIdsTouched, setPlanRecordingUserIdsTouched] = useState(false);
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
      setPlanStep(1);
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
            gstRate: typeof d.config.gstRate === "number" ? d.config.gstRate : null,
            extraRepMonthlyPriceYearly: Number.isFinite(Number(d.config.extraRepMonthlyPriceYearly)) ? Number(d.config.extraRepMonthlyPriceYearly) : null,
            extraRepMonthlyPriceQuarterly: Number.isFinite(Number(d.config.extraRepMonthlyPriceQuarterly)) ? Number(d.config.extraRepMonthlyPriceQuarterly) : null,
            addons: Array.isArray(d.config.addons) ? d.config.addons : null,
            plans: Array.isArray(d.config.planCatalog)
              ? d.config.planCatalog
              : null,
          });
          setPricingError("");
        } else if (!cancelled) {
          setPricingError(d?.message || "Pricing is currently unavailable. Please try again.");
        }
      })
      .catch((err) => {
        if (!cancelled) setPricingError(err?.message || "Pricing is currently unavailable. Please try again.");
      })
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
          member.status !== "inactive" &&
          !member.manualSeatAccessPaused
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
      catalogAddons.filter((a) => hasActivePlan && (a.id === CALL_RECORDING_ADDON || !isAddonActive(a.id))),
    [catalogAddons, hasActivePlan, isAddonActive]
  );

  // Ensure selectedAddonIds only contains valid available add-ons (require explicit user choice)
  useEffect(() => {
    if (activeTab !== "addons" || !hasActivePlan || pricingLoading) return;
    setSelectedAddonIds((prev) =>
      prev.filter((id) => availableAddons.some((addon) => addon.id === id))
    );
  }, [activeTab, hasActivePlan, availableAddons, pricingLoading]);

  // Persist draft in sessionStorage
  useEffect(() => {
    try {
      sessionStorage.setItem(
        draftKey,
        JSON.stringify({
          activeTab,
          planStep,
          selectedPlanId,
          selectedAddonIds,
          recordingUserIds,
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
    planStep,
    selectedPlanId,
    selectedAddonIds,
    recordingUserIds,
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
    setAddonQuotes({});

    const token = getAuthToken();
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    Promise.all(
      selectedAddonIds.map((addonId) =>
        axios
          .post(API_ENDPOINTS.PAYMENT.ADDON_QUOTE, {
            addonId,
            ...(addonId === CALL_RECORDING_ADDON && { recordingUserIds }),
          }, { headers })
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
  }, [activeTab, hasActivePlan, selectedAddonIds, recordingUserIds]);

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

  const gstRatePercent = pricingConfig.gstRate;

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
    Boolean(requestedAddon) && requestedAddon.id !== CALL_RECORDING_ADDON && hasActivePlan && isAddonActive(requestedAddon.id);

  const flowState = getCheckoutFlowState({
    organization,
    activeTab,
    lockedTab,
    hasActivePlan,
    hasSelectedPlan: Boolean(activePlan),
    missingOrInvalidAddon,
    requestedAddonAlreadyActive,
  });

  // Keep all add-ons (including AI Call Recording) selectable during plan checkout and renewal.
  const planSelectableAddons = useMemo(() => catalogAddons, [catalogAddons]);

  const previousRecordingRepIds = useMemo(() => {
    const grants = Array.isArray(organization?.addonEntitlements)
      ? organization.addonEntitlements.filter((g) => g?.addonId === CALL_RECORDING_ADDON)
      : [];
    const seen = [
      ...(organization?.callRecordingUserIds || []).map(String),
      ...grants.flatMap((g) => (g?.userIds || []).map(String)),
    ];
    const eligible = new Set(renewalEligibleSeatUsers.map((m) => String(m.id)));
    return [...new Set(seen)].filter((id) => eligible.has(id));
  }, [organization, renewalEligibleSeatUsers]);

  useEffect(() => {
    if (planRecordingUserIdsTouched) return;
    if (previousRecordingRepIds.length > 0) {
      setPlanRecordingUserIds(previousRecordingRepIds);
    }
  }, [previousRecordingRepIds, planRecordingUserIdsTouched]);

  const planRecordingUserIdsForOrder = useMemo(() => {
    const eligible = new Set(renewalEligibleSeatUsers.map((m) => String(m.id)));
    return [...new Set(planRecordingUserIds.map(String))].filter((id) => eligible.has(id));
  }, [planRecordingUserIds, renewalEligibleSeatUsers]);

  // Carry active add-ons into an active plan's renewal by default.
  // An expired plan starts with no add-ons unless the customer explicitly selects them.
  useEffect(() => {
    if (selectedPlanAddonIdsTouched) return;
    setSelectedPlanAddonIds(
      (hasActivePlan ? planSelectableAddons : [])
        .filter((addon) => isAddonActive(addon.id))
        .map((addon) => addon.id)
    );
  }, [hasActivePlan, planSelectableAddons, isAddonActive, selectedPlanAddonIdsTouched]);

  const effectivePlanAddons = useMemo(
    () =>
      flowState.canConfigurePlanExtras
        ? planSelectableAddons
            .filter((a) => selectedPlanAddonIds.includes(a.id))
            .map((a) =>
              a.id === CALL_RECORDING_ADDON
                ? { ...a, quantity: planRecordingUserIdsForOrder.length }
                : a
            )
        : [],
    [flowState.canConfigurePlanExtras, planSelectableAddons, selectedPlanAddonIds, planRecordingUserIdsForOrder.length]
  );
  const needsChannelChoice = Boolean(channelOptions?.whatsappConnected && channelOptions?.instagramConnected &&
    !effectivePlanAddons.some((addon) => addon.id === "extra_app_connections"));
  const renewalAddonStart = getRenewalAddonStart(organization);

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

  const needsSeatRoster = Boolean(organization && flowState.canConfigurePlanExtras);
  useEffect(() => {
    if (needsSeatRoster && usersFetchStatus === "idle") {
      fetchUsers();
    }
  }, [needsSeatRoster, usersFetchStatus, fetchUsers]);
  const isSeatRosterLoading = needsSeatRoster && ["idle", "loading"].includes(usersFetchStatus);
  const isSeatRosterUnavailable = needsSeatRoster && usersFetchStatus === "error";
  const needsRenewalSeatSelection =
    flowState.canConfigurePlanExtras &&
    !isSeatRosterLoading &&
    renewalEligibleSeatUsers.length > planBundle.totalSeats;
  const selectedEligibleRenewalUserIds = [...new Set(
    selectedRenewalSeatUserIds.filter(
      (id) => renewalEligibleSeatUsers.some((member) => member.id === id)
    )
  )];
  const renewalSeatSelectionValid =
    !isSeatRosterLoading &&
    !isSeatRosterUnavailable &&
    (!needsRenewalSeatSelection ||
      selectedEligibleRenewalUserIds.length === planBundle.totalSeats);
  const renewalSeatUserIdsForOrder = needsRenewalSeatSelection
    ? selectedEligibleRenewalUserIds
    : renewalEligibleSeatUsers.map((member) => member.id);
  const pausedRenewalSeatUsers = allUsers.filter(
    (member) => member.role === "Sales Representative" && member.status !== "inactive" && member.seatAccessPaused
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
      gstAmount = Math.round(
        quoteList.reduce((sum, q) => sum + Number(q.gstAmount || 0), 0) * 100
      ) / 100;
      totalPayable = Math.round(
        quoteList.reduce((sum, q) => sum + Number(q.totalAmount || 0), 0) * 100
      ) / 100;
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
    selectedAddonIds.every((id) => Boolean(addonQuotes[id])) &&
    (!selectedAddonIds.includes(CALL_RECORDING_ADDON) || recordingUserIds.length > 0);

  const canProceedFromStep1 =
    activeTab === "plans"
      ? Boolean(activePlan) &&
        Number.isFinite(Number(activePlan.price)) &&
        pricingConfig.gstRate != null &&
        renewalSeatSelectionValid &&
        !pricingLoading &&
        !pricingError
      : activeTab === "addons"
      ? hasActivePlan &&
        selectedAddonIds.length > 0 &&
        !pricingLoading &&
        !pricingError &&
        !quoteLoading &&
        allAddonsQuoted &&
        !quoteError
      : hasActivePlan &&
        extraRepsToBuy >= 1 &&
        !pricingLoading &&
        !pricingError &&
        selectedRestoreSeatUserIds.length <= extraRepsToBuy &&
        !quoteLoading &&
        Boolean(seatQuote) &&
        !quoteError;

  const isNameValid = Boolean(customerName.trim());
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim());
  const isPhoneValid = /^[6-9]\d{9}$/.test(customerPhone.trim());

  const validateBillingDetails = () => {
    if (!isNameValid) {
      setErrorMessage("Please provide the billing name.");
      return false;
    }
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
    if (lockedTab === "addons") return;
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
    setPlanStep(1);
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
    if (activeTab === "plans" && needsChannelChoice && !renewalChannel) {
      setPlanStep(4);
      setErrorMessage("Choose which channel should stay active for the renewed plan.");
      return;
    }
    if (activeTab === "plans" && !renewalSeatSelectionValid) {
      setPlanStep(3);
      setErrorMessage("Confirm the required number of sales representatives before paying.");
      return;
    }
    if (
      activeTab === "plans" &&
      selectedPlanAddonIds.includes(CALL_RECORDING_ADDON) &&
      planRecordingUserIdsForOrder.length === 0
    ) {
      setPlanStep(2);
      setErrorMessage("Select at least one sales representative for AI Call Recording, or uncheck the add-on.");
      return;
    }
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
        recordingUserIds:
          activeTab === "plans"
            ? selectedPlanAddonIds.includes(CALL_RECORDING_ADDON)
              ? planRecordingUserIdsForOrder
              : []
            : selectedAddonIds.includes(CALL_RECORDING_ADDON)
            ? recordingUserIds
            : [],
        additionalReps:
          activeTab === "plans"
            ? effectiveAdditionalReps
            : activeTab === "extra_reps"
            ? extraRepsToBuy
            : 0,
        renewalSeatUserIds:
          activeTab === "plans" ? renewalSeatUserIdsForOrder : [],
        renewalChannel: activeTab === "plans" && needsChannelChoice ? renewalChannel : null,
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
      const checkoutError = err.response?.data?.message || err.message || "";
      if (activeTab === "plans" && /choose (exactly|no more than).*members|seat selection contains/i.test(checkoutError)) {
        setPlanStep(3);
        await fetchUsers?.().catch(() => {});
      }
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

  if (liveOrganization.status !== "ready") return <LiveOrganizationStatus {...liveOrganization} />;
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

  const showBillingForm = editingContact || !isNameValid || !isEmailValid || !isPhoneValid;
  const isContactValid = isNameValid && isEmailValid && isPhoneValid;
  const isPayDisabled = !canProceedFromStep1 || !isContactValid || loading || trialLoading ||
    (activeTab === "plans" && Boolean(organizationId) && (!channelOptions || (needsChannelChoice && !renewalChannel)));
  const planSteps = ["Plan", "Add-ons", "Seats", "Review", "Done"];
  const activePlanStepIndex = checkoutPhase !== "idle" ? 4 : Math.max(0, Math.min(3, planStep - 1));
  const shouldShowOrderSummary =
    flowState.showOrderSummary && (activeTab !== "plans" || planStep === 4);

  return (
    <div className="space-y-5">
      {/* Ordered Stepper: shown only for Plan / Extend flow */}
      {activeTab === "plans" && (
        <section
          aria-label="Plan checkout steps"
          className="rounded-2xl border border-[#E2E8F0] bg-white px-4 py-4 shadow-sm sm:px-6"
        >
          <ol
            className="grid grid-cols-5 items-start"
            aria-label={`Step ${activePlanStepIndex + 1} of 5`}
          >
            {planSteps.map((step, index) => {
              const stepNumber = index + 1;
              const complete = index < activePlanStepIndex;
              const current = index === activePlanStepIndex;
              const isClickable = index < 4 && !loading;
              return (
                <li
                  key={step}
                  className="relative flex flex-col items-center gap-1.5 text-center text-[11px] font-semibold sm:text-xs"
                >
                  {index < planSteps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-1/2 top-[14px] h-0.5 w-full ${
                        index < activePlanStepIndex ? "bg-[#0B7D61]" : "bg-[#D9E2EF]"
                      }`}
                    />
                  )}
                  <button
                    type="button"
                    disabled={!isClickable}
                    onClick={() => isClickable && setPlanStep(stepNumber)}
                    aria-current={current ? "step" : undefined}
                    className={`relative z-[1] grid h-7 w-7 place-items-center rounded-full border text-[11px] font-bold transition-colors ${
                      complete
                        ? "border-[#0B7D61] bg-[#0B7D61] text-white"
                        : current
                        ? "border-[#0B7D61] bg-white text-[#0F9D78] ring-4 ring-[#D9F5F1]"
                        : "border-[#E2E8F0] bg-white text-slate-500"
                    } ${isClickable ? "cursor-pointer hover:border-[#0B7D61]" : "cursor-default"}`}
                  >
                    {complete ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : stepNumber}
                  </button>
                  <span
                    className={
                      current
                        ? "text-[#0F9D78] font-bold"
                        : complete
                        ? "text-[#172033]"
                        : "text-slate-500"
                    }
                  >
                    {step}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      )}
      {loading && (
        <section role="status" aria-live="polite" className="flex items-center gap-3 rounded-2xl border border-[#B8D7F4] bg-[#EEF6FF] px-4 py-3 text-[#183B63]">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#168DAD] shadow-sm"><RefreshCw className="h-5 w-5 animate-spin" aria-hidden="true" /></span>
          <span><strong className="block text-sm">Preparing secure checkout</strong><span className="mt-0.5 block text-xs text-slate-600">Your order is being created securely. Keep this page open while we connect to Cashfree.</span></span>
        </section>
      )}
      {/* Error Banner */}
      {(errorMessage || quoteError || pricingError || (activeTab === "plans" && !pricingLoading && pricingConfig.gstRate == null)) && (
        <div
          role="alert"
          aria-live="polite"
          className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-3"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="flex-1 space-y-2">
            <div>
              <p className="font-bold">Action Required</p>
              <p className="mt-0.5">{errorMessage || quoteError || pricingError || "Plan tax details are unavailable. Please refresh pricing before continuing."}</p>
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
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 xl:gap-5 items-start">
        {/* Left / Primary Content */}
        <div
          className={`space-y-6 ${
            shouldShowOrderSummary ? "lg:col-span-3" : "lg:col-span-5"
          }`}
        >
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-6 shadow-sm space-y-5">
              {/* Tab 1: Plans & Extensions (Ordered Steps 1 → 4) */}
              {activeTab === "plans" && (
                <div className="space-y-5">
                  {hasActivePlan && (
                    <div className="p-4 rounded-xl bg-[#ECFDF8] border border-[#B7EBDC] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="space-y-0.5">
                        <span className="font-extrabold text-[#066D65] uppercase text-[10px] tracking-wider block">
                          Active Subscription:{" "}
                          {orgCurrentCycle === "yearly"
                            ? "Yearly Plan"
                            : "Quarterly Plan"}
                        </span>
                        <p className="text-[#0B4F4A]">
                          Renewing or switching cycles adds to your current end date so no remaining days are lost.
                        </p>
                      </div>
                      {organization?.subscriptionEndDate && (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#B7EBDC] text-[11px] font-bold text-[#172033] shrink-0">
                          <Calendar className="w-3.5 h-3.5 text-[#0F9D78]" />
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

                  {/* Step 1: Select Plan */}
                  {planStep === 1 && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-base font-extrabold text-[#172033]">
                          1. Choose your plan
                        </h2>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Select a quarterly or yearly subscription plan.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {catalogPlans.length === 0 && !pricingLoading && (
                          <p className="col-span-full py-8 text-center text-sm text-slate-500">
                            Plans are not available right now. Please check back later.
                          </p>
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
                              className={`relative text-left p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F9D78] ${
                                isSelected
                                  ? "border-[#0B7D61] ring-2 ring-[#0F9D78]/20 bg-[#F2FBF9]"
                                  : "border-[#E2E8F0] hover:border-[#0B7D61]/50 bg-white"
                              }`}
                            >
                              <div>
                                {isCurrentOrgPlan ? (
                                  <span className="absolute -top-2.5 right-4 bg-[#0B7D61] text-white text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full shadow-xs">
                                    Current Plan
                                  </span>
                                ) : plan.popular ? (
                                  <span className="absolute -top-2.5 right-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full shadow-xs">
                                    {plan.saveBadge || "Best Value"}
                                  </span>
                                ) : null}

                                <div className="flex items-center justify-between gap-2">
                                  <h3 className="font-extrabold text-[#172033] text-base">
                                    {isCurrentOrgPlan
                                      ? `Renew ${plan.title}`
                                      : plan.title}
                                  </h3>
                                  <div
                                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                                      isSelected
                                        ? "bg-[#0B7D61] border-[#0B7D61] text-white"
                                        : "border-[#E2E8F0]"
                                    }`}
                                  >
                                    {isSelected && <Check className="w-3 h-3" />}
                                  </div>
                                </div>

                                <div className="mt-2.5 mb-1.5 flex items-baseline gap-1.5">
                                  <span className="text-2xl font-black text-[#172033]">
                                    {pricingLoading ? "Loading price…" : formatCurrency(plan.price)}
                                  </span>
                                  <span className="text-xs text-slate-500">
                                    /{plan.period}
                                  </span>
                                </div>

                                <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                                  {plan.description}
                                </p>
                              </div>

                              {/* <ul className="space-y-2 text-xs text-slate-700 border-t border-[#E6EDF7] pt-3">
                                {plan.features.map((f, i) => (
                                  <li key={i} className="flex items-center gap-2">
                                    <Check className="w-3.5 h-3.5 text-[#0F9D78] shrink-0" />
                                    <span>{f}</span>
                                  </li>
                                ))}
                              </ul> */}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex justify-end pt-2">
                        <button
                          type="button"
                          disabled={!activePlan || pricingLoading}
                          onClick={() => setPlanStep(2)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B7D61] hover:bg-[#0B7D61] disabled:opacity-50 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                        >
                          <span>Continue to Add-ons</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Step 2: Optional Add-ons for this Plan Term */}
                  {planStep === 2 && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="text-base font-extrabold text-[#172033]">
                            2. Choose optional add-ons
                          </h2>
                          <p className="text-xs text-slate-600 mt-0.5">
                            Add-ons selected here are billed for your {activePlanMonths}-month plan term.
                          </p>
                        </div>
                        <span className="rounded-full bg-[#F2F6FB] border border-[#E2E8F0] px-3 py-1 text-[11px] font-semibold text-slate-600">
                          {effectivePlanAddons.length} selected
                        </span>
                      </div>

                      {planSelectableAddons.length === 0 ? (
                        <p className="py-6 text-center text-xs text-slate-500 border border-dashed border-[#E2E8F0] rounded-xl">
                          No optional add-ons are available for this plan.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {planSelectableAddons.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {planSelectableAddons.map((addon) => {
                                const isSelected = selectedPlanAddonIds.includes(addon.id);
                                const isRecording = addon.id === CALL_RECORDING_ADDON;
                                const IconComp = ADDON_ICONS[addon.id] || Sparkles;
                                const unitTermPrice =
                                  Math.round(
                                    Number(addon.price || 0) *
                                      activePlanMonths *
                                      100
                                  ) / 100;
                                const termAddonPrice = isRecording
                                  ? Math.round(unitTermPrice * planRecordingUserIdsForOrder.length * 100) / 100
                                  : unitTermPrice;
                                const { expiresAt: addonExpiresAt, upcoming } = getOrgAddonTimeline(organization, addon.id);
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
                                    className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-3 ${
                                      isSelected
                                        ? "border-[#0B7D61] bg-[#F2FBF9] ring-2 ring-[#0F9D78]/15"
                                        : "border-[#E2E8F0] bg-white hover:border-[#0B7D61]/40"
                                    }`}
                                  >
                                    <div className="flex items-start gap-3 min-w-0">
                                      <div className="p-2 rounded-lg bg-[#ECFDF5] text-[#0F9D78] shrink-0">
                                        <IconComp className="w-4 h-4" />
                                      </div>
                                      <div className="min-w-0">
                                        <div className="text-xs font-bold text-[#172033] truncate">
                                          {addon.title}
                                        </div>
                                        <div className="text-[11px] font-semibold text-slate-600 mt-0.5">
                                          {isRecording ? (
                                            <>
                                              +{formatCurrency(unitTermPrice)}/user (₹
                                              {Number(addon.price || 0).toLocaleString("en-IN")}/user/mo)
                                              {isSelected && planRecordingUserIdsForOrder.length > 0 && (
                                                <span className="ml-1 text-[#0F9D78]">
                                                  · {formatCurrency(termAddonPrice)} ({planRecordingUserIdsForOrder.length}{" "}
                                                  {planRecordingUserIdsForOrder.length === 1 ? "rep" : "reps"})
                                                </span>
                                              )}
                                            </>
                                          ) : (
                                            <>
                                              +{formatCurrency(termAddonPrice)} (₹
                                              {Number(addon.price || 0).toLocaleString("en-IN")}/mo)
                                            </>
                                          )}
                                        </div>
                                        {addon.description && (
                                          <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                                            {addon.description}
                                          </p>
                                        )}
                                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                          {upcoming.length > 0 && (
                                            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                                              Scheduled · starts {formatAddonDate(upcoming[0].startsAt)}
                                            </span>
                                          )}
                                          {hasActivePlan && isAddonActive(addon.id) && (
                                            <span className="inline-block rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#0F9D78]">
                                              {isSelected ? "Currently active · selected" : "Currently active · not selected"}
                                            </span>
                                          )}
                                          {!(hasActivePlan && isAddonActive(addon.id)) &&
                                            hasPreviouslySelectedAddon(organization, addon.id) && (
                                            <span className="inline-block rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                                              Previously selected
                                            </span>
                                          )}
                                          {addonExpiresAt && (
                                            <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                              {addonExpiresAt > new Date() ? "Expires " : "Expired "}
                                              {addonExpiresAt.toLocaleDateString("en-IN", {
                                                day: "numeric",
                                                month: "short",
                                                year: "numeric",
                                              })}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                    <span
                                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                                        isSelected
                                          ? "bg-[#0B7D61] border-[#0B7D61] text-white"
                                          : "border-[#E2E8F0] bg-white"
                                      }`}
                                    >
                                      {isSelected && <Check className="w-3 h-3" />}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {selectedPlanAddonIds.includes(CALL_RECORDING_ADDON) && (
                            <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <div className="text-xs font-bold text-[#172033]">
                                    Select sales reps for AI Call Recording
                                  </div>
                                  <p className="text-[11px] text-slate-600 mt-0.5">
                                    Choose which sales representatives should have call recording enabled ({planRecordingUserIdsForOrder.length} selected).
                                  </p>
                                </div>
                                {renewalEligibleSeatUsers.length > 0 && (
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setPlanRecordingUserIdsTouched(true);
                                        setPlanRecordingUserIds(renewalEligibleSeatUsers.map((m) => String(m.id)));
                                      }}
                                      className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                                    >
                                      Select all
                                    </button>
                                    <span className="text-slate-300">·</span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setPlanRecordingUserIdsTouched(true);
                                        setPlanRecordingUserIds([]);
                                      }}
                                      className="text-[11px] font-semibold text-slate-600 hover:underline cursor-pointer"
                                    >
                                      Clear
                                    </button>
                                  </div>
                                )}
                              </div>
                              {isSeatRosterLoading ? (
                                <p className="text-xs text-slate-500">Loading sales representatives…</p>
                              ) : renewalEligibleSeatUsers.length === 0 ? (
                                <p className="text-xs text-slate-500">
                                  No active sales representatives found. Add reps in Team settings to assign recording seats.
                                </p>
                              ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                  {renewalEligibleSeatUsers.map((member) => {
                                    const memberId = String(member.id);
                                    const checked = planRecordingUserIdsForOrder.includes(memberId);
                                    return (
                                      <label
                                        key={memberId}
                                        className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors ${
                                          checked
                                            ? "border-blue-500/40 bg-white text-[#172033]"
                                            : "border-[#E2E8F0] bg-white/70 text-slate-600"
                                        }`}
                                      >
                                        <span className="flex items-center gap-2 min-w-0">
                                          <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() => {
                                              setPlanRecordingUserIdsTouched(true);
                                              setPlanRecordingUserIds((prev) =>
                                                prev.includes(memberId)
                                                  ? prev.filter((id) => id !== memberId)
                                                  : [...prev, memberId]
                                              );
                                            }}
                                            className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                          />
                                          <span className="truncate font-medium">
                                            {member.name || member.email}
                                          </span>
                                        </span>
                                        <span className={`text-[10px] font-semibold shrink-0 ${checked ? "text-emerald-600" : "text-slate-400"}`}>
                                          {checked ? "Enabled" : "Off"}
                                        </span>
                                      </label>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setPlanStep(1)}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-bold text-[#172033] transition-colors cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>Back</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPlanStep(3)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B7D61] hover:bg-[#0B7D61] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                        >
                          <span>Continue to Seats</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Step 3: Extra Sales Rep Seats */}
                  {planStep === 3 && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-base font-extrabold text-[#172033]">
                          3. Sales representative seats
                        </h2>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Your plan includes 5 seats. Add extra seats if your team needs more capacity.
                        </p>
                      </div>

                      <div className="p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-4">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          <div className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5">
                            <span className="block text-[10px] font-medium text-slate-500">Included in plan</span>
                            <strong className="mt-0.5 block text-sm font-extrabold text-[#172033]">5 seats</strong>
                          </div>
                          <div className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5">
                            <span className="block text-[10px] font-medium text-slate-500">Currently licensed</span>
                            <strong className="mt-0.5 block text-sm font-extrabold text-[#172033]">{previousSeatCount} seats</strong>
                          </div>
                          <div className="rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] px-3 py-2.5 col-span-2 sm:col-span-1">
                            <span className="block text-[10px] font-medium text-[#066D65]">Renewing total</span>
                            <strong className="mt-0.5 block text-sm font-extrabold text-[#066D65]">{planBundle.totalSeats} seats</strong>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                          <div>
                            <div className="text-xs font-bold text-[#172033]">
                              Additional sales rep seats
                            </div>
                            <div className="text-[11px] text-slate-600 mt-0.5">
                              {extraRepMonthlyForPlan != null
                                ? `${formatCurrency(extraRepMonthlyForPlan)}/mo per extra rep`
                                : "Pricing synced from catalog"}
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
                              className="w-9 h-9 rounded-xl border border-[#E2E8F0] bg-white flex items-center justify-center text-[#172033] disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="min-w-20 text-center text-xs font-black text-[#0F9D78]">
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
                              className="w-9 h-9 rounded-xl border border-[#E2E8F0] bg-white flex items-center justify-center text-[#172033] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {isSeatRosterLoading && (
                        <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs text-slate-600">
                          Loading your current sales representatives before confirming renewal seats…
                        </div>
                      )}

                      {isSeatRosterUnavailable && (
                        <div className="p-4 rounded-xl border border-amber-300 bg-amber-50 text-xs text-amber-900 flex items-center justify-between gap-3">
                          <span>We couldn’t load your current sales representatives. Please try again to continue renewal.</span>
                          <button type="button" onClick={fetchUsers} className="shrink-0 font-bold underline cursor-pointer">Try again</button>
                        </div>
                      )}

                      {needsRenewalSeatSelection && (
                        <div className="p-4 sm:p-5 rounded-2xl border border-amber-300 bg-amber-50/70 space-y-3">
                          <div>
                            <h3 className="text-xs font-extrabold text-[#172033]">
                              Choose who keeps access next term
                            </h3>
                            <p className="text-[11px] text-slate-600 mt-1">
                              Select {planBundle.totalSeats} of {renewalEligibleSeatUsers.length} sales representatives. Anyone left unchecked keeps access through the current plan end date, then access pauses. Their account and data are kept.
                              {organization?.subscriptionEndDate && (
                                <> Current term ends {new Date(organization.subscriptionEndDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.</>
                              )}
                            </p>
                          </div>
                          <div className="text-[11px] font-bold text-[#172033]">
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
                                  className={`p-3 rounded-xl border text-left flex items-start justify-between gap-2 disabled:opacity-50 cursor-pointer ${isSelected ? "border-[#0B7D61] bg-white ring-2 ring-[#0F9D78]/20" : "border-[#E2E8F0] bg-white/70"}`}
                                >
                                  <span className="min-w-0">
                                    <span className="block text-xs font-bold text-[#172033] truncate">{member.name}</span>
                                    <span className="block text-[11px] text-slate-500 truncate">{member.email}</span>
                                    {member.seatAccessPaused && (
                                      <span className="block text-[10px] font-semibold text-amber-700 mt-1">Access currently paused</span>
                                    )}
                                  </span>
                                  <span className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${isSelected ? "bg-[#0B7D61] border-[#0B7D61] text-white" : "border-[#E2E8F0]"}`}>
                                    {isSelected && <Check className="w-3 h-3" />}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setPlanStep(2)}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-bold text-[#172033] transition-colors cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>Back</span>
                        </button>
                        <button
                          type="button"
                          disabled={!renewalSeatSelectionValid}
                          onClick={() => setPlanStep(4)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B7D61] hover:bg-[#0B7D61] disabled:opacity-50 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                        >
                          <span>Continue to Review</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Step 4: Review Selected Plan Configuration */}
                  {planStep === 4 && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-base font-extrabold text-[#172033]">
                          4. Review &amp; billing details
                        </h2>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Confirm your selected plan, add-ons, seats, and invoice contact before paying.
                        </p>
                      </div>

                      {effectivePlanAddons.length > 0 && (
                        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs text-blue-900">
                          <p className="font-bold">Add-on activation</p>
                          <p className="mt-1">{renewalAddonStart
                            ? `Selected add-ons will apply from ${formatAddonDate(renewalAddonStart)}, when the renewed CRM term begins. Existing access continues until its current expiry.`
                            : "Selected add-ons become available after payment is confirmed."}</p>
                        </div>
                      )}

                      {channelError && <div role="alert" className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                        {channelError} <button type="button" className="underline font-bold" onClick={() => setChannelReload((n) => n + 1)}>Retry</button>
                      </div>}
                      {needsChannelChoice && (
                        <fieldset className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-2 text-xs text-slate-700">
                          <legend className="font-bold text-sm text-slate-900">Choose a channel for the next term</legend>
                          <p>Your base plan includes one connection. Select which channel stays active, or add Extra App Connections in the add-ons step to keep both.</p>
                          {[["whatsapp", "WhatsApp"], ["instagram", "Instagram"]].map(([value, label]) => (
                            <label key={value} className="flex items-center gap-2 cursor-pointer">
                              <input type="radio" name="renewalChannel" value={value} checked={renewalChannel === value}
                                onChange={() => setRenewalChannel(value)} />
                              Keep {label} active
                            </label>
                          ))}
                          <p>The other channel will pause when the renewed term starts. Its settings and history are preserved.</p>
                        </fieldset>
                      )}

                      <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="text-[11px] text-slate-500 block">Selected Plan</span>
                            <span className="font-bold text-[#172033]">{activePlan?.title || "—"}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPlanStep(1)}
                            className="text-[11px] font-bold text-[#0F9D78] hover:underline cursor-pointer"
                          >
                            Change
                          </button>
                        </div>
                        <div className="border-t border-[#E2E8F0] pt-2.5 flex items-center justify-between gap-2">
                          <div>
                            <span className="text-[11px] text-slate-500 block">Add-ons</span>
                            <span className="font-bold text-[#172033]">
                              {effectivePlanAddons.length > 0
                                ? effectivePlanAddons.map((a) => a.title).join(", ")
                                : "None selected"}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPlanStep(2)}
                            className="text-[11px] font-bold text-[#0F9D78] hover:underline cursor-pointer"
                          >
                            Edit
                          </button>
                        </div>
                        <div className="border-t border-[#E2E8F0] pt-2.5 flex items-center justify-between gap-2">
                          <div>
                            <span className="text-[11px] text-slate-500 block">Sales Rep Seats</span>
                            <span className="font-bold text-[#172033]">
                              {planBundle.totalSeats} total ({5} included{effectiveAdditionalReps > 0 ? ` + ${effectiveAdditionalReps} extra` : ""})
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPlanStep(3)}
                            className="text-[11px] font-bold text-[#0F9D78] hover:underline cursor-pointer"
                          >
                            Edit
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setPlanStep(3)}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-bold text-[#172033] transition-colors cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>Back</span>
                        </button>
                      </div>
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
                  {hasActivePlan && selectedAddonIds.includes(CALL_RECORDING_ADDON) && (
                    <CallRecordingSeats
                      headers={{ Authorization: `Bearer ${getAuthToken()}` }}
                      purchase={selectedAddonIds.includes(CALL_RECORDING_ADDON)}
                      selected={recordingUserIds}
                      onSelect={setRecordingUserIds}
                    />
                  )}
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

                      {lockedTab === "addons" && requestedAddon ? (
                        <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 space-y-4">
                          {(() => {
                            const IconComp = ADDON_ICONS[requestedAddon.id] || Sparkles;
                            const quote = addonQuotes[requestedAddon.id];
                            const monthlyPrice = Number(requestedAddon.price || 0);
                            return (
                              <>
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                  <div className="flex items-center gap-3">
                                    <div className="w-11 h-11 rounded-xl bg-[#ECFDF5] border border-[#D1FAE5] text-[#0F9D78] flex items-center justify-center shrink-0">
                                      <IconComp className="w-5 h-5" />
                                    </div>
                                    <div>
                                      <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="font-extrabold text-[#172033] text-base">
                                          {requestedAddon.title}
                                        </h3>
                                        <span className="rounded-full border border-[#B9E9E2] bg-[#E9FAF7] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#0F9D78]">
                                          Add-on
                                        </span>
                                      </div>
                                      <p className="text-xs font-semibold text-slate-600 mt-0.5">
                                        ₹{Number(monthlyPrice).toLocaleString("en-IN")} / {requestedAddon.id === CALL_RECORDING_ADDON ? "user / " : ""}month
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                <p className="text-xs text-slate-600 leading-relaxed">
                                  {requestedAddon.description}
                                </p>

                                <div className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                                  <div>
                                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                                      Coverage period / Term
                                    </span>
                                    <span className="font-bold text-[#172033] mt-0.5 block">
                                      {quoteLoading
                                        ? "Calculating coverage period…"
                                        : quote
                                        ? `${quote.daysCovered} days (through ${new Date(quote.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })})`
                                        : "Prorated to your current plan renewal"}
                                    </span>
                                  </div>
                                  {quote && !quoteLoading && (
                                    <span className="font-extrabold text-[#0F9D78]">
                                      {requestedAddon.id === CALL_RECORDING_ADDON && quote.quantity === 0
                                        ? `${formatCurrency(quote.unitBaseAmount)}/user + GST`
                                        : `${formatCurrency(quote.baseAmount)} + GST`}
                                    </span>
                                  )}
                                </div>

                                {(requestedAddon.features || []).length > 0 && (
                                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 border-t border-[#E2E8F0] pt-3">
                                    {requestedAddon.features.map((f, i) => (
                                      <li key={i} className="flex items-center gap-2">
                                        <Check className="w-3.5 h-3.5 text-[#0F9D78] shrink-0" />
                                        <span>{f}</span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </>
                            );
                          })()}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {displayedAddons.map((addon) => {
                            const alreadyActive = addon.id !== CALL_RECORDING_ADDON && isAddonActive(addon.id);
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
                                className={`text-left p-5 rounded-2xl border transition-all flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F9D78] ${
                                  alreadyActive
                                    ? "border-emerald-500/30 bg-emerald-500/5 opacity-80 cursor-not-allowed"
                                    : isSelected
                                    ? "border-[#0B7D61] ring-2 ring-[#0F9D78]/15 bg-[#F2FBF9] cursor-pointer"
                                    : "border-[#E2E8F0] hover:border-[#0B7D61]/50 bg-white cursor-pointer"
                                }`}
                              >
                                <div>
                                  <div className="flex items-start justify-between gap-3 mb-2.5">
                                    <div className="flex items-center gap-2.5">
                                      <div className="p-2 rounded-xl bg-[#ECFDF5] text-[#0F9D78] shrink-0">
                                        <IconComp className="w-4 h-4" />
                                      </div>
                                      <div>
                                        <h3 className="font-extrabold text-[#172033] text-sm">
                                          {addon.title}
                                        </h3>
                                        <div className="text-[11px] font-bold text-slate-600">
                                          ₹{Number(monthlyPrice).toLocaleString("en-IN")} / {addon.id === CALL_RECORDING_ADDON ? "user / " : ""}month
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
                                            ? "bg-[#0B7D61] border-[#0B7D61] text-white"
                                            : "border-[#E2E8F0] bg-white"
                                        }`}
                                      >
                                        {isSelected && <Check className="w-3.5 h-3.5" />}
                                      </div>
                                    )}
                                  </div>

                                  <p className="text-xs text-slate-600 mb-3 leading-relaxed">
                                    {addon.description}
                                  </p>

                                  {isSelected && quote && (
                                    <div className="mb-3 px-3 py-2 rounded-xl bg-[#ECFDF5] border border-[#D1FAE5] text-[11px] text-[#172033] flex items-center justify-between">
                                      <span>Prorated ({quote.daysCovered} days)</span>
                                      <span className="font-black">
                                        {addon.id === CALL_RECORDING_ADDON && quote.quantity === 0
                                          ? `${formatCurrency(quote.unitBaseAmount)}/user + GST`
                                          : `${formatCurrency(quote.baseAmount)} + GST`}
                                      </span>
                                    </div>
                                  )}
                                </div>

                                <ul className="space-y-1.5 text-[11px] text-slate-700 border-t border-[#E2E8F0] pt-3">
                                  {(addon.features || []).map((f, i) => (
                                    <li key={i} className="flex items-center gap-1.5">
                                      <Check className="w-3 h-3 text-[#0F9D78] shrink-0" />
                                      <span>{f}</span>
                                    </li>
                                  ))}
                                </ul>
                              </button>
                            );
                          })}
                        </div>
                      )}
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
                  <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-5">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-3">
                        <span className="block text-[11px] text-slate-500">Current seats</span>
                        <strong className="mt-0.5 block text-lg font-extrabold text-[#172033]">
                          {organization?.seats ?? organization?.totalSeats ?? "—"}
                        </strong>
                      </div>
                      <div className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-3">
                        <span className="block text-[11px] text-slate-500">Included seats (in your plan)</span>
                        <strong className="mt-0.5 block text-lg font-extrabold text-[#172033]">5</strong>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#E2E8F0] pt-4">
                      <div>
                        <h3 className="text-sm font-extrabold text-[#172033]">
                          Additional seats to add
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Seats are added immediately upon payment.
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center">
                        <button
                          type="button"
                          aria-label="Decrease seats"
                          onClick={() =>
                            setExtraRepsToBuy((p) => Math.max(1, p - 1))
                          }
                          disabled={extraRepsToBuy <= 1}
                          className="w-9 h-9 rounded-xl border border-[#E2E8F0] bg-white flex items-center justify-center text-[#172033] disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="min-w-20 text-center text-sm font-black text-[#0F9D78]">
                          +{extraRepsToBuy} Rep{extraRepsToBuy > 1 ? "s" : ""}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase seats"
                          onClick={() => setExtraRepsToBuy((p) => p + 1)}
                          className="w-9 h-9 rounded-xl border border-[#E2E8F0] bg-white flex items-center justify-center text-[#172033] cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#D1FAE5] bg-[#E9FAF7] px-3.5 py-2 text-xs font-semibold text-[#066D65] inline-flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      <span>
                        Total seats after purchase:{" "}
                        <strong>
                          {(Number(organization?.seats ?? organization?.totalSeats) || 5) + extraRepsToBuy}
                        </strong>
                      </span>
                    </div>

                    {pausedRenewalSeatUsers.length > 0 && (
                      <div className="p-4 rounded-xl border border-amber-300 bg-amber-50/70 space-y-3">
                        <div>
                          <h3 className="text-xs font-extrabold text-[#172033]">
                            Restore seats (optional)
                          </h3>
                          <p className="text-[11px] text-slate-600 mt-0.5">
                            Re-activate up to {extraRepsToBuy} paused sales rep{extraRepsToBuy === 1 ? "" : "s"} with this purchase. Their existing account and data are kept.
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
                                className={`p-3 rounded-xl border text-left flex items-start justify-between gap-2 disabled:opacity-50 cursor-pointer ${isSelected ? "border-[#0B7D61] bg-white ring-2 ring-[#0F9D78]/20" : "border-[#E2E8F0] bg-white/70"}`}
                              >
                                <span className="min-w-0">
                                  <span className="block text-xs font-bold text-[#172033] truncate">{member.name}</span>
                                  <span className="block text-[11px] text-slate-500 truncate">{member.email}</span>
                                </span>
                                <span className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${isSelected ? "bg-[#0B7D61] border-[#0B7D61] text-white" : "border-[#E2E8F0]"}`}>
                                  {isSelected && <Check className="w-3 h-3" />}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <span className="block text-xs font-bold text-[#172033]">Term</span>
                      <div className="grid grid-cols-1 gap-3">
                        {extraRepCycleOptions.map((cycle) => (
                          <button
                            key={cycle.id}
                            type="button"
                            aria-pressed={extraRepCycle === cycle.id}
                            onClick={() => setExtraRepCycle(cycle.id)}
                            className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                              extraRepCycle === cycle.id
                                ? "border-[#0B7D61] bg-white ring-2 ring-[#0F9D78]/20"
                                : "border-[#E2E8F0] bg-white/70"
                            }`}
                          >
                            <div>
                              <div className="text-xs font-bold text-[#172033]">
                                {cycle.label}
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                {seatQuote
                                  ? `Prorated for ${seatQuote.daysCovered} days`
                                  : cycle.sub}
                              </div>
                            </div>
                            <div className="text-sm font-black text-[#0F9D78] shrink-0">
                              {quoteLoading
                                ? "Calculating…"
                                : seatQuote
                                ? `${formatCurrency(seatQuote.unitBaseAmount)} / rep`
                                : "Quote unavailable"}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                )
              )}

          </div>

          {/* Customer & Invoice Contact Card */}
          {flowState.showPaymentControls && (activeTab !== "plans" || planStep === 4) && (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Shield className="w-4 h-4 text-[#0F9D78] shrink-0" />
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#172033]">
                      Customer details (edit if needed)
                    </h3>
                    {!showBillingForm && (
                      <p className="text-xs text-slate-600 mt-0.5">
                        {customerName || "SalesBuster Org"} • {customerEmail} • {customerPhone}
                      </p>
                    )}
                  </div>
                </div>
                {isEmailValid && isPhoneValid && (
                  <button
                    type="button"
                    onClick={() => setEditingContact((prev) => !prev)}
                    className="px-3 py-1.5 rounded-xl border border-[#E2E8F0] text-[11px] font-bold text-slate-600 hover:text-[#172033] hover:bg-[#F8FAFC] transition-colors cursor-pointer shrink-0"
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
                      className="block text-[11px] font-semibold text-slate-600 mb-1.5"
                    >
                      Customer name *
                    </label>
                    <input
                      id="checkout-customer-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="SalesBuster Org"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#0F9D78]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-customer-email"
                      className="block text-[11px] font-semibold text-slate-600 mb-1.5"
                    >
                      Email *
                    </label>
                    <input
                      id="checkout-customer-email"
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="billing@example.com"
                      className={`w-full px-3.5 py-2.5 text-xs rounded-xl border bg-[#F8FAFC] text-[#172033] focus:outline-none focus:ring-2 ${
                        customerEmail && !isEmailValid
                          ? "border-rose-400 focus:ring-rose-500"
                          : "border-[#E2E8F0] focus:ring-[#0F9D78]"
                      }`}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-customer-phone"
                      className="block text-[11px] font-semibold text-slate-600 mb-1.5"
                    >
                      Phone *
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
                      className={`w-full px-3.5 py-2.5 text-xs rounded-xl border bg-[#F8FAFC] text-[#172033] focus:outline-none focus:ring-2 ${
                        customerPhone && !isPhoneValid
                          ? "border-rose-400 focus:ring-rose-500"
                          : "border-[#E2E8F0] focus:ring-[#0F9D78]"
                      }`}
                    />
                    {customerPhone && !isPhoneValid && (
                      <p className="mt-1 text-[11px] font-medium text-rose-600">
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
        {shouldShowOrderSummary && (
        <aside
          aria-label="Order summary"
          className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 shadow-sm space-y-4 lg:sticky lg:top-5 lg:col-span-2"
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
                    ? `${activePlan.title} (5 included seats)`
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

              {activeTab === "addons" && selectedAddonIds.includes(CALL_RECORDING_ADDON) && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/60 px-3 py-2.5">
                  <span className="block text-[10px] font-bold uppercase tracking-wide text-blue-700">AI SIM calling users</span>
                  <span className="mt-1 block font-semibold text-text-primary">
                    {recordingUserIds.length > 0
                      ? `${recordingUserIds.length} selected for call recording and analysis`
                      : "Select salespeople to continue"}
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
                      {addonItem.id === CALL_RECORDING_ADDON && addonItem.quantity > 0
                        ? ` (${addonItem.quantity} ${addonItem.quantity === 1 ? "rep" : "reps"})`
                        : ""}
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
                  GST {gstRatePercent == null ? "" : `(${gstRatePercent}%)`}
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
              {!isContactValid && (
                <p className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  {activeTab === "plans" && planStep !== 4
                    ? "Complete customer details in Step 4 (Review) before paying."
                    : "Please enter a valid customer name, email, and 10-digit phone number."}
                </p>
              )}
              <button
                type="button"
                onClick={handlePayNow}
                disabled={isPayDisabled}
                className="w-full px-5 py-3 text-xs font-bold rounded-xl bg-[#0B7D61] hover:bg-[#0B7D61] text-white shadow-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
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
                    <Lock className="w-4 h-4" />
                    <span>
                      {(activeTab === "addons" || activeTab === "extra_reps") && quoteLoading
                        ? "Calculating total…"
                        : `Pay ${formatCurrency(totalPayable)}`}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

            {activeTab === "plans" &&
              !organization?.trialStartDate &&
              !organization?.isTrial &&
              !organization?.isExpired &&
              !organization?.subscriptionEndDate &&
              !organization?.trialConverted && (
                <button
                  type="button"
                  disabled={loading || trialLoading}
                  onClick={handleStartTrial}
                  className="w-full px-4 py-2.5 text-xs font-bold rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-700/20 transition-colors disabled:opacity-50 cursor-pointer"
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
