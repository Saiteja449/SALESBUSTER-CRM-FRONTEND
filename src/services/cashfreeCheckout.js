import axios from "axios";
import { API_ENDPOINTS } from "../utils/constants.js";

/**
 * Catalog of subscription plans with authoritative prices
 */
export const CASHFREE_PLANS = [
  {
    id: "yearly",
    title: "Yearly Plan",
    price: 53940,
    period: "year (₹4,495/mo)",
    description: "Annual commitment for teams committed to steady sales growth.",
    popular: true,
    saveBadge: "Save 25%",
    features: [
      "Up to 5 Sales Rep Seats Included",
      "Unified WhatsApp & CRM Pipeline",
      "AI Follow-up Scheduling & Tracking",
      "Meta Cloud Broadcast Engine",
      "Priority Onboarding & Tech Support",
    ],
  },
  {
    id: "quarterly",
    title: "Quarterly Plan",
    price: 17985,
    period: "quarter (₹5,995/mo)",
    description: "Standard flexibility with quarterly billing cycles.",
    popular: false,
    saveBadge: "3-Month Cycle",
    features: [
      "Up to 5 Sales Rep Seats Included",
      "Unified WhatsApp & CRM Pipeline",
      "AI Follow-up Tracking",
      "Flexible 3-Month Renewal Cycle",
    ],
  },
];

/**
 * Catalog of specialized add-on modules
 */
export const CASHFREE_ADDONS = [
  {
    id: "whatsapp_campaigns",
    title: "WhatsApp Campaigns",
    quarterlyPrice: 2997,
    yearlyPrice: 11988,
    period: "quarterly / yearly",
    description: "Bulk broadcast marketing, official template creation, and delivery analytics.",
    icon: "Send",
    features: [
      "Bulk Campaign Broadcasts",
      "Template Manager & Variables",
      "Delivery & Read Rate Analytics",
      "Opt-out & Unsubscribe Handlers",
    ],
  },
  {
    id: "target_intelligence",
    title: "AI Target Intelligence",
    quarterlyPrice: 4497,
    yearlyPrice: 17988,
    period: "quarterly / yearly",
    description: "AI-powered web crawling, company dossier research, and executive decision maker mapping.",
    icon: "Brain",
    features: [
      "Domain Dossier Extraction",
      "Executive Decision Maker Finder",
      "Automated Pitch Deck Briefings",
      "Firmographic Enrichment",
    ],
  },
  {
    id: "bi_analyst",
    title: "AI BI Analyst",
    quarterlyPrice: 2997,
    yearlyPrice: 11988,
    period: "quarterly / yearly",
    description: "Conversational natural language SQL & revenue intelligence charts on demand.",
    icon: "Bot",
    features: [
      "Natural Language Data Queries",
      "Instant Trend Charts & Exports",
      "Anomaly Detection Alerts",
      "Custom Executive Summaries",
    ],
  },
  {
    id: "instagram_automation",
    title: "Instagram Automation",
    quarterlyPrice: 1497,
    yearlyPrice: 5988,
    period: "quarterly / yearly",
    description: "Auto-respond to post comments, DM keyword triggers, and capture high-intent buyers.",
    icon: "Instagram",
    features: [
      "Comment-to-DM Auto Triggers",
      "Story Mention Responder",
      "Lead Capture directly to CRM",
      "Keywords Filter & Safe Limits",
    ],
  },
  {
    id: "cloud_telephony",
    title: "Cloud Telephony (CallerDesk)",
    quarterlyPrice: 2997,
    yearlyPrice: 11988,
    period: "quarterly / yearly",
    description: "Virtual business numbers, masked click-to-call, call recordings, and missed-call follow-ups.",
    icon: "PhoneCall",
    features: [
      "Organization Virtual Number",
      "Masked Click-to-Call from CRM",
      "Auto Call Logging & Recordings",
      "Missed Call Follow-up Automation",
    ],
  },
  {
    id: "ivr_system",
    title: "IVR System",
    quarterlyPrice: 1497,
    yearlyPrice: 5988,
    period: "quarterly / yearly",
    description: "Custom multi-option IVR menus with department, team, round-robin, and backup routing.",
    icon: "GitBranch",
    features: [
      "Custom IVR Greeting & DTMF Menus",
      "Lead Owner & Round-Robin Routing",
      "Available Executive & Team Routing",
      "Backup Fallback & IVR Call Reports",
    ],
  },
];

let cashfreeSdkPromise = null;

const ACTIVE_CHECKOUT_ORDER_KEY = "sb_active_checkout_order";

/**
 * Retrieve active auth token from local storage
 */
export const getAuthToken = () => {
  return (
    localStorage.getItem("salesbuster_token") ||
    localStorage.getItem("kranthi_token") ||
    localStorage.getItem("token") ||
    (axios.defaults.headers.common["Authorization"]
      ? axios.defaults.headers.common["Authorization"].replace(/^Bearer\s+/i, "")
      : null)
  );
};

export const saveActiveCheckoutOrder = (orderContext) => {
  try {
    if (!orderContext?.orderId) return;
    sessionStorage.setItem(ACTIVE_CHECKOUT_ORDER_KEY, JSON.stringify(orderContext));
  } catch {}
};

