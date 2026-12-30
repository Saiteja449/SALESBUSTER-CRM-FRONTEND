import React, { useEffect, useState } from "react";
import {
  Database,
  Plus,
  Archive,
  RotateCcw,
  Search,
  Layers,
  Sparkles,
  ShieldCheck,
  GitBranch,
  Calculator,
  Package,
  Activity,
  Loader2,
  X,
  Download,
  Copy,
  LayoutGrid,
  FolderPlus,
  Box,
  BarChart3,
  Trash2,
  Pencil,
  Check,
} from "lucide-react";
import customFieldsApi from "../api/customFieldsApi.js";
import DynamicFormBuilder from "../components/DynamicFormBuilder.jsx";

const FLAG_LABELS = [
  ["custom_fields_enabled", "Custom Fields Enabled", "Enable custom field storage & rendering across CRM records."],
  ["custom_field_builder_enabled", "Property Builder", "Allow managers to create and edit custom properties."],
  ["dynamic_layouts_enabled", "Dynamic Form Layouts", "Use published drag-and-drop layouts on record forms."],
  ["conditional_fields_enabled", "Conditional Logic", "Dynamically show, hide, or require fields based on rules."],
  ["formula_fields_enabled", "Formula Fields", "Evaluate safe calculated expressions on records."],
  ["custom_objects_enabled", "Custom Objects", "Create custom CRM entities and link them to leads."],
  ["ai_field_extraction_enabled", "AI Field Extraction", "Suggest custom field values from call transcripts."],
  ["industry_templates_enabled", "Industry Templates", "One-click install pre-built fields for 22 industries."],
];

const OBJECT_OPTIONS = [
  { key: "leads", label: "Leads" },
  { key: "followups", label: "Follow-ups" },
  { key: "event_contacts", label: "Event Contacts" },
  { key: "support_tickets", label: "Support Tickets" },
  { key: "call_records", label: "Call Records" },
];

const slugify = (val = "") =>
  String(val)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

