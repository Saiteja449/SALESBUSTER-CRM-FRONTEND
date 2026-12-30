import React, { useEffect, useState } from "react";
import axios from "axios";
import { Clock, Plus, Loader2 } from "lucide-react";
import { API_BASE_URL } from "../../../shared/lib/constants.js";

const FILTER_GROUPS = [
  { key: "", label: "All" },
  { key: "call_logged,recording_analyzed", label: "Calls" },
  { key: "whatsapp_sent,whatsapp_received", label: "Messages" },
  { key: "status_changed,stage_changed,assignment_changed", label: "Stage / Status" },
  { key: "followup_scheduled,followup_completed", label: "Follow-ups" },
  { key: "field_updated", label: "Fields" },
  { key: "note_added,outcome_recorded", label: "Notes" },
];

export default function LeadTimelinePanel({ leadId }) {
  const [events, setEvents] = useState([]);
  const [typeFilter, setTypeFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [adding, setAdding] = useState(false);

  const load = async (filter = typeFilter) => {
    if (!leadId) return;
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE_URL}/org-config/leads/${leadId}/timeline`, {
        params: filter ? { types: filter } : {},
      });
      setEvents(res.data?.data || []);
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(typeFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadId, typeFilter]);

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    try {
      setAdding(true);
      await axios.post(`${API_BASE_URL}/org-config/leads/${leadId}/timeline`, {
        eventType: "note_added",
        title: "Note Added",
        summary: noteText.trim(),
      });
      setNoteText("");
      load(typeFilter);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            End-to-End Lead Timeline
          </h3>
        </div>
        <div className="flex flex-wrap gap-1">
          {FILTER_GROUPS.map((g) => (
            <button
              key={g.label}
              type="button"
              onClick={() => setTypeFilter(g.key)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                typeFilter === g.key
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleAddNote} className="flex gap-2">
        <input
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          placeholder="Add a timeline note or outcome..."
          className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
        />
        <button
          type="submit"
          disabled={adding || !noteText.trim()}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5" /> Add
        </button>
      </form>

      {loading ? (
        <div className="flex items-center gap-2 text-xs text-slate-400 py-3">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600" /> Loading timeline...
        </div>
      ) : (
        <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
          {events.map((ev) => (
            <div key={ev.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 text-xs flex justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold text-slate-800 dark:text-slate-100">{ev.title}</div>
                {ev.summary && <div className="text-slate-600 dark:text-slate-300 mt-0.5">{ev.summary}</div>}
                <div className="text-[10px] text-slate-400 mt-1">
                  {ev.actorName} · {ev.eventType.replace(/_/g, " ")}
                </div>
              </div>
              <div className="text-[10px] text-slate-400 shrink-0 whitespace-nowrap">
                {ev.occurredAt ? new Date(ev.occurredAt).toLocaleString() : ""}
              </div>
            </div>
          ))}
          {events.length === 0 && (
            <div className="text-xs text-slate-400 text-center py-4">No timeline events found.</div>
          )}
        </div>
      )}
    </div>
  );
}
