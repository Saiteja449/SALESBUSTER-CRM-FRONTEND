import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  LayoutGrid,
  Database,
  Package,
  GitBranch,
  Settings,
  Plus,
  Search,
  Download,
  HelpCircle,
  MoreVertical,
  X,
  Pencil,
  Copy,
  Archive,
  RotateCcw,
  Building2,
  FileEdit,
  Sparkles,
  Check,
  ChevronDown,
  Loader2,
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
  Box,
  BarChart3,
  Calculator,
  Activity,
  FolderPlus,
  RefreshCw,
} from "lucide-react";
import customFieldsApi from "../api/customFieldsApi.js";
import DynamicFormBuilder from "../components/DynamicFormBuilder.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";

const MODULE_OPTIONS = [
  { key: "leads", label: "Leads", desc: "Collect information about potential customers." },
  { key: "followups", label: "Follow-ups", desc: "Manage information required during follow-ups." },
  { key: "event_contacts", label: "Event Contacts", desc: "Organise contacts captured at events." },
  { key: "support_tickets", label: "Support Tickets", desc: "Collect details about customer issues." },
  { key: "call_records", label: "Call Records", desc: "Store notes and outcomes from phone calls." },
];

const PRIMARY_TABS = [
  { id: "builder", label: "Form Builder", icon: LayoutGrid },
  { id: "fields", label: "Manage Fields", icon: Database },
  { id: "templates", label: "Templates", icon: Package },
  { id: "rules", label: "Rules & Automation", icon: GitBranch },
  { id: "advanced", label: "Advanced Settings", icon: Settings },
];

const COMMON_FIELD_TYPES = [
  { key: "text", label: "Short Text", desc: "Names, cities, or short answers.", example: "e.g. Hyderabad", Icon: Type },
  { key: "textarea", label: "Long Text", desc: "Detailed notes or descriptions.", example: "e.g. Customer requirements", Icon: AlignLeft },
  { key: "integer", label: "Number", desc: "Whole numbers like quantity or age.", example: "e.g. 3", Icon: Hash },
  { key: "currency", label: "Amount", desc: "Collect a monetary value.", example: "e.g. ₹50,000", Icon: IndianRupee },
  { key: "select", label: "Dropdown", desc: "Let your team select one option from a list.", example: "e.g. Interested, Follow-up", Icon: ListFilter },
  { key: "multi_select", label: "Multiple Choice", desc: "Pick more than one option from a list.", example: "e.g. Villa, Plot", Icon: CheckSquare },
  { key: "date", label: "Date", desc: "Calendar date picker.", example: "e.g. 15 Jan 2027", Icon: Calendar },
  { key: "phone", label: "Phone", desc: "Phone number with formatting.", example: "e.g. +91 98765 43210", Icon: Phone },
  { key: "email", label: "Email", desc: "Valid email address.", example: "e.g. name@company.com", Icon: Mail },
  { key: "checkbox", label: "Yes / No", desc: "Simple toggle or checkbox.", example: "e.g. Site visit done", Icon: ToggleLeft },
  { key: "file", label: "File Upload", desc: "Attach documents or brochures.", example: "e.g. PDF, JPG", Icon: Upload },
];

const OPTION_FIELD_TYPES = [
  "select",
  "searchable_select",
  "multi_select",
  "radio",
  "multi_checkbox",
  "dependent_select",
  "tags",
];

const FLAG_LABELS = [
  ["custom_fields_enabled", "Custom Fields", "Store and display custom field values across CRM records."],
  ["custom_field_builder_enabled", "Field Builder", "Allow administrators to create and edit fields."],
  ["dynamic_layouts_enabled", "Custom Form Layouts", "Use published drag-and-drop layouts on live forms."],
  ["conditional_fields_enabled", "Show or Hide Fields", "Automatically show, hide, or require fields using rules."],
  ["formula_fields_enabled", "Calculated Fields", "Evaluate safe expressions automatically."],
  ["custom_objects_enabled", "Custom Modules", "Create additional record types beyond default modules."],
  ["ai_field_extraction_enabled", "AI Field Suggestions", "Suggest field values from call transcripts."],
  ["industry_templates_enabled", "Industry Templates", "Install ready-made field packs for common industries."],
];

const RULE_TEMPLATES = [
  { name: "Ask for a reason when a lead is lost", sourceHint: "status", operator: "equals", value: "Lost", actionType: "require", targetHint: "notes" },
  { name: "Ask for a date when a callback is requested", sourceHint: "status", operator: "equals", value: "Follow-up", actionType: "require", targetHint: "next_follow_up" },
  { name: "Show BHK when Property Type is Apartment", sourceHint: "property_type", operator: "equals", value: "Apartment", actionType: "show", targetHint: "bhk" },
];

const slugify = (val = "") =>
  String(val)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

