import React from "react";

/**
 * Reusable dynamic field editor/renderer supporting SalesBuster's 76-type registry.
 */
export default function DynamicFieldRenderer({
  field,
  value,
  onChange,
  disabled = false,
  required = false,
}) {
  const type = field.fieldType;
  const baseCls =
    "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:opacity-60";

  if (field.isReadonly || disabled || ["formula", "calculated", "rollup", "record_count", "lookup_derived", "auto_number", "unique_id"].includes(type)) {
    return (
      <div className="px-3 py-2 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-sm text-slate-700 dark:text-slate-300">
        {value === undefined || value === null || value === ""
          ? "—"
          : Array.isArray(value)
          ? value.join(", ")
          : String(value)}
      </div>
    );
  }

  if (type === "checkbox" || type === "toggle") {
    return (
      <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
        />
        <span>{field.placeholder || (value ? "Yes" : "No")}</span>
      </label>
    );
  }

  if (type === "textarea" || type === "rich_text" || type === "ai_call_summary" || type === "ai_generated_text") {
    return (
      <textarea
        rows={3}
        value={value ?? ""}
        required={required}
        placeholder={field.placeholder || ""}
        onChange={(e) => onChange(e.target.value)}
        className={baseCls}
      />
    );
  }

  if (["select", "searchable_select", "dependent_select", "radio", "country", "state"].includes(type)) {
    const opts = field.options || field.configuration?.options || [];
    return (
      <select
        value={value ?? ""}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        className={baseCls}
      >
        <option value="">Select {field.label}...</option>
        {opts.map((opt, idx) => {
          const val = typeof opt === "string" ? opt : opt.value;
          const lbl = typeof opt === "string" ? opt : opt.label;
          return (
            <option key={val || idx} value={val}>
              {lbl}
            </option>
          );
        })}
      </select>
    );
  }

  if (["multi_select", "multi_checkbox", "tags"].includes(type)) {
    const opts = field.options || field.configuration?.options || [];
    const selected = Array.isArray(value) ? value : [];
    if (opts.length === 0) {
      return (
        <input
          type="text"
          value={selected.join(", ")}
          placeholder="Comma-separated values"
          onChange={(e) =>
            onChange(
              e.target.value
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
            )
          }
          className={baseCls}
        />
      );
    }
    return (
      <div className="flex flex-wrap gap-1.5">
        {opts.map((opt, idx) => {
          const val = typeof opt === "string" ? opt : opt.value;
          const lbl = typeof opt === "string" ? opt : opt.label;
          const active = selected.includes(val);
          return (
            <button
              key={val || idx}
              type="button"
              onClick={() =>
                onChange(
                  active ? selected.filter((x) => x !== val) : [...selected, val]
                )
              }
              className={`px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer border transition ${
                active
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
              }`}
            >
              {lbl}
            </button>
          );
        })}
      </div>
    );
  }

  if (type === "date") {
    return (
      <input
        type="date"
        value={value ?? ""}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        className={baseCls}
      />
    );
  }

  if (type === "time") {
    return (
      <input
        type="time"
        value={value ?? ""}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        className={baseCls}
      />
    );
  }

  if (type === "datetime") {
    return (
      <input
        type="datetime-local"
        value={value ? String(value).slice(0, 16) : ""}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        className={baseCls}
      />
    );
  }

  if (type === "color") {
    return (
      <input
        type="color"
        value={value || "#6366f1"}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-16 rounded border border-slate-200 cursor-pointer"
      />
    );
  }

  if (["integer", "decimal", "currency", "percentage", "rating", "slider", "duration", "year"].includes(type)) {
    return (
      <input
        type="number"
        step={type === "integer" || type === "year" ? "1" : "any"}
        value={value ?? ""}
        required={required}
        placeholder={field.placeholder || (type === "currency" ? "0.00" : "")}
        onChange={(e) => onChange(e.target.value === "" ? null : e.target.value)}
        className={baseCls}
      />
    );
  }

  const inputType =
    type === "email"
      ? "email"
      : type === "url" || type === "social_url"
      ? "url"
      : type === "phone" || type === "whatsapp"
      ? "tel"
      : "text";

  return (
    <input
      type={inputType}
      value={value ?? ""}
      required={required}
      placeholder={field.placeholder || ""}
      onChange={(e) => onChange(e.target.value)}
      className={baseCls}
    />
  );
}
