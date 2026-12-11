import React from "react";
import { X, Check, ArrowRight } from "lucide-react";

const Instagram = ({ className = "w-4 h-4" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

export default function InstagramAccountSelectModal({
  isOpen,
  onClose,
  accounts = [],
  onSelectAccount,
  isLoading = false,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-bg-card border border-border-main rounded-2xl max-w-md w-full shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-border-main flex items-center justify-between bg-bg-secondary/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-500 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Instagram className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-text-primary">
                Select Facebook Page & Instagram Account
              </h3>
              <p className="text-[11px] text-text-secondary">
                Choose the Facebook Page and linked Instagram account to connect
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="p-1 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-secondary transition cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Account List */}
        <div className="p-5 space-y-2.5 max-h-[380px] overflow-y-auto">
          <p className="text-xs text-text-secondary mb-2">
            Confirm the Facebook Page and linked Instagram Professional account you want to connect to SalesBuster:
          </p>

          {accounts.map((acc) => (
            <div
              key={acc.instagramId}
              className="flex items-center justify-between p-3 rounded-xl border border-border-main/70 bg-bg-card hover:bg-bg-secondary/60 hover:border-blue-500/30 transition-all group"
            >
              <div className="flex items-center gap-3 min-w-0">
                {acc.profilePictureUrl ? (
                  <img
                    src={acc.profilePictureUrl}
                    alt={acc.username}
                    className="w-10 h-10 rounded-full object-cover border border-border-main shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500/20 to-blue-500/20 text-blue-400 font-bold flex items-center justify-center text-xs shrink-0 border border-blue-500/30">
                    {acc.username.substring(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-text-primary truncate">
                    @{acc.username}
                  </h4>
                  <p className="text-[11px] text-text-secondary truncate">
                    {acc.pageName ? `Page: ${acc.pageName}` : ""}
                    {acc.pageId ? ` (ID: ${acc.pageId})` : ""}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isLoading}
                onClick={() => onSelectAccount(acc)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-blue-600 to-blue-600 hover:from-blue-500 hover:to-blue-500 text-white font-medium text-xs rounded-xl transition shadow-xs shrink-0 cursor-pointer disabled:opacity-50"
              >
                <span>Connect</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-border-main bg-bg-secondary/30 flex items-center justify-between">
          <span className="text-[11px] text-text-secondary">
            You can switch accounts at any time from Unified Inbox.
          </span>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-3 py-1.5 text-xs text-text-secondary hover:text-text-primary rounded-lg transition cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
