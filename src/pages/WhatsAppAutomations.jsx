import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { AlertCircle, CheckCircle2, FileText, MessageCircle, Radio, RefreshCw, Save, Settings2 } from "lucide-react";
import { API_ENDPOINTS } from "../utils/constants.js";
import CloudSettingsModal from "../components/whatsapp/CloudSettingsModal.jsx";

const fieldClass = "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 outline-none focus:border-emerald-500";
const templateKey = (template) => `${template.name}::${template.language || "en_US"}`;

function AutomationCard({ title, description, enabled, onEnabledChange, templateName, onTemplateChange, templates, icon: Icon, disabled }) {
  const selectedTemplate = templates.find((template) => templateKey(template) === templateName);
  const preview = selectedTemplate?.components?.find((component) => component.type === "BODY")?.text
    ?.replace(/\{\{1\}\}/g, "Alex")
    ?.replace(/\{\{2\}\}/g, "Your Business")
    ?.replace(/\{\{3\}\}/g, "General Enquiry");
  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0"><Icon className="w-5 h-5" /></div>
          <div><h2 className="font-bold text-slate-900 dark:text-white">{title}</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p></div>
        </div>
        <button type="button" role="switch" aria-checked={enabled} aria-label={`${title} ${enabled ? "enabled" : "disabled"}`} disabled={disabled} onClick={() => onEnabledChange(!enabled)} className={`relative w-11 h-6 rounded-full transition-colors shrink-0 disabled:opacity-50 ${enabled ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"}`}>
          <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${enabled ? "translate-x-5" : "translate-x-0.5"}`} />
        </button>
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Approved Meta template</label>
        <select className={fieldClass} value={templateName} onChange={(event) => onTemplateChange(event.target.value)} disabled={disabled}>
          <option value="">Choose an approved template</option>
          {templates.map((template) => <option key={templateKey(template)} value={templateKey(template)}>{template.name} · {template.language || "en_US"}</option>)}
        </select>
        {enabled && !templateName && <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">Choose an approved template before enabling this automation.</p>}
      </div>
      {templateName && <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 px-4 py-3 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />Meta approved · Sent as a template message · Meta messaging charges may apply</div>}
      {preview && <div className="rounded-xl border border-emerald-100 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/20 px-4 py-3"><p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Message preview</p><p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-200">{preview}</p></div>}
    </section>
  );
}

export default function WhatsAppAutomations() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState({ missedCallMessageEnabled: false, missedCallTemplateName: "", welcomeMessageEnabled: false, welcomeTemplateName: "" });
  const [templates, setTemplates] = useState([]);
  const [cloudStatus, setCloudStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const approvedTemplates = useMemo(() => templates.filter((item) => String(item.status || "").toUpperCase() === "APPROVED"), [templates]);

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
      setError(err.response?.data?.message || "Could not load WhatsApp automation settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const update = (key, value) => setSettings((current) => ({ ...current, [key]: value }));

  const handleSync = async () => {
    setSyncing(true); setError(""); setNotice("");
    try {
      const result = await axios.post(API_ENDPOINTS.WHATSAPP_CLOUD.SYNC_TEMPLATES);
      setNotice(result.data?.message || "Templates synced from Meta.");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not sync templates from Meta.");
    } finally { setSyncing(false); }
  };

  const handleSave = async () => {
    if (settings.missedCallMessageEnabled && !approvedTemplates.some((item) => templateKey(item) === settings.missedCallTemplateName)) {
      setError("Select an approved template for missed-call replies before saving."); return;
    }
    if (settings.welcomeMessageEnabled && !approvedTemplates.some((item) => templateKey(item) === settings.welcomeTemplateName)) {
      setError("Select an approved template for welcome messages before saving."); return;
    }
    setSaving(true); setError(""); setNotice("");
    try {
      const result = await axios.put(API_ENDPOINTS.WHATSAPP_AUTOMATIONS.SETTINGS, {
        missedCallMessageEnabled: Boolean(settings.missedCallMessageEnabled),
        missedCallTemplateName: settings.missedCallTemplateName || "",
        welcomeMessageEnabled: Boolean(settings.welcomeMessageEnabled),
        welcomeTemplateName: settings.welcomeTemplateName || "",
      });
      setSettings((prev) => ({ ...prev, ...(result.data?.data || {}) }));
      setNotice("WhatsApp automations saved.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not save WhatsApp automations.");
    } finally { setSaving(false); }
  };

  const handleCloudUpdated = async () => { await load(); };

  return <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto w-full">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div><div className="flex items-center gap-2 text-emerald-600"><MessageCircle className="w-6 h-6" /><span className="text-xs font-bold uppercase tracking-wider">WhatsApp</span></div><h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">Automations</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Send an approved message when a call is missed or a new enquiry arrives.</p></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setSettingsOpen(true)} className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold flex items-center gap-2"><Settings2 className="w-4 h-4" />WhatsApp connection</button>
        <button type="button" onClick={() => navigate("/whatsapp/templates")} className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold flex items-center gap-2"><FileText className="w-4 h-4" />Manage templates</button>
        <button type="button" onClick={handleSync} disabled={!cloudStatus?.isConfigured || syncing} className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold flex items-center gap-2 disabled:opacity-50"><RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />Sync templates</button>
      </div>
    </div>

    {!loading && <div className={`rounded-2xl border p-4 flex items-center justify-between gap-4 ${cloudStatus?.isConfigured ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30" : "border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30"}`}>
      <div className="flex gap-3 items-center"><Radio className={`w-5 h-5 shrink-0 ${cloudStatus?.isConfigured ? "text-emerald-600" : "text-amber-600"}`} /><div><p className="text-sm font-bold text-slate-800 dark:text-slate-100">{cloudStatus?.isConfigured ? `Connected${cloudStatus.displayPhoneNumber ? ` · ${cloudStatus.displayPhoneNumber}` : ""}` : "WhatsApp Business is not connected"}</p><p className="text-xs text-slate-600 dark:text-slate-400">{cloudStatus?.isConfigured ? "Automations use approved Meta templates." : "Connect your WhatsApp Business account to configure message automations."}</p></div></div>
      {!cloudStatus?.isConfigured && <button type="button" onClick={() => setSettingsOpen(true)} className="shrink-0 px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold">Connect</button>}
    </div>}

    {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-900 px-4 py-3 text-sm text-rose-700 dark:text-rose-300 flex gap-2"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />{error}</div>}
    {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-900 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300 flex gap-2"><CheckCircle2 className="w-4 h-4 shrink-0" />{notice}</div>}

    {loading ? <div className="p-10 text-center text-sm text-slate-500">Loading automation settings…</div> : <>
      <div className="grid gap-4">
        <AutomationCard title="Missed-call reply" description="Automatically reply when your business misses an incoming call. One template handles every call number." icon={MessageCircle} enabled={Boolean(settings.missedCallMessageEnabled)} onEnabledChange={(v) => update("missedCallMessageEnabled", v)} templateName={settings.missedCallTemplateName || ""} onTemplateChange={(v) => update("missedCallTemplateName", v)} templates={approvedTemplates} disabled={!cloudStatus?.isConfigured} />
        <AutomationCard title="New-enquiry welcome" description="Welcome new enquiries created from your website, mobile app, or connected lead sources." icon={FileText} enabled={Boolean(settings.welcomeMessageEnabled)} onEnabledChange={(v) => update("welcomeMessageEnabled", v)} templateName={settings.welcomeTemplateName || ""} onTemplateChange={(v) => update("welcomeTemplateName", v)} templates={approvedTemplates} disabled={!cloudStatus?.isConfigured} />
      </div>
      {approvedTemplates.length === 0 && <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-5 text-center"><FileText className="w-6 h-6 mx-auto text-slate-400" /><p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">No approved templates found</p><p className="mt-1 text-xs text-slate-500">Create a template and wait for Meta approval, then sync it here.</p><button type="button" onClick={() => navigate("/whatsapp/templates/create")} className="mt-3 px-3.5 py-2 rounded-lg bg-purple-600 text-white text-xs font-bold">Create a template</button></div>}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-4 text-xs text-slate-600 dark:text-slate-300"><span>Automations are included in your plan. Meta may charge for delivered template messages.</span><button type="button" onClick={handleSave} disabled={saving || !cloudStatus?.isConfigured} className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50"><Save className="w-4 h-4" />{saving ? "Saving…" : "Save automations"}</button></div>
    </>}
    <CloudSettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} onUpdated={handleCloudUpdated} />
  </div>;
}
