import React, { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  GripVertical,
  Plus,
  Save,
  Monitor,
  Tablet,
  Smartphone,
  ChevronUp,
  ChevronDown,
  Undo2,
  Redo2,
  Search,
  CheckCircle2,
  Eye,
  X,
  Maximize2,
  Minimize2,
  History,
  RotateCcw,
  Type,
  AlignLeft,
  Hash,
  IndianRupee,
  ListFilter,
  CheckSquare,
  Calendar,
  Phone,
  Mail,
  ToggleLeft,
  Upload,
  Sparkles,
  AlertCircle,
  EyeOff,
  ChevronRight,
  Clock,
  Layers,
} from "lucide-react";
import customFieldsApi from "../api/customFieldsApi.js";
import DynamicFieldRenderer from "./DynamicFieldRenderer.jsx";

const FRIENDLY_TYPES = {
  text: { label: "Short Text", Icon: Type },
  textarea: { label: "Long Text", Icon: AlignLeft },
  rich_text: { label: "Formatted Text", Icon: AlignLeft },
  email: { label: "Email", Icon: Mail },
  phone: { label: "Phone", Icon: Phone },
  whatsapp: { label: "WhatsApp", Icon: Phone },
  integer: { label: "Whole Number", Icon: Hash },
  decimal: { label: "Decimal Number", Icon: Hash },
  currency: { label: "Amount", Icon: IndianRupee },
  percentage: { label: "Percentage", Icon: Hash },
  select: { label: "Dropdown", Icon: ListFilter },
  searchable_select: { label: "Dropdown", Icon: ListFilter },
  multi_select: { label: "Multiple Choice", Icon: CheckSquare },
  radio: { label: "Multiple Choice", Icon: CheckSquare },
  checkbox: { label: "Yes / No", Icon: CheckSquare },
  multi_checkbox: { label: "Checkboxes", Icon: CheckSquare },
  toggle: { label: "Yes / No", Icon: ToggleLeft },
  date: { label: "Date", Icon: Calendar },
  time: { label: "Time", Icon: Clock },
  datetime: { label: "Date & Time", Icon: Calendar },
  file: { label: "File Upload", Icon: Upload },
  image: { label: "Image Upload", Icon: Upload },
  ai_call_summary: { label: "AI Summary", Icon: Sparkles },
};

function getFriendlyType(fieldType) {
  return (
    FRIENDLY_TYPES[fieldType] || {
      label: String(fieldType || "Short Text").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      Icon: Type,
    }
  );
}

