import React from "react";
import { AlertTriangle, ExternalLink, RefreshCw } from "lucide-react";

const DEFAULT_META_BILLING_URL =
  "https://business.facebook.com/billing_hub/payment_settings";

export function EnablePaymentBadge({ billingUrl, className = "" }) {
  const href = billingUrl || DEFAULT_META_BILLING_URL;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title="Open Meta Business Manager Billing & Payments"
      className={`inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-900/50 transition-colors ${className}`}
    >
      <AlertTriangle className="h-3 w-3 shrink-0" />
      <span>Enable Payment</span>
      <ExternalLink className="h-2.5 w-2.5 shrink-0" />
    </a>
  );
}

export default function MetaPaymentBanner({
  billingUrl,
  wabaSettingsUrl,
  errorMessage,
  onRecheck,
  rechecking = false,
  compact = false,
}) {
  const href = billingUrl || DEFAULT_META_BILLING_URL;

  return (
    <div
      role="alert"
      className={`rounded-2xl border border-amber-200 bg-amber-50/90 dark:border-amber-800/60 dark:bg-amber-950/35 ${
        compact ? "px-4 py-3" : "px-5 py-4"
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-900 dark:bg-amber-900/70 dark:text-amber-200">
                Enable Payment
              </span>
              <h3 className="text-sm font-bold text-amber-950 dark:text-amber-100">
                Meta payment method required
              </h3>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-amber-900/85 dark:text-amber-200/85">
              Add a valid payment method to your{" "}
              <strong>Meta WhatsApp Business Account</strong> (not your Ad
              Account) to enable template automations (Welcome Message, Missed
              Call, 24-hr Re-engagement) and to run or schedule campaigns.
            </p>
            {errorMessage && (
              <p className="mt-1 text-[11px] text-amber-800/80 dark:text-amber-300/80">
                Meta reported: {errorMessage}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          {onRecheck && (
            <button
              type="button"
              onClick={onRecheck}
              disabled={rechecking}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100/70 disabled:opacity-60 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-slate-800 cursor-pointer transition-colors"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${rechecking ? "animate-spin" : ""}`}
              />
              <span>{rechecking ? "Checking..." : "Re-check Status"}</span>
            </button>
          )}
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-700 transition-colors"
          >
            <span>Enable Payment</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          {wabaSettingsUrl && (
            <a
              href={wabaSettingsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-[11px] font-semibold text-amber-800 underline underline-offset-2 hover:text-amber-950 dark:text-amber-300"
            >
              WhatsApp Accounts
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
