import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Loader2,
  Mic,
  MicOff,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingCart,
  Users,
  X,
} from "lucide-react";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import { getAuthToken } from "../../billing/cashfreeCheckout.js";
import { useLiveOrganization } from "../../auth/useLiveOrganization.js";
import LiveOrganizationStatus from "../../../shared/components/LiveOrganizationStatus.jsx";

export default function CallRecordingManagement() {
  const liveOrganization = useLiveOrganization();
  const navigate = useNavigate();
  const location = useLocation();
  const pendingSelectUserId = location.state?.selectUserId;

  const [roster, setRoster] = useState(null);
  const [assigned, setAssigned] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [reloadToken, setReloadToken] = useState(0);

  const triggerReload = useCallback(() => {
    setLoading(true);
    setError("");
    setReloadToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const token = getAuthToken();

    axios
      .get(API_ENDPOINTS.PAYMENT.RECORDING_SEATS, {
        ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (!active) return;
        setRoster(data);
        setError("");
        const currentAssigned = data.assignedUserIds || [];
        if (
          pendingSelectUserId &&
          data.users?.some((user) => user._id === pendingSelectUserId) &&
          data.capacity > currentAssigned.length &&
          !currentAssigned.includes(pendingSelectUserId)
        ) {
          setAssigned([...currentAssigned, pendingSelectUserId]);
        } else {
          setAssigned(currentAssigned);
        }
      })
      .catch((err) => {
        if (!active || axios.isCancel(err)) return;
        setError(
          err.response?.data?.message ||
            "Could not load call recording seat roster."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [pendingSelectUserId, reloadToken]);

  const capacity = roster?.capacity || 0;
  const users = useMemo(() => roster?.users || [], [roster]);
  const serverAssigned = useMemo(
    () => roster?.assignedUserIds || [],
    [roster]
  );

  const hasChanges = useMemo(() => {
    if (!roster) return false;
    const a = [...assigned].sort();
    const b = [...serverAssigned].sort();
    return JSON.stringify(a) !== JSON.stringify(b);
  }, [roster, assigned, serverAssigned]);

  const toggleUser = (userId) => {
    setSavedNotice("");
    setError("");
    setAssigned((prev) => {
      if (prev.includes(userId)) {
        return prev.filter((id) => id !== userId);
      }
      if (prev.length >= capacity) {
        return prev;
      }
      return [...prev, userId];
    });
  };

  const handleEnableUpToLimit = () => {
    if (capacity <= 0 || users.length === 0) return;
    setSavedNotice("");
    setError("");
    const next = [...assigned];
    for (const user of users) {
      if (next.length >= capacity) break;
      if (!next.includes(user._id)) {
        next.push(user._id);
      }
    }
    setAssigned(next);
  };

  const handleDisableAll = () => {
    setSavedNotice("");
    setError("");
    setAssigned([]);
  };

  const handleReset = () => {
    setSavedNotice("");
    setError("");
    setAssigned(serverAssigned);
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSavedNotice("");
    try {
      const token = getAuthToken();
      const { data } = await axios.put(
        API_ENDPOINTS.PAYMENT.RECORDING_SEATS,
        { userIds: assigned },
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      );
      setRoster(data);
      setAssigned(data.assignedUserIds || []);
      setSavedNotice("Call recording permissions saved successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not save call recording permissions."
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((user) => {
      const isEnabled = assigned.includes(user._id);
      if (statusFilter === "enabled" && !isEnabled) return false;
      if (statusFilter === "disabled" && isEnabled) return false;
      if (!q) return true;
      return (
        (user.name || "").toLowerCase().includes(q) ||
        (user.email || "").toLowerCase().includes(q)
      );
    });
  }, [users, assigned, searchQuery, statusFilter]);

  const enabledCount = assigned.length;
  const remainingSeats = Math.max(0, capacity - enabledCount);
  const disabledCount = Math.max(0, users.length - enabledCount);
  const seatPercent =
    capacity > 0 ? Math.min(100, Math.round((enabledCount / capacity) * 100)) : 0;

  const expiryLabel =
    roster?.assignmentExpiresAt && roster.assignmentExpiresAt > 0
      ? new Date(roster.assignmentExpiresAt).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : null;

  const openAddonCheckout = () =>
    navigate("/billing/addons?addon=call_recording_analysis");

  if (liveOrganization.status !== "ready") {
    return <LiveOrganizationStatus {...liveOrganization} />;
  }

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-5">
      {/* Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-text-primary tracking-tight">
            Call Recording Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-text-secondary mt-1">
            Assign paid call recording seats to salespeople so they can upload call audio and run AI call analysis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => triggerReload()}
            disabled={loading || saving}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-border-main bg-white dark:bg-bg-card px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-text-primary hover:bg-slate-50 dark:hover:bg-bg-secondary transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={openAddonCheckout}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
          >
            <ShoppingCart className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {capacity > 0 ? "Manage / Add Seats" : "Buy Recording Seats"}
            </span>
          </button>
        </div>
      </header>

      {/* Seat Capacity & Permission Explanation Card */}
      <section
        aria-label="Recording seat capacity summary"
        className="rounded-2xl border border-slate-200 dark:border-border-main bg-white dark:bg-bg-card p-4 sm:p-5 shadow-sm space-y-4"
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-200/80 dark:border-border-main bg-slate-50/70 dark:bg-bg-secondary/30 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-text-secondary">
              <span>Seats Assigned</span>
              <Mic className="w-4 h-4 text-blue-600" aria-hidden="true" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-text-primary tabular-nums">
              {enabledCount}{" "}
              <span className="text-sm font-semibold text-slate-500 dark:text-text-secondary">
                / {capacity}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-text-secondary">
              {expiryLabel ? `Valid through ${expiryLabel}` : "Paid seat capacity"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 dark:border-border-main bg-slate-50/70 dark:bg-bg-secondary/30 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-text-secondary">
              <span>Available Seats</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {remainingSeats}
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-text-secondary">
              {remainingSeats > 0
                ? "Ready to assign"
                : capacity > 0
                  ? "At seat limit"
                  : "No active seats"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 dark:border-border-main bg-slate-50/70 dark:bg-bg-secondary/30 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-text-secondary">
              <span>Eligible Salespeople</span>
              <Users className="w-4 h-4 text-slate-500" aria-hidden="true" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-text-primary tabular-nums">
              {users.length}
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-text-secondary">
              Active team members
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 dark:border-border-main bg-slate-50/70 dark:bg-bg-secondary/30 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-text-secondary">
              <span>Upload Blocked</span>
              <MicOff className="w-4 h-4 text-slate-400" aria-hidden="true" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-text-primary tabular-nums">
              {disabledCount}
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-text-secondary">
              Cannot upload recordings
            </p>
          </div>
        </div>

        {/* Capacity Progress Bar + Clear Permission Note */}
        {capacity > 0 && (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-text-primary">
                Seat Usage ({seatPercent}%)
              </span>
              <span className="text-slate-500 dark:text-text-secondary">
                {remainingSeats > 0
                  ? `${remainingSeats} ${remainingSeats === 1 ? "seat" : "seats"} remaining`
                  : "All seats assigned — disable a rep or add seats to enable more"}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-bg-secondary overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  seatPercent >= 100
                    ? "bg-amber-500"
                    : "bg-blue-600"
                }`}
                style={{ width: `${seatPercent}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex items-start gap-2.5 rounded-xl border border-blue-100 dark:border-blue-500/20 bg-blue-50/70 dark:bg-blue-500/10 px-3.5 py-2.5 text-xs text-blue-900 dark:text-blue-200">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong>How permissions work:</strong> Each enabled salesperson uses 1 paid recording seat and can upload call recordings from mobile or web for AI analysis. Disabled salespeople keep full CRM access but cannot upload recordings.
          </p>
        </div>
      </section>

      {/* Feedback Banners */}
      {error && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 px-4 py-3 text-xs sm:text-sm text-red-700 dark:text-red-300"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => triggerReload()}
            className="self-start sm:self-auto rounded-lg border border-red-300 dark:border-red-500/40 bg-white dark:bg-bg-card px-3 py-1.5 text-xs font-bold hover:bg-red-100 dark:hover:bg-red-500/20 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {savedNotice && !error && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm text-emerald-800 dark:text-emerald-300"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="font-medium">{savedNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setSavedNotice("")}
            aria-label="Dismiss saved confirmation"
            className="p-1 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-500/20 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Assignment Section */}
      <section className="rounded-2xl border border-slate-200 dark:border-border-main bg-white dark:bg-bg-card p-4 sm:p-6 shadow-sm space-y-4">
        {loading && !roster ? (
          <div className="space-y-3" role="status" aria-live="polite">
            <span className="sr-only">Loading salespeople roster</span>
            <div className="h-10 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-bg-secondary" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {Array.from({ length: 4 }, (_, i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-bg-secondary"
                />
              ))}
            </div>
          </div>
        ) : capacity === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-border-main bg-slate-50/70 dark:bg-bg-secondary/30 p-8 text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Mic className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-text-primary">
              No Active Call Recording Seats
            </h2>
            <p className="text-xs text-slate-600 dark:text-text-secondary max-w-md mx-auto leading-relaxed">
              Your organization does not have any active recording seats yet. Purchase the AI Call Recording &amp; Analysis add-on to enable upload access for your salespeople.
            </p>
            <button
              type="button"
              onClick={openAddonCheckout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs font-bold text-white transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Purchase Recording Seats</span>
            </button>
          </div>
        ) : (
          <>
            {/* Search, Filter Tabs & Bulk Actions */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-border-main">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
                <div className="relative flex-1 sm:max-w-xs">
                  <label htmlFor="recording-rep-search" className="sr-only">
                    Search salespeople by name or email
                  </label>
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="recording-rep-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name or email..."
                    className="w-full rounded-xl border border-slate-200 dark:border-border-main bg-slate-50 dark:bg-bg-main pl-9 pr-8 py-2 text-xs text-slate-900 dark:text-text-primary placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div
                  className="inline-flex rounded-xl border border-slate-200 dark:border-border-main bg-slate-100/80 dark:bg-bg-main p-0.5 text-xs font-semibold self-start sm:self-auto"
                  role="tablist"
                  aria-label="Filter salespeople by upload access"
                >
                  {[
                    { key: "all", label: `All (${users.length})` },
                    { key: "enabled", label: `Enabled (${enabledCount})` },
                    { key: "disabled", label: `Disabled (${disabledCount})` },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={statusFilter === tab.key}
                      onClick={() => setStatusFilter(tab.key)}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                        statusFilter === tab.key
                          ? "bg-white dark:bg-bg-card text-slate-900 dark:text-text-primary shadow-xs"
                          : "text-slate-600 dark:text-text-secondary hover:text-slate-900 dark:hover:text-text-primary"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleEnableUpToLimit}
                  disabled={
                    saving ||
                    assigned.length >= capacity ||
                    assigned.length >= users.length
                  }
                  className="rounded-xl border border-slate-200 dark:border-border-main bg-slate-50 dark:bg-bg-secondary/40 hover:bg-slate-100 dark:hover:bg-bg-secondary px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-text-primary disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  Enable up to limit ({capacity})
                </button>
                <button
                  type="button"
                  onClick={handleDisableAll}
                  disabled={saving || assigned.length === 0}
                  className="rounded-xl border border-slate-200 dark:border-border-main bg-white dark:bg-bg-card hover:bg-slate-50 dark:hover:bg-bg-secondary px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-text-secondary hover:text-slate-900 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  Disable all
                </button>
              </div>
            </div>

            {/* Salesperson Roster */}
            {users.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Users className="w-8 h-8 text-slate-300 mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-slate-900 dark:text-text-primary">
                  No active salespeople found
                </p>
                <p className="text-xs text-slate-500 dark:text-text-secondary">
                  Add salespeople in Performance &amp; Reports first to assign recording seats.
                </p>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-sm font-semibold text-slate-900 dark:text-text-primary">
                  No salespeople match your search or filter
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset search &amp; filter</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredUsers.map((user) => {
                  const isChecked = assigned.includes(user._id);
                  const atLimit = !isChecked && assigned.length >= capacity;
                  const initials = String(user.name || user.email || "SR")
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join("")
                    .toUpperCase();

                  return (
                    <label
                      key={user._id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-all focus-within:ring-2 focus-within:ring-blue-500/40 ${
                        isChecked
                          ? "border-blue-500/50 bg-blue-50/60 dark:bg-blue-500/10"
                          : "border-slate-200 dark:border-border-main bg-slate-50/40 dark:bg-bg-secondary/20"
                      } ${
                        atLimit
                          ? "opacity-65 cursor-not-allowed"
                          : "cursor-pointer hover:border-blue-400"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={saving || atLimit}
                          onChange={() => toggleUser(user._id)}
                          aria-label={`Allow call recording uploads for ${user.name || user.email}`}
                          className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0 cursor-pointer disabled:cursor-not-allowed"
                        />
                        <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-[11px] font-bold flex items-center justify-center shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 dark:text-text-primary truncate">
                            {user.name || user.email}
                          </div>
                          {user.name && user.email && (
                            <div className="text-xs text-slate-500 dark:text-text-secondary truncate">
                              {user.email}
                            </div>
                          )}
                          {atLimit && (
                            <div className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 mt-0.5">
                              Seat limit reached
                            </div>
                          )}
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold shrink-0 ${
                          isChecked
                            ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300"
                            : "bg-slate-100 dark:bg-slate-700/40 text-slate-600 dark:text-text-secondary"
                        }`}
                      >
                        {isChecked ? (
                          <>
                            <Mic className="w-3 h-3" aria-hidden="true" />
                            <span>Enabled</span>
                          </>
                        ) : (
                          <>
                            <MicOff className="w-3 h-3" aria-hidden="true" />
                            <span>Disabled</span>
                          </>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            {/* Save & Reset Action Bar */}
            <div
              className={`pt-4 border-t border-slate-200 dark:border-border-main flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors ${
                hasChanges
                  ? "bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25"
                  : ""
              }`}
            >
              <div className="text-xs">
                {hasChanges ? (
                  <span className="font-bold text-amber-800 dark:text-amber-300">
                    Unsaved changes — {enabledCount} of {capacity} seats selected.
                  </span>
                ) : (
                  <span className="text-slate-600 dark:text-text-secondary">
                    {enabledCount} of {capacity} paid call recording seats assigned.
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                {hasChanges && (
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-border-main bg-white dark:bg-bg-card px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-text-primary hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || !hasChanges}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
                >
                  {saving && (
                    <Loader2
                      className="w-3.5 h-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  <span>{saving ? "Saving…" : "Save Assignments"}</span>
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
