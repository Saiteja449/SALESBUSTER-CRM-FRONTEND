import React, { useEffect, useState } from "react";
import { Layers, Save, Loader2 } from "lucide-react";
import customFieldsApi from "../api/customFieldsApi.js";
import DynamicFieldRenderer from "./DynamicFieldRenderer.jsx";

/**
 * Non-destructive Custom Fields panel rendered inside LeadDetails when
 * `featureFlags.custom_fields_enabled` is true. Returns null when disabled.
 */
export default function LeadCustomFieldsPanel({ leadId, objectKey = "leads" }) {
  const [enabled, setEnabled] = useState(false);
  const [fields, setFields] = useState([]);
  const [values, setValues] = useState({});
  const [dirty, setDirty] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    if (!leadId) return;

    (async () => {
      try {
        const flagsRes = await customFieldsApi.getFlags();
        if (!active || !flagsRes?.data?.custom_fields_enabled) {
          setEnabled(false);
          return;
        }
        setEnabled(true);
        const [propsRes, valsRes] = await Promise.all([
          customFieldsApi.listProperties({ objectKey, fieldSource: "custom" }),
          customFieldsApi.getRecordValues(objectKey, leadId),
        ]);
        if (!active) return;
        setFields((propsRes?.data || []).filter((f) => f.isActive && f.isVisibleInForm !== false));
        setValues(valsRes?.data || {});
      } catch {
        if (active) setEnabled(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [leadId, objectKey]);

  if (!enabled || fields.length === 0) return null;

  const handleSave = async () => {
    if (Object.keys(dirty).length === 0) return;
    try {
      setSaving(true);
      setMessage("");
      await customFieldsApi.updateRecordValues(objectKey, leadId, dirty);
      setDirty({});
      setMessage("Custom fields saved.");
      setTimeout(() => setMessage(""), 2500);
    } catch (err) {
      setMessage(err?.response?.data?.message || "Failed to save custom fields.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Custom Fields
          </h3>
        </div>
        <button
          type="button"
          disabled={saving || Object.keys(dirty).length === 0}
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Save Custom Fields
        </button>
      </div>

      {message && (
        <div className="text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-2">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {fields.map((field) => (
          <div key={field._id || field.id} className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              {field.label}
              {field.isRequired && <span className="text-rose-500">*</span>}
            </label>
            <DynamicFieldRenderer
              field={field}
              value={values[field.internalName]}
              required={field.isRequired}
              onChange={(nextVal) => {
                setValues((prev) => ({ ...prev, [field.internalName]: nextVal }));
                setDirty((prev) => ({ ...prev, [field.internalName]: nextVal }));
              }}
            />
            {field.helpText && (
              <p className="text-[11px] text-slate-400">{field.helpText}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
