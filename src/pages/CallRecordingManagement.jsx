import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  RefreshCw,
  Search,
  ShoppingCart,
  Users,
} from "lucide-react";
import { API_ENDPOINTS } from "../utils/constants.js";
import { getAuthToken } from "../services/cashfreeCheckout.js";
import { useLiveOrganization } from "../hooks/useLiveOrganization.js";
import LiveOrganizationStatus from "../components/LiveOrganizationStatus.jsx";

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

  const loadRoster = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const token = getAuthToken();
      const { data } = await axios.get(API_ENDPOINTS.PAYMENT.RECORDING_SEATS, {
        ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
        ...(signal ? { signal } : {}),
      });
      setRoster(data);
      const currentAssigned = data.assignedUserIds || [];
      if (pendingSelectUserId && data.users?.some((user) => user._id === pendingSelectUserId) && data.capacity > currentAssigned.length && !currentAssigned.includes(pendingSelectUserId)) {
        setAssigned([...currentAssigned, pendingSelectUserId]);
      } else {
        setAssigned(currentAssigned);
      }
    } catch (err) {
      if (!axios.isCancel(err)) {
        setError(
          err.response?.data?.message ||
            "Could not load call recording seat roster."
        );
      }
    } finally {
      setLoading(false);
    }
  }, [pendingSelectUserId]);

  useEffect(() => {
    const controller = new AbortController();
    loadRoster(controller.signal);
    return () => controller.abort();
  }, [loadRoster]);

  const capacity = roster?.capacity || 0;
  const users = roster?.users || [];
  const serverAssigned = roster?.assignedUserIds || [];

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
      setSavedNotice("Call recording permissions updated successfully.");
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
  const disabledCount = Math.max(0, users.length - enabledCount);
  const expiryLabel =
    roster?.assignmentExpiresAt && roster.assignmentExpiresAt > 0
      ? new Date(roster.assignmentExpiresAt).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : null;

  if (liveOrganization.status !== "ready") return <LiveOrganizationStatus {...liveOrganization} />;
  return (
    <div className="min-h-full p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-text-primary tracking-tight">
            Call Recording Management
          </h2>
          <p className="text-sm text-text-secondary mt-1">
            Control which salespeople can upload call recordings from mobile or web and run AI call analysis.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadRoster()}
            disabled={loading || saving}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-main bg-bg-card px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-bg-secondary transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/billing/addons?addon=call_recording_analysis")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>{capacity > 0 ? "Manage / Add Seats" : "Buy Recording Seats"}</span>
          </button>
        </div>
      </div>

      <section className="rounded-xl border border-blue-200 bg-blue-50/60 dark:bg-blue-500/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-text-secondary">Need AI SIM Calling seats or want to change your add-on? Open its selection directly.</p>
        <button type="button" onClick={() => navigate("/billing/addons?addon=call_recording_analysis")} className="shrink-0 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer">Select AI SIM Calling add-on</button>
      </section>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-border-main bg-bg-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
            <span>Paid Seats Used</span>
            <Mic className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-text-primary tabular-nums">
            {enabledCount} <span className="text-sm font-semibold text-text-secondary">/ {capacity}</span>
          </div>
          {expiryLabel && (
            <p className="mt-1 text-[11px] text-text-secondary">
              Active through {expiryLabel}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-border-main bg-bg-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
            <span>Active Salespeople</span>
            <Users className="w-4 h-4 text-slate-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-text-primary tabular-nums">
            {users.length}
          </div>
          <p className="mt-1 text-[11px] text-text-secondary">Eligible team members</p>
        </div>

        <div className="rounded-2xl border border-border-main bg-bg-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
            <span>Upload Enabled</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {enabledCount}
          </div>
          <p className="mt-1 text-[11px] text-text-secondary">Can upload & analyze calls</p>
        </div>

        <div className="rounded-2xl border border-border-main bg-bg-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
            <span>Upload Disabled</span>
            <MicOff className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-text-primary tabular-nums">
            {disabledCount}
          </div>
          <p className="mt-1 text-[11px] text-text-secondary">Blocked from call uploads</p>
        </div>
      </div>

      {/* Feedback Banners */}
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {savedNotice && !error && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Main Management Card */}
      <section className="rounded-2xl border border-border-main bg-bg-card p-5 space-y-4">
        {loading && !roster ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-text-secondary">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading salespeople…</span>
          </div>
        ) : capacity === 0 ? (
          <div className="rounded-xl border border-dashed border-border-main bg-bg-secondary/40 p-6 text-center space-y-3">
            <div className="mx-auto w-11 h-11 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Mic className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-text-primary">
              No Active Call Recording Seats
            </h3>
            <p className="text-xs text-text-secondary max-w-md mx-auto leading-relaxed">
              Purchase call recording seats for your organization to choose which salespeople are allowed to upload call recordings and use AI call analysis.
            </p>
            <button
              type="button"
              onClick={() => navigate("/billing/addons?addon=call_recording_analysis")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Purchase Recording Seats</span>
            </button>
          </div>
        ) : (
          <>
            {/* Filters & Bulk Actions */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                  <Search className="w-4 h-4 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search salesperson by name or email..."
                    className="w-full rounded-xl border border-border-main bg-bg-secondary/50 pl-9 pr-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="inline-flex rounded-xl border border-border-main bg-bg-secondary/40 p-0.5 text-xs font-semibold">
                  {[
                    { key: "all", label: `All (${users.length})` },
                    { key: "enabled", label: `Enabled (${enabledCount})` },
                    { key: "disabled", label: `Disabled (${disabledCount})` },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                        statusFilter === tab.key
                          ? "bg-bg-card text-text-primary shadow-xs"
                          : "text-text-secondary hover:text-text-primary"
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
                  disabled={saving || assigned.length >= capacity || assigned.length >= users.length}
                  className="rounded-xl border border-border-main bg-bg-secondary/50 hover:bg-bg-secondary px-3 py-1.5 text-xs font-semibold text-text-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  Enable up to limit ({capacity})
                </button>
                <button
                  type="button"
                  onClick={handleDisableAll}
                  disabled={saving || assigned.length === 0}
                  className="rounded-xl border border-border-main bg-bg-secondary/50 hover:bg-bg-secondary px-3 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  Disable all
                </button>
              </div>
            </div>

            {/* Salesperson Roster */}
            {users.length === 0 ? (
              <p className="py-8 text-center text-sm text-text-secondary">
                No active salespeople found. Add salespeople in Team Performance first.
              </p>
            ) : filteredUsers.length === 0 ? (
              <p className="py-8 text-center text-sm text-text-secondary">
                No salespeople match your current search or filter.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredUsers.map((user) => {
                  const isChecked = assigned.includes(user._id);
                  const atLimit = !isChecked && assigned.length >= capacity;
                  return (
                    <label
                      key={user._id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                        isChecked
                          ? "border-blue-500/40 bg-blue-500/5"
                          : "border-border-main bg-bg-secondary/20"
                      } ${atLimit ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:border-blue-400/50"}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={saving || atLimit}
                          onChange={() => toggleUser(user._id)}
                          className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-text-primary truncate">
                            {user.name || user.email}
                          </div>
                          {user.name && user.email && (
                            <div className="text-xs text-text-secondary truncate">
                              {user.email}
                            </div>
                          )}
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shrink-0 ${
                          isChecked
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-slate-500/10 text-text-secondary"
                        }`}
                      >
                        {isChecked ? (
                          <>
                            <Mic className="w-3 h-3" />
                            <span>Enabled</span>
                          </>
                        ) : (
                          <>
                            <MicOff className="w-3 h-3" />
                            <span>Disabled</span>
                          </>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            {/* Save Bar */}
            <div className="pt-3 border-t border-border-main flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-text-secondary">
                {hasChanges ? (
                  <span className="font-semibold text-amber-600 dark:text-amber-400">
                    You have unsaved changes ({enabledCount} of {capacity} seats selected).
                  </span>
                ) : (
                  <span>
                    {enabledCount} of {capacity} paid call recording seats assigned.
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {hasChanges && (
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={saving}
                    className="rounded-xl border border-border-main px-3.5 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || !hasChanges}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{saving ? "Saving…" : "Save Changes"}</span>
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