export default function CustomFieldsSettingsPage() {
  const { currentUser } = useAuth();
  const userScope = `${currentUser?.organizationId || currentUser?.orgId || "default"}_${currentUser?.id || currentUser?._id || "user"}`;
  const onboardingKey = `salesbuster_fields_onboarding_done_${userScope}`;
  const lastModuleKey = `salesbuster_fields_last_module_${userScope}`;

  const [objectKey, setObjectKey] = useState(() => {
    try {
      return localStorage.getItem(lastModuleKey) || "leads";
    } catch {
      return "leads";
    }
  });
  const [tab, setTab] = useState("builder");
  const [fieldsSubTab, setFieldsSubTab] = useState("all"); // all | standard | custom | groups | archived
  const [rulesSubTab, setRulesSubTab] = useState("rules"); // rules | formulas | ai
  const [advancedSubTab, setAdvancedSubTab] = useState("objects"); // objects | quality | reports | flags | sync

  const [showOnboarding, setShowOnboarding] = useState(() => {
    try {
      return localStorage.getItem(onboardingKey) !== "true";
    } catch {
      return false;
    }
  });

  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [groupFilter, setGroupFilter] = useState("all");
  const [templateSearch, setTemplateSearch] = useState("");

  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const moreMenuRef = useRef(null);
  const autoSeededRef = useRef(false);

  const [flags, setFlags] = useState({});
  const [properties, setProperties] = useState([]);
  const [archivedProperties, setArchivedProperties] = useState([]);
  const [groups, setGroups] = useState([]);
  const [fieldTypes, setFieldTypes] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [quality, setQuality] = useState(null);
  const [conditions, setConditions] = useState([]);
  const [customObjects, setCustomObjects] = useState([]);

  // Create / Edit Field Drawer
  const [showFieldDrawer, setShowFieldDrawer] = useState(false);
  const [editingProp, setEditingProp] = useState(null);
  const [showMoreFieldTypes, setShowMoreFieldTypes] = useState(false);
  const [moreTypeSearch, setMoreTypeSearch] = useState("");
  const [showDrawerAdvanced, setShowDrawerAdvanced] = useState(false);
  const [optionInput, setOptionInput] = useState("");
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [editingOptIdx, setEditingOptIdx] = useState(null);
  const [editingOptLabel, setEditingOptLabel] = useState("");
  const [form, setForm] = useState({
    label: "",
    fieldType: "text",
    groupId: "",
    placeholder: "",
    helpText: "",
    options: [],
    isRequired: false,
    isUnique: false,
    isSensitive: false,
    isVisibleInTable: false,
  });

  // Template Preview & Impact Modal
  const [previewTemplate, setPreviewTemplate] = useState(null);
  const [selectedTemplateFields, setSelectedTemplateFields] = useState(new Set());

  // Rule Builder
  const [ruleForm, setRuleForm] = useState({
    sourceField: "",
    operator: "equals",
    value: "",
    actionType: "show",
    targetField: "",
  });

  // Formula, Reports, AI, Groups, Objects, Dependencies
  const [formulaExpr, setFormulaExpr] = useState("deal_amount * 0.1");
  const [formulaResult, setFormulaResult] = useState(null);
  const [depsModal, setDepsModal] = useState(null);
  const [newGroupName, setNewGroupName] = useState("");
  const [newObjectForm, setNewObjectForm] = useState({ singularName: "", pluralName: "" });
  const [reportField, setReportField] = useState("");
  const [reportData, setReportData] = useState(null);
  const [aiTranscript, setAiTranscript] = useState("Looking for a 3 BHK apartment, budget is 80 lakhs.");
  const [aiSuggestions, setAiSuggestions] = useState(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) setShowMoreMenu(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const dismissOnboarding = () => {
    setShowOnboarding(false);
    try {
      localStorage.setItem(onboardingKey, "true");
    } catch {
      // ignore
    }
  };

  const handleModuleChange = (nextKey) => {
    setObjectKey(nextKey);
    try {
      localStorage.setItem(lastModuleKey, nextKey);
    } catch {
      // ignore
    }
  };

  const loadAll = async () => {
    try {
      setLoading(true);
      const [flagsRes, typesRes, propsRes, archRes, groupsRes, tplRes, dqRes, condRes, objRes] =
        await Promise.all([
          customFieldsApi.getFlags(),
          customFieldsApi.getFieldTypes(),
          customFieldsApi.listProperties({ objectKey, archived: "false" }),
          customFieldsApi.listProperties({ objectKey, archived: "true" }),
          customFieldsApi.listGroups(objectKey),
          customFieldsApi.listTemplates(),
          customFieldsApi.getDataQuality(),
          customFieldsApi.listConditions(objectKey),
          customFieldsApi.listObjects(),
        ]);

      const fetchedProps = propsRes?.data || [];

      // Automatic idempotent default field registration for first-time orgs
      if (fetchedProps.length === 0 && !autoSeededRef.current) {
        autoSeededRef.current = true;
        try {
          await customFieldsApi.seedObjects();
          const retry = await customFieldsApi.listProperties({ objectKey, archived: "false" });
          setProperties(retry?.data || []);
        } catch {
          setProperties(fetchedProps);
        }
      } else {
        setProperties(fetchedProps);
      }

      setFlags(flagsRes?.data || {});
      setFieldTypes(typesRes?.data || []);
      setArchivedProperties(archRes?.data || []);
      setGroups(groupsRes?.data || []);
      setTemplates(tplRes?.data || []);
      setQuality(dqRes?.data || null);
      setConditions(condRes?.data || []);
      setCustomObjects((objRes?.data || []).filter((o) => o.isCustom));
    } catch (err) {
      setNotice(err?.response?.data?.message || "Could not load field settings. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objectKey]);

  const openCreateField = () => {
    setEditingProp(null);
    setOptionInput("");
    setPasteMode(false);
    setPasteText("");
    setEditingOptIdx(null);
    setShowMoreFieldTypes(false);
    setShowDrawerAdvanced(false);
    setForm({
      label: "",
      fieldType: "text",
      groupId: "",
      placeholder: "",
      helpText: "",
      options: [],
      isRequired: false,
      isUnique: false,
      isSensitive: false,
      isVisibleInTable: false,
    });
    setShowFieldDrawer(true);
  };

  const openEditField = (prop) => {
    setEditingProp(prop);
    setOptionInput("");
    setPasteMode(false);
    setPasteText("");
    setEditingOptIdx(null);
    setShowMoreFieldTypes(false);
    setShowDrawerAdvanced(false);
    setForm({
      label: prop.label || "",
      fieldType: prop.fieldType || "text",
      groupId: prop.groupId || "",
      placeholder: prop.placeholder || "",
      helpText: prop.helpText || "",
      options: Array.isArray(prop.options) ? prop.options : [],
      isRequired: Boolean(prop.isRequired),
      isUnique: Boolean(prop.isUnique),
      isSensitive: Boolean(prop.isSensitive),
      isVisibleInTable: Boolean(prop.isVisibleInTable),
    });
    setShowFieldDrawer(true);
  };

  const needsOptions = OPTION_FIELD_TYPES.includes(form.fieldType);

  const handleSaveField = async (e, addToFormAfter = false) => {
    e?.preventDefault?.();
    if (!form.label.trim()) return;
    try {
      if (editingProp) {
        await customFieldsApi.updateProperty(editingProp._id || editingProp.id, {
          label: form.label.trim(),
          groupId: form.groupId || null,
          placeholder: form.placeholder,
          helpText: form.helpText,
          isRequired: form.isRequired,
          isUnique: form.isUnique,
          isSensitive: form.isSensitive,
          isVisibleInTable: form.isVisibleInTable,
        });
        setShowFieldDrawer(false);
        setEditingProp(null);
        setNotice(`Updated "${form.label.trim()}".`);
        loadAll();
        return;
      }

      await customFieldsApi.createProperty({
        objectKey,
        label: form.label.trim(),
        fieldType: form.fieldType,
        groupId: form.groupId || undefined,
        placeholder: form.placeholder,
        helpText: form.helpText,
        options: form.options,
        isRequired: form.isRequired,
        isUnique: form.isUnique,
        isSensitive: form.isSensitive,
        isVisibleInTable: form.isVisibleInTable,
      });
      setShowFieldDrawer(false);
      setNotice(
        addToFormAfter
          ? `"${form.label.trim()}" created! Find it in Available Fields to place it where you like.`
          : `"${form.label.trim()}" created successfully.`
      );
      if (addToFormAfter) setTab("builder");
      loadAll();
    } catch (err) {
      setNotice(err?.response?.data?.message || "Could not save field.");
    }
  };

  const handleAddOption = async () => {
    const val = optionInput.trim();
    if (!val) return;
    if (editingProp) {
      try {
        const res = await customFieldsApi.addPropertyOption(editingProp._id || editingProp.id, {
          label: val,
          value: slugify(val),
        });
        setForm((prev) => ({ ...prev, options: [...prev.options, res?.data || { label: val, value: slugify(val) }] }));
        setOptionInput("");
        loadAll();
      } catch (err) {
        setNotice(err?.response?.data?.message || "Could not add option.");
      }
      return;
    }
    setForm((prev) => ({ ...prev, options: [...prev.options, val] }));
    setOptionInput("");
  };

  const handlePasteOptions = () => {
    const items = pasteText
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) return;
    setForm((prev) => ({ ...prev, options: [...prev.options, ...items] }));
    setPasteText("");
    setPasteMode(false);
  };

  const handleRenameOption = async (opt, idx) => {
    const nextLabel = editingOptLabel.trim();
    if (!nextLabel) return;
    if (editingProp && (opt._id || opt.id)) {
      await customFieldsApi.renamePropertyOption(opt._id || opt.id, { label: nextLabel });
      setForm((prev) => ({
        ...prev,
        options: prev.options.map((o, i) => (i === idx ? { ...o, label: nextLabel } : o)),
      }));
      loadAll();
    } else {
      setForm((prev) => ({
        ...prev,
        options: prev.options.map((o, i) => (i === idx ? nextLabel : o)),
      }));
    }
    setEditingOptIdx(null);
    setEditingOptLabel("");
  };

  const handleCreateRule = async (e) => {
    e.preventDefault();
    if (!ruleForm.sourceField || !ruleForm.targetField) {
      setNotice("Please choose both fields to create a rule.");
      return;
    }
    const srcLabel = properties.find((p) => p.internalName === ruleForm.sourceField)?.label || ruleForm.sourceField;
    const tgtLabel = properties.find((p) => p.internalName === ruleForm.targetField)?.label || ruleForm.targetField;
    const actionLabel =
      ruleForm.actionType === "show"
        ? "Show"
        : ruleForm.actionType === "hide"
        ? "Hide"
        : "Require";
    const summary = `${actionLabel} ${tgtLabel} when ${srcLabel} ${ruleForm.operator.replace(/_/g, " ")}${ruleForm.value ? ` ${ruleForm.value}` : ""}`;
    try {
      await customFieldsApi.createCondition({
        objectKey,
        name: summary,
        conditions: {
          combinator: "AND",
          rules: [{ field: ruleForm.sourceField, operator: ruleForm.operator, value: ruleForm.value }],
        },
        actions: [{ type: ruleForm.actionType, targetField: ruleForm.targetField }],
      });
      setRuleForm({ sourceField: "", operator: "equals", value: "", actionType: "show", targetField: "" });
      setNotice("Rule saved.");
      loadAll();
    } catch (err) {
      setNotice(err?.response?.data?.message || "Could not create rule.");
    }
  };

  const filteredTableProps = useMemo(() => {
    const base =
      fieldsSubTab === "archived"
        ? archivedProperties
        : properties.filter((p) => {
            if (fieldsSubTab === "standard") return p.fieldSource === "standard";
            if (fieldsSubTab === "custom") return p.isCustom;
            return true;
          });
    const q = search.trim().toLowerCase();
    return base.filter((p) => {
      if (typeFilter !== "all" && p.fieldType !== typeFilter) return false;
      if (groupFilter !== "all" && String(p.groupId || "") !== groupFilter) return false;
      if (!q) return true;
      return String(p.label || "").toLowerCase().includes(q);
    });
  }, [fieldsSubTab, properties, archivedProperties, search, typeFilter, groupFilter]);

  const filteredTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    if (!q) return templates;
    return templates.filter(
      (t) =>
        String(t.name || "").toLowerCase().includes(q) ||
        String(t.description || "").toLowerCase().includes(q)
    );
  }, [templates, templateSearch]);

  const activeModule = MODULE_OPTIONS.find((m) => m.key === objectKey) || MODULE_OPTIONS[0];

  const openTemplatePreview = (tpl) => {
    setPreviewTemplate(tpl);
    setSelectedTemplateFields(new Set((tpl.fields || []).map((f) => f.internalName || slugify(f.label))));
  };

  const templateImpact = useMemo(() => {
    if (!previewTemplate) return { willAdd: 0, reused: 0 };
    const existingKeys = new Set(properties.map((p) => p.internalName));
    let willAdd = 0;
    let reused = 0;
    for (const f of previewTemplate.fields || []) {
      const k = f.internalName || slugify(f.label);
      if (existingKeys.has(k)) reused += 1;
      else willAdd += 1;
    }
    return { willAdd, reused };
  }, [previewTemplate, properties]);

  const moreFieldTypes = useMemo(() => {
    const commonKeys = new Set(COMMON_FIELD_TYPES.map((c) => c.key));
    const q = moreTypeSearch.trim().toLowerCase();
    return fieldTypes.filter(
      (ft) =>
        !commonKeys.has(ft.key) &&
        (!q || String(ft.label || "").toLowerCase().includes(q) || String(ft.key || "").toLowerCase().includes(q))
    );
  }, [fieldTypes, moreTypeSearch]);

  return (
    <div className="space-y-4">
      {/* Compact Page Header */}
      <div className="bg-white rounded-2xl border border-slate-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-slate-900 leading-tight">Fields &amp; Forms</h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Choose what information to collect and how your forms look.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
            <span className="hidden sm:inline">Customising:</span>
            <select
              value={objectKey}
              onChange={(e) => handleModuleChange(e.target.value)}
              aria-label="Select module to customise"
              className="bg-transparent font-bold text-slate-900 outline-none cursor-pointer"
            >
              {MODULE_OPTIONS.map((m) => (
                <option key={m.key} value={m.key}>{m.label}</option>
              ))}
              {customObjects.map((o) => (
                <option key={o.key} value={o.key}>{o.pluralName}</option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => setShowHelpModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-slate-500" /> Help
          </button>

          <div className="relative" ref={moreMenuRef}>
            <button
              type="button"
              onClick={() => setShowMoreMenu((v) => !v)}
              aria-label="More actions"
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
            {showMoreMenu && (
              <div className="absolute right-0 mt-1.5 w-52 bg-white rounded-xl border border-slate-200 shadow-xl py-1.5 z-30 text-xs font-semibold text-slate-700">
                <button
                  type="button"
                  onClick={async () => {
                    setShowMoreMenu(false);
                    const blob = await customFieldsApi.exportObjectCsvBlob(objectKey);
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `salesbuster_${objectKey}_export.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Export {activeModule.label} CSV
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    setShowOnboarding(true);
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Restart Guided Setup
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setShowMoreMenu(false);
                    await customFieldsApi.seedObjects();
                    setNotice("Default fields refreshed.");
                    loadAll();
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Refresh Default Fields
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={openCreateField}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[13px] font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Field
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

      {/* FIRST-TIME ONBOARDING (Dismissible, remembered per user & org) */}
      {showOnboarding ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Let&apos;s customise your CRM</h2>
              <p className="text-sm text-slate-500 mt-1">
                Choose how you would like to collect information from your customers.
              </p>
            </div>
            <button
              type="button"
              onClick={dismissOnboarding}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Skip setup →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => {
                dismissOnboarding();
                setTab("templates");
              }}
              className="text-left p-5 rounded-2xl border-2 border-indigo-200 bg-indigo-50/30 hover:border-indigo-500 transition flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[11px] font-semibold">
                    Recommended
                  </span>
                </div>
                <div className="text-base font-bold text-slate-900">Start with an industry template</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Get ready-made fields for your business in a few clicks.
                </p>
              </div>
              <span className="text-xs font-bold text-indigo-700">Browse Templates →</span>
            </button>

            <button
              type="button"
              onClick={() => {
                dismissOnboarding();
                setTab("builder");
              }}
              className="text-left p-5 rounded-2xl border border-slate-200 bg-white hover:border-indigo-400 transition flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                  <FileEdit className="w-5 h-5" />
                </div>
                <div className="text-base font-bold text-slate-900">Customise your existing form</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Add, remove or rearrange fields in your current form.
                </p>
              </div>
              <span className="text-xs font-bold text-slate-800">Edit Existing Form →</span>
            </button>

            <button
              type="button"
              onClick={() => {
                dismissOnboarding();
                setTab("builder");
                openCreateField();
              }}
              className="text-left p-5 rounded-2xl border border-slate-200 bg-white hover:border-indigo-400 transition flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                  <Plus className="w-5 h-5" />
                </div>
                <div className="text-base font-bold text-slate-900">Build your own form</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Create a personalised form starting with your own custom fields.
                </p>
              </div>
              <span className="text-xs font-bold text-slate-800">Start Building →</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* FIVE CLEAN PRIMARY TABS */}
          <div className="border-b border-slate-200 flex overflow-x-auto gap-1">
            {PRIMARY_TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition cursor-pointer ${
                    active
                      ? "border-indigo-600 text-indigo-700"
                      : "border-transparent text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {t.label}
                </button>
              );
            })}
            {loading && (
              <div className="ml-auto flex items-center gap-1.5 text-xs text-slate-400 px-3">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                Loading…
              </div>
            )}
          </div>

          {/* TAB 1: FORM BUILDER */}
          {tab === "builder" && (
            <DynamicFormBuilder
              objectKey={objectKey}
              properties={properties}
              onOpenCreateProperty={openCreateField}
              onEditGlobalProperty={openEditField}
              onSaved={(msg) => {
                setNotice(msg);
                loadAll();
              }}
            />
          )}

          {/* TAB 2: MANAGE FIELDS */}
          {tab === "fields" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 gap-0.5">
                  {[
                    ["all", "All Fields"],
                    ["standard", "Default Fields"],
                    ["custom", "Custom Fields"],
                    ["groups", "Field Groups"],
                    ["archived", "Archived"],
                  ].map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setFieldsSubTab(k)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        fieldsSubTab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                {fieldsSubTab !== "groups" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        placeholder="Search fields..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs w-48"
                      />
                    </div>
                    <select
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    >
                      <option value="all">All types</option>
                      {COMMON_FIELD_TYPES.map((ft) => (
                        <option key={ft.key} value={ft.key}>{ft.label}</option>
                      ))}
                    </select>
                    <select
                      value={groupFilter}
                      onChange={(e) => setGroupFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    >
                      <option value="all">All sections</option>
                      {groups.map((g) => (
                        <option key={g._id} value={g._id}>{g.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {fieldsSubTab === "groups" ? (
                <div className="space-y-4">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!newGroupName.trim()) return;
                      await customFieldsApi.createGroup({ objectKey, name: newGroupName.trim() });
                      setNewGroupName("");
                      setNotice("Section created.");
                      loadAll();
                    }}
                    className="flex gap-2 max-w-md"
                  >
                    <input
                      required
                      placeholder="New section name (e.g. Property Requirements)"
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                    />
                    <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1">
                      <FolderPlus className="w-3.5 h-3.5" /> Add Section
                    </button>
                  </form>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {groups.map((g) => (
                      <div key={g._id || g.id} className="p-4 rounded-xl border border-slate-200 bg-white">
                        <div className="text-sm font-bold text-slate-900">{g.name}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 text-slate-500 text-xs font-semibold border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-3">Field Name</th>
                          <th className="px-4 py-3">Field Type</th>
                          <th className="px-4 py-3">Section</th>
                          <th className="px-4 py-3">Required</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredTableProps.map((p) => (
                          <tr key={p._id || p.id} className="hover:bg-slate-50/70 h-[52px]">
                            <td className="px-4 py-2.5 font-semibold text-slate-900">{p.label}</td>
                            <td className="px-4 py-2.5 text-xs text-slate-600 capitalize">
                              {COMMON_FIELD_TYPES.find((c) => c.key === p.fieldType)?.label ||
                                String(p.fieldType || "").replace(/_/g, " ")}
                            </td>
                            <td className="px-4 py-2.5 text-xs text-slate-600">{p.groupName || "General"}</td>
                            <td className="px-4 py-2.5">
                              {p.isRequired ? (
                                <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[11px] font-semibold">Required</span>
                              ) : (
                                <span className="text-xs text-slate-400">Optional</span>
                              )}
                            </td>
                            <td className="px-4 py-2.5">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  !p.isActive
                                    ? "bg-slate-100 text-slate-500"
                                    : p.isCustom
                                    ? "bg-indigo-50 text-indigo-700"
                                    : "bg-emerald-50 text-emerald-700"
                                }`}
                              >
                                {!p.isActive ? "Archived" : p.isCustom ? "Custom" : "Default"}
                              </span>
                            </td>
                            <td className="px-4 py-2.5">
                              <div className="flex items-center justify-end gap-3 text-xs font-semibold">
                                {p.isActive && (
                                  <button type="button" onClick={() => openEditField(p)} className="text-indigo-600 hover:underline inline-flex items-center gap-1 cursor-pointer">
                                    <Pencil className="w-3 h-3" /> Edit
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const d = await customFieldsApi.getDependencies(p._id || p.id);
                                    setDepsModal({ label: p.label, ...d.data });
                                  }}
                                  className="text-slate-600 hover:underline cursor-pointer"
                                >
                                  Usage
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
                                      className="text-slate-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Copy className="w-3 h-3" /> Copy
                                    </button>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await customFieldsApi.archiveProperty(p._id || p.id);
                                        setNotice(`Archived "${p.label}". Existing information is preserved.`);
                                        loadAll();
                                      }}
                                      className="text-amber-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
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
                                    className="text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <RotateCcw className="w-3 h-3" /> Restore
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                        {filteredTableProps.length === 0 && (
                          <tr>
                            <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">
                              No fields found. Click <strong>Add Field</strong> to create your first custom field.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: TEMPLATES */}
          {tab === "templates" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Industry Templates</h2>
                  <p className="text-xs text-slate-500">Pick a ready-made set of fields for your business.</p>
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={templateSearch}
                    onChange={(e) => setTemplateSearch(e.target.value)}
                    placeholder="Search industries..."
                    className="pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs w-56"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTemplates.map((tpl) => (
                  <div key={tpl.key} className="p-5 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div className="font-bold text-sm text-slate-900">{tpl.name}</div>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">{tpl.description}</p>
                      <div className="text-xs font-semibold text-slate-600">
                        {tpl.fields?.length || 0} fields included
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => openTemplatePreview(tpl)}
                        className="py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => openTemplatePreview(tpl)}
                        className="py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Use Template
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: RULES & AUTOMATION */}
          {tab === "rules" && (
            <div className="space-y-4">
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 gap-0.5">
                {[
                  ["rules", "Show or Hide Fields"],
                  ["formulas", "Calculated Fields"],
                  ["ai", "AI Field Suggestions"],
                ].map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setRulesSubTab(k)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      rulesSubTab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {rulesSubTab === "rules" && (
                <div className="space-y-4">
                  <form onSubmit={handleCreateRule} className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Show or hide fields automatically</h3>
                      <p className="text-xs text-slate-500">Display relevant questions based on your customer&apos;s answers.</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-sm bg-slate-50 border border-slate-200 rounded-xl p-4">
                      <span className="text-xs font-bold uppercase text-slate-500">When</span>
                      <select
                        required
                        value={ruleForm.sourceField}
                        onChange={(e) => setRuleForm((r) => ({ ...r, sourceField: e.target.value }))}
                        className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                      >
                        <option value="">Choose field…</option>
                        {properties.map((p) => (
                          <option key={p._id} value={p.internalName}>{p.label}</option>
                        ))}
                      </select>
                      <select
                        value={ruleForm.operator}
                        onChange={(e) => setRuleForm((r) => ({ ...r, operator: e.target.value }))}
                        className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                      >
                        <option value="equals">is equal to</option>
                        <option value="not_equals">is not equal to</option>
                        <option value="contains">contains</option>
                        <option value="is_not_empty">is filled in</option>
                        <option value="is_empty">is empty</option>
                      </select>
                      <input
                        disabled={["is_empty", "is_not_empty"].includes(ruleForm.operator)}
                        placeholder="e.g. Apartment"
                        value={ruleForm.value}
                        onChange={(e) => setRuleForm((r) => ({ ...r, value: e.target.value }))}
                        className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs disabled:bg-slate-100"
                      />
                      <span className="text-xs font-bold uppercase text-slate-500">then</span>
                      <select
                        value={ruleForm.actionType}
                        onChange={(e) => setRuleForm((r) => ({ ...r, actionType: e.target.value }))}
                        className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                      >
                        <option value="show">Show Field</option>
                        <option value="hide">Hide Field</option>
                        <option value="require">Make Required</option>
                      </select>
                      <select
                        required
                        value={ruleForm.targetField}
                        onChange={(e) => setRuleForm((r) => ({ ...r, targetField: e.target.value }))}
                        className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                      >
                        <option value="">Choose field…</option>
                        {properties.map((p) => (
                          <option key={p._id} value={p.internalName}>{p.label}</option>
                        ))}
                      </select>
                      <button type="submit" className="ml-auto px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer">
                        Save Rule
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {RULE_TEMPLATES.map((rt) => (
                        <button
                          key={rt.name}
                          type="button"
                          onClick={() =>
                            setRuleForm({
                              sourceField: properties.find((p) => p.internalName === rt.sourceHint)?.internalName || "",
                              operator: rt.operator,
                              value: rt.value,
                              actionType: rt.actionType,
                              targetField: properties.find((p) => p.internalName === rt.targetHint)?.internalName || "",
                            })
                          }
                          className="px-3 py-1.5 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold cursor-pointer"
                        >
                          + {rt.name}
                        </button>
                      ))}
                    </div>
                  </form>

                  <div className="space-y-2">
                    {conditions.map((c) => (
                      <div key={c._id} className="p-4 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800">
                        {c.name}
                      </div>
                    ))}
                    {conditions.length === 0 && (
                      <div className="text-xs text-slate-400 text-center py-6 bg-white rounded-xl border border-dashed border-slate-200">
                        No rules yet. Create one above to make your forms smarter.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {rulesSubTab === "formulas" && (
                <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3 max-w-xl">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Calculator className="w-4 h-4 text-indigo-600" /> Calculated Field Tester
                  </div>
                  <input value={formulaExpr} onChange={(e) => setFormulaExpr(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs" />
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const res = await customFieldsApi.validateFormula(formulaExpr, { deal_amount: 500000 });
                        setFormulaResult(`Valid — sample result: ${res.result}`);
                      } catch (err) {
                        setFormulaResult(`Error: ${err?.response?.data?.message || err.message}`);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Test Formula
                  </button>
                  {formulaResult && <div className="text-xs font-mono text-slate-700">{formulaResult}</div>}
                </div>
              )}

              {rulesSubTab === "ai" && (
                <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3 max-w-2xl">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Sparkles className="w-4 h-4 text-indigo-600" /> AI Field Suggestions (Preview)
                  </div>
                  <textarea rows={3} value={aiTranscript} onChange={(e) => setAiTranscript(e.target.value)} className="w-full p-3 rounded-xl border border-slate-200 text-xs" />
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await customFieldsApi.extractFromTranscript(objectKey, aiTranscript);
                      setAiSuggestions(res?.data?.suggestions || []);
                    }}
                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Preview Suggestions
                  </button>
                  {aiSuggestions && (
                    <div className="space-y-1.5 text-xs">
                      {aiSuggestions.map((s, idx) => (
                        <div key={idx} className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-200">
                          <strong>{s.label}:</strong> {String(s.suggestedValue)} ({Math.round(s.confidence * 100)}% confident)
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: ADVANCED SETTINGS */}
          {tab === "advanced" && (
            <div className="space-y-4">
              <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 gap-0.5">
                {[
                  ["objects", "Custom Modules", Box],
                  ["reports", "Reports", BarChart3],
                  ["quality", "Data Quality", Activity],
                  ["flags", "Feature Settings", Settings],
                ].map(([k, lbl, Icon]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setAdvancedSubTab(k)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      advancedSubTab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {lbl}
                  </button>
                ))}
              </div>

              {advancedSubTab === "objects" && (
                <div className="space-y-4">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await customFieldsApi.createObject(newObjectForm);
                      setNewObjectForm({ singularName: "", pluralName: "" });
                      setNotice("Custom module created.");
                      loadAll();
                    }}
                    className="flex flex-wrap gap-2 max-w-xl"
                  >
                    <input required placeholder="Singular (e.g. Property)" value={newObjectForm.singularName} onChange={(e) => setNewObjectForm({ ...newObjectForm, singularName: e.target.value })} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm" />
                    <input required placeholder="Plural (e.g. Properties)" value={newObjectForm.pluralName} onChange={(e) => setNewObjectForm({ ...newObjectForm, pluralName: e.target.value })} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm" />
                    <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer">Create Module</button>
                  </form>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {customObjects.map((o) => (
                      <div key={o._id || o.id} className="p-4 rounded-xl border border-slate-200 bg-white">
                        <div className="text-sm font-bold text-slate-900">{o.pluralName}</div>
                        <div className="text-xs font-mono text-slate-400">{o.key}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {advancedSubTab === "reports" && (
                <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3 max-w-lg">
                  <div className="text-sm font-bold text-slate-900">Field Usage Report</div>
                  <div className="flex gap-2">
                    <select value={reportField} onChange={(e) => setReportField(e.target.value)} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs">
                      <option value="">Select custom field…</option>
                      {properties.filter((p) => p.isCustom).map((p) => (
                        <option key={p._id} value={p.internalName}>{p.label}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!reportField}
                      onClick={async () => {
                        const res = await customFieldsApi.aggregateReport(objectKey, reportField);
                        setReportData(res?.data || null);
                      }}
                      className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Run
                    </button>
                  </div>
                  {reportData && (
                    <div className="text-xs space-y-1">
                      <div>Records filled: <strong>{reportData.totalPopulated}</strong></div>
                      {reportData.numericSum !== null && (
                        <div>Sum: <strong>{reportData.numericSum}</strong> · Average: <strong>{reportData.numericAvg}</strong></div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {advancedSubTab === "quality" && quality && (
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {[
                    ["Total Fields", quality.totalProperties],
                    ["Custom Fields", quality.customProperties],
                    ["Archived", quality.archivedProperties],
                    ["Missing Descriptions", quality.withoutDescription],
                    ["Active Rules", quality.activeConditions],
                  ].map(([label, val]) => (
                    <div key={label} className="p-5 rounded-xl border border-slate-200 bg-white">
                      <div className="text-[11px] font-semibold text-slate-500">{label}</div>
                      <div className="text-2xl font-bold text-slate-900 mt-1">{val}</div>
                    </div>
                  ))}
                </div>
              )}

              {advancedSubTab === "flags" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {FLAG_LABELS.map(([key, label, desc]) => (
                    <label key={key} className="p-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-4 cursor-pointer">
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
            </div>
          )}
        </>
      )}

      {/* SIMPLE CREATE / EDIT FIELD DRAWER */}
      {showFieldDrawer && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex justify-end">
          <form onSubmit={(e) => handleSaveField(e, true)} className="bg-white w-full max-w-[440px] h-full shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingProp ? "Edit Field" : "Create Field"}
                </h3>
                <p className="text-xs text-slate-500">
                  {editingProp ? `Updating ${editingProp.label}` : `Add to ${activeModule.label}`}
                </p>
              </div>
              <button type="button" onClick={() => setShowFieldDrawer(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Field name *</label>
                <input
                  required
                  placeholder="e.g. Customer Budget"
                  value={form.label}
                  onChange={(e) => setForm((prev) => ({ ...prev, label: e.target.value }))}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 outline-none focus:border-indigo-500"
                />
              </div>

              {!editingProp && (
                <div className="space-y-2.5">
                  <label className="text-xs font-bold text-slate-700">What type of information is this?</label>
                  <div className="grid grid-cols-2 gap-2">
                    {COMMON_FIELD_TYPES.map((ft) => {
                      const Icon = ft.Icon;
                      const selected = form.fieldType === ft.key;
                      return (
                        <button
                          key={ft.key}
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, fieldType: ft.key }))}
                          className={`text-left p-2.5 rounded-xl border transition cursor-pointer ${
                            selected
                              ? "border-indigo-600 bg-indigo-50/70"
                              : "border-slate-200 hover:border-indigo-300 bg-white"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Icon className={`w-4 h-4 shrink-0 ${selected ? "text-indigo-600" : "text-slate-500"}`} />
                            <span className="text-xs font-bold text-slate-900">{ft.label}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1 line-clamp-1">{ft.example}</div>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowMoreFieldTypes((v) => !v)}
                    className="text-xs font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    More Field Types <ChevronDown className={`w-3.5 h-3.5 transition ${showMoreFieldTypes ? "rotate-180" : ""}`} />
                  </button>
                  {showMoreFieldTypes && (
                    <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                      <input
                        placeholder="Search more types…"
                        value={moreTypeSearch}
                        onChange={(e) => setMoreTypeSearch(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                      />
                      <div className="max-h-40 overflow-y-auto space-y-1">
                        {moreFieldTypes.map((ft) => (
                          <button
                            key={ft.key}
                            type="button"
                            onClick={() => setForm((prev) => ({ ...prev, fieldType: ft.key }))}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${
                              form.fieldType === ft.key ? "bg-indigo-600 text-white font-semibold" : "hover:bg-white text-slate-700"
                            }`}
                          >
                            {ft.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {needsOptions && (
                <div className="space-y-2.5 p-4 rounded-xl border border-indigo-200 bg-indigo-50/40">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-indigo-900">Dropdown options *</label>
                    <button
                      type="button"
                      onClick={() => setPasteMode((v) => !v)}
                      className="text-[11px] font-semibold text-indigo-700 hover:underline cursor-pointer"
                    >
                      {pasteMode ? "Add one by one" : "Paste multiple options"}
                    </button>
                  </div>

                  {pasteMode ? (
                    <div className="space-y-2">
                      <textarea
                        rows={3}
                        placeholder="Paste one option per line, or separate with commas"
                        value={pasteText}
                        onChange={(e) => setPasteText(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-indigo-200 bg-white text-xs"
                      />
                      <button type="button" onClick={handlePasteOptions} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer">
                        Add All Options
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        value={optionInput}
                        onChange={(e) => setOptionInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && optionInput.trim()) {
                            e.preventDefault();
                            handleAddOption();
                          }
                        }}
                        placeholder="e.g. Interested"
                        className="flex-1 px-3 py-2 rounded-lg border border-indigo-200 bg-white text-xs outline-none"
                      />
                      <button type="button" onClick={handleAddOption} className="px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer">
                        + Add
                      </button>
                    </div>
                  )}

                  {form.options.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {form.options.map((opt, idx) => {
                        const labelText = typeof opt === "string" ? opt : opt.label || opt.value;
                        const isEd = editingOptIdx === idx;
                        return (
                          <div key={idx} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-indigo-200 text-xs">
                            {isEd ? (
                              <>
                                <input value={editingOptLabel} onChange={(e) => setEditingOptLabel(e.target.value)} className="flex-1 px-2 py-0.5 border border-indigo-300 rounded text-xs" />
                                <button type="button" onClick={() => handleRenameOption(opt, idx)} className="text-emerald-600 cursor-pointer"><Check className="w-3.5 h-3.5" /></button>
                              </>
                            ) : (
                              <>
                                <span className="flex-1 truncate font-medium text-slate-800">{labelText}</span>
                                <button type="button" onClick={() => { setEditingOptIdx(idx); setEditingOptLabel(labelText); }} className="text-slate-400 hover:text-indigo-600 cursor-pointer"><Pencil className="w-3 h-3" /></button>
                                {!editingProp && (
                                  <button type="button" onClick={() => setForm((p) => ({ ...p, options: p.options.filter((_, i) => i !== idx) }))} className="text-slate-400 hover:text-rose-600 cursor-pointer"><X className="w-3 h-3" /></button>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Collapsed Advanced Settings */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowDrawerAdvanced((v) => !v)}
                  className="w-full px-4 py-2.5 bg-slate-50 text-xs font-bold text-slate-700 flex items-center justify-between cursor-pointer"
                >
                  Optional &amp; Advanced Settings
                  <ChevronDown className={`w-3.5 h-3.5 transition ${showDrawerAdvanced ? "rotate-180" : ""}`} />
                </button>
                {showDrawerAdvanced && (
                  <div className="p-4 space-y-3 text-xs">
                    {editingProp && (
                      <div>
                        <div className="font-semibold text-slate-500">API Name (read-only)</div>
                        <div className="mt-1 px-2.5 py-1.5 rounded-lg bg-slate-100 font-mono text-slate-700">{editingProp.internalName}</div>
                      </div>
                    )}
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Section</label>
                      <select value={form.groupId} onChange={(e) => setForm({ ...form, groupId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white">
                        <option value="">General</option>
                        {groups.map((g) => (
                          <option key={g._id} value={g._id}>{g.name}</option>
                        ))}
                      </select>
                    </div>
                    <input placeholder="Placeholder hint (optional)" value={form.placeholder} onChange={(e) => setForm({ ...form, placeholder: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
                    <input placeholder="Help text for your team (optional)" value={form.helpText} onChange={(e) => setForm({ ...form, helpText: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
                    {[
                      ["isRequired", "Required (must be filled before saving)"],
                      ["isVisibleInTable", "Show as column in list table"],
                      ["isUnique", "Prevent duplicate values"],
                      ["isSensitive", "Hide from junior staff"],
                    ].map(([k, lbl]) => (
                      <label key={k} className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={Boolean(form[k])} onChange={(e) => setForm({ ...form, [k]: e.target.checked })} className="w-4 h-4 accent-indigo-600" />
                        <span className="text-slate-700">{lbl}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-2">
              {!editingProp && (
                <button
                  type="button"
                  onClick={(e) => handleSaveField(e, false)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Create Field Only
                </button>
              )}
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
              >
                {editingProp ? "Save Changes" : "Create & Add to Form"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TEMPLATE PREVIEW & IMPACT MODAL */}
      {previewTemplate && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">{previewTemplate.name}</h3>
                <p className="text-xs text-slate-500">Preview &amp; confirm fields to install on {activeModule.label}</p>
              </div>
              <button type="button" onClick={() => setPreviewTemplate(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800">
                  <div className="text-lg font-bold">{templateImpact.willAdd}</div>
                  <div>New fields</div>
                </div>
                <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-800">
                  <div className="text-lg font-bold">{templateImpact.reused}</div>
                  <div>Reused</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 text-slate-700">
                  <div className="text-lg font-bold">0</div>
                  <div>Records changed</div>
                </div>
              </div>

              <div className="space-y-1.5">
                {(previewTemplate.fields || []).map((f) => {
                  const key = f.internalName || slugify(f.label);
                  const exists = properties.some((p) => p.internalName === key);
                  return (
                    <div key={key} className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200">
                      <label className="flex items-center gap-2 font-medium text-slate-800">
                        <input
                          type="checkbox"
                          checked={selectedTemplateFields.has(key)}
                          onChange={(e) => {
                            setSelectedTemplateFields((prev) => {
                              const next = new Set(prev);
                              if (e.target.checked) next.add(key);
                              else next.delete(key);
                              return next;
                            });
                          }}
                          className="accent-indigo-600"
                        />
                        {f.label}
                      </label>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${exists ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-600"}`}>
                        {exists ? "Already exists" : String(f.fieldType || "text").replace(/_/g, " ")}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button type="button" onClick={() => setPreviewTemplate(null)} className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await customFieldsApi.installTemplate(previewTemplate.key, objectKey);
                  setPreviewTemplate(null);
                  setNotice(`Installed "${previewTemplate.name}": ${res.data.fieldsCreated} new fields added, ${res.data.fieldsSkipped.length} existing fields reused.`);
                  setTab("builder");
                  loadAll();
                }}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
              >
                Install Template
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HELP MODAL */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Quick Help — Fields &amp; Forms</h3>
              <button type="button" onClick={() => setShowHelpModal(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
              <p><strong className="text-slate-900">What is a field?</strong> Any detail you collect about a customer, like Budget, City, or Preferred Date.</p>
              <p><strong className="text-slate-900">How do I add a dropdown?</strong> Click <strong>Add Field</strong>, pick <strong>Dropdown</strong>, type each option, and click <strong>Create &amp; Add to Form</strong>.</p>
              <p><strong className="text-slate-900">How do I make a field mandatory?</strong> Click the field inside the form, then turn on <strong>Required</strong> in the Edit Field drawer.</p>
              <p><strong className="text-slate-900">Is existing data safe?</strong> Removing a field from a form or archiving it never deletes existing customer information.</p>
              <p><strong className="text-slate-900">How do I restore a previous form?</strong> Click the History icon in the Form Builder toolbar to restore any previous version.</p>
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => setShowHelpModal(false)} className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer">
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* USAGE / DEPENDENCIES MODAL */}
      {depsModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-5 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Where &ldquo;{depsModal.label}&rdquo; Is Used</h3>
              <button type="button" onClick={() => setDepsModal(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between"><span>Records with values</span><strong>{depsModal.populatedRecords}</strong></div>
              <div className="flex justify-between"><span>Form layouts</span><strong>{depsModal.layouts}</strong></div>
              <div className="flex justify-between"><span>Conditional rules</span><strong>{depsModal.conditions}</strong></div>
              <div className="flex justify-between"><span>Integration mappings</span><strong>{depsModal.mappings}</strong></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
