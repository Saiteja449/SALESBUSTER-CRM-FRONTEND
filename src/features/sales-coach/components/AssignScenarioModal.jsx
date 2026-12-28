import { useState, useEffect } from "react";
import { X, Loader2, BookOpen, FileText, Image as ImageIcon, Video } from "lucide-react";
import { salesCoachApi } from "../api/salesCoachApi.js";

export default function AssignScenarioModal({
  isOpen,
  onClose,
  onSubmit,
  reps = [],
  meta,
  prefill = null,
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [level, setLevel] = useState(2);
  const [persona, setPersona] = useState("auto");
  const [targetService, setTargetService] = useState("");
  const [objectionFocus, setObjectionFocus] = useState([]);
  const [selectedMaterialIds, setSelectedMaterialIds] = useState([]);
  const [availableMaterials, setAvailableMaterials] = useState([]);
  const [loadingMaterials, setLoadingMaterials] = useState(false);
  const [dueDate, setDueDate] = useState("");
  const [minimumPassingScore, setMinimumPassingScore] = useState(70);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    setTitle(prefill?.title || "");
    setDescription(prefill?.description || "");
    setSelectedUserIds(prefill?.userId ? [String(prefill.userId)] : []);
    setLevel(prefill?.level || 2);
    setPersona(prefill?.persona || "auto");
    setTargetService(prefill?.targetService || "");
    setObjectionFocus(prefill?.objectionFocus || []);
    setSelectedMaterialIds(
      Array.isArray(prefill?.materialIds) ? prefill.materialIds.map(String) : []
    );
    setDueDate("");
    setMinimumPassingScore(70);

    let active = true;
    setLoadingMaterials(true);
    salesCoachApi
      .listMaterials()
      .then((list) => {
        if (active) setAvailableMaterials(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) setAvailableMaterials([]);
      })
      .finally(() => {
        if (active) setLoadingMaterials(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, prefill]);

  if (!isOpen) return null;

  const toggleRep = (id) => {
    const strId = String(id);
    setSelectedUserIds((prev) =>
      prev.includes(strId) ? prev.filter((x) => x !== strId) : [...prev, strId]
    );
  };

  const toggleObjection = (tagId) => {
    setObjectionFocus((prev) =>
      prev.includes(tagId) ? prev.filter((x) => x !== tagId) : [...prev, tagId]
    );
  };

  const toggleMaterial = (materialId) => {
    const strId = String(materialId);
    setSelectedMaterialIds((prev) =>
      prev.includes(strId) ? prev.filter((x) => x !== strId) : [...prev, strId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return setError("Please enter a scenario title.");
    if (selectedUserIds.length === 0) return setError("Select at least one sales rep.");
    setSubmitting(true);
    setError("");
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        userIds: selectedUserIds,
        level: Number(level),
        persona,
        targetService,
        objectionFocus,
        materialIds: selectedMaterialIds,
        dueDate: dueDate || null,
        minimumPassingScore: Number(minimumPassingScore) || 70,
      });
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Failed to assign scenario.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950">
        {/* Sticky Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-950">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Assign Voice Practice Scenario
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select reps, difficulty level, and objections for this call drill
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form wraps scrollable body + sticky footer */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          {/* Scrollable Body */}
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 space-y-4">
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Scenario Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Handle Competitor Pricing Objection"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Brief / Instructions
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional guidance for what the AI lead should push back on..."
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Assign To Sales Rep(s) *
              </label>
              <div className="mt-1.5 flex max-h-28 flex-wrap gap-2 overflow-y-auto rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
                {reps.length === 0 ? (
                  <span className="text-xs text-slate-400">No active sales reps found.</span>
                ) : (
                  reps.map((r) => {
                    const id = String(r.userId);
                    const active = selectedUserIds.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleRep(id)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                          active
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                        }`}
                      >
                        {r.userName}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Level</label>
                <select
                  value={level}
                  onChange={(e) => setLevel(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value={1}>Level 1 — Beginner</option>
                  <option value={2}>Level 2 — Intermediate</option>
                  <option value={3}>Level 3 — Advanced</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Personality</label>
                <select
                  value={persona}
                  onChange={(e) => setPersona(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {(meta?.personalities || ["auto", "Curious", "Analytical", "Skeptical"]).map((p) => (
                    <option key={p} value={p}>
                      {p === "auto" ? "Auto (Match Level)" : p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Target Service</label>
                <select
                  value={targetService}
                  onChange={(e) => setTargetService(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="">Any Service</option>
                  {(meta?.services || []).map((s) => (
                    <option key={s.name} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Pass Score (0–100)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={minimumPassingScore}
                  onChange={(e) => setMinimumPassingScore(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Objections to Test</label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(meta?.objectionTags || []).map((tag) => {
                  const active = objectionFocus.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleObjection(tag.id)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                        active
                          ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400"
                      }`}
                    >
                      {tag.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                Attach Study Material (Optional)
              </label>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Reps can review these before the call, and the AI Coach will use them directly.
              </p>
              <div className="mt-1.5 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
                {loadingMaterials ? (
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Loading library...
                  </span>
                ) : availableMaterials.length === 0 ? (
                  <span className="text-xs text-slate-400">
                    No materials uploaded yet. Add them in the Product Library tab.
                  </span>
                ) : (
                  availableMaterials.map((m) => {
                    const id = String(m._id);
                    const active = selectedMaterialIds.includes(id);
                    const Icon =
                      m.type === "video" ? Video : m.type === "image" ? ImageIcon : FileText;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleMaterial(id)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                          active
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                        }`}
                      >
                        <Icon className="h-3 w-3 shrink-0" />
                        <span className="max-w-[180px] truncate">{m.title}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Due Date (Optional)</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Assign Scenario
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
