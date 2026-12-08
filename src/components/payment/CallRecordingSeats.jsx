import { useEffect, useState } from "react";
import axios from "axios";
import { API_ENDPOINTS } from "../../utils/constants";

export const CALL_RECORDING_ADDON = "call_recording_analysis";

export default function CallRecordingSeats({ headers, purchase, selected, onSelect }) {
  const token = headers.Authorization;
  const [roster, setRoster] = useState(null);
  const [assigned, setAssigned] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const request = new AbortController();
    axios.get(API_ENDPOINTS.PAYMENT.RECORDING_SEATS, {
      headers: { Authorization: token },
      signal: request.signal,
    }).then(({ data }) => {
      setRoster(data);
      setAssigned(data.assignedUserIds);
    }).catch((err) => {
      if (!axios.isCancel(err)) setError(err.response?.data?.message || "Could not load the recording seat roster.");
    });
    return () => request.abort();
  }, [token]);

  async function saveAssignments() {
    setSaving(true);
    setError("");
    try {
      const { data } = await axios.put(API_ENDPOINTS.PAYMENT.RECORDING_SEATS, { userIds: assigned }, { headers });
      setRoster(data);
      setAssigned(data.assignedUserIds);
      onSelect(selected.filter((id) => !data.assignedUserIds.includes(id)));
    } catch (err) {
      setError(err.response?.data?.message || "Could not save recording seat assignments.");
    } finally {
      setSaving(false);
    }
  }

  const toggle = (ids, id) => ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id];

  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
      <h3 className="font-bold">Call recording seats</h3>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {!roster && !error && <p role="status">Loading salespeople…</p>}
      {roster && (
        <>
          <p className="text-sm">{roster.assignedUserIds.length} of {roster.capacity} paid seats assigned</p>
          {roster.users.length === 0 && <p className="text-sm">Add an active salesperson in Team settings.</p>}
          {roster.capacity > 0 && (
            <fieldset className="space-y-2" disabled={saving}>
              <legend className="font-semibold">Manage paid seats</legend>
              {roster.users.map((user) => (
                <label key={user._id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={assigned.includes(user._id)}
                    disabled={!assigned.includes(user._id) && assigned.length >= roster.capacity}
                    onChange={() => setAssigned(toggle(assigned, user._id))} />
                  {user.name || user.email}
                </label>
              ))}
              <button type="button" onClick={saveAssignments}
                className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold">
                {saving ? "Saving…" : "Save assignments"}
              </button>
            </fieldset>
          )}
          {purchase && (
            <fieldset className="space-y-2" disabled={saving}>
              <legend className="font-semibold">Select salespeople to buy seats for</legend>
              {roster.users.filter((user) => !roster.assignedUserIds.includes(user._id)).map((user) => (
                <label key={user._id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={selected.includes(user._id)}
                    onChange={() => onSelect(toggle(selected, user._id))} />
                  {user.name || user.email}
                </label>
              ))}
              <p className="text-sm">{selected.length} seats selected for checkout</p>
            </fieldset>
          )}
        </>
      )}
    </section>
  );
}
