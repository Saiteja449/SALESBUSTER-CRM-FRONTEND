import React, { useMemo, useState } from "react";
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
  Trash2,
  Monitor,
  Tablet,
  Smartphone,
  ChevronUp,
  ChevronDown,
  Undo2,
  Redo2,
  Search,
  Settings2,
  CheckCircle2,
  Eye,
  X,
} from "lucide-react";
import customFieldsApi from "../api/customFieldsApi.js";
import DynamicFieldRenderer from "./DynamicFieldRenderer.jsx";

function SidebarFieldCard({ field, alreadyAdded, onQuickAdd }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette:${field.internalName}`,
    data: { source: "palette", field },
  });

  return (
    <div
      ref={setNodeRef}
      className={`group rounded-xl border px-3 py-2.5 flex items-center gap-2.5 transition bg-white ${
        isDragging
          ? "opacity-40 border-indigo-400"
          : alreadyAdded
          ? "border-emerald-200 bg-emerald-50/40"
          : "border-slate-200 hover:border-indigo-400 hover:shadow-xs"
      }`}
    >
      <button
        type="button"
        {...listeners}
        {...attributes}
        title="Drag onto canvas"
        className="text-slate-400 hover:text-indigo-600 cursor-grab active:cursor-grabbing shrink-0 touch-none"
      >
        <GripVertical className="w-4 h-4" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold text-slate-800 truncate">
          {field.label}
        </div>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 capitalize">
            {String(field.fieldType || "text").replace(/_/g, " ")}
          </span>
          {alreadyAdded && (
            <span className="text-[10px] font-semibold text-emerald-600 inline-flex items-center gap-0.5">
              <CheckCircle2 className="w-2.5 h-2.5" /> Added
            </span>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={() => onQuickAdd(field)}
        title={alreadyAdded ? "Already added" : "Add to active section"}
        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 cursor-pointer transition ${
          alreadyAdded
            ? "bg-emerald-100 text-emerald-700"
            : "bg-slate-100 text-slate-600 hover:bg-indigo-600 hover:text-white"
        }`}
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

