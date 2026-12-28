import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { buildCheckoutNavigationState } from "../billingPermissions.js";
import {
  CreditCard,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  Search,
  ArrowUpRight,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Copy,
  Check,
  FileDown,
  MessageCircle,
  Bot,
  Target,
  TrendingUp,
  Layers,
  CalendarDays,
  UsersRound,
  ShoppingCart,
} from "lucide-react";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { useLiveOrganization } from "../../auth/useLiveOrganization.js";
import LiveOrganizationStatus from "../../../shared/components/LiveOrganizationStatus.jsx";
import { ADDON_KEY_TO_ID, getOrgAddonExpiry, isOrgAddonActive } from "../addons.js";
import { FaInstagram } from "react-icons/fa";

const SUPPORTED_ADDONS = [
  { key: "whatsappCampaigns", title: "WhatsApp Campaigns", icon: MessageCircle, tone: "emerald", path: "/whatsapp/campaigns" },
  { key: "biAnalyst", title: "AI Business Intelligence Analyst", icon: Bot, tone: "violet", path: "/bi-analyst" },
  { key: "targetIntelligence", title: "AI Target Intelligence", icon: Target, tone: "blue", path: "/target-intelligence" },
  { key: "instagramAutomation", title: "Instagram Automation", icon: FaInstagram, tone: "pink", path: "/channels" },
  { key: "marketingRoi", title: "Marketing ROI", icon: TrendingUp, tone: "indigo", path: "/marketing-roi" },
  { key: "extraAppConnections", title: "Extra App Connections", icon: Layers, tone: "violet", path: "/channels" },
  { key: "callRecordingAnalysis", icon: UsersRound, tone: "blue", path: "/billing/addons?addon=call_recording_analysis" },
];

const ADDON_TONE = {
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  violet: "bg-blue-50 text-blue-700 border-blue-200",
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  pink: "bg-blue-50 text-blue-700 border-blue-200",
  indigo: "bg-blue-50 text-blue-700 border-blue-200",
};