export default function CustomFieldsSettingsPage() {
  const [tab, setTab] = useState("builder");
  const [objectKey, setObjectKey] = useState("leads");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");

  const [flags, setFlags] = useState({});
  const [properties, setProperties] = useState([]);
  const [groups, setGroups] = useState([]);
  const [fieldTypes, setFieldTypes] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [quality, setQuality] = useState(null);
  const [conditions, setConditions] = useState([]);
  const [customObjects, setCustomObjects] = useState([]);

  // Slide-over Create / Edit Property Drawer
  const [showCreate, setShowCreate] = useState(false);
  const [editingProp, setEditingProp] = useState(null);
  const [optionInput, setOptionInput] = useState("");
  const [editingOptionIdx, setEditingOptionIdx] = useState(null);
  const [editingOptionLabel, setEditingOptionLabel] = useState("");
  const [form, setForm] = useState({
    label: "",
    fieldType: "text",
    groupId: "",
    description: "",
    helpText: "",
    placeholder: "",
    options: [],
    isRequired: false,
    isUnique: false,
    isSensitive: false,
    isVisibleInTable: false,
  });

  // No-code Rule Builder state
  const [ruleForm, setRuleForm] = useState({
    name: "",
    sourceField: "",
    operator: "equals",
    value: "",
    actionType: "show",
    targetField: "",
  });

  const [formulaExpr, setFormulaExpr] = useState("deal_amount * 0.1");
  const [formulaResult, setFormulaResult] = useState(null);
  const [depsModal, setDepsModal] = useState(null);
  const [newGroupName, setNewGroupName] = useState("");
  const [newObjectForm, setNewObjectForm] = useState({ singularName: "", pluralName: "" });
  const [reportField, setReportField] = useState("");
  const [reportData, setReportData] = useState(null);
  const [aiTranscript, setAiTranscript] = useState("Looking for a 3 BHK apartment, budget is 80 lakhs.");
  const [aiSuggestions, setAiSuggestions] = useState(null);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [flagsRes, typesRes, propsRes, groupsRes, tplRes, dqRes, condRes, objRes] = await Promise.all([
        customFieldsApi.getFlags(),
        customFieldsApi.getFieldTypes(),
        customFieldsApi.listProperties({
          objectKey,
          archived: tab === "archived" ? "true" : "false",
          ...(tab === "standard" ? { fieldSource: "standard" } : {}),
          ...(tab === "custom" ? { fieldSource: "custom" } : {}),
          ...(search ? { search } : {}),
        }),
        customFieldsApi.listGroups(objectKey),
        customFieldsApi.listTemplates(),
        customFieldsApi.getDataQuality(),
        customFieldsApi.listConditions(objectKey),
        customFieldsApi.listObjects(),
      ]);
      setFlags(flagsRes?.data || {});
      setFieldTypes(typesRes?.data || []);
      setProperties(propsRes?.data || []);
      setGroups(groupsRes?.data || []);
      setTemplates(tplRes?.data || []);
      setQuality(dqRes?.data || null);
      setConditions(condRes?.data || []);
      setCustomObjects((objRes?.data || []).filter((o) => o.isCustom));
    } catch (err) {
      setNotice(err?.response?.data?.message || "Failed to load custom fields metadata.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, objectKey]);

  const openCreateDrawer = () => {
    setEditingProp(null);
    setOptionInput("");
    setEditingOptionIdx(null);
    setEditingOptionLabel("");
    setForm({
      label: "",
      fieldType: "text",
      groupId: "",
      description: "",
      helpText: "",
      placeholder: "",
      options: [],
      isRequired: false,
      isUnique: false,
      isSensitive: false,
      isVisibleInTable: false,
    });
    setShowCreate(true);
  };

  const openEditDrawer = (prop) => {
    setEditingProp(prop);
    setOptionInput("");
    setEditingOptionIdx(null);
    setEditingOptionLabel("");
    setForm({
      label: prop.label || "",
      fieldType: prop.fieldType || "text",
      groupId: prop.groupId || "",
      description: prop.description || "",
      helpText: prop.helpText || "",
      placeholder: prop.placeholder || "",
      options: Array.isArray(prop.options) ? prop.options : [],
      isRequired: Boolean(prop.isRequired),
      isUnique: Boolean(prop.isUnique),
      isSensitive: Boolean(prop.isSensitive),
      isVisibleInTable: Boolean(prop.isVisibleInTable),
    });
    setShowCreate(true);
  };

  const handleSaveProperty = async (e) => {
    e.preventDefault();
    try {
      if (editingProp) {
        const propId = editingProp._id || editingProp.id;
        await customFieldsApi.updateProperty(propId, {
          label: form.label,
          groupId: form.groupId || null,
          description: form.description,
          helpText: form.helpText,
          placeholder: form.placeholder,
          isRequired: form.isRequired,
          isUnique: form.isUnique,
          isSensitive: form.isSensitive,
          isVisibleInTable: form.isVisibleInTable,
        });
        setShowCreate(false);
        setEditingProp(null);
        setNotice(`Updated "${form.label}" successfully.`);
        loadAll();
        return;
      }

      await customFieldsApi.createProperty({
        objectKey,
        label: form.label,
        fieldType: form.fieldType,
        groupId: form.groupId || undefined,
        description: form.description,
        helpText: form.helpText,
        placeholder: form.placeholder,
        options: form.options,
        isRequired: form.isRequired,
        isUnique: form.isUnique,
        isSensitive: form.isSensitive,
        isVisibleInTable: form.isVisibleInTable,
      });
      setShowCreate(false);
      setOptionInput("");
      setForm({
        label: "",
        fieldType: "text",
        groupId: "",
        description: "",
        helpText: "",
        placeholder: "",
        options: [],
        isRequired: false,
        isUnique: false,
        isSensitive: false,
        isVisibleInTable: false,
      });
      setNotice("New field added successfully! You can now drag it onto your form.");
      loadAll();
    } catch (err) {
      setNotice(err?.response?.data?.message || "Failed to save field.");
    }
  };

  const handleAddOptionInDrawer = async () => {
    const val = optionInput.trim();
    if (!val) return;
    if (editingProp) {
      try {
        const res = await customFieldsApi.addPropertyOption(editingProp._id || editingProp.id, {
          label: val,
          value: slugify(val),
        });
        const createdOpt = res?.data || { label: val, value: slugify(val) };
        setForm((prev) => ({ ...prev, options: [...prev.options, createdOpt] }));
        setOptionInput("");
        setNotice(`Added option "${val}".`);
        loadAll();
      } catch (err) {
        setNotice(err?.response?.data?.message || "Failed to add option.");
      }
      return;
    }
    setForm((prev) => ({ ...prev, options: [...prev.options, val] }));
    setOptionInput("");
  };

  const handleRenameOptionInDrawer = async (opt, idx) => {
    const nextLabel = editingOptionLabel.trim();
    if (!nextLabel) return;
    if (editingProp && (opt._id || opt.id)) {
      try {
        await customFieldsApi.renamePropertyOption(opt._id || opt.id, { label: nextLabel });
        setForm((prev) => ({
          ...prev,
          options: prev.options.map((o, i) => (i === idx ? { ...o, label: nextLabel } : o)),
        }));
        setEditingOptionIdx(null);
        setEditingOptionLabel("");
        setNotice(`Renamed option to "${nextLabel}".`);
        loadAll();
      } catch (err) {
        setNotice(err?.response?.data?.message || "Failed to rename option.");
      }
      return;
    }
    setForm((prev) => ({
      ...prev,
      options: prev.options.map((o, i) => (i === idx ? nextLabel : o)),
    }));
    setEditingOptionIdx(null);
    setEditingOptionLabel("");
  };

  const handleCreateRule = async (e) => {
    e.preventDefault();
    if (!ruleForm.sourceField || !ruleForm.targetField) {
      setNotice("Please choose both the trigger field and the field to update.");
      return;
    }
    const srcLabel = properties.find((p) => p.internalName === ruleForm.sourceField)?.label || ruleForm.sourceField;
    const tgtLabel = properties.find((p) => p.internalName === ruleForm.targetField)?.label || ruleForm.targetField;
    const ruleName =
      ruleForm.name.trim() ||
      `If ${srcLabel} ${ruleForm.operator.replace(/_/g, " ")} ${ruleForm.value || "anything"} → ${ruleForm.actionType} ${tgtLabel}`;
    try {
      await customFieldsApi.createCondition({
        objectKey,
        name: ruleName,
        conditions: {
          combinator: "AND",
          rules: [
            {
              field: ruleForm.sourceField,
              operator: ruleForm.operator,
              value: ruleForm.value,
            },
          ],
        },
        actions: [
          {
            type: ruleForm.actionType,
            targetField: ruleForm.targetField,
          },
        ],
      });
      setRuleForm({ name: "", sourceField: "", operator: "equals", value: "", actionType: "show", targetField: "" });
      setNotice("Conditional rule saved!");
      loadAll();
    } catch (err) {
      setNotice(err?.response?.data?.message || "Failed to create rule.");
    }
  };

  const needsOptions = [
    "select",
    "searchable_select",
    "multi_select",
    "radio",
    "multi_checkbox",
    "dependent_select",
    "tags",
  ].includes(form.fieldType);

  const FRIENDLY_TYPE_LABELS = {
    text: "Short Text",
    textarea: "Long Text / Notes",
    email: "Email Address",
    phone: "Phone Number",
    whatsapp: "WhatsApp Number",
    url: "Website Link",
    integer: "Whole Number",
    decimal: "Decimal Number",
    currency: "Amount / Currency (₹)",
    percentage: "Percentage (%)",
    select: "Dropdown (Pick one)",
    searchable_select: "Searchable Dropdown (Pick one)",
    multi_select: "Dropdown (Pick multiple)",
    radio: "Radio Buttons (Pick one)",
    checkbox: "Yes / No Checkbox",
    multi_checkbox: "Checkboxes (Pick multiple)",
    toggle: "On / Off Switch",
    tags: "Tags (Multiple labels)",
    date: "Date",
    time: "Time",
    datetime: "Date & Time",
    city: "City",
    state: "State",
    country: "Country",
    address: "Full Address",
  };

  const tabGroups = [
    {
      label: "Design Forms",
      items: [{ id: "builder", label: "Form Builder", icon: LayoutGrid }],
    },
    {
      label: "Manage Fields",
      items: [
        { id: "all", label: "All Fields", icon: Database },
        { id: "custom", label: "Custom", icon: Layers },
        { id: "standard", label: "Standard", icon: ShieldCheck },
        { id: "groups", label: "Sections", icon: FolderPlus },
        { id: "archived", label: "Archived", icon: Archive },
      ],
    },
    {
      label: "Templates & Objects",
      items: [
        { id: "templates", label: "Templates (22)", icon: Package },
        { id: "objects", label: "Custom Objects", icon: Box },
      ],
    },
    {
      label: "Advanced",
      items: [
        { id: "conditions", label: "Rules", icon: GitBranch },
        { id: "reports", label: "Reports & AI", icon: BarChart3 },
        { id: "formulas", label: "Formulas", icon: Calculator },
        { id: "quality", label: "Data Quality", icon: Activity },
        { id: "flags", label: "Switches", icon: Sparkles },
      ],
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Properties &amp; Form Builder
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Design HubSpot-style forms with drag &amp; drop, manage custom fields, and install industry templates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            {OBJECT_OPTIONS.map((o) => (
              <button
                key={o.key}
                type="button"
                onClick={() => setObjectKey(o.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                  objectKey === o.key
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={async () => {
              await customFieldsApi.seedObjects();
              setNotice("Standard objects & fields synced.");
              loadAll();
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Sync Standard Fields
          </button>

          <button
            type="button"
            onClick={async () => {
              try {
                const blob = await customFieldsApi.exportObjectCsvBlob(objectKey);
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `salesbuster_${objectKey}_export.csv`;
                a.click();
                URL.revokeObjectURL(url);
              } catch (err) {
                setNotice(err?.response?.data?.message || "Export failed.");
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>

          <button
            type="button"
            onClick={openCreateDrawer}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Add New Field
          </button>
        </div>
      </div>

      {notice && (
        <div className="px-4 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-semibold text-indigo-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Friendly 3-step quick-start guide */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => setTab("templates")}
          className="text-left p-3 rounded-xl border border-slate-200 bg-white hover:border-indigo-300 transition flex items-center gap-3 cursor-pointer"
        >
          <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center shrink-0">1</span>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900">Pick an industry template</div>
            <div className="text-[11px] text-slate-500 truncate">Ready-made fields for 22 industries</div>
          </div>
        </button>
        <button
          type="button"
          onClick={openCreateDrawer}
          className="text-left p-3 rounded-xl border border-slate-200 bg-white hover:border-indigo-300 transition flex items-center gap-3 cursor-pointer"
        >
          <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center shrink-0">2</span>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900">Add your own fields</div>
            <div className="text-[11px] text-slate-500 truncate">Text, dropdowns, numbers, dates &amp; more</div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setTab("builder")}
          className="text-left p-3 rounded-xl border border-slate-200 bg-white hover:border-indigo-300 transition flex items-center gap-3 cursor-pointer"
        >
          <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center shrink-0">3</span>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900">Drag them onto your form</div>
            <div className="text-[11px] text-slate-500 truncate">Arrange columns &amp; preview live</div>
          </div>
        </button>
      </div>

      {/* Grouped Clean Navigation */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex flex-wrap items-center gap-x-5 gap-y-2.5 shadow-2xs">
        {tabGroups.map((group) => (
          <div key={group.label} className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              {group.label}
            </span>
            {group.items.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                    active
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "bg-slate-50 border border-slate-200/80 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-slate-500 py-2">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
          Syncing metadata...
        </div>
      )}

      {/* HUBSPOT-STYLE 3-PANE DRAG-AND-DROP FORM BUILDER */}
      {tab === "builder" && (
        <DynamicFormBuilder
          objectKey={objectKey}
          properties={properties}
          onOpenCreateProperty={openCreateDrawer}
          onSaved={(msg) => {
            setNotice(msg);
            loadAll();
          }}
        />
      )}

      {/* Properties Table */}
      {["all", "standard", "custom", "archived"].includes(tab) && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              placeholder="Search properties by label or internal name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadAll()}
              className="flex-1 bg-transparent text-sm outline-none text-slate-700"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] font-semibold">
                <tr>
                  <th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Group</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Required</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {properties.map((p) => (
                  <tr key={p._id || p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{p.label}</div>
                      <div className="text-xs font-mono text-slate-400">{p.internalName}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium capitalize">
                        {String(p.fieldType || "").replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{p.groupName || "—"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                          p.isCustom
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {p.fieldSource}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs">{p.isRequired ? "Yes" : "No"}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-3 text-xs">
                        {p.isActive && (
                          <button
                            type="button"
                            onClick={() => openEditDrawer(p)}
                            className="inline-flex items-center gap-1 text-indigo-600 hover:underline font-semibold cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" /> Edit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            const d = await customFieldsApi.getDependencies(p._id || p.id);
                            setDepsModal({ label: p.label, ...d.data });
                          }}
                          className="text-slate-600 hover:underline font-semibold cursor-pointer"
                        >
                          Used In
                        </button>
                        {p.isCustom && p.isActive && (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                await customFieldsApi.duplicateProperty(p._id || p.id);
                                setNotice(`Duplicated "${p.label}".`);
                                loadAll();
                              }}
                              className="inline-flex items-center gap-1 text-slate-600 hover:underline font-semibold cursor-pointer"
                            >
                              <Copy className="w-3 h-3" /> Duplicate
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await customFieldsApi.archiveProperty(p._id || p.id);
                                setNotice(`Archived "${p.label}". Existing values preserved.`);
                                loadAll();
                              }}
                              className="inline-flex items-center gap-1 text-amber-600 hover:underline font-semibold cursor-pointer"
                            >
                              <Archive className="w-3 h-3" /> Archive
                            </button>
                          </>
                        )}
                        {!p.isActive && (
                          <button
                            type="button"
                            onClick={async () => {
                              await customFieldsApi.restoreProperty(p._id || p.id);
                              setNotice(`Restored "${p.label}".`);
                              loadAll();
                            }}
                            className="inline-flex items-center gap-1 text-emerald-600 hover:underline font-semibold cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" /> Restore
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {properties.length === 0 && !loading && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">
                      No properties yet. Click <strong>Sync Standard Fields</strong> or <strong>+ Create Property</strong>.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Field Groups */}
      {tab === "groups" && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newGroupName.trim()) return;
              await customFieldsApi.createGroup({ objectKey, name: newGroupName.trim() });
              setNewGroupName("");
              setNotice("Field group created.");
              loadAll();
            }}
            className="flex gap-2 max-w-md"
          >
            <input
              required
              placeholder="New group name (e.g. Property Requirements)"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer">
              Add Group
            </button>
          </form>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {groups.map((g) => (
              <div key={g._id || g.id} className="p-4 rounded-2xl border border-slate-200 bg-white space-y-1">
                <div className="text-sm font-bold text-slate-900">{g.name}</div>
                <div className="text-xs font-mono text-slate-400">{g.internalName}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Industry Templates */}
      {tab === "templates" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {templates.map((tpl) => (
            <div key={tpl.key} className="p-5 rounded-2xl border border-slate-200 bg-white space-y-2.5 flex flex-col justify-between">
              <div className="space-y-1">
                <div className="text-sm font-bold text-slate-900">{tpl.name}</div>
                <p className="text-xs text-slate-500 leading-relaxed">{tpl.description}</p>
                <div className="text-[11px] font-semibold text-indigo-600">{tpl.fields?.length || 0} fields included</div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const res = await customFieldsApi.installTemplate(tpl.key, objectKey);
                  setNotice(`Installed "${tpl.name}": ${res.data.fieldsCreated} created, ${res.data.fieldsSkipped.length} skipped.`);
                  loadAll();
                }}
                className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
              >
                Install Template
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Custom Objects */}
      {tab === "objects" && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await customFieldsApi.createObject(newObjectForm);
              setNewObjectForm({ singularName: "", pluralName: "" });
              setNotice("Custom object created.");
              loadAll();
            }}
            className="flex flex-wrap gap-2 max-w-xl"
          >
            <input required placeholder="Singular (e.g. Property)" value={newObjectForm.singularName} onChange={(e) => setNewObjectForm({ ...newObjectForm, singularName: e.target.value })} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm" />
            <input required placeholder="Plural (e.g. Properties)" value={newObjectForm.pluralName} onChange={(e) => setNewObjectForm({ ...newObjectForm, pluralName: e.target.value })} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer">Create Object</button>
          </form>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {customObjects.map((o) => (
              <div key={o._id || o.id} className="p-4 rounded-2xl border border-slate-200 bg-white space-y-1">
                <div className="text-sm font-bold text-slate-900">{o.pluralName}</div>
                <div className="text-xs font-mono text-slate-400">{o.key}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reports & AI */}
      {tab === "reports" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3">
            <div className="text-sm font-bold text-slate-900">Custom Field Aggregation Report</div>
            <div className="flex gap-2">
              <select value={reportField} onChange={(e) => setReportField(e.target.value)} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs">
                <option value="">Select custom field...</option>
                {properties.filter((p) => p.isCustom).map((p) => (
                  <option key={p._id} value={p.internalName}>{p.label}</option>
                ))}
              </select>
              <button type="button" disabled={!reportField} onClick={async () => { const res = await customFieldsApi.aggregateReport(objectKey, reportField); setReportData(res?.data || null); }} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-50">
                Run
              </button>
            </div>
            {reportData && (
              <div className="space-y-1 text-xs">
                <div>Populated: <strong>{reportData.totalPopulated}</strong></div>
                {reportData.numericSum !== null && <div>Sum: <strong>{reportData.numericSum}</strong> · Avg: <strong>{reportData.numericAvg}</strong></div>}
              </div>
            )}
          </div>
          <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3">
            <div className="text-sm font-bold text-slate-900">AI Transcript Extraction (Approval Preview)</div>
            <textarea rows={3} value={aiTranscript} onChange={(e) => setAiTranscript(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200 text-xs" />
            <button type="button" onClick={async () => { const res = await customFieldsApi.extractFromTranscript(objectKey, aiTranscript); setAiSuggestions(res?.data?.suggestions || []); }} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer">
              Preview Extraction
            </button>
            {aiSuggestions && (
              <div className="space-y-1 text-xs">
                {aiSuggestions.map((s, idx) => (
                  <div key={idx} className="p-2 rounded-lg bg-indigo-50 border border-indigo-200">
                    <strong>{s.label}:</strong> {String(s.suggestedValue)} ({Math.round(s.confidence * 100)}%)
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Formulas */}
      {tab === "formulas" && (
        <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3 max-w-xl">
          <div className="text-sm font-bold text-slate-900">Safe Formula Validator</div>
          <input value={formulaExpr} onChange={(e) => setFormulaExpr(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs" />
          <button type="button" onClick={async () => { try { const res = await customFieldsApi.validateFormula(formulaExpr, { deal_amount: 500000 }); setFormulaResult(`Valid — sample result: ${res.result}`); } catch (err) { setFormulaResult(`Error: ${err?.response?.data?.message || err.message}`); } }} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer">
            Validate Formula
          </button>
          {formulaResult && <div className="text-xs font-mono text-slate-700">{formulaResult}</div>}
        </div>
      )}

      {/* No-code Conditional Rules Builder */}
      {tab === "conditions" && (
        <div className="space-y-4">
          <form onSubmit={handleCreateRule} className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3 shadow-2xs">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Add a Simple Rule (No Coding Needed)</h3>
              <p className="text-xs text-slate-500">Automatically show, hide, or require a field based on another field&apos;s answer.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 items-end">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">When this field...</label>
                <select
                  required
                  value={ruleForm.sourceField}
                  onChange={(e) => setRuleForm((prev) => ({ ...prev, sourceField: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="">Choose field...</option>
                  {properties.map((p) => (
                    <option key={p._id} value={p.internalName}>{p.label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">Condition</label>
                <select
                  value={ruleForm.operator}
                  onChange={(e) => setRuleForm((prev) => ({ ...prev, operator: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="equals">is equal to</option>
                  <option value="not_equals">is not equal to</option>
                  <option value="contains">contains</option>
                  <option value="is_not_empty">is filled in</option>
                  <option value="is_empty">is empty</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">Value</label>
                <input
                  disabled={["is_empty", "is_not_empty"].includes(ruleForm.operator)}
                  placeholder="e.g. Site Visit"
                  value={ruleForm.value}
                  onChange={(e) => setRuleForm((prev) => ({ ...prev, value: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs disabled:bg-slate-50"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">Then...</label>
                <select
                  value={ruleForm.actionType}
                  onChange={(e) => setRuleForm((prev) => ({ ...prev, actionType: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="show">Show field</option>
                  <option value="hide">Hide field</option>
                  <option value="require">Make required</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">Target field</label>
                <select
                  required
                  value={ruleForm.targetField}
                  onChange={(e) => setRuleForm((prev) => ({ ...prev, targetField: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="">Choose field...</option>
                  {properties.map((p) => (
                    <option key={p._id} value={p.internalName}>{p.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer">
                + Save Rule
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {conditions.map((c) => {
              const firstRule = c.conditions?.rules?.[0];
              const firstAction = c.actions?.[0];
              const srcLabel = properties.find((p) => p.internalName === firstRule?.field)?.label || firstRule?.field;
              const tgtLabel = properties.find((p) => p.internalName === firstAction?.targetField)?.label || firstAction?.targetField;
              return (
                <div key={c._id} className="p-4 rounded-2xl border border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{c.name}</div>
                    {firstRule && firstAction && (
                      <div className="text-slate-600 mt-1">
                        If <strong>{srcLabel}</strong> {String(firstRule.operator || "").replace(/_/g, " ")}{" "}
                        {firstRule.value ? <strong>&ldquo;{firstRule.value}&rdquo;</strong> : ""} →{" "}
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold capitalize">
                          {firstAction.type}
                        </span>{" "}
                        <strong>{tgtLabel}</strong>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {conditions.length === 0 && (
              <div className="text-sm text-slate-400 py-6 text-center bg-white rounded-2xl border border-dashed border-slate-200">
                No rules yet. Use the form above to add your first rule in seconds.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Data Quality */}
      {tab === "quality" && quality && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            ["Total Properties", quality.totalProperties],
            ["Custom Properties", quality.customProperties],
            ["Archived", quality.archivedProperties],
            ["Missing Descriptions", quality.withoutDescription],
            ["Active Rules", quality.activeConditions],
          ].map(([label, val]) => (
            <div key={label} className="p-5 rounded-2xl border border-slate-200 bg-white">
              <div className="text-[11px] font-semibold uppercase text-slate-500">{label}</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">{val}</div>
            </div>
          ))}
        </div>
      )}

      {/* Feature Flags */}
      {tab === "flags" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {FLAG_LABELS.map(([key, label, desc]) => (
            <label key={key} className="p-4 rounded-2xl border border-slate-200 bg-white flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-sm font-bold text-slate-900">{label}</div>
                <div className="text-xs text-slate-500 mt-0.5">{desc}</div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(flags[key])}
                onChange={async (e) => {
                  const res = await customFieldsApi.updateFlags({ [key]: e.target.checked });
                  setFlags(res?.data || {});
                  setNotice(`${label} ${e.target.checked ? "enabled" : "disabled"}.`);
                }}
                className="w-5 h-5 accent-indigo-600 shrink-0"
              />
            </label>
          ))}
        </div>
      )}

      {/* RIGHT SLIDE-OVER ADD / EDIT FIELD DRAWER (Friendly for non-tech users) */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex justify-end">
          <form onSubmit={handleSaveProperty} className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingProp ? "Edit Field" : "Add New Field"}
                </h3>
                <p className="text-xs text-slate-500 capitalize">
                  {editingProp
                    ? `Updating "${editingProp.label}" on ${objectKey.replace(/_/g, " ")}`
                    : `For ${objectKey.replace(/_/g, " ")} — simple & ready to use`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCreate(false);
                  setEditingProp(null);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-sm">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Field Name *</label>
                <input
                  required
                  placeholder="e.g. Property Type, Budget, Course Interested"
                  value={form.label}
                  onChange={(e) => setForm((prev) => ({ ...prev, label: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-indigo-500"
                />
                <p className="text-[11px] text-slate-400">Your team will see this name on forms and lead pages.</p>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">What kind of answer is this?</label>
                <select
                  disabled={Boolean(editingProp)}
                  value={form.fieldType}
                  onChange={(e) => setForm({ ...form, fieldType: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium bg-white disabled:bg-slate-50 disabled:text-slate-500"
                >
                  {fieldTypes.map((ft) => (
                    <option key={ft.key} value={ft.key}>
                      {FRIENDLY_TYPE_LABELS[ft.key] || ft.label}
                    </option>
                  ))}
                </select>
                {editingProp && (
                  <p className="text-[11px] text-slate-400">Field type is locked after creation to protect existing lead data.</p>
                )}
              </div>

              {needsOptions ? (
                <div className="space-y-2.5 p-4 rounded-xl border border-indigo-200 bg-indigo-50/40">
                  <div>
                    <label className="text-xs font-bold text-indigo-900">Dropdown Choices / Options *</label>
                    <p className="text-[11px] text-indigo-700/80">
                      {editingProp
                        ? "Add new choices or click the pencil icon to rename an existing choice."
                        : "Type each choice below and click Add (e.g. Apartment, Villa, Plot)."}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={optionInput}
                      onChange={(e) => setOptionInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && optionInput.trim()) {
                          e.preventDefault();
                          handleAddOptionInDrawer();
                        }
                      }}
                      placeholder="e.g. Apartment"
                      className="flex-1 px-3 py-2 rounded-lg border border-indigo-200 bg-white text-xs outline-none focus:border-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddOptionInDrawer}
                      className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      + Add
                    </button>
                  </div>
                  {form.options.length > 0 ? (
                    <div className="space-y-1.5 pt-1">
                      {form.options.map((opt, idx) => {
                        const labelText = typeof opt === "string" ? opt : opt.label || opt.value;
                        const isEditingThis = editingOptionIdx === idx;
                        return (
                          <div
                            key={idx}
                            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-indigo-200 text-xs font-medium text-slate-800"
                          >
                            {isEditingThis ? (
                              <>
                                <input
                                  value={editingOptionLabel}
                                  onChange={(e) => setEditingOptionLabel(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      handleRenameOptionInDrawer(opt, idx);
                                    }
                                  }}
                                  className="flex-1 px-2 py-1 rounded border border-indigo-300 text-xs outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleRenameOptionInDrawer(opt, idx)}
                                  className="text-emerald-600 hover:text-emerald-700 cursor-pointer"
                                  title="Save name"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingOptionIdx(null)}
                                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </>
                            ) : (
                              <>
                                <span className="flex-1 truncate">{labelText}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingOptionIdx(idx);
                                    setEditingOptionLabel(labelText);
                                  }}
                                  className="text-slate-400 hover:text-indigo-600 cursor-pointer"
                                  title="Rename choice"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                {!editingProp && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setForm((prev) => ({
                                        ...prev,
                                        options: prev.options.filter((_, i) => i !== idx),
                                      }))
                                    }
                                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                    title="Remove choice"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                      No choices added yet. Add at least one option above.
                    </div>
                  )}
                </div>
              ) : (
                !editingProp && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-[11px] text-slate-500">
                    Tip: Want your team to pick from a list? Choose <strong>Dropdown (Pick one)</strong> or <strong>Checkboxes (Pick multiple)</strong> above.
                  </div>
                )
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Section / Group (optional)</label>
                <select
                  value={form.groupId}
                  onChange={(e) => setForm({ ...form, groupId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="">General</option>
                  {groups.map((g) => (
                    <option key={g._id} value={g._id}>{g.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Hint inside the box (optional)</label>
                <input
                  placeholder="e.g. Select buyer's preferred option"
                  value={form.placeholder}
                  onChange={(e) => setForm({ ...form, placeholder: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Short note for your team (optional)</label>
                <input
                  placeholder="e.g. Ask this during the first call"
                  value={form.helpText}
                  onChange={(e) => setForm({ ...form, helpText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 pt-2 border-t border-slate-100">
                {[
                  ["isRequired", "Required (team must fill this before saving)"],
                  ["isVisibleInTable", "Show as a column in the Leads list"],
                  ["isUnique", "Prevent duplicate values across leads"],
                  ["isSensitive", "Hide from junior staff (sensitive info)"],
                ].map(([k, lbl]) => (
                  <label key={k} className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form[k])}
                      onChange={(e) => setForm({ ...form, [k]: e.target.checked })}
                      className="w-4 h-4 accent-indigo-600"
                    />
                    {lbl}
                  </label>
                ))}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-2 bg-slate-50">
              <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer">
                Save Field
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Dependencies Modal */}
      {depsModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-5 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Used In — {depsModal.label}</h3>
              <button type="button" onClick={() => setDepsModal(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between"><span>Populated Records</span><strong>{depsModal.populatedRecords}</strong></div>
              <div className="flex justify-between"><span>Form Layouts</span><strong>{depsModal.layouts}</strong></div>
              <div className="flex justify-between"><span>Conditional Rules</span><strong>{depsModal.conditions}</strong></div>
              <div className="flex justify-between"><span>Integration Mappings</span><strong>{depsModal.mappings}</strong></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
