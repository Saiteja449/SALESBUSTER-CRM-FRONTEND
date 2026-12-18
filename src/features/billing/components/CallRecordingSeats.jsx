import { useEffect, useState } from "react";
import axios from "axios";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";

export const CALL_RECORDING_ADDON = "call_recording_analysis";

export default function CallRecordingSeats({
  headers = {},
  purchase = false,
  selected = [],
  onSelect,
  onBuySeats,
}) {
  const token = headers?.Authorization;
  const [roster, setRoster] = useState(null);
  const [assigned, setAssigned] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  useEffect(() => {
    const request = new AbortController();
    axios.get(API_ENDPOINTS.PAYMENT.RECORDING_SEATS, {
      ...(token ? { headers: { Authorization: token } } : {}),
      signal: request.signal,
    }).then(({ data }) => {
      setRoster(data);
      setAssigned(data.assignedUserIds || []);
    }).catch((err) => {
      if (!axios.isCancel(err)) setError(err.response?.data?.message || "Could not load the recording seat roster.");
    });
    return () => request.abort();
  }, [token]);

  async function saveAssignments() {
    setSaving(true);
    setError("");
    setSavedNotice("");
    try {
      const { data } = await axios.put(
        API_ENDPOINTS.PAYMENT.RECORDING_SEATS,
        { userIds: assigned },
        token ? { headers } : undefined
      );
      setRoster(data);
      setAssigned(data.assignedUserIds || []);
      setSavedNotice("Call recording permissions saved.");
      if (typeof onSelect === "function") {
        onSelect(selected.filter((id) => !(data.assignedUserIds || []).includes(id)));
      }
    } catch (err) {
      setError(err.response?.data?.message || "Could not save recording seat assignments.");
    } finally {
      setSaving(false);
    }
  }

  const toggle = (ids, id) => ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id];
  const hasChanges = roster
    ? JSON.stringify([...assigned].sort()) !== JSON.stringify([...(roster.assignedUserIds || [])].sort())
    : false;

  return (
    <section
      aria-label="Call recording access"
      className="space-y-3 rounded-[16px] border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card p-5 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05),0_1px_3px_0_rgba(15,23,42,0.03)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-[15px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.01em]">
            Call Recording Access
          </h3>
          <p className="text-xs text-[#64748B] dark:text-text-secondary mt-0.5">
            Select which salespeople are allowed to upload call recordings and run AI call analysis.
          </p>
        </div>
        {roster && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-[#EFF6FF] dark:bg-blue-500/15 px-2.5 py-1 text-xs font-semibold text-[#1E3A8A] dark:text-blue-300 tabular-nums">
              {roster.assignedUserIds.length} / {roster.capacity} seats assigned
            </span>
            {(roster.assignmentExpiresAt > 0 || roster.lastExpiresAt > 0) && (
              <span className="inline-flex items-center rounded-full bg-[#F8FAFC] dark:bg-bg-secondary px-2.5 py-1 text-xs font-semibold text-[#475569] dark:text-text-secondary border border-[#E2E8F0] dark:border-border-main">
                {roster.assignmentExpiresAt > Date.now() ? "Expires " : "Expired "}
                {new Date(roster.assignmentExpiresAt || roster.lastExpiresAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            )}
          </div>
        )}
      </div>

      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {savedNotice && !error && <p role="status" className="text-sm text-emerald-600 dark:text-emerald-400">{savedNotice}</p>}
      {!roster && !error && <p role="status" className="text-sm text-[#64748B] dark:text-text-secondary">Loading salespeople…</p>}

      {roster && (
        <>
          {roster.users.length === 0 && (
            <p className="text-sm text-[#64748B] dark:text-text-secondary">Add an active salesperson in Team settings to assign call recording access.</p>
          )}
          {roster.capacity === 0 && !purchase && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#CBD5E1] dark:border-border-main bg-[#F8FAFC] dark:bg-bg-secondary/40 px-4 py-3">
              <p className="text-xs text-[#64748B] dark:text-text-secondary">
                No active call recording seats on your plan. Purchase seats to enable call recording uploads for specific salespeople.
              </p>
              {typeof onBuySeats === "function" && (
                <button
                  type="button"
                  onClick={onBuySeats}
                  className="inline-flex items-center rounded-full bg-[#EFF6FF] hover:bg-[#E0E9FF] dark:bg-blue-500/15 dark:hover:bg-blue-500/25 border border-[#E2E8F0] dark:border-blue-500/20 px-3.5 py-1.5 text-xs font-semibold text-[#1E3A8A] dark:text-blue-300 transition-colors cursor-pointer"
                >
                  Buy Recording Seats →
                </button>
              )}
            </div>
          )}
          {roster.capacity > 0 && roster.users.length > 0 && (
            <fieldset className="space-y-3" disabled={saving}>
              <legend className="text-xs font-semibold uppercase tracking-wide text-[#64748B] dark:text-text-secondary">
                Enable or disable per salesperson
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {roster.users.map((user) => {
                  const isChecked = assigned.includes(user._id);
                  const atLimit = !isChecked && assigned.length >= roster.capacity;
                  return (
                    <label
                      key={user._id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm transition-colors ${
                        isChecked
                          ? "border-blue-500/40 bg-[#EFF6FF]/60 dark:bg-blue-500/10 text-[#111827] dark:text-text-primary"
                          : "border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-secondary/30 text-[#334155] dark:text-text-secondary"
                      } ${atLimit ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={atLimit}
                          onChange={() => {
                            setSavedNotice("");
                            setAssigned(toggle(assigned, user._id));
                          }}
                          className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="truncate font-medium">{user.name || user.email}</span>
                      </span>
                      <span className={`text-[11px] font-semibold shrink-0 ${isChecked ? "text-emerald-600 dark:text-emerald-400" : "text-[#94A3B8]"}`}>
                        {isChecked ? "Enabled" : "Disabled"}
                      </span>
                    </label>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={saveAssignments}
                    disabled={saving || !hasChanges}
                    className="rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 disabled:cursor-not-allowed px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    {saving ? "Saving…" : "Save assignments"}
                  </button>
                  {typeof onBuySeats === "function" && (
                    <button
                      type="button"
                      onClick={onBuySeats}
                      className="rounded-lg border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-secondary hover:bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#334155] dark:text-text-primary transition-colors cursor-pointer"
                    >
                      Add more seats
                    </button>
                  )}
                </div>
                {hasChanges && (
                  <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                    Unsaved changes
                  </span>
                )}
              </div>
            </fieldset>
          )}
          {purchase && (
            <fieldset className="space-y-2" disabled={saving}>
              <legend className="font-semibold text-sm text-[#111827] dark:text-text-primary">Select salespeople to buy seats for</legend>
              {roster.users.filter((user) => !roster.assignedUserIds.includes(user._id)).map((user) => (
                <label key={user._id} className="flex items-center gap-2 text-sm text-[#334155] dark:text-text-secondary">
                  <input type="checkbox" checked={selected.includes(user._id)}
                    onChange={() => onSelect?.(toggle(selected, user._id))} />
                  {user.name || user.email}
                </label>
              ))}
              <div className="rounded-lg border border-blue-200 dark:border-blue-500/30 bg-blue-50/70 dark:bg-blue-500/10 px-3 py-2">
                <p className="text-sm font-semibold text-[#1E3A8A] dark:text-blue-300">
                  {selected.length} {selected.length === 1 ? "user" : "users"} selected for checkout
                </p>
                {selected.length > 0 && (
                  <ul className="mt-1 space-y-0.5 text-xs text-[#334155] dark:text-text-secondary">
                    {roster.users.filter((user) => selected.includes(user._id)).map((user) => (
                      <li key={user._id}>{user.name || user.email}</li>
                    ))}
                  </ul>
                )}
              </div>
            </fieldset>
          )}
        </>
      )}
    </section>
  );
}
