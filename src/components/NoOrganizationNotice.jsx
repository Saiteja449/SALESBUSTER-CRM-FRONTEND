import { Building2, ArrowUpRight, LogOut, X } from "lucide-react";
import ThemeToggle from "./ThemeToggle.jsx";
import crmLogo from "../assets/images/Logo.png";

const SUBSCRIBE_URL = "https://salesbuster.ai/#/pricing";

/**
 * Friendly notice shown when a user does not have an organization account,
 * inviting them to subscribe to SalesBuster to get access.
 */
export default function NoOrganizationNotice({
  variant = "inline",
  onSignOut,
  onClose,
}) {
  if (variant === "modal") {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="no-org-modal-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fadeIn"
        onClick={onClose}
      >
        <div
          className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-200 relative animate-scaleUp text-center"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            if (e.key === "Escape" && onClose) onClose();
          }}
        >
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-[#28a0a4] focus-visible:outline-none"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          <div className="mx-auto mb-4 w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-[#28a0a4]">
            <Building2 className="w-6 h-6" aria-hidden="true" />
          </div>

          <h3
            id="no-org-modal-title"
            className="text-xl font-bold text-slate-900 tracking-tight mb-2"
          >
            No Organization Account Yet
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed mb-6">
            Welcome to SalesBuster! It looks like you don&apos;t have an
            organization account yet. Subscribe to SalesBuster to set up your
            workspace and get full access.
          </p>

          <div className="flex flex-col gap-2.5">
            <a
              href={SUBSCRIBE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#28a0a4] hover:bg-[#1e8b90] text-white shadow-md shadow-[#28a0a4]/25 transition-all"
            >
              <span>Subscribe to SalesBuster</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </a>

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="w-full inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
              >
                Try Another Email
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (variant === "page") {
    return (
      <div className="min-h-screen w-full bg-slate-100 dark:bg-[#071222] text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 sm:p-6 font-sans relative overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20">
          <ThemeToggle />
        </div>

        <div className="max-w-lg w-full bg-white dark:bg-bg-card border border-slate-200 dark:border-border-main rounded-3xl shadow-xl p-6 sm:p-10 text-center relative z-10">
          <div className="mb-6 flex justify-center">
            <div className="px-6 py-3 rounded-2xl bg-white shadow-xs border border-slate-200/80 inline-flex items-center justify-center">
              <img
                src={crmLogo}
                alt="SalesBuster AI"
                className="h-11 sm:h-12 w-auto object-contain max-w-[260px]"
              />
            </div>
          </div>

          <div className="mx-auto mb-4 w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 flex items-center justify-center text-[#28a0a4]">
            <Building2 className="w-6 h-6" aria-hidden="true" />
          </div>

          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mb-2.5">
            No Organization Account Yet
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-7">
            Welcome to SalesBuster! Your account isn&apos;t linked to an
            organization yet. Subscribe to SalesBuster to set up your workspace
            and get full access.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href={SUBSCRIBE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-[#28a0a4] hover:bg-[#1e8b90] text-white shadow-md shadow-[#28a0a4]/25 transition-all"
            >
              <span>Subscribe to SalesBuster</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </a>

            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-5 p-4 sm:p-5 rounded-2xl bg-teal-50/90 border border-teal-200 text-slate-800 shadow-xs animate-fadeIn"
    >
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-teal-100 text-[#28a0a4] shrink-0 mt-0.5">
          <Building2 className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="space-y-2.5 flex-1">
          <div>
            <p className="text-sm font-bold text-slate-900">
              No Organization Account Yet
            </p>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-1">
              Welcome to SalesBuster! It looks like you don&apos;t have an
              organization account yet. Subscribe to SalesBuster to create your
              workspace and get access.
            </p>
          </div>
          <a
            href={SUBSCRIBE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#28a0a4] hover:bg-[#1e8b90] text-white text-xs sm:text-sm font-semibold shadow-sm shadow-[#28a0a4]/20 transition-colors"
          >
            <span>Subscribe to SalesBuster</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