function CanvasFieldCard({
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

  const widthClass = field.width === "full" ? "col-span-full" : "";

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
      className={`${widthClass} relative rounded-xl border p-3.5 transition cursor-pointer bg-white ${
        isDragging ? "opacity-30" : ""
      } ${
        isOver
          ? "ring-2 ring-indigo-500 border-indigo-500"
          : isSelected
          ? "ring-2 ring-indigo-500/40 border-indigo-500 shadow-xs"
          : "border-slate-200 hover:border-slate-300"
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            {...listeners}
            {...attributes}
            onClick={(e) => e.stopPropagation()}
            className="text-slate-400 hover:text-indigo-600 cursor-grab active:cursor-grabbing touch-none"
            title="Drag to reorder or move section"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-semibold text-slate-800 truncate">
            {field.label}
          </span>
          {field.isRequired && <span className="text-rose-500 text-xs font-bold">*</span>}
          {field.isReadonly && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-medium">
              Read-only
            </span>
          )}
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            disabled={index === 0}
            onClick={(e) => {
              e.stopPropagation();
              onMove(-1);
            }}
            className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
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
            className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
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
            className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
            title="Remove from layout"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live non-interactive field preview */}
      <div className="pointer-events-none opacity-90">
        <DynamicFieldRenderer
          field={{ ...field, isReadonly: false }}
          value=""
          onChange={() => {}}
          disabled={false}
        />
      </div>
      {field.helpText && (
        <p className="text-[11px] text-slate-400 mt-1.5">{field.helpText}</p>
      )}
    </div>
  );
}

function DroppableCanvasSection({
  section,
  isActiveSection,
  onActivate,
  onRename,
  onDeleteSection,
  onChangeColumns,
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
      : section.columns === 2
      ? "grid-cols-1 md:grid-cols-2"
      : "grid-cols-1";

  return (
    <div
      ref={setNodeRef}
      onClick={onActivate}
      className={`rounded-2xl border bg-white p-5 transition space-y-4 ${
        isOver
          ? "border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/10"
          : isActiveSection
          ? "border-indigo-300 shadow-sm"
          : "border-slate-200 shadow-2xs"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <input
          value={section.title}
          onChange={(e) => onRename(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          className="text-sm font-bold text-slate-900 bg-transparent border-b border-transparent focus:border-indigo-400 outline-none px-1 py-0.5"
        />
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
            {[1, 2, 3].map((n) => (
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
                {n} Col
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteSection();
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
            title="Delete section"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className={`grid ${gridCols} gap-3`}>
        {section.fields.map((f, idx) => (
          <CanvasFieldCard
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
            className={`col-span-full rounded-xl border-2 border-dashed py-10 px-4 text-center transition ${
              isOver
                ? "border-indigo-500 bg-indigo-50/50 text-indigo-700"
                : "border-slate-200 bg-slate-50/60 text-slate-400"
            }`}
          >
            <div className="text-xs font-semibold">
              Drop fields here or click the <span className="inline-block px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">+</span> button on the left
            </div>
            <div className="text-[11px] mt-1">
              Build your form just like HubSpot — reorder freely by dragging
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function DynamicFormBuilder({
  objectKey = "leads",
  properties = [],
  onSaved,
  onOpenCreateProperty,
}) {
  const [layoutName, setLayoutName] = useState(`${objectKey.charAt(0).toUpperCase() + objectKey.slice(1).replace(/_/g, " ")} Form`);
  React.useEffect(() => {
    setLayoutName(`${objectKey.charAt(0).toUpperCase() + objectKey.slice(1).replace(/_/g, " ")} Form`);
  }, [objectKey]);
  const [surface, setSurface] = useState("create");
  const [previewMode, setPreviewMode] = useState("desktop");
  const [saving, setSaving] = useState(false);

  const [paletteSearch, setPaletteSearch] = useState("");
  const [paletteFilter, setPaletteFilter] = useState("all");

  const [sections, setSections] = useState([
    { id: "sec_main", title: "Lead Details", columns: 2, fields: [] },
  ]);
  const [activeSectionId, setActiveSectionId] = useState("sec_main");
  const [selectedRef, setSelectedRef] = useState(null); // { sectionId, internalName }
  const [draggingField, setDraggingField] = useState(null);

  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
  );

  const commitSections = (updater) => {
    setSections((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      setHistory((h) => [...h.slice(-19), prev]);
      setFuture([]);
      return next;
    });
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [sections, ...f]);
    setSections(prev);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, sections]);
    setSections(next);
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
        String(p.internalName || "").toLowerCase().includes(q) ||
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
    width: ["textarea", "rich_text", "ai_call_summary"].includes(p.fieldType) ? "full" : "half",
  });

  const addFieldToSection = (field, targetSectionId = activeSectionId, beforeKey = null) => {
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
        // Remove from source
        const withoutMoved = prev.map((sec) =>
          sec.id === fromSectionId
            ? { ...sec, fields: sec.fields.filter((f) => f.internalName !== movedField.internalName) }
            : sec
        );
        // Insert into target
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

  const handleSave = async (publish = false) => {
    try {
      setSaving(true);
      await customFieldsApi.saveLayout({
        objectKey,
        name: layoutName,
        surface,
        sections,
        publish,
        isDefault: publish,
      });
      onSaved?.(publish ? "Layout published successfully." : "Layout draft saved.");
    } catch (err) {
      onSaved?.(err?.response?.data?.message || "Failed to save layout.");
    } finally {
      setSaving(false);
    }
  };

  const canvasWidth =
    previewMode === "mobile"
      ? "max-w-[390px] mx-auto"
      : previewMode === "tablet"
      ? "max-w-[700px] mx-auto"
      : "w-full";

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            value={layoutName}
            onChange={(e) => setLayoutName(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 min-w-[200px]"
          />
          <select
            value={surface}
            onChange={(e) => setSurface(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <option value="create">Create Record Form</option>
            <option value="edit">Edit Record Form</option>
            <option value="quick_create">Quick Create Modal</option>
            <option value="detail">Record Detail Panel</option>
            <option value="mobile_create">Mobile Create</option>
            <option value="website_form">Website Lead Form</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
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
            disabled={saving}
            onClick={() => handleSave(false)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
          >
            <Save className="w-3.5 h-3.5" />
            Publish Layout
          </button>
        </div>
      </div>

      {/* 3-Pane HubSpot Builder */}
      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* LEFT: Searchable Field Palette */}
          <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Add Fields
              </h3>
              {onOpenCreateProperty && (
                <button
                  type="button"
                  onClick={onOpenCreateProperty}
                  className="text-[11px] font-semibold text-indigo-600 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> New Field
                </button>
              )}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={paletteSearch}
                onChange={(e) => setPaletteSearch(e.target.value)}
                placeholder="Search properties..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs outline-none focus:bg-white focus:border-indigo-400"
              />
            </div>

            <div className="flex gap-1">
              {["all", "standard", "custom"].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setPaletteFilter(f)}
                  className={`flex-1 py-1 rounded-lg text-[11px] font-semibold capitalize cursor-pointer transition ${
                    paletteFilter === f
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {filteredPalette.map((field) => (
                <SidebarFieldCard
                  key={field._id || field.internalName}
                  field={field}
                  alreadyAdded={addedKeys.has(field.internalName)}
                  onQuickAdd={(f) => addFieldToSection(f, activeSectionId)}
                />
              ))}
              {filteredPalette.length === 0 && (
                <div className="text-xs text-slate-400 text-center py-6">
                  No matching fields found.
                </div>
              )}
            </div>
          </div>

          {/* CENTER: Live Drag-and-Drop Form Canvas */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-slate-100/70 p-4 space-y-4 min-h-[600px]">
            <div className="flex items-center justify-between text-xs text-slate-500 px-1">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Eye className="w-3.5 h-3.5" />
                Live {previewMode} canvas — {addedKeys.size} field{addedKeys.size === 1 ? "" : "s"} placed
              </span>
              <button
                type="button"
                onClick={() => {
                  const newId = `sec_${Date.now()}`;
                  commitSections((prev) => [
                    ...prev,
                    { id: newId, title: `Section ${prev.length + 1}`, columns: 2, fields: [] },
                  ]);
                  setActiveSectionId(newId);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-indigo-400 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Section
              </button>
            </div>

            <div className={`space-y-4 transition-all ${canvasWidth}`}>
              {sections.map((sec) => (
                <DroppableCanvasSection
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
                  onDeleteSection={() => {
                    if (sections.length === 1) return;
                    commitSections((prev) => prev.filter((s) => s.id !== sec.id));
                    if (selectedRef?.sectionId === sec.id) setSelectedRef(null);
                  }}
                  selectedFieldKey={
                    selectedRef ? `${selectedRef.sectionId}:${selectedRef.internalName}` : ""
                  }
                  onSelectField={(sid, key) => setSelectedRef({ sectionId: sid, internalName: key })}
                  onRemoveField={(sid, key) => {
                    commitSections((prev) =>
                      prev.map((s) =>
                        s.id === sid
                          ? { ...s, fields: s.fields.filter((f) => f.internalName !== key) }
                          : s
                      )
                    );
                    if (selectedRef?.sectionId === sid && selectedRef?.internalName === key) {
                      setSelectedRef(null);
                    }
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

          {/* RIGHT: Field Settings Inspector */}
          <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
                <Settings2 className="w-3.5 h-3.5 text-indigo-600" />
                Field Settings
              </div>
              {selectedField && (
                <button
                  type="button"
                  onClick={() => setSelectedRef(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {selectedField ? (
              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Field Name</label>
                  <input
                    value={selectedField.label}
                    onChange={(e) => updateSelectedField({ label: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 outline-none focus:border-indigo-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Placeholder</label>
                  <input
                    value={selectedField.placeholder || ""}
                    onChange={(e) => updateSelectedField({ placeholder: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 outline-none focus:border-indigo-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Help Text</label>
                  <textarea
                    rows={2}
                    value={selectedField.helpText || ""}
                    onChange={(e) => updateSelectedField({ helpText: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 outline-none focus:border-indigo-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Field Width</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {["half", "full"].map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => updateSelectedField({ width: w })}
                        className={`py-1.5 rounded-lg font-semibold capitalize cursor-pointer border ${
                          (selectedField.width || "half") === w
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-white text-slate-600 border-slate-200"
                        }`}
                      >
                        {w} width
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="font-semibold text-slate-700">Required Field</span>
                    <input
                      type="checkbox"
                      checked={Boolean(selectedField.isRequired)}
                      onChange={(e) => updateSelectedField({ isRequired: e.target.checked })}
                      className="w-4 h-4 accent-indigo-600"
                    />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="font-semibold text-slate-700">Read-only</span>
                    <input
                      type="checkbox"
                      checked={Boolean(selectedField.isReadonly)}
                      onChange={(e) => updateSelectedField({ isReadonly: e.target.checked })}
                      className="w-4 h-4 accent-indigo-600"
                    />
                  </label>
                </div>
              </div>
            ) : (
              <div className="text-center py-10 px-2 text-xs text-slate-400">
                Click any field on the form canvas to customize its label, placeholder, width, help text, and validation.
              </div>
            )}
          </div>
        </div>

        <DragOverlay>
          {draggingField ? (
            <div className="px-3.5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-xl flex items-center gap-2">
              <GripVertical className="w-3.5 h-3.5" />
              {draggingField.label}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