function buildFallbackSections(properties = [], objectKey = "leads") {
  const active = properties.filter((p) => p.isActive !== false);
  const grouped = new Map();
  for (const p of active) {
    const groupName = p.groupName && p.groupName !== "Unassigned"
      ? p.groupName
      : `${objectKey.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())} Details`;
    if (!grouped.has(groupName)) grouped.set(groupName, []);
    grouped.get(groupName).push({
      internalName: p.internalName,
      label: p.label,
      fieldType: p.fieldType,
      placeholder: p.placeholder || "",
      helpText: p.helpText || "",
      options: p.options || p.configuration?.options || [],
      isRequired: Boolean(p.isRequired),
      isReadonly: Boolean(p.isReadonly),
      isCustom: Boolean(p.isCustom),
      fieldSource: p.fieldSource || "standard",
      width: ["textarea", "rich_text", "ai_call_summary", "address"].includes(p.fieldType) ? "full" : "half",
      showOnCreate: true,
      showOnEdit: true,
      showOnDetails: true,
    });
  }
  if (grouped.size === 0) {
    return [
      {
        id: "sec_main",
        title: `${objectKey.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())} Details`,
        columns: 2,
        fields: [],
      },
    ];
  }
  return Array.from(grouped.entries()).map(([title, fields], idx) => ({
    id: `sec_${idx}_${title.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
    title,
    columns: 2,
    fields,
  }));
}

function PaletteFieldItem({ field, alreadyAdded, onQuickAdd }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette:${field.internalName}`,
    data: { source: "palette", field },
    disabled: alreadyAdded,
  });
  const { label: typeLabel, Icon: TypeIcon } = getFriendlyType(field.fieldType);

  return (
    <div
      ref={setNodeRef}
      className={`group rounded-xl border px-3 py-2.5 flex items-center gap-2.5 transition bg-white ${
        isDragging
          ? "opacity-40 border-indigo-400"
          : alreadyAdded
          ? "border-slate-100 bg-slate-50/70"
          : "border-slate-200 hover:border-indigo-400"
      }`}
    >
      <button
        type="button"
        {...listeners}
        {...attributes}
        disabled={alreadyAdded}
        title={alreadyAdded ? "Already added to this form" : "Drag onto your form"}
        className={`shrink-0 touch-none ${
          alreadyAdded
            ? "text-slate-200 cursor-default"
            : "text-slate-400 hover:text-indigo-600 cursor-grab active:cursor-grabbing"
        }`}
      >
        <GripVertical className="w-4 h-4" />
      </button>
      <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
        <TypeIcon className="w-3.5 h-3.5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-semibold text-slate-800 truncate">{field.label}</div>
        <div className="text-[11px] text-slate-500 truncate">{typeLabel}</div>
      </div>
      {alreadyAdded ? (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full shrink-0">
          <CheckCircle2 className="w-3 h-3" /> Added
        </span>
      ) : (
        <button
          type="button"
          onClick={() => onQuickAdd(field)}
          title="Add to form"
          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white cursor-pointer transition shrink-0"
        >
          Add
        </button>
      )}
    </div>
  );
}

function LiveFormField({
  field,
  sectionId,
  index,
  total,
  isSelected,
  onSelect,
  onRemove,
  onMove,
}) {
  const { attributes, listeners, setNodeRef: setDragRef, isDragging } = useDraggable({
    id: `canvas:${sectionId}:${field.internalName}`,
    data: { source: "canvas", fromSectionId: sectionId, field },
  });
  const { isOver, setNodeRef: setDropRef } = useDroppable({
    id: `slot:${sectionId}:${field.internalName}`,
    data: { sectionId, targetInternalName: field.internalName },
  });

  const widthClass =
    field.width === "full"
      ? "col-span-full"
      : field.width === "third"
      ? "md:col-span-1"
      : "";

  return (
    <div
      ref={(el) => {
        setDragRef(el);
        setDropRef(el);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      className={`${widthClass} group relative rounded-xl border p-3.5 transition cursor-pointer bg-white ${
        isDragging ? "opacity-30" : ""
      } ${
        isOver
          ? "ring-2 ring-indigo-500 border-indigo-500"
          : isSelected
          ? "ring-2 ring-indigo-500/30 border-indigo-500"
          : "border-slate-200/90 hover:border-indigo-300"
      }`}
    >
      {isOver && (
        <div className="absolute -top-1.5 left-2 right-2 h-1 rounded-full bg-indigo-500 pointer-events-none" />
      )}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            {...listeners}
            {...attributes}
            onClick={(e) => e.stopPropagation()}
            className="text-slate-300 group-hover:text-slate-500 hover:text-indigo-600 cursor-grab active:cursor-grabbing touch-none"
            title="Drag to move"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </button>
          <span className="text-[13px] font-semibold text-slate-800 truncate">
            {field.label}
          </span>
          {field.isRequired && <span className="text-rose-500 text-xs font-bold">*</span>}
        </div>
        <div className="flex items-center gap-0.5 shrink-0 opacity-70 group-hover:opacity-100 transition">
          <button
            type="button"
            disabled={index === 0}
            onClick={(e) => {
              e.stopPropagation();
              onMove(-1);
            }}
            className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-25 cursor-pointer"
            title="Move up"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            onClick={(e) => {
              e.stopPropagation();
              onMove(1);
            }}
            className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-25 cursor-pointer"
            title="Move down"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            className="p-1 rounded hover:bg-amber-50 text-slate-500 hover:text-amber-700 cursor-pointer"
            title="Remove from form (keeps existing data)"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="pointer-events-none">
        <DynamicFieldRenderer
          field={{ ...field, isReadonly: false }}
          value=""
          onChange={() => {}}
          disabled={false}
        />
      </div>
      {field.helpText && (
        <p className="text-[11px] text-slate-400 mt-1">{field.helpText}</p>
      )}
    </div>
  );
}

function FormSection({
  section,
  isActiveSection,
  onActivate,
  onRename,
  onChangeColumns,
  onToggleCollapse,
  onRemoveSection,
  selectedFieldKey,
  onSelectField,
  onRemoveField,
  onMoveField,
}) {
  const { isOver, setNodeRef } = useDroppable({
    id: `section:${section.id}`,
    data: { sectionId: section.id },
  });

  const gridCols =
    section.columns === 3
      ? "grid-cols-1 md:grid-cols-3"
      : section.columns === 1
      ? "grid-cols-1"
      : "grid-cols-1 md:grid-cols-2";

  return (
    <div
      ref={setNodeRef}
      onClick={onActivate}
      className={`rounded-xl border bg-white p-4 sm:p-5 transition ${
        isOver
          ? "border-indigo-500 ring-2 ring-indigo-500/20"
          : isActiveSection
          ? "border-indigo-300"
          : "border-slate-200"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2 flex-1 min-w-[160px]">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCollapse();
            }}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
            title={section.collapsed ? "Expand section" : "Collapse section"}
          >
            <ChevronRight
              className={`w-4 h-4 transition-transform ${section.collapsed ? "" : "rotate-90"}`}
            />
          </button>
          <input
            value={section.title}
            onChange={(e) => onRename(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            className="text-[15px] font-bold text-slate-900 bg-transparent border-b border-transparent focus:border-indigo-400 outline-none px-1 py-0.5 flex-1 min-w-0"
          />
          <span className="text-[11px] text-slate-400 font-medium shrink-0">
            {section.fields.length} field{section.fields.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
            {[
              [1, "1 Col"],
              [2, "2 Col"],
              [3, "3 Col"],
            ].map(([n, lbl]) => (
              <button
                key={n}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeColumns(n);
                }}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer transition ${
                  section.columns === n
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemoveSection();
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-700 hover:bg-amber-50 cursor-pointer"
            title="Remove section"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!section.collapsed && (
        <div className={`grid ${gridCols} gap-3 mt-4`}>
          {section.fields.map((f, idx) => (
            <LiveFormField
              key={f.internalName}
              field={f}
              sectionId={section.id}
              index={idx}
              total={section.fields.length}
              isSelected={selectedFieldKey === `${section.id}:${f.internalName}`}
              onSelect={() => onSelectField(section.id, f.internalName)}
              onRemove={() => onRemoveField(section.id, f.internalName)}
              onMove={(dir) => onMoveField(section.id, idx, dir)}
            />
          ))}
          {section.fields.length === 0 && (
            <div
              className={`col-span-full rounded-xl border-2 border-dashed py-8 px-4 text-center transition ${
                isOver
                  ? "border-indigo-500 bg-indigo-50/40 text-indigo-700"
                  : "border-slate-200 bg-slate-50/60 text-slate-400"
              }`}
            >
              <div className="text-xs font-semibold">
                Drag a field here or click <strong>Add</strong> from the left panel
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function DynamicFormBuilder({
  objectKey = "leads",
  properties = [],
  onSaved,
  onOpenCreateProperty,
  onEditGlobalProperty,
  initialSections = null,
}) {
  const defaultTitle = `${objectKey.charAt(0).toUpperCase() + objectKey.slice(1).replace(/_/g, " ")} Form`;
  const [layoutName, setLayoutName] = useState(defaultTitle);
  const [surface, setSurface] = useState("create");
  const [previewMode, setPreviewMode] = useState("desktop");
  const [fullscreen, setFullscreen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [layoutStatus, setLayoutStatus] = useState("published"); // published | draft | unsaved | saving | saved | failed
  const [lastSavedText, setLastSavedText] = useState("");
  const [loadError, setLoadError] = useState("");
  const [layoutsList, setLayoutsList] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [removeConfirm, setRemoveConfirm] = useState(null); // { sectionId, field }
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);

  const [paletteSearch, setPaletteSearch] = useState("");
  const [paletteFilter, setPaletteFilter] = useState("all");

  const [sections, setSections] = useState([]);
  const [baselineSnapshot, setBaselineSnapshot] = useState("[]");
  const [activeSectionId, setActiveSectionId] = useState("sec_main");
  const [selectedRef, setSelectedRef] = useState(null);
  const [draggingField, setDraggingField] = useState(null);

  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);

  // Contextual drawer accordion state
  const [drawerOpenGroup, setDrawerOpenGroup] = useState({
    basic: true,
    options: true,
    visibility: false,
    advanced: false,
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  // Hydrate saved layout or automatic fallback from existing properties
  useEffect(() => {
    let cancelled = false;
    const hydrate = async () => {
      setLoadError("");
      setLayoutName(defaultTitle);
      try {
        const res = await customFieldsApi.listLayouts(objectKey);
        const list = res?.data || [];
        if (cancelled) return;
        setLayoutsList(list);

        if (initialSections && initialSections.length > 0) {
          setSections(initialSections);
          setActiveSectionId(initialSections[0].id);
          setBaselineSnapshot(JSON.stringify(initialSections));
          setLayoutStatus("draft");
          return;
        }

        const matched = list
          .filter((l) => l.surface === surface)
          .sort((a, b) => (b.version || 0) - (a.version || 0));
        const active =
          matched.find((l) => l.isDefault || l.status === "published") || matched[0];

        if (active && Array.isArray(active.sections) && active.sections.length > 0) {
          const totalPlaced = active.sections.reduce(
            (sum, s) => sum + (s.fields?.length || 0),
            0
          );
          if (totalPlaced > 0) {
            const hydrated = active.sections.map((s, idx) => ({
              id: s.id || `sec_${idx}`,
              title: s.title || `Section ${idx + 1}`,
              columns: s.columns || 2,
              collapsed: false,
              fields: (s.fields || []).map((f) => {
                const live = properties.find((p) => p.internalName === f.internalName);
                return {
                  ...f,
                  label: f.label || live?.label || f.internalName,
                  fieldType: f.fieldType || live?.fieldType || "text",
                  options: f.options?.length ? f.options : live?.options || [],
                };
              }),
            }));
            setLayoutName(active.name || defaultTitle);
            setSections(hydrated);
            setActiveSectionId(hydrated[0].id);
            setBaselineSnapshot(JSON.stringify(hydrated));
            setLayoutStatus(active.status === "draft" ? "draft" : "published");
            setLastSavedText(active.status === "published" ? "Published" : "Draft loaded");
            return;
          }
        }

        // No saved non-empty layout yet → auto-build compatible fallback from existing fields
        const fallback = buildFallbackSections(properties, objectKey);
        setSections(fallback);
        setActiveSectionId(fallback[0]?.id || "sec_main");
        setBaselineSnapshot(JSON.stringify(fallback));
        setLayoutStatus("published");
        setLastSavedText(
          properties.length > 0 ? "Loaded from existing fields" : "No fields yet"
        );
      } catch (err) {
        if (cancelled) return;
        setLoadError(
          err?.response?.data?.message ||
            "Could not load saved form layout. Showing your current fields."
        );
        const fallback = buildFallbackSections(properties, objectKey);
        setSections(fallback);
        setActiveSectionId(fallback[0]?.id || "sec_main");
        setBaselineSnapshot(JSON.stringify(fallback));
      }
    };
    hydrate();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objectKey, surface, properties.length]);

  const commitSections = (updater) => {
    setSections((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      setHistory((h) => [...h.slice(-19), prev]);
      setFuture([]);
      setLayoutStatus("unsaved");
      return next;
    });
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [sections, ...f]);
    setSections(prev);
    setLayoutStatus("unsaved");
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, sections]);
    setSections(next);
    setLayoutStatus("unsaved");
  };

  const addedKeys = useMemo(() => {
    const s = new Set();
    for (const sec of sections) for (const f of sec.fields) s.add(f.internalName);
    return s;
  }, [sections]);

  const filteredPalette = useMemo(() => {
    const q = paletteSearch.trim().toLowerCase();
    return properties.filter((p) => {
      if (paletteFilter === "standard" && p.fieldSource !== "standard") return false;
      if (paletteFilter === "custom" && !p.isCustom) return false;
      if (!q) return true;
      return (
        String(p.label || "").toLowerCase().includes(q) ||
        String(p.fieldType || "").toLowerCase().includes(q)
      );
    });
  }, [properties, paletteSearch, paletteFilter]);

  const toCanvasField = (p) => ({
    internalName: p.internalName,
    label: p.label,
    fieldType: p.fieldType,
    placeholder: p.placeholder || "",
    helpText: p.helpText || "",
    options: p.options || p.configuration?.options || [],
    isRequired: Boolean(p.isRequired),
    isReadonly: Boolean(p.isReadonly),
    isCustom: Boolean(p.isCustom),
    fieldSource: p.fieldSource || "standard",
    width: ["textarea", "rich_text", "ai_call_summary", "address"].includes(p.fieldType) ? "full" : "half",
    showOnCreate: true,
    showOnEdit: true,
    showOnDetails: true,
  });

  const addFieldToSection = (field, targetSectionId = activeSectionId, beforeKey = null) => {
    if (addedKeys.has(field.internalName)) return;
    const sid = sections.some((s) => s.id === targetSectionId)
      ? targetSectionId
      : sections[0]?.id;
    if (!sid) return;
    commitSections((prev) =>
      prev.map((sec) => {
        if (sec.id !== sid) return sec;
        if (sec.fields.some((f) => f.internalName === field.internalName)) return sec;
        const item = toCanvasField(field);
        if (beforeKey) {
          const idx = sec.fields.findIndex((f) => f.internalName === beforeKey);
          if (idx >= 0) {
            const nextFields = [...sec.fields];
            nextFields.splice(idx, 0, item);
            return { ...sec, fields: nextFields };
          }
        }
        return { ...sec, fields: [...sec.fields, item] };
      })
    );
    setSelectedRef({ sectionId: sid, internalName: field.internalName });
  };

  const handleDragStart = (event) => {
    setDraggingField(event.active?.data?.current?.field || null);
  };

  const handleDragEnd = (event) => {
    setDraggingField(null);
    const { active, over } = event;
    if (!over) return;
    const data = active.data?.current;
    const overId = String(over.id);
    if (!data?.field) return;

    let targetSectionId = null;
    let beforeKey = null;
    if (overId.startsWith("section:")) {
      targetSectionId = overId.replace(/^section:/, "");
    } else if (overId.startsWith("slot:")) {
      const parts = overId.split(":");
      targetSectionId = parts[1];
      beforeKey = parts.slice(2).join(":");
    }
    if (!targetSectionId) return;

    if (data.source === "palette") {
      addFieldToSection(data.field, targetSectionId, beforeKey);
      return;
    }

    if (data.source === "canvas") {
      const fromSectionId = data.fromSectionId;
      const movedField = data.field;
      if (fromSectionId === targetSectionId && beforeKey === movedField.internalName) return;

      commitSections((prev) => {
        const withoutMoved = prev.map((sec) =>
          sec.id === fromSectionId
            ? { ...sec, fields: sec.fields.filter((f) => f.internalName !== movedField.internalName) }
            : sec
        );
        return withoutMoved.map((sec) => {
          if (sec.id !== targetSectionId) return sec;
          const nextFields = [...sec.fields];
          if (beforeKey) {
            const idx = nextFields.findIndex((f) => f.internalName === beforeKey);
            if (idx >= 0) {
              nextFields.splice(idx, 0, movedField);
              return { ...sec, fields: nextFields };
            }
          }
          nextFields.push(movedField);
          return { ...sec, fields: nextFields };
        });
      });
      setSelectedRef({ sectionId: targetSectionId, internalName: movedField.internalName });
    }
  };

  const selectedField = useMemo(() => {
    if (!selectedRef) return null;
    const sec = sections.find((s) => s.id === selectedRef.sectionId);
    return sec?.fields.find((f) => f.internalName === selectedRef.internalName) || null;
  }, [sections, selectedRef]);

  const updateSelectedField = (patch) => {
    if (!selectedRef) return;
    commitSections((prev) =>
      prev.map((sec) =>
        sec.id === selectedRef.sectionId
          ? {
              ...sec,
              fields: sec.fields.map((f) =>
                f.internalName === selectedRef.internalName ? { ...f, ...patch } : f
              ),
            }
          : sec
      )
    );
  };

  const changeSummary = useMemo(() => {
    try {
      const base = JSON.parse(baselineSnapshot || "[]");
      const baseFields = new Map();
      for (const s of base) for (const f of s.fields || []) baseFields.set(f.internalName, f);
      const currFields = new Map();
      for (const s of sections) for (const f of s.fields || []) currFields.set(f.internalName, f);

      const added = [];
      const removed = [];
      const renamed = [];
      const reqChanged = [];

      for (const [k, f] of currFields) {
        if (!baseFields.has(k)) added.push(f.label);
        else {
          const prev = baseFields.get(k);
          if (prev.label !== f.label) renamed.push(`${prev.label} → ${f.label}`);
          if (Boolean(prev.isRequired) !== Boolean(f.isRequired)) {
            reqChanged.push(`${f.label} (${f.isRequired ? "Required" : "Optional"})`);
          }
        }
      }
      for (const [k, f] of baseFields) {
        if (!currFields.has(k)) removed.push(f.label);
      }
      return { added, removed, renamed, reqChanged, totalFields: currFields.size };
    } catch {
      return { added: [], removed: [], renamed: [], reqChanged: [], totalFields: addedKeys.size };
    }
  }, [baselineSnapshot, sections, addedKeys.size]);

  const handleSave = async (publish = false) => {
    if (publish && changeSummary.totalFields === 0) {
      onSaved?.("Please add at least one field before publishing this form.");
      return;
    }
    try {
      setSaving(true);
      setLayoutStatus("saving");
      await customFieldsApi.saveLayout({
        objectKey,
        name: layoutName,
        surface,
        sections,
        publish,
        isDefault: publish,
      });
      setBaselineSnapshot(JSON.stringify(sections));
      setLayoutStatus(publish ? "published" : "saved");
      setLastSavedText(publish ? "Published just now" : "Draft saved just now");
      setShowPublishModal(false);
      onSaved?.(
        publish
          ? `Your ${objectKey.replace(/_/g, " ")} form has been updated successfully.`
          : "Draft saved."
      );
      const listRes = await customFieldsApi.listLayouts(objectKey);
      setLayoutsList(listRes?.data || []);
    } catch (err) {
      setLayoutStatus("failed");
      onSaved?.(err?.response?.data?.message || "Could not save form layout. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const statusBadge = {
    published: { label: "Published", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    draft: { label: "Draft", cls: "bg-amber-50 text-amber-700 border-amber-200" },
    unsaved: { label: "Unsaved changes", cls: "bg-amber-50 text-amber-700 border-amber-200" },
    saving: { label: "Saving…", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
    saved: { label: "All changes saved", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    failed: { label: "Save failed", cls: "bg-rose-50 text-rose-700 border-rose-200" },
  }[layoutStatus] || { label: "Published", cls: "bg-slate-50 text-slate-600 border-slate-200" };

  const canvasWidth =
    previewMode === "mobile"
      ? "max-w-[390px] mx-auto"
      : previewMode === "tablet"
      ? "max-w-[700px] mx-auto"
      : "w-full";

  const wrapperClass = fullscreen
    ? "fixed inset-0 z-50 bg-slate-50 p-4 overflow-y-auto flex flex-col gap-3"
    : "space-y-3";

  return (
    <div className={wrapperClass}>
      {/* Compact Sticky Toolbar */}
      <div className="sticky top-0 z-20 bg-white rounded-xl border border-slate-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <input
            value={layoutName}
            onChange={(e) => {
              setLayoutName(e.target.value);
              setLayoutStatus("unsaved");
            }}
            aria-label="Form name"
            className="px-2.5 py-1.5 rounded-lg border border-transparent hover:border-slate-200 focus:border-indigo-400 text-sm font-bold text-slate-900 focus:outline-none min-w-[150px] max-w-[230px]"
          />
          <select
            value={surface}
            onChange={(e) => setSurface(e.target.value)}
            aria-label="Form type"
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <option value="create">Create Form</option>
            <option value="edit">Edit Form</option>
            <option value="quick_create">Quick Create</option>
            <option value="detail">Details Layout</option>
            <option value="mobile_create">Mobile Form</option>
            <option value="website_form">Website Form</option>
          </select>
          <span className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${statusBadge.cls}`}>
            {statusBadge.label}
          </span>
          {lastSavedText && layoutStatus !== "unsaved" && (
            <span className="text-[11px] text-slate-400 hidden sm:inline">{lastSavedText}</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMobilePaletteOpen(true)}
            className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Field
          </button>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              disabled={history.length === 0}
              onClick={handleUndo}
              title="Undo"
              className="p-1.5 rounded-md hover:bg-white disabled:opacity-30 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5 text-slate-700" />
            </button>
            <button
              type="button"
              disabled={future.length === 0}
              onClick={handleRedo}
              title="Redo"
              className="p-1.5 rounded-md hover:bg-white disabled:opacity-30 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5 text-slate-700" />
            </button>
          </div>

          <div className="hidden sm:inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            {[
              ["desktop", Monitor, "Desktop"],
              ["tablet", Tablet, "Tablet"],
              ["mobile", Smartphone, "Mobile"],
            ].map(([mode, Icon, label]) => (
              <button
                key={mode}
                type="button"
                title={`${label} preview`}
                onClick={() => setPreviewMode(mode)}
                className={`p-1.5 rounded-md cursor-pointer transition ${
                  previewMode === mode
                    ? "bg-white text-indigo-600 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" /> Preview
          </button>

          <button
            type="button"
            onClick={() => setShowHistory(true)}
            title="Layout history"
            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
          >
            <History className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            title={fullscreen ? "Exit full screen" : "Full screen editor"}
            className="hidden md:inline-flex p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Save Draft
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => setShowPublishModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Publish
          </button>
        </div>
      </div>

      {loadError && (
        <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* 2-PANEL WORKSPACE (Maximized live form area) */}
      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex gap-4 items-start min-h-[calc(100vh-230px)]">
          {/* LEFT PANEL — Available Fields */}
          <aside className="hidden lg:flex flex-col w-[300px] shrink-0 bg-white rounded-xl border border-slate-200 p-3.5 space-y-3 sticky top-16 max-h-[calc(100vh-140px)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800">Available Fields</span>
              {onOpenCreateProperty && (
                <button
                  type="button"
                  onClick={onOpenCreateProperty}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Create Field
                </button>
              )}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={paletteSearch}
                onChange={(e) => setPaletteSearch(e.target.value)}
                placeholder="Search fields..."
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs outline-none focus:bg-white focus:border-indigo-400"
              />
            </div>

            <div className="flex gap-1">
              {[
                ["all", "All"],
                ["standard", "Default"],
                ["custom", "Custom"],
              ].map(([f, lbl]) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setPaletteFilter(f)}
                  className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition ${
                    paletteFilter === f
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
              {filteredPalette.map((field) => (
                <PaletteFieldItem
                  key={field._id || field.internalName}
                  field={field}
                  alreadyAdded={addedKeys.has(field.internalName)}
                  onQuickAdd={(f) => addFieldToSection(f, activeSectionId)}
                />
              ))}
              {filteredPalette.length === 0 && (
                <div className="text-xs text-slate-400 text-center py-6">
                  No fields match your search.
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                const newId = `sec_${Date.now()}`;
                commitSections((prev) => [
                  ...prev,
                  { id: newId, title: `Section ${prev.length + 1}`, columns: 2, collapsed: false, fields: [] },
                ]);
                setActiveSectionId(newId);
              }}
              className="w-full py-2 rounded-lg border border-dashed border-slate-300 hover:border-indigo-400 text-xs font-semibold text-slate-600 hover:text-indigo-700 inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Section
            </button>
          </aside>

          {/* CENTER PANEL — Full-Width Live Form */}
          <div className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-100/70 p-4 space-y-3 min-h-[540px]">
            <div className="flex items-center justify-between text-xs text-slate-500 px-0.5">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Layers className="w-3.5 h-3.5" />
                {addedKeys.size} field{addedKeys.size === 1 ? "" : "s"} in {sections.length} section{sections.length === 1 ? "" : "s"}
                <span className="hidden sm:inline text-slate-400">· Click any field to edit its settings</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  const newId = `sec_${Date.now()}`;
                  commitSections((prev) => [
                    ...prev,
                    { id: newId, title: `Section ${prev.length + 1}`, columns: 2, collapsed: false, fields: [] },
                  ]);
                  setActiveSectionId(newId);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-indigo-400 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Section
              </button>
            </div>

            <div className={`space-y-3 transition-all ${canvasWidth}`}>
              {sections.map((sec) => (
                <FormSection
                  key={sec.id}
                  section={sec}
                  isActiveSection={activeSectionId === sec.id}
                  onActivate={() => setActiveSectionId(sec.id)}
                  onRename={(title) =>
                    commitSections((prev) =>
                      prev.map((s) => (s.id === sec.id ? { ...s, title } : s))
                    )
                  }
                  onChangeColumns={(cols) =>
                    commitSections((prev) =>
                      prev.map((s) => (s.id === sec.id ? { ...s, columns: cols } : s))
                    )
                  }
                  onToggleCollapse={() =>
                    commitSections((prev) =>
                      prev.map((s) => (s.id === sec.id ? { ...s, collapsed: !s.collapsed } : s))
                    )
                  }
                  onRemoveSection={() => {
                    if (sections.length === 1) return;
                    commitSections((prev) => prev.filter((s) => s.id !== sec.id));
                    if (selectedRef?.sectionId === sec.id) setSelectedRef(null);
                  }}
                  selectedFieldKey={
                    selectedRef ? `${selectedRef.sectionId}:${selectedRef.internalName}` : ""
                  }
                  onSelectField={(sid, key) => setSelectedRef({ sectionId: sid, internalName: key })}
                  onRemoveField={(sid, key) => {
                    const secObj = sections.find((s) => s.id === sid);
                    const fld = secObj?.fields.find((f) => f.internalName === key);
                    if (fld) setRemoveConfirm({ sectionId: sid, field: fld });
                  }}
                  onMoveField={(sid, idx, dir) => {
                    commitSections((prev) =>
                      prev.map((s) => {
                        if (s.id !== sid) return s;
                        const target = idx + dir;
                        if (target < 0 || target >= s.fields.length) return s;
                        const nextFields = [...s.fields];
                        const [item] = nextFields.splice(idx, 1);
                        nextFields.splice(target, 0, item);
                        return { ...s, fields: nextFields };
                      })
                    );
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <DragOverlay>
          {draggingField ? (
            <div className="rounded-xl border border-indigo-500 bg-white px-3.5 py-2.5 shadow-xl text-xs font-semibold text-slate-900 inline-flex items-center gap-2">
              <GripVertical className="w-3.5 h-3.5 text-indigo-500" />
              {draggingField.label}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* MOBILE ADD FIELD BOTTOM SHEET */}
      {mobilePaletteOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-end lg:hidden">
          <div className="bg-white w-full max-h-[80vh] rounded-t-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Add a Field</h3>
              <button type="button" onClick={() => setMobilePaletteOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <input
              value={paletteSearch}
              onChange={(e) => setPaletteSearch(e.target.value)}
              placeholder="Search fields..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
            />
            <div className="flex-1 overflow-y-auto space-y-2">
              {filteredPalette.map((field) => (
                <PaletteFieldItem
                  key={field._id || field.internalName}
                  field={field}
                  alreadyAdded={addedKeys.has(field.internalName)}
                  onQuickAdd={(f) => {
                    addFieldToSection(f, activeSectionId);
                    setMobilePaletteOpen(false);
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CONTEXTUAL RIGHT-SIDE EDIT FIELD DRAWER (only opens when a field is selected) */}
      {selectedField && (
        <div className="fixed inset-0 z-50 bg-slate-900/25 flex justify-end" onClick={() => setSelectedRef(null)}>
          <div
            className="bg-white w-full sm:w-[400px] h-full shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Edit Field</h3>
                <p className="text-xs text-slate-500">Changes apply to this form layout</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRef(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-sm">
              {/* Live preview */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 pointer-events-none">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Live Preview
                </div>
                <DynamicFieldRenderer field={selectedField} value="" onChange={() => {}} />
              </div>

              {/* Basic Settings */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setDrawerOpenGroup((g) => ({ ...g, basic: !g.basic }))}
                  className="w-full px-4 py-2.5 bg-slate-50 text-xs font-bold text-slate-800 flex items-center justify-between cursor-pointer"
                >
                  Basic Settings
                  <ChevronDown className={`w-3.5 h-3.5 transition ${drawerOpenGroup.basic ? "rotate-180" : ""}`} />
                </button>
                {drawerOpenGroup.basic && (
                  <div className="p-4 space-y-3 text-xs">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Field Name</label>
                      <input
                        value={selectedField.label}
                        onChange={(e) => updateSelectedField({ label: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none focus:border-indigo-400"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Placeholder</label>
                      <input
                        value={selectedField.placeholder || ""}
                        onChange={(e) => updateSelectedField({ placeholder: e.target.value })}
                        placeholder="e.g. Enter value"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none focus:border-indigo-400"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Help Text</label>
                      <input
                        value={selectedField.helpText || ""}
                        onChange={(e) => updateSelectedField({ helpText: e.target.value })}
                        placeholder="Short instruction shown below the field"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none focus:border-indigo-400"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="font-semibold text-slate-700">Field Width</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          ["full", "Full"],
                          ["half", "Half"],
                          ["third", "One Third"],
                        ].map(([w, lbl]) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => updateSelectedField({ width: w })}
                            className={`py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                              (selectedField.width || "half") === w
                                ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                                : "border-slate-200 text-slate-600"
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>
                    <label className="flex items-center justify-between pt-1 cursor-pointer">
                      <span className="font-semibold text-slate-700">Required</span>
                      <input
                        type="checkbox"
                        checked={Boolean(selectedField.isRequired)}
                        onChange={(e) => updateSelectedField({ isRequired: e.target.checked })}
                        className="w-4 h-4 accent-indigo-600"
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* Field Options shortcut for global editing */}
              {onEditGlobalProperty && (
                <button
                  type="button"
                  onClick={() => {
                    const globalProp = properties.find(
                      (p) => p.internalName === selectedField.internalName
                    );
                    if (globalProp) {
                      setSelectedRef(null);
                      onEditGlobalProperty(globalProp);
                    }
                  }}
                  className="w-full py-2 px-3 rounded-xl border border-indigo-200 bg-indigo-50/60 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer text-left"
                >
                  Edit dropdown choices &amp; global settings →
                </button>
              )}

              {/* Visibility */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setDrawerOpenGroup((g) => ({ ...g, visibility: !g.visibility }))}
                  className="w-full px-4 py-2.5 bg-slate-50 text-xs font-bold text-slate-800 flex items-center justify-between cursor-pointer"
                >
                  Visibility
                  <ChevronDown className={`w-3.5 h-3.5 transition ${drawerOpenGroup.visibility ? "rotate-180" : ""}`} />
                </button>
                {drawerOpenGroup.visibility && (
                  <div className="p-4 space-y-2.5 text-xs">
                    {[
                      ["showOnCreate", "Show when creating a record"],
                      ["showOnEdit", "Show when editing a record"],
                      ["showOnDetails", "Show on details page"],
                    ].map(([k, lbl]) => (
                      <label key={k} className="flex items-center justify-between cursor-pointer">
                        <span className="text-slate-700">{lbl}</span>
                        <input
                          type="checkbox"
                          checked={selectedField[k] !== false}
                          onChange={(e) => updateSelectedField({ [k]: e.target.checked })}
                          className="w-4 h-4 accent-indigo-600"
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Advanced Settings (collapsed by default) */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setDrawerOpenGroup((g) => ({ ...g, advanced: !g.advanced }))}
                  className="w-full px-4 py-2.5 bg-slate-50 text-xs font-bold text-slate-800 flex items-center justify-between cursor-pointer"
                >
                  Advanced Settings
                  <ChevronDown className={`w-3.5 h-3.5 transition ${drawerOpenGroup.advanced ? "rotate-180" : ""}`} />
                </button>
                {drawerOpenGroup.advanced && (
                  <div className="p-4 space-y-2 text-xs">
                    <div>
                      <div className="font-semibold text-slate-600">API Name (read-only)</div>
                      <div className="mt-1 px-2.5 py-1.5 rounded-lg bg-slate-100 font-mono text-slate-700">
                        {selectedField.internalName}
                      </div>
                    </div>
                    <label className="flex items-center justify-between pt-1 cursor-pointer">
                      <span className="text-slate-700">Read-only on this form</span>
                      <input
                        type="checkbox"
                        checked={Boolean(selectedField.isReadonly)}
                        onChange={(e) => updateSelectedField({ isReadonly: e.target.checked })}
                        className="w-4 h-4 accent-indigo-600"
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setRemoveConfirm({ sectionId: selectedRef.sectionId, field: selectedField });
                  setSelectedRef(null);
                }}
                className="text-xs font-semibold text-amber-700 hover:underline cursor-pointer"
              >
                Remove from form
              </button>
              <button
                type="button"
                onClick={() => setSelectedRef(null)}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REMOVE FROM FORM CONFIRMATION (never deletes stored data) */}
      {removeConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Remove &ldquo;{removeConfirm.field.label}&rdquo; from this form?
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              This field will no longer appear on this form. <strong>Existing customer information will be preserved.</strong> You can add it back anytime from Available Fields.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRemoveConfirm(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  commitSections((prev) =>
                    prev.map((s) =>
                      s.id === removeConfirm.sectionId
                        ? {
                            ...s,
                            fields: s.fields.filter(
                              (f) => f.internalName !== removeConfirm.field.internalName
                            ),
                          }
                        : s
                    )
                  );
                  setRemoveConfirm(null);
                }}
                className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
              >
                Remove from Form
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REVIEW & PUBLISH MODAL */}
      {showPublishModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Review Your Changes</h3>
              <button type="button" onClick={() => setShowPublishModal(false)} className="cursor-pointer">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="space-y-2 text-xs text-slate-700">
              <div className="flex justify-between p-2.5 rounded-lg bg-slate-50">
                <span>Fields added</span>
                <strong className="text-emerald-700">{changeSummary.added.length}</strong>
              </div>
              <div className="flex justify-between p-2.5 rounded-lg bg-slate-50">
                <span>Fields removed from layout</span>
                <strong className="text-amber-700">{changeSummary.removed.length}</strong>
              </div>
              <div className="flex justify-between p-2.5 rounded-lg bg-slate-50">
                <span>Fields renamed</span>
                <strong>{changeSummary.renamed.length}</strong>
              </div>
              <div className="flex justify-between p-2.5 rounded-lg bg-slate-50">
                <span>Required settings changed</span>
                <strong>{changeSummary.reqChanged.length}</strong>
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Existing customer records are never deleted or overwritten when publishing layout changes.
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Continue Editing
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPublishModal(false);
                  setShowPreviewModal(true);
                }}
                className="px-3.5 py-2 rounded-lg border border-indigo-200 bg-indigo-50 text-xs font-semibold text-indigo-700 cursor-pointer"
              >
                Preview Form
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(true)}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
              >
                Publish Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CLEAN FORM PREVIEW MODAL */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div className="font-bold text-sm text-slate-900">{layoutName} — Preview</div>
              <button type="button" onClick={() => setShowPreviewModal(false)} className="cursor-pointer">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 bg-slate-50 space-y-4">
              {sections.map((sec) => (
                <div key={sec.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                    {sec.title}
                  </div>
                  <div className={`grid ${sec.columns === 3 ? "grid-cols-1 md:grid-cols-3" : sec.columns === 1 ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2"} gap-3`}>
                    {sec.fields.map((f) => (
                      <div key={f.internalName} className={f.width === "full" ? "col-span-full" : ""}>
                        <DynamicFieldRenderer field={f} value="" onChange={() => {}} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* LAYOUT HISTORY DRAWER */}
      {showHistory && (
        <div className="fixed inset-0 z-50 bg-slate-900/30 flex justify-end" onClick={() => setShowHistory(false)}>
          <div className="bg-white w-full max-w-sm h-full shadow-2xl flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Layout History</h3>
              <button type="button" onClick={() => setShowHistory(false)} className="cursor-pointer">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {layoutsList
                .filter((l) => l.surface === surface)
                .map((l) => (
                  <div key={l._id} className="p-3.5 rounded-xl border border-slate-200 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <strong className="text-slate-900">{l.name}</strong>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">
                        v{l.version || 1}
                      </span>
                    </div>
                    <div className="text-slate-500 capitalize">
                      {l.status || "published"} · {l.sections?.reduce((s, x) => s + (x.fields?.length || 0), 0) || 0} fields
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (Array.isArray(l.sections) && l.sections.length > 0) {
                          commitSections(l.sections);
                          setShowHistory(false);
                          onSaved?.(`Loaded version ${l.version || 1}. Click Publish to make it live.`);
                        }
                      }}
                      className="inline-flex items-center gap-1 text-indigo-600 font-semibold hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Restore this version
                    </button>
                  </div>
                ))}
              {layoutsList.filter((l) => l.surface === surface).length === 0 && (
                <div className="text-xs text-slate-400 text-center py-8">
                  No saved versions yet. Publish your form to create version 1.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
