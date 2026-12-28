import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  AlertCircle,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  CornerUpRight,
  ExternalLink,
  FileText,
  Filter,
  Layers2,
  Loader2,
  MessageSquare,
  Pencil,
  PhoneMissed,
  Plus,
  Radio,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  UploadCloud,
  UserPlus,
  X,
} from "lucide-react";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import CloudSettingsModal from "../components/CloudSettingsModal.jsx";
import MetaPaymentBanner, { EnablePaymentBadge } from "../components/MetaPaymentBanner.jsx";
import { WhatsAppBadgeIcon } from "../../../shared/components/DashboardIllustrations.jsx";

const fieldClass =
  "w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#EFF6FF] dark:bg-slate-900 px-3.5 py-2.5 text-sm text-[#111827] dark:text-slate-100 outline-none focus:border-[#2563EB]";
const templateKey = (template) =>
  `${template.name}::${template.language || "en_US"}`;

function AutomationRow({
  automation,
  enabled,
  onEnabledChange,
  templateName,
  onTemplateChange,
  headerMediaUrl,
  onHeaderMediaUrlChange,
  onUploadHeaderMedia,
  uploadingHeaderMedia,
  templates,
  disabled,
  editing,
  onEdit,
  onActivity,
  activityOpen,
  useCase,
  onCreateTemplate,
  paymentMissing = false,
  billingUrl = "",
}) {
  const selectedTemplate = templates.find(
    (template) => templateKey(template) === templateName
  );
  const Icon = automation.icon;

  return (
    <article className="rounded-[16px] border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_2px_10px_-2px_rgba(30,64,175,0.04)] overflow-hidden">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-5 py-4">
        {/* 1. Automation Name & Trigger */}
        <div className="flex flex-1 min-w-0 md:flex-[1.2] items-center gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${automation.color}`}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-[14.5px] font-bold text-[#111827] dark:text-white">
              {automation.title}
            </h2>
            <p className="mt-0.5 truncate text-[12px] text-[#475569] dark:text-slate-400">
              Trigger: {automation.trigger}
            </p>
            <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
              Last activity: {automation.activity}
            </p>
          </div>
        </div>

        {/* 2. Approved Template */}
        <div className="min-w-0 flex-1 md:border-l md:border-[#F1F5F9] md:pl-5 dark:md:border-slate-800 pt-3 md:pt-0">
          <p className="mb-1.5 text-[11px] font-medium text-[#64748B] dark:text-slate-400">
            WhatsApp Template (Approved)
          </p>
          <div className="flex min-w-0 items-center gap-2">
            <WhatsAppBadgeIcon className="w-5 h-5 shrink-0" />
            {selectedTemplate ? (
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-[#ECFDF5] dark:bg-emerald-950/40 border border-[#D1FAE5] dark:border-emerald-900/50 px-2.5 py-1 text-[12px] font-semibold text-[#111827] dark:text-slate-100">
                <span className="truncate">{selectedTemplate.name}</span>
                <ExternalLink className="h-3 w-3 shrink-0 text-[#64748B]" />
              </span>
            ) : (
              <span className="truncate text-[12px] text-[#64748B] bg-[#EFF6FF] border border-[#E2E8F0] px-2.5 py-1 rounded-lg">
                No template selected
              </span>
            )}
          </div>
          <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-[#0B7D61] dark:text-emerald-400">
            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
            Approved by WhatsApp
          </p>
        </div>
        {/* 4. Status Switch & Action Buttons */}
        <div className="flex flex-1 flex-row md:flex-col items-center md:items-end justify-between gap-2.5 md:shrink-0 md:ml-auto">
          <div className="flex items-center gap-2">
            {paymentMissing && !enabled && (
              <EnablePaymentBadge billingUrl={billingUrl} />
            )}
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                enabled
                  ? "bg-[#ECFDF5] text-[#0B7D61] dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-[#F1F5F9] text-[#475569] dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {enabled ? "Active" : "Paused"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label={`${automation.title} ${enabled ? "active" : "paused"}`}
              disabled={disabled || automation.readOnly || (paymentMissing && !enabled)}
              title={
                paymentMissing && !enabled
                  ? "Enable payment in Meta Business Manager to turn on this automation"
                  : undefined
              }
              onClick={() => onEnabledChange(!enabled)}
              className={`inline-flex items-center p-0.5 h-5 w-10 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer ${
                enabled ? "bg-[#22C55E] justify-end" : "bg-slate-300 dark:bg-slate-600 justify-start"
              }`}
            >
              <span className="h-4 w-4 rounded-full bg-white shadow-sm transition-all" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onEdit}
              disabled={automation.readOnly}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[12px] font-semibold disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer transition-colors ${
                editing
                  ? "border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]"
                  : "border-[#E2E8F0] bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#EFF6FF] dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300"
              }`}
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>{editing ? "Close" : "Edit"}</span>
            </button>
            <button
              type="button"
              onClick={onActivity}
              aria-expanded={activityOpen}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#334155] hover:bg-[#F8FAFC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer transition-colors"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>View Activity</span>
            </button>
          </div>
        </div>
      </div>

      {editing && (
        <div className="border-t border-[#F1F5F9] bg-[#EFF6FF] px-5 py-4 dark:border-slate-800 dark:bg-slate-950/30">
          <div className="mx-auto max-w-2xl">
            <label className="mb-2 block text-xs font-bold text-[#1E293B] dark:text-slate-300">
              Approved Meta template
            </label>
            <select
              className={fieldClass}
              value={templateName}
              onChange={(event) => onTemplateChange(event.target.value)}
              disabled={disabled}
            >
              <option value="">Choose an approved template</option>
              {templates.map((template) => (
                <option key={templateKey(template)} value={templateKey(template)}>
                  {template.name} · {template.language || "en_US"}
                </option>
              ))}
            </select>
            {templates.length === 0 && (
              <div className="mt-2 flex flex-col justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200 sm:flex-row sm:items-center">
                <span>
                  No approved templates available yet. New templates must be approved by Meta and synced before use.
                </span>
                <button
                  type="button"
                  onClick={() => onCreateTemplate(useCase)}
                  className="shrink-0 font-semibold underline cursor-pointer"
                >
                  Create template
                </button>
              </div>
            )}
            {enabled && !templateName && (
              <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                Choose an approved template before saving.
              </p>
            )}
            {selectedTemplate && (
              <div className="mt-3 flex items-center gap-2 text-xs text-[#0B7D61] dark:text-emerald-400 font-medium">
                <CheckCircle2 className="h-4 w-4 text-[#0F9D78]" />
                Meta approved · Sent as a template message
              </div>
            )}
            {(() => {
              const mediaHeader = selectedTemplate?.components?.find(
                (c) =>
                  String(c.type || "").toUpperCase() === "HEADER" &&
                  ["IMAGE", "VIDEO", "DOCUMENT"].includes(
                    String(c.format || "").toUpperCase()
                  )
              );
              if (!mediaHeader) return null;
              const format = String(mediaHeader.format || "IMAGE").toUpperCase();
              const label =
                format === "VIDEO"
                  ? "Header video"
                  : format === "DOCUMENT"
                    ? "Header document"
                    : "Header image";
              const accept =
                format === "VIDEO"
                  ? "video/mp4"
                  : format === "DOCUMENT"
                    ? "application/pdf"
                    : "image/jpeg,image/png,image/webp";
              const limitHint =
                format === "VIDEO"
                  ? "MP4 up to 16 MB"
                  : format === "DOCUMENT"
                    ? "PDF up to 16 MB"
                    : "JPG, PNG, or WEBP up to 5 MB";
              const inputId = `header-media-upload-${automation.id}`;
              return (
                <div className="mt-4 space-y-2.5 rounded-xl border border-[#BFDBFE] bg-white p-3.5 dark:border-blue-900/60 dark:bg-slate-900">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs font-bold text-[#1E293B] dark:text-slate-200">
                      {label} <span className="text-rose-500">*</span>
                    </label>
                    <label
                      htmlFor={inputId}
                      className={`inline-flex items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] transition-colors dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300 ${
                        disabled || uploadingHeaderMedia
                          ? "cursor-not-allowed opacity-60"
                          : "cursor-pointer hover:bg-[#DBEAFE] dark:hover:bg-blue-900/50"
                      }`}
                    >
                      {uploadingHeaderMedia ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <UploadCloud className="h-3.5 w-3.5" />
                      )}
                      {uploadingHeaderMedia ? "Uploading..." : `Upload ${format.toLowerCase()}`}
                      <input
                        id={inputId}
                        type="file"
                        accept={accept}
                        disabled={disabled || uploadingHeaderMedia}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file && onUploadHeaderMedia) {
                            onUploadHeaderMedia(file, format);
                          }
                          event.target.value = "";
                        }}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <input
                    type="url"
                    value={headerMediaUrl || ""}
                    onChange={(event) => onHeaderMediaUrlChange(event.target.value)}
                    disabled={disabled || uploadingHeaderMedia}
                    placeholder={`Or paste a public HTTPS URL (e.g. https://example.com/header.${format === "VIDEO" ? "mp4" : format === "DOCUMENT" ? "pdf" : "jpg"})`}
                    className={fieldClass}
                  />
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                    Upload a file ({limitHint}) or paste a publicly accessible HTTPS URL. Required by Meta because this template uses {format === "IMAGE" ? "an image" : `a ${format.toLowerCase()}`} header.
                  </p>
                  {headerMediaUrl && /^https?:\/\//i.test(headerMediaUrl.trim()) && (
                    <div className="flex items-start gap-3 pt-1">
                      {format === "IMAGE" ? (
                        <img
                          src={headerMediaUrl.trim()}
                          alt="Header preview"
                          className="max-h-36 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                        />
                      ) : (
                        <a
                          href={headerMediaUrl.trim()}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Preview uploaded {format.toLowerCase()}
                          <ExternalLink className="h-3 w-3 opacity-70" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onHeaderMediaUrlChange("")}
                        disabled={disabled || uploadingHeaderMedia}
                        title="Remove media"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        <X className="h-3 w-3" />
                        Clear
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {activityOpen && (
        <div className="flex items-center gap-2 border-t border-[#F1F5F9] bg-[#EFF6FF] px-5 py-3 text-xs text-[#64748B] dark:border-slate-800 dark:bg-slate-950/30 dark:text-slate-400">
          <Clock3 className="h-4 w-4 shrink-0" />
          Recent delivery activity will appear here when available.
        </div>
      )}
    </article>
  );
}

export default function WhatsAppAutomations() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState({
    missedCallMessageEnabled: false,
    missedCallTemplateName: "",
    missedCallHeaderMediaUrl: "",
    welcomeMessageEnabled: false,
    welcomeTemplateName: "",
    welcomeHeaderMediaUrl: "",
    unansweredFollowupEnabled: false,
    unansweredFollowupTemplateName: "",
    unansweredFollowupHeaderMediaUrl: "",
  });
  const [templates, setTemplates] = useState([]);
  const [cloudStatus, setCloudStatus] = useState(null);
  const [recheckingPayment, setRecheckingPayment] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [uploadingKey, setUploadingKey] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [trigger, setTrigger] = useState("all");
  const [editing, setEditing] = useState(null);
  const [activityOpen, setActivityOpen] = useState(null);

  const approvedTemplates = useMemo(
    () =>
      templates.filter(
        (item) => String(item.status || "").toUpperCase() === "APPROVED"
      ),
    [templates]
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [settingsRes, cloudRes, templatesRes] = await Promise.all([
        axios.get(API_ENDPOINTS.WHATSAPP_AUTOMATIONS.SETTINGS),
        axios.get(API_ENDPOINTS.WHATSAPP_CLOUD.STATUS),
        axios.get(API_ENDPOINTS.WHATSAPP_CLOUD.TEMPLATES),
      ]);
      setSettings((prev) => ({ ...prev, ...(settingsRes.data?.data || {}) }));
      setCloudStatus(cloudRes.data?.data || null);
      setTemplates(templatesRes.data?.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not load WhatsApp automation settings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const update = (key, value) =>
    setSettings((current) => ({ ...current, [key]: value }));

  const handleHeaderMediaUpload = async (fieldKey, file, format) => {
    if (!fieldKey || !file) return;
    if (format === "IMAGE" && file.size > 5 * 1024 * 1024) {
      setError("Image size must not exceed 5 MB.");
      return;
    }
    if (file.size > 16 * 1024 * 1024) {
      setError("File size must not exceed 16 MB.");
      return;
    }

    setUploadingKey(fieldKey);
    setError("");
    setNotice("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await axios.post(
        API_ENDPOINTS.WHATSAPP_CLOUD.UPLOAD_HEADER_MEDIA,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      const uploadedUrl = res.data?.url || "";
      if (!uploadedUrl) {
        throw new Error("Server did not return a file URL.");
      }
      update(fieldKey, uploadedUrl);
      if (res.data?.isLocalhost) {
        setNotice(
          "File uploaded locally. Note: when sending via Meta in production, ensure the server uses a public HTTPS URL."
        );
      } else {
        setNotice("Header media uploaded. Click Save Changes to apply.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Could not upload header media."
      );
    } finally {
      setUploadingKey("");
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setError("");
    setNotice("");
    try {
      const result = await axios.post(
        API_ENDPOINTS.WHATSAPP_CLOUD.SYNC_TEMPLATES
      );
      setNotice(result.data?.message || "Templates synced from Meta.");
      await load();
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not sync templates from Meta."
      );
    } finally {
      setSyncing(false);
    }
  };

  const hasRequiredMediaHeader = (tplKey) => {
    const tpl = approvedTemplates.find((item) => templateKey(item) === tplKey);
    return Boolean(
      tpl?.components?.some(
        (c) =>
          String(c.type || "").toUpperCase() === "HEADER" &&
          ["IMAGE", "VIDEO", "DOCUMENT"].includes(
            String(c.format || "").toUpperCase()
          )
      )
    );
  };

  const handleSave = async () => {
    if (
      settings.missedCallMessageEnabled &&
      !approvedTemplates.some(
        (item) => templateKey(item) === settings.missedCallTemplateName
      )
    ) {
      setError(
        "Select an approved template for missed-call replies before saving."
      );
      return;
    }
    if (
      settings.missedCallMessageEnabled &&
      hasRequiredMediaHeader(settings.missedCallTemplateName) &&
      !String(settings.missedCallHeaderMediaUrl || "").trim()
    ) {
      setError(
        "Provide a header media URL for the selected missed-call template."
      );
      return;
    }
    if (
      settings.welcomeMessageEnabled &&
      !approvedTemplates.some(
        (item) => templateKey(item) === settings.welcomeTemplateName
      )
    ) {
      setError(
        "Select an approved template for welcome messages before saving."
      );
      return;
    }
    if (
      settings.welcomeMessageEnabled &&
      hasRequiredMediaHeader(settings.welcomeTemplateName) &&
      !String(settings.welcomeHeaderMediaUrl || "").trim()
    ) {
      setError(
        "Provide a header media URL for the selected welcome template."
      );
      return;
    }
    if (
      settings.unansweredFollowupEnabled &&
      !approvedTemplates.some(
        (item) => templateKey(item) === settings.unansweredFollowupTemplateName
      )
    ) {
      setError(
        "Select an approved template for unanswered lead follow-up before saving."
      );
      return;
    }
    if (
      settings.unansweredFollowupEnabled &&
      hasRequiredMediaHeader(settings.unansweredFollowupTemplateName) &&
      !String(settings.unansweredFollowupHeaderMediaUrl || "").trim()
    ) {
      setError(
        "Provide a header media URL for the selected unanswered lead follow-up template."
      );
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await axios.put(
        API_ENDPOINTS.WHATSAPP_AUTOMATIONS.SETTINGS,
        {
          missedCallMessageEnabled: Boolean(settings.missedCallMessageEnabled),
          missedCallTemplateName: settings.missedCallTemplateName || "",
          missedCallHeaderMediaUrl: String(settings.missedCallHeaderMediaUrl || "").trim(),
          welcomeMessageEnabled: Boolean(settings.welcomeMessageEnabled),
          welcomeTemplateName: settings.welcomeTemplateName || "",
          welcomeHeaderMediaUrl: String(settings.welcomeHeaderMediaUrl || "").trim(),
          unansweredFollowupEnabled: Boolean(settings.unansweredFollowupEnabled),
          unansweredFollowupTemplateName: settings.unansweredFollowupTemplateName || "",
          unansweredFollowupHeaderMediaUrl: String(settings.unansweredFollowupHeaderMediaUrl || "").trim(),
        }
      );
      setSettings((prev) => ({ ...prev, ...(result.data?.data || {}) }));
      setNotice("WhatsApp automations saved.");
      setEditing(null);
    } catch (err) {
      if (err.response?.data?.code === "META_PAYMENT_REQUIRED") {
        setCloudStatus((prev) => ({
          ...(prev || {}),
          paymentStatus: "missing",
          hasPaymentMethod: false,
          metaBillingUrl: err.response.data.billingUrl || prev?.metaBillingUrl,
          metaWabaSettingsUrl:
            err.response.data.wabaSettingsUrl || prev?.metaWabaSettingsUrl,
        }));
      }
      setError(
        err.response?.data?.message || "Could not save WhatsApp automations."
      );
    } finally {
      setSaving(false);
    }
  };

  const rows = [
    {
      id: "missed",
      key: "missedCallMessageEnabled",
      templateKeyName: "missedCallTemplateName",
      headerMediaUrlKeyName: "missedCallHeaderMediaUrl",
      title: "Missed Call Auto-Reply",
      trigger: "When a call is missed",
      activity: settings.missedCallLastActivity || "—",
      template: settings.missedCallTemplateName || "",
      icon: PhoneMissed,
      color: "bg-[#ECFDF5] text-[#0F9D78] dark:bg-emerald-950/50",
      metrics: [
        { label: "Triggered today", value: settings.missedCallTriggeredToday, icon: CornerUpRight },
        { label: "Replies", value: settings.missedCallReplies, icon: MessageSquare },
      ],
      useCase: "missed_call",
    },
    {
      id: "welcome",
      key: "welcomeMessageEnabled",
      templateKeyName: "welcomeTemplateName",
      headerMediaUrlKeyName: "welcomeHeaderMediaUrl",
      title: "New Lead Welcome",
      trigger: "When a new lead is created",
      activity: settings.welcomeLastActivity || "—",
      template: settings.welcomeTemplateName || "",
      icon: UserPlus,
      color: "bg-[#ECFDF5] text-[#0F9D78] dark:bg-emerald-950/50",
      metrics: [
        { label: "Triggered today", value: settings.welcomeTriggeredToday, icon: CornerUpRight },
        { label: "Replies", value: settings.welcomeReplies, icon: MessageSquare },
      ],
      useCase: "welcome",
    },
    {
      id: "unanswered",
      key: "unansweredFollowupEnabled",
      templateKeyName: "unansweredFollowupTemplateName",
      headerMediaUrlKeyName: "unansweredFollowupHeaderMediaUrl",
      title: "Unanswered Lead Follow-up",
      trigger: "No reply after 24 hours",
      activity: settings.unansweredFollowupLastActivity || "—",
      template: settings.unansweredFollowupTemplateName || "",
      icon: Clock3,
      color: "bg-[#EFF6FF] text-[#2563EB] dark:bg-blue-950/50",
      metrics: [{ label: "Queued", value: settings.unansweredQueued, icon: Layers2 }],
      useCase: "unanswered",
    },
  ];

  const visibleRows = rows.filter(
    (row) =>
      (tab === "all" || Boolean(settings[row.key]) === (tab === "active")) &&
      (trigger === "all" || row.id === trigger) &&
      `${row.title} ${row.trigger} ${row.template}`
        .toLowerCase()
        .includes(query.toLowerCase())
  );

  const counts = {
    all: rows.length,
    active: rows.filter((row) => settings[row.key]).length,
    paused: rows.filter((row) => !settings[row.key]).length,
  };

  const handleCreateAutomation = () => {
    const next =
      rows.find((row) => !row.readOnly && !settings[row.key]) || rows[0];
    setTab("all");
    setQuery("");
    setTrigger("all");
    setEditing(next.id);
    setActivityOpen(null);
  };

  const recheckPaymentStatus = async () => {
    setRecheckingPayment(true);
    try {
      const res = await axios.get(`${API_ENDPOINTS.WHATSAPP_CLOUD.STATUS}?refresh=true`);
      if (res.data?.data) {
        setCloudStatus(res.data.data);
      }
    } catch (err) {
      console.warn("Could not refresh Meta payment status:", err);
    } finally {
      setRecheckingPayment(false);
    }
  };

  const handleCloudUpdated = async () => {
    await load();
  };

  return (
    <div className="min-h-full bg-bg-main">
      <main className="mx-auto w-full max-w-[1320px] space-y-4 p-4 sm:p-6">
        {/* Header */}
        <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] dark:bg-emerald-950/50">
              <WhatsAppBadgeIcon className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-[22px] sm:text-[24px] font-bold tracking-[-0.02em] text-[#111827] dark:text-white leading-tight">
                WhatsApp Automations
              </h1>
              <p className="text-[12.5px] text-[#64748B] dark:text-slate-400 mt-0.5">
                Manage automated replies and follow-ups for your WhatsApp leads.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/whatsapp/templates")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-[12px] font-semibold text-[#1E293B] hover:bg-[#F8FAFC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 shadow-[0_1px_3px_rgba(15,23,42,0.04)] cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5 text-[#475569]" />
              <span>Manage Templates</span>
            </button>
            <button
              type="button"
              onClick={handleCreateAutomation}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-[12px] font-semibold text-white shadow-[0_2px_8px_rgba(37,99,235,0.28)] hover:bg-[#1D4ED8] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Automation</span>
            </button>
          </div>
        </header>

        {/* Filter Bar */}
        <section className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex gap-2" role="tablist" aria-label="Filter automations">
            {[
              ["all", `All Automations (${counts.all})`],
              ["active", `Active (${counts.active})`],
              ["paused", `Paused (${counts.paused})`],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`rounded-xl border px-3.5 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer ${
                  tab === id
                    ? "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] dark:border-blue-950 dark:bg-blue-950/60 dark:text-blue-300"
                    : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <label className="flex min-w-[210px] flex-1 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-[#64748B] dark:border-slate-700 dark:bg-slate-900 sm:w-[240px]">
              <Search className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
              <input
                aria-label="Search automations"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search automations..."
                className="w-full bg-transparent text-[12px] text-[#111827] outline-none placeholder:text-[#94A3B8] dark:text-slate-100"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                  className="cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </label>

            <label className="relative flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-[12px] font-medium text-[#334155] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer">
              <Filter className="h-3.5 w-3.5 text-[#64748B]" />
              <span className="sr-only">Filter by trigger</span>
              <select
                aria-label="Filter by trigger"
                value={trigger}
                onChange={(event) => setTrigger(event.target.value)}
                className="appearance-none bg-transparent pr-5 outline-none cursor-pointer"
              >
                <option value="all">Filter by trigger</option>
                <option value="missed">Missed call</option>
                <option value="welcome">New lead</option>
                <option value="unanswered">No reply after 24 hours</option>
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-[#64748B] pointer-events-none absolute right-2.5" />
            </label>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="flex gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="flex gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {notice}
          </div>
        )}

        {!loading && cloudStatus?.isConfigured && cloudStatus?.paymentStatus === "missing" && (
          <MetaPaymentBanner
            billingUrl={cloudStatus?.metaBillingUrl}
            wabaSettingsUrl={cloudStatus?.metaWabaSettingsUrl}
            errorMessage={cloudStatus?.paymentErrorMessage}
            onRecheck={recheckPaymentStatus}
            rechecking={recheckingPayment}
          />
        )}

        {!loading && !cloudStatus?.isConfigured && (
          <div className="flex items-center justify-between gap-3 rounded-[16px] border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-900 dark:bg-amber-950/30">
            <div className="flex items-center gap-2 text-xs font-medium text-amber-900 dark:text-amber-200">
              <Radio className="h-4 w-4 shrink-0" />
              Connect WhatsApp Business to enable automations.
            </div>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="shrink-0 rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              Connect
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 rounded-[16px] border border-[#E2E8F0] bg-white animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {visibleRows.map((row) => (
                <AutomationRow
                  key={row.id}
                  automation={row}
                  enabled={Boolean(settings[row.key])}
                  onEnabledChange={(value) => {
                    if (value && cloudStatus?.paymentStatus === "missing") {
                      setError(
                        "Enable payment in Meta Business Manager before turning on this automation."
                      );
                      return;
                    }
                    update(row.key, value);
                  }}
                  paymentMissing={cloudStatus?.paymentStatus === "missing"}
                  billingUrl={cloudStatus?.metaBillingUrl || ""}
                  templateName={settings[row.templateKeyName] || ""}
                  onTemplateChange={(value) => update(row.templateKeyName, value)}
                  headerMediaUrl={row.headerMediaUrlKeyName ? settings[row.headerMediaUrlKeyName] || "" : ""}
                  onHeaderMediaUrlChange={(value) =>
                    row.headerMediaUrlKeyName && update(row.headerMediaUrlKeyName, value)
                  }
                  onUploadHeaderMedia={(file, format) =>
                    row.headerMediaUrlKeyName &&
                    handleHeaderMediaUpload(row.headerMediaUrlKeyName, file, format)
                  }
                  uploadingHeaderMedia={
                    Boolean(row.headerMediaUrlKeyName) &&
                    uploadingKey === row.headerMediaUrlKeyName
                  }
                  templates={approvedTemplates}
                  disabled={!cloudStatus?.isConfigured}
                  editing={editing === row.id}
                  onEdit={() => setEditing(editing === row.id ? null : row.id)}
                  onActivity={() =>
                    setActivityOpen(activityOpen === row.id ? null : row.id)
                  }
                  activityOpen={activityOpen === row.id}
                  useCase={row.useCase}
                  onCreateTemplate={(useCase) =>
                    navigate(`/whatsapp/templates/create?useCase=${useCase}`)
                  }
                />
              ))}

              {visibleRows.length === 0 && (
                <div className="rounded-[16px] border border-dashed border-[#E2E8F0] bg-white px-5 py-10 text-center text-sm text-[#64748B] dark:border-slate-800 dark:bg-slate-900">
                  No automations match your search and filters.
                </div>
              )}
            </div>

            {approvedTemplates.length === 0 && (
              <div className="flex flex-col items-center gap-2 rounded-[16px] border border-dashed border-[#E2E8F0] bg-white px-5 py-5 text-center dark:border-slate-800 dark:bg-slate-900">
                <p className="text-sm font-bold text-[#111827] dark:text-slate-200">
                  No approved templates found
                </p>
                <p className="text-xs text-[#64748B]">
                  Create a template, wait for Meta approval, then sync it here.
                </p>
                <button
                  type="button"
                  onClick={handleSync}
                  disabled={!cloudStatus?.isConfigured || syncing}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] px-3.5 py-1.5 text-xs font-semibold text-[#1E293B] disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
                  />
                  {syncing ? "Syncing…" : "Sync templates"}
                </button>
              </div>
            )}

            {/* Safe & Compliant Messaging Footer */}
            <footer className="flex flex-col gap-3 rounded-[16px] border border-[#D1FAE5] bg-[#ECFDF5] p-4 text-xs text-[#065F46] dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 border-b border-[#A7F3D0] pb-2 font-bold sm:border-b-0 sm:border-r sm:pb-0 sm:pr-4 dark:border-emerald-900 shrink-0">
                <ShieldCheck className="h-5 w-5 shrink-0 text-[#0F9D78] dark:text-emerald-400" />
                <span>Safe &amp; Compliant Messaging</span>
              </div>
              <p className="flex-1 text-[#047857] dark:text-emerald-200/90 leading-relaxed">
                Automations use only approved WhatsApp templates and are sent to leads who have given you explicit consent to receive WhatsApp messages.
              </p>
              <div className="flex gap-2 sm:ml-auto shrink-0">
                <button
                  type="button"
                  onClick={handleSync}
                  disabled={!cloudStatus?.isConfigured || syncing}
                  aria-label="Sync templates"
                  title="Sync templates"
                  className="rounded-xl border border-[#A7F3D0] bg-white/80 p-2 text-[#0B7D61] hover:bg-white disabled:opacity-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-200 cursor-pointer"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || !cloudStatus?.isConfigured}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{saving ? "Saving…" : "Save changes"}</span>
                </button>
              </div>
            </footer>
          </>
        )}

        <CloudSettingsModal
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          onUpdated={handleCloudUpdated}
        />
      </main>
    </div>
  );
}