export default function BillingAdmin() {
  const liveOrganization = useLiveOrganization();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    organization,
    totalSeats = 1,
    usedSeats = 0,
    isSubscriptionExpired = false,
    isAccountSuspended = false,
  } = useAuth();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [orders, setOrders] = useState([]);
  const [metrics, setMetrics] = useState({
    totalRevenue: 0,
    paidCount: 0,
    activeCount: 0,
    failedCount: 0,
    totalOrders: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });

  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [verifyingOrderId, setVerifyingOrderId] = useState(null);
  const [verifyMessage, setVerifyMessage] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [addonCatalog, setAddonCatalog] = useState([]);
  const [addonCatalogLoading, setAddonCatalogLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch(API_ENDPOINTS.PAYMENT.PRICING_CONFIG)
      .then((response) => response.json())
      .then((payload) => {
        if (!cancelled && payload?.success && Array.isArray(payload.config?.addons)) {
          setAddonCatalog(
            payload.config.addons.filter(
              (item) => item?.isActive !== false && item?.isAddon !== false
            )
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setAddonCatalogLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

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

  const fetchOrdersAndMetrics = async (page = 1) => {
    try {
      setLoading(true);
      setLoadError("");
      const token = getAuthToken();
      const params = {
        page,
        limit: pagination.limit,
        status: statusFilter !== "all" ? statusFilter : undefined,
        search: searchQuery.trim() || undefined,
      };

      const res = await axios.get(API_ENDPOINTS.PAYMENT.ADMIN_ORDERS, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        params,
      });

      if (res.data?.success) {
        const payload = res.data.data || res.data;
        setOrders(payload.orders || []);
        if (payload.metrics) {
          setMetrics(payload.metrics);
        }
        if (payload.pagination) {
          setPagination(payload.pagination);
        }
      } else {
        setLoadError(res.data?.message || "Could not load billing transactions.");
      }
    } catch (err) {
      console.error("[BillingAdmin] Failed to fetch orders:", err);
      setLoadError(err.response?.data?.message || "Could not load billing transactions. Try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrdersAndMetrics(1);
  }, [statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchOrdersAndMetrics(1);
  };

  const handleVerifyStatus = async (orderId) => {
    try {
      setVerifyingOrderId(orderId);
      setVerifyMessage(null);
      const token = getAuthToken();
      const res = await axios.get(API_ENDPOINTS.PAYMENT.ORDER_STATUS(orderId), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (res.data?.success) {
        const liveStatus = res.data.liveStatus || res.data.order?.orderStatus;
        setVerifyMessage({
          orderId,
          type: "success",
          text: `Verified with Cashfree: Status is ${liveStatus}`,
        });
        // Re-sync table
        fetchOrdersAndMetrics(pagination.page);
      } else {
        setVerifyMessage({
          orderId,
          type: "error",
          text: res.data?.message || "Verification failed.",
        });
      }
    } catch (err) {
      setVerifyMessage({
        orderId,
        type: "error",
        text: err.response?.data?.message || "Could not reach Cashfree verification gateway.",
      });
    } finally {
      setVerifyingOrderId(null);
      setTimeout(() => {
        setVerifyMessage(null);
      }, 5000);
    }
  };

  const handleCopy = (id) => {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatDate = (isoString) => {
    if (!isoString) return "-";
    try {
      return new Date(isoString).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  const getStatusBadge = (status) => {
    const s = String(status || "").toUpperCase();
    if (s === "PAID") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3" />
          Paid
        </span>
      );
    }
    if (s === "ACTIVE" || s === "PENDING") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3 h-3" />
          Pending
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
        <XCircle className="w-3 h-3" />
        {s === "FAILED" ? "Failed" : s || "Failed"}
      </span>
    );
  };

  const handleDownloadInvoice = async (orderId) => {
    try {
      const token = getAuthToken();
      const res = await axios.get(API_ENDPOINTS.PAYMENT.INVOICE(orderId), {
        responseType: "blob",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const contentType = res.headers?.["content-type"] || "";
      if (!contentType.includes("application/pdf")) {
        throw new Error("The invoice service did not return a valid PDF.");
      }
      const blobUrl = window.URL.createObjectURL(
        new Blob([res.data], { type: "application/pdf" })
      );
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `Invoice_${orderId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
      setVerifyMessage({ orderId, type: "success", text: `Invoice downloaded for ${orderId}.` });
    } catch (err) {
      setVerifyMessage({
        orderId,
        type: "error",
        text: err.response?.data?.message || err.message || "Could not download the invoice.",
      });
    }
  };

  const renderOrderActions = (order) => (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => handleVerifyStatus(order.orderId)}
        disabled={verifyingOrderId === order.orderId}
        className="min-h-8 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-semibold text-[#172033] transition hover:bg-[#F8FAFC] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] cursor-pointer"
        title="Verify live status with Cashfree"
      >
        <RefreshCw className={`w-3.5 h-3.5 text-[#1D4ED8] ${verifyingOrderId === order.orderId ? "animate-spin" : ""}`} />
        Verify
      </button>
      {String(order.orderStatus || "").toUpperCase() === "PAID" && (
        <button
          type="button"
          onClick={() => handleDownloadInvoice(order.orderId)}
          className="min-h-8 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#C7D7F5] bg-[#EFF6FF] px-2.5 py-1 text-xs font-semibold text-[#1D4ED8] transition hover:bg-[#DBEAFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] cursor-pointer"
          title="Download PDF tax invoice"
        >
          <FileDown className="w-3.5 h-3.5" />
          Invoice (PDF)
        </button>
      )}
    </div>
  );

  const planName = organization?.isTrial ? "Free Trial" : organization?.subscriptionPlan
    ? String(organization.subscriptionPlan)
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase())
    : "No plan selected";
  const planStatus = isAccountSuspended
    ? "Suspended"
    : isSubscriptionExpired
      ? "Expired"
    : organization?.isTrial
      ? "Trial"
      : organization?.subscriptionPlan
        ? "Active"
        : "No active plan";
  const planStatusTone = isAccountSuspended || isSubscriptionExpired
    ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
    : organization?.subscriptionPlan || organization?.isTrial
      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      : "bg-bg-secondary text-text-secondary";
  const seatPercent = Math.min(100, Math.round((usedSeats / Math.max(1, totalSeats)) * 100));
  const planEndDate = organization?.isTrial
    ? organization?.trialEndsAt || organization?.subscriptionEndDate
    : organization?.subscriptionEndDate;
  const renewalDate = planEndDate
    ? new Date(planEndDate).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Not available";
  const configuredAddons = addonCatalog.filter((catalogItem) =>
    SUPPORTED_ADDONS.some((addon) => ADDON_KEY_TO_ID[addon.key] === catalogItem.id)
  );

  if (liveOrganization.status !== "ready") return <LiveOrganizationStatus {...liveOrganization} />;
  return (
    <div className="min-h-full w-full min-w-0 bg-bg-main animate-fadeIn">
      <div className="p-4 sm:p-5 space-y-3.5 max-w-[1280px] mx-auto">
        {/* Page Header */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-0.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#E8F0FE] dark:bg-blue-500/15 border border-[#E2E8F0] dark:border-blue-500/20 flex items-center justify-center text-[#2563EB] dark:text-blue-400 shadow-[0_2px_8px_-2px_rgba(37,99,235,0.16)] shrink-0">
              <CreditCard className="w-[18px] h-[18px]" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-[20px] sm:text-[21px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.02em] leading-tight">
                Billing &amp; Plans
              </h1>
              <p className="text-[12px] text-[#64748B] dark:text-text-secondary mt-0.5">
                Manage your organization subscription and review payment history.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fetchOrdersAndMetrics(pagination.page)}
            disabled={loading}
            aria-label="Refresh payment history"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white dark:bg-bg-card hover:bg-[#F8FAFC] dark:hover:bg-bg-secondary text-[#1E293B] dark:text-text-primary text-[12px] font-semibold rounded-xl border border-[#E2E8F0] dark:border-border-main transition-colors shadow-[0_1px_3px_rgba(15,23,42,0.04)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 self-end sm:self-auto"
            title="Refresh Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#2563EB]" : "text-[#334155] dark:text-text-secondary"}`} />
            <span>Refresh</span>
          </button>
        </header>

        {/* Current Subscription & Seats Card */}
        <section
          aria-label="Current plan and seat usage"
          className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] p-4 sm:p-5 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)]"
        >
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_0.75fr_0.9fr_auto] lg:items-center lg:gap-6">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold text-[#172033]">{planName}</h2>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${planStatusTone}`}>
                    {planStatus}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {organization?.name || "Organization account"} ·{" "}
                  {isAccountSuspended
                    ? "Contact support to restore account access."
                    : isSubscriptionExpired
                    ? "Your subscription has expired. Renew to keep using SalesBuster CRM without interruption."
                    : planEndDate
                    ? organization?.isTrial
                      ? `Free trial · Ends ${renewalDate}`
                      : `Active subscription · Renews ${renewalDate}`
                    : "Manage your plan and seat allocation."}
                </p>
              </div>
            </div>

            <div className="min-w-0 border-t border-[#E2E8F0] pt-4 lg:border-t-0 lg:border-l lg:pl-5 lg:pt-0">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <CalendarDays className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                <span>Validity</span>
              </div>
              <p className="mt-1 text-sm font-bold text-[#172033]">
                {planEndDate
                  ? `${isSubscriptionExpired ? "Expired on" : organization?.isTrial ? "Trial ends" : "Valid until"} ${renewalDate}`
                  : renewalDate}
              </p>
            </div>

            <div className="min-w-0 border-t border-[#E2E8F0] pt-4 lg:border-t-0 lg:border-l lg:pl-5 lg:pt-0">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <UsersRound className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                  <span>Organization Seats</span>
                </span>
                <span className="text-xs font-extrabold text-[#172033]">
                  {usedSeats} / {totalSeats}
                </span>
              </div>
              <div
                className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]"
                role="progressbar"
                aria-label="Team seat usage"
                aria-valuemin={0}
                aria-valuemax={totalSeats}
                aria-valuenow={Math.min(usedSeats, totalSeats)}
              >
                <div
                  className={`h-full rounded-full transition-all ${
                    seatPercent >= 100
                      ? "bg-rose-500"
                      : seatPercent >= 80
                      ? "bg-amber-500"
                      : "bg-[#2563EB]"
                  }`}
                  style={{ width: `${seatPercent}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
              <button
                type="button"
                onClick={() =>
                  navigate("/billing/checkout", {
                    state: buildCheckoutNavigationState(location),
                  })
                }
                className="min-h-10 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] px-3.5 text-xs font-bold text-[#172033] transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                View Plans
              </button>
              <button
                type="button"
                onClick={() =>
                  navigate("/billing/extend", {
                    state: buildCheckoutNavigationState(location),
                  })
                }
                className="min-h-10 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] px-4 text-xs font-bold text-white shadow-xs transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                Manage Subscription
              </button>
             
              
            </div>
          </div>
        </section>

        {/* CRM Add-ons Grid */}
        <section
          aria-labelledby="billing-addons-title"
          className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
        >
          <div className="mb-4">
            <h2 id="billing-addons-title" className="text-base font-extrabold text-[#172033]">
              CRM Add-ons
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Extend your CRM with powerful add-ons.
            </p>
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
            {addonCatalogLoading ? (
              <p className="col-span-full py-5 text-center text-sm text-slate-500" role="status">
                Loading available add-ons…
              </p>
            ) : configuredAddons.length === 0 ? (
              <p className="col-span-full rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-8 text-center text-sm text-slate-500">
                No add-ons are currently available.
              </p>
            ) : (
              configuredAddons.map((catalogItem) => {
                const addonId = catalogItem.id;
                const addon = SUPPORTED_ADDONS.find(
                  (item) => ADDON_KEY_TO_ID[item.key] === addonId
                );
                if (!addon) return null;
                const active = isOrgAddonActive(organization, addon.key);
                const { expiresAt } = getOrgAddonExpiry(organization, addon.key);
                const Icon = addon.icon;
                return (
                  <article
                    key={addonId}
                    className="flex min-w-0 items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/60 p-3.5 transition hover:border-[#2563EB]/40 hover:bg-white hover:shadow-xs"
                  >
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${ADDON_TONE[addon.tone]}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-sm font-bold leading-5 text-[#172033] truncate">
                          {catalogItem.title}
                        </h3>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            active
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-100 text-slate-600 border border-slate-200"
                          }`}
                        >
                          {active ? "Active" : "Inactive"}
                        </span>
                        {expiresAt && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 border border-slate-200">
                            {expiresAt > new Date() ? "Expires " : "Expired "}
                            {expiresAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-4 text-slate-600">
                        {catalogItem.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        active
                          ? navigate(addon.path)
                          : navigate(`/billing/addons?addon=${encodeURIComponent(addonId)}`, {
                              state: {
                                ...(buildCheckoutNavigationState(location) || {}),
                                checkoutSource: "addons",
                              },
                            })
                      }
                      className="min-h-9 shrink-0 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-bold text-[#1D4ED8] transition hover:bg-[#EFF6FF] hover:border-[#BFDBFE] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                    >
                      {addon.key === "callRecordingAnalysis" ? "Manage seats" : active
                        ? addon.key === "extraAppConnections"
                          ? "Manage"
                          : "Open"
                        : "Buy"}{" "}
                      <ArrowUpRight className="ml-0.5 inline h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </article>
                );
              })
            )}
          </div>
        </section>

        {/* Subscription Status Alert Banner */}
        {(isAccountSuspended ||
          isSubscriptionExpired ||
          organization?.isTrial ||
          !organization?.subscriptionPlan) &&
          (() => {
            const notice = isAccountSuspended
              ? {
                  title: "Your account is suspended",
                  text: "Contact your organization administrator or support to restore access.",
                  action: "Contact support",
                  path: "/support",
                  tone: "border-rose-200 bg-rose-50 text-rose-900",
                }
              : isSubscriptionExpired
              ? {
                  title: "Your plan has expired",
                  text: "Renew your subscription to restore full access to SalesBuster CRM features and continue managing your business seamlessly.",
                  action: "Choose a Plan",
                  path: "/billing/extend",
                  tone: "border-rose-200 bg-rose-50 text-rose-900",
                }
              : organization?.isTrial
              ? {
                  title: "Your organization is on a trial",
                  text: "Choose a plan to continue after your trial period.",
                  action: "View Plans",
                  path: "/billing/checkout",
                  tone: "border-blue-200 bg-blue-50 text-blue-900",
                }
              : {
                  title: "No active plan",
                  text: "Choose a subscription plan to get started with SalesBuster CRM.",
                  action: "Choose a Plan",
                  path: "/billing/checkout",
                  tone: "border-blue-200 bg-blue-50 text-blue-900",
                };
            return (
              <section
                role={isAccountSuspended || isSubscriptionExpired ? "alert" : "status"}
                className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${notice.tone}`}
              >
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div>
                    <h2 className="text-sm font-extrabold">{notice.title}</h2>
                    <p className="mt-0.5 text-xs leading-5 opacity-90">{notice.text}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigate(notice.path, {
                      state: buildCheckoutNavigationState(location),
                    })
                  }
                  className="min-h-10 shrink-0 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] px-4 text-xs font-bold text-white shadow-xs transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  {notice.action}{" "}
                  <ArrowUpRight className="ml-1 inline h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </section>
            );
          })()}

        {/* Billing Overview Strip */}
        <section
          aria-label="Billing overview"
          className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 shadow-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 lg:gap-0 lg:divide-x lg:divide-[#E2E8F0] items-center">
            <div className="flex items-center gap-3 lg:pr-4">
              <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-[#172033]">Billing Overview</h2>
                <p className="text-[11px] text-slate-500">Summary of billing activity</p>
              </div>
            </div>

            <div className="flex items-center gap-3 lg:px-4">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black shrink-0 text-sm">
                ₹
              </div>
              <div>
                <span className="text-[11px] font-medium text-slate-500 block">Total Revenue</span>
                <span className="text-base font-extrabold text-[#172033]">
                  ₹{(metrics.totalRevenue || 0).toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 lg:px-4">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-medium text-slate-500 block">Paid Orders</span>
                <span className="text-base font-extrabold text-[#172033]">
                  {metrics.paidCount || 0}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 lg:px-4">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-medium text-slate-500 block">Active / Pending</span>
                <span className="text-base font-extrabold text-[#172033]">
                  {metrics.activeCount || 0}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 lg:px-4">
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <XCircle className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-medium text-slate-500 block">Failed Orders</span>
                <span className="text-base font-extrabold text-[#172033]">
                  {metrics.failedCount || 0}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 lg:pl-4">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <span className="text-[11px] font-medium text-slate-500 block">Total Orders</span>
                <span className="text-base font-extrabold text-[#172033]">
                  {metrics.totalOrders || 0}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Verification Feedback Banner */}
        {verifyMessage && (
          <div
            role={verifyMessage.type === "error" ? "alert" : "status"}
            className={`p-4 rounded-2xl text-xs flex items-center gap-3 border ${
              verifyMessage.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-rose-50 border-rose-200 text-rose-700"
            }`}
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{verifyMessage.text}</span>
          </div>
        )}

        {/* Transaction History Card */}
        <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#172033]">Transaction History</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                View and manage all your subscription and add-on transactions.
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {pagination.total} transactions
            </span>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
            {/* Status Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F1F5F9] rounded-xl">
              {[
                { id: "all", label: "All", count: metrics.totalOrders },
                { id: "paid", label: "Paid", count: metrics.paidCount },
                { id: "active", label: "Pending", count: metrics.activeCount },
                { id: "failed", label: "Failed", count: metrics.failedCount },
              ].map(({ id, label, count }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStatusFilter(id)}
                  className={`min-h-9 px-3 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    statusFilter === id
                      ? "bg-[#1D4ED8] text-white shadow-xs"
                      : "text-slate-600 hover:text-[#172033]"
                  }`}
                >
                  {label} ({count || 0})
                </button>
              ))}
            </div>

            {/* Search Form */}
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
              <div className="relative flex-grow sm:w-72">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  aria-label="Search transactions"
                  type="text"
                  placeholder="Search by Order ID or Payment ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="min-h-10 w-full pl-9 pr-3 text-xs rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#172033] placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                />
              </div>
              <button
                type="submit"
                className="min-h-10 px-4 text-xs font-bold rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#172033] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                Search
              </button>
            </form>
          </div>

          {/* Desktop Transactions Table */}
          <div className="hidden lg:block overflow-x-auto rounded-xl border border-[#E2E8F0]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-slate-600 font-bold">
                  <th scope="col" className="py-3 px-4">Order ID</th>
                  <th scope="col" className="py-3 px-4">Plan / Add-on</th>
                  <th scope="col" className="py-3 px-4">Customer</th>
                  <th scope="col" className="py-3 px-4">Amount</th>
                  <th scope="col" className="py-3 px-4">Date</th>
                  <th scope="col" className="py-3 px-4">Status</th>
                  <th scope="col" className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F7]">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-slate-500">
                      <div className="inline-block w-6 h-6 border-2 border-[#1D4ED8] border-t-transparent rounded-full animate-spin mb-2" />
                      <p>Loading transactions...</p>
                    </td>
                  </tr>
                ) : loadError ? (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-slate-600">
                      <AlertCircle className="w-7 h-7 mx-auto mb-2 text-rose-500" />
                      <p className="font-bold text-[#172033]">Billing history could not load</p>
                      <p className="mt-1">{loadError}</p>
                      <button
                        type="button"
                        onClick={() => fetchOrdersAndMetrics(pagination.page)}
                        className="mt-3 min-h-9 rounded-lg border border-[#E2E8F0] px-3 text-xs font-semibold hover:bg-[#F8FAFC] cursor-pointer"
                      >
                        Try again
                      </button>
                    </td>
                  </tr>
                ) : orders.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-slate-500">
                      <CreditCard className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="font-semibold">No payment transactions found.</p>
                    </td>
                  </tr>
                ) : (
                  orders.map((ord) => (
                    <tr
                      key={ord._id || ord.orderId}
                      className="hover:bg-[#F8FAFC] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-[#172033]">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate max-w-[140px]" title={ord.orderId}>
                            {ord.orderId}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(ord.orderId)}
                            className="p-1 rounded-md text-slate-400 hover:bg-[#EEF2F7] hover:text-[#172033] cursor-pointer"
                            title="Copy Order ID"
                            aria-label={`Copy order ID ${ord.orderId}`}
                          >
                            {copiedId === ord.orderId ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        {(ord.paymentId || ord.cfPaymentId || ord.payment_id) && (
                          <p
                            className="mt-0.5 max-w-[180px] truncate text-[10px] font-normal text-slate-400"
                            title={ord.paymentId || ord.cfPaymentId || ord.payment_id}
                          >
                            Payment ID: {ord.paymentId || ord.cfPaymentId || ord.payment_id}
                          </p>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-bold text-[#172033] capitalize">
                          {ord.planId || ord.addonType || ord.purpose || "Payment"}
                        </div>
                        <div className="text-[11px] text-slate-500 capitalize">
                          {ord.purpose || "subscription"}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#172033] truncate max-w-[160px]">
                          {ord.customerDetails?.customerName || "Customer"}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[200px]">
                          {ord.customerDetails?.customerEmail || "-"}
                        </div>
                      </td>

                      <td className="py-3 px-4 font-extrabold text-[#172033]">
                        ₹{(ord.orderAmount || 0).toLocaleString("en-IN")}
                      </td>

                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {formatDate(ord.createdAt)}
                      </td>

                      <td className="py-3 px-4">{getStatusBadge(ord.orderStatus)}</td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex justify-end">{renderOrderActions(ord)}</div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile / Tablet Transaction Cards */}
          <div className="lg:hidden space-y-3">
            {loading ? (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-8 text-center text-sm text-slate-500" role="status">
                <RefreshCw className="w-5 h-5 mx-auto mb-2 animate-spin text-[#1D4ED8]" />
                Loading payment history…
              </div>
            ) : loadError ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center" role="alert">
                <AlertCircle className="w-6 h-6 mx-auto mb-2 text-rose-500" />
                <p className="text-sm font-bold text-[#172033]">Billing history could not load</p>
                <p className="text-xs text-slate-600 mt-1">{loadError}</p>
                <button
                  type="button"
                  onClick={() => fetchOrdersAndMetrics(pagination.page)}
                  className="mt-3 min-h-10 rounded-lg border border-[#E2E8F0] bg-white px-4 text-xs font-bold text-[#172033] hover:bg-[#F8FAFC]"
                >
                  Try again
                </button>
              </div>
            ) : orders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-8 text-center">
                <CreditCard className="w-7 h-7 mx-auto mb-2 text-slate-400" />
                <p className="text-sm font-bold text-[#172033]">No payment transactions found</p>
                <p className="text-xs text-slate-500 mt-1">
                  Completed purchases and invoices will appear here.
                </p>
              </div>
            ) : (
              orders.map((ord) => (
                <article
                  key={ord._id || ord.orderId}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/50 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <p className="font-mono text-xs font-semibold text-[#172033] truncate" title={ord.orderId}>
                          {ord.orderId}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleCopy(ord.orderId)}
                          className="p-1 shrink-0 rounded-md text-slate-400 hover:bg-[#EEF2F7]"
                          aria-label={`Copy order ID ${ord.orderId}`}
                          title="Copy order ID"
                        >
                          {copiedId === ord.orderId ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      {(ord.paymentId || ord.cfPaymentId || ord.payment_id) && (
                        <p
                          className="mt-0.5 truncate font-mono text-[10px] text-slate-400"
                          title={ord.paymentId || ord.cfPaymentId || ord.payment_id}
                        >
                          Payment ID: {ord.paymentId || ord.cfPaymentId || ord.payment_id}
                        </p>
                      )}
                      <p className="text-sm font-bold text-[#172033] capitalize mt-1">
                        {ord.planId || ord.addonType || ord.purpose || "Payment"}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {ord.customerDetails?.customerName || "Customer"} · {formatDate(ord.createdAt)}
                      </p>
                    </div>
                    {getStatusBadge(ord.orderStatus)}
                  </div>
                  <div className="flex items-end justify-between gap-3 border-t border-[#E2E8F0] pt-3">
                    <div>
                      <p className="text-[11px] text-slate-500">Amount</p>
                      <p className="text-base font-extrabold text-[#172033]">
                        ₹{(ord.orderAmount || 0).toLocaleString("en-IN")}
                      </p>
                    </div>
                    {renderOrderActions(ord)}
                  </div>
                </article>
              ))
            )}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#EEF2F7]">
              <span className="text-xs text-slate-500" role="status" aria-atomic="true">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} orders)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => fetchOrdersAndMetrics(pagination.page - 1)}
                  aria-label="Previous page"
                  className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] disabled:opacity-40 text-slate-600 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => fetchOrdersAndMetrics(pagination.page + 1)}
                  aria-label="Next page"
                  className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] disabled:opacity-40 text-slate-600 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