export const readActiveCheckoutOrder = () => {
  try {
    const raw = sessionStorage.getItem(ACTIVE_CHECKOUT_ORDER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const clearActiveCheckoutOrder = () => {
  try {
    sessionStorage.removeItem(ACTIVE_CHECKOUT_ORDER_KEY);
  } catch {}
};

export const clearCheckoutDrafts = () => {
  try {
    Object.keys(sessionStorage)
      .filter((k) => k.startsWith("sb_checkout_draft_"))
      .forEach((k) => sessionStorage.removeItem(k));
  } catch {}
};

/**
 * Dynamically load Cashfree JS Checkout SDK v3 with timeout protection
 */
export const loadCashfreeScript = (timeoutMs = 15000) => {
  if (cashfreeSdkPromise) {
    return cashfreeSdkPromise;
  }

  cashfreeSdkPromise = new Promise((resolve, reject) => {
    if (typeof window !== "undefined" && window.Cashfree) {
      resolve(window.Cashfree);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
    script.async = true;

    const timer = setTimeout(() => {
      cashfreeSdkPromise = null;
      script.remove();
      reject(new Error("Cashfree payment gateway took too long to load. Please try again."));
    }, timeoutMs);

    script.onload = () => {
      clearTimeout(timer);
      if (window.Cashfree) {
        resolve(window.Cashfree);
      } else {
        cashfreeSdkPromise = null;
        reject(new Error("Cashfree SDK script loaded, but window.Cashfree is unavailable."));
      }
    };
    script.onerror = () => {
      clearTimeout(timer);
      cashfreeSdkPromise = null;
      reject(new Error("Failed to load Cashfree checkout SDK. Please check your connection and try again."));
    };
    document.body.appendChild(script);
  });

  return cashfreeSdkPromise;
};

/**
 * Initiate Cashfree checkout flow:
 * 1. Creates order session on SalesBuster backend
 * 2. Initializes Cashfree SDK v3
 * 3. Launches payment modal/redirect with timeout protection
 */
export const initiateCashfreeCheckout = async ({
  purpose = "plan", // "plan" | "addon" | "extra_reps"
  planId,
  addonType,
  addonTerm,
  addonIds = [],
  additionalReps = 0,
  clientAmount,
  customerDetails = {},
  orderNote = "",
  returnUrl,
  onPhaseChange,
  checkoutTimeoutMs = 12000,
}) => {
  const token = getAuthToken();
  if (!token) {
    throw new Error("You must be logged in to initiate checkout.");
  }

  // 1. Determine environment mode
  const mode =
    import.meta.env.VITE_CASHFREE_MODE === "production" ||
    import.meta.env.VITE_PROD === "true"
      ? "production"
      : "sandbox";

  onPhaseChange?.("creating_order");

  // 2. Call SalesBuster backend to generate order
  const payload = {
    purpose: purpose === "plan" ? "subscription" : purpose,
    planId: planId || undefined,
    addonType: addonType || undefined,
    addonTerm: addonTerm || undefined,
    addonIds,
    additionalReps: Number(additionalReps) || 0,
    orderAmount: clientAmount,
    orderNote,
    customerDetails: {
      customerName: customerDetails.customerName || undefined,
      customerEmail: customerDetails.customerEmail || undefined,
      customerPhone: customerDetails.customerPhone || undefined,
    },
    returnUrl:
      returnUrl ||
      `${window.location.origin}/payment/status?order_id={order_id}`,
  };

  const response = await axios.post(API_ENDPOINTS.PAYMENT.CREATE_ORDER, payload, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    timeout: 25000,
  });

  if (!response.data?.success || !response.data?.order?.paymentSessionId) {
    throw new Error(response.data?.message || "Failed to create payment session.");
  }

  const { paymentSessionId, orderId, environment } = response.data.order;

  const resolvedMode =
    (environment || response.data.environment || mode || "sandbox").toLowerCase() === "production"
      ? "production"
      : "sandbox";

  onPhaseChange?.("opening_checkout", {
    orderId,
    paymentSessionId,
    order: response.data.order,
  });

  // 3. Load Cashfree SDK v3
  const Cashfree = await loadCashfreeScript();
  const cashfreeInstance = new Cashfree({
    mode: resolvedMode,
  });

  // 4. Trigger Cashfree Web Checkout with timeout guard so handoff cannot spin indefinitely
  let handoffTimer = null;
  try {
    const checkoutPromise = Promise.resolve(
      cashfreeInstance.checkout({
        paymentSessionId,
        redirectTarget: "_self",
      })
    );

    const timeoutPromise = new Promise((_, reject) => {
      handoffTimer = setTimeout(() => {
        const timeoutErr = new Error(
          "Opening secure payment took too long. Please retry or check your order status."
        );
        timeoutErr.code = "CHECKOUT_HANDOFF_TIMEOUT";
        timeoutErr.orderId = orderId;
        reject(timeoutErr);
      }, checkoutTimeoutMs);
    });

    const result = await Promise.race([checkoutPromise, timeoutPromise]);
    if (result?.error) {
      const sdkErr = new Error(
        result.error.message || "Could not open Cashfree payment page. Please try again."
      );
      sdkErr.orderId = orderId;
      throw sdkErr;
    }
  } catch (err) {
    if (!err.orderId && orderId) {
      err.orderId = orderId;
    }
    throw err;
  } finally {
    if (handoffTimer) {
      clearTimeout(handoffTimer);
    }
  }

  return {
    orderId,
    paymentSessionId,
  };
};
