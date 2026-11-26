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
    price: 999,
    period: "one-time / monthly",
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
    price: 1499,
    period: "monthly",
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
    price: 999,
    period: "monthly",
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
    price: 499,
    period: "monthly",
    description: "Auto-respond to post comments, DM keyword triggers, and capture high-intent buyers.",
    icon: "Instagram",
    features: [
      "Comment-to-DM Auto Triggers",
      "Story Mention Responder",
      "Lead Capture directly to CRM",
      "Keywords Filter & Safe Limits",
    ],
  },
];

let cashfreeSdkPromise = null;

/**
 * Dynamically load Cashfree JS Checkout SDK v3
 */
export const loadCashfreeScript = () => {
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
    script.onload = () => {
      if (window.Cashfree) {
        resolve(window.Cashfree);
      } else {
        reject(new Error("Cashfree SDK script loaded, but window.Cashfree is undefined."));
      }
    };
    script.onerror = () => {
      cashfreeSdkPromise = null;
      reject(new Error("Failed to load Cashfree checkout SDK script."));
    };
    document.body.appendChild(script);
  });

  return cashfreeSdkPromise;
};

/**
 * Retrieve active auth token from local storage
 */
const getAuthToken = () => {
  return (
    localStorage.getItem("salesbuster_token") ||
    localStorage.getItem("kranthi_token") ||
    localStorage.getItem("token") ||
    (axios.defaults.headers.common["Authorization"]
      ? axios.defaults.headers.common["Authorization"].replace(/^Bearer\s+/i, "")
      : null)
  );
};

/**
 * Initiate Cashfree checkout flow:
 * 1. Creates order session on SalesBuster backend
 * 2. Initializes Cashfree SDK v3
 * 3. Launches payment modal/redirect
 */
export const initiateCashfreeCheckout = async ({
  purpose = "plan", // "plan" | "addon" | "extra_reps"
  planId,
  addonType,
  additionalReps = 0,
  clientAmount,
  customerDetails = {},
  orderNote = "",
  returnUrl,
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

  // 2. Call SalesBuster backend to generate order
  const payload = {
    purpose: purpose === "plan" ? "subscription" : purpose,
    planId: planId || undefined,
    addonType: addonType || undefined,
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
  });

  if (!response.data?.success || !response.data?.order?.paymentSessionId) {
    throw new Error(response.data?.message || "Failed to create payment session.");
  }

  const { paymentSessionId, orderId, environment } = response.data.order;

  const resolvedMode =
    (environment || response.data.environment || mode || "sandbox").toLowerCase() === "production"
      ? "production"
      : "sandbox";

  // 3. Load Cashfree SDK v3
  const Cashfree = await loadCashfreeScript();
  const cashfreeInstance = new Cashfree({
    mode: resolvedMode,
  });

  // 4. Trigger Cashfree Web Checkout (using self redirect or popup checkout)
  await cashfreeInstance.checkout({
    paymentSessionId,
    redirectTarget: "_self",
  });

  return {
    orderId,
    paymentSessionId,
  };
};
