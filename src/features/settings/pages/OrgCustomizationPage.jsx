import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  GitBranch,
  Tag,
  Briefcase,
  Plus,
  Loader2,
  ArrowUp,
  ArrowDown,
  Save,
  X,
  Zap,
  GraduationCap,
  Mic,
  LayoutDashboard,
  TrendingUp,
} from "lucide-react";
import { API_BASE_URL } from "../../../shared/lib/constants.js";

const BASE = `${API_BASE_URL}/org-config`;

export default function OrgCustomizationPage() {
  const [tab, setTab] = useState("pipelines");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");

  const [pipelines, setPipelines] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [services, setServices] = useState([]);
  const [automations, setAutomations] = useState([]);
  const [autoForm, setAutoForm] = useState({
    name: "",
    trigger: "lead_created",
    actionType: "send_whatsapp_template",
    templateName: "",
    delayMinutes: 0,
  });
  const [coachConfig, setCoachConfig] = useState(null);
  const [newScenarioTitle, setNewScenarioTitle] = useState("");
  const [dashRole, setDashRole] = useState("sales manager");
  const [dashLayout, setDashLayout] = useState(null);
  const [insights, setInsights] = useState(null);

  const [newStatus, setNewStatus] = useState({ label: "", color: "#6366f1", category: "active" });
  const [newPipelineName, setNewPipelineName] = useState("");
  const [serviceForm, setServiceForm] = useState({
    name: "",
    category: "General",
    description: "",
    defaultPipelineId: "",
    defaultStageKey: "",
    welcomeTemplateName: "",
  });

  const loadAll = async () => {
    try {
      setLoading(true);
      const [pRes, sRes, svcRes, aRes, cRes, dRes, iRes] = await Promise.all([
        axios.get(`${BASE}/pipelines`),
        axios.get(`${BASE}/statuses`),
        axios.get(`${BASE}/services`),
        axios.get(`${BASE}/automations`),
        axios.get(`${BASE}/coach-call-config`),
        axios.get(`${BASE}/dashboards/${encodeURIComponent(dashRole)}`),
        axios.get(`${BASE}/insights`),
      ]);
      setPipelines(pRes.data?.data || []);
      setStatuses(sRes.data?.data || []);
      setServices(svcRes.data?.data || []);
      setAutomations(aRes.data?.data || []);
      setCoachConfig(cRes.data?.data || null);
      setDashLayout(dRes.data?.data || null);
      setInsights(iRes.data?.data || null);
    } catch (err) {
      setNotice(err?.response?.data?.message || "Failed to load organization customization.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSeed = async () => {
    await axios.post(`${BASE}/seed`);
    setNotice("Seeded default Sales Pipeline, 10 legacy statuses, and existing services.");
    loadAll();
  };

  const moveStage = async (pipeline, idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= pipeline.stages.length) return;
    const stages = [...pipeline.stages];
    const [item] = stages.splice(idx, 1);
    stages.splice(target, 0, item);
    await axios.put(`${BASE}/pipelines/${pipeline._id || pipeline.id}`, { stages });
    loadAll();
  };

  const tabs = [
    { id: "pipelines", label: "Pipelines & Stages", icon: GitBranch },
    { id: "statuses", label: "Lead Statuses", icon: Tag },
    { id: "services", label: "Services", icon: Briefcase },
    { id: "automations", label: "WhatsApp Automations", icon: Zap },
    { id: "coach", label: "AI Sales Coach", icon: GraduationCap },
    { id: "calls", label: "Call Intelligence", icon: Mic },
    { id: "dashboards", label: "Role Dashboards", icon: LayoutDashboard },
    { id: "insights", label: "Sales Insights", icon: TrendingUp },
  ];

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900">CRM Customization</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Configure your organization&apos;s pipelines, lead statuses, and service-specific workflows.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSeed}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          Seed Defaults
        </button>
      </div>

      {notice && (
        <div className="px-4 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-semibold text-indigo-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} className="cursor-pointer"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                tab === t.id
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600" /> Loading...
        </div>
      )}

      {/* PIPELINES & STAGES */}
      {tab === "pipelines" && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newPipelineName.trim()) return;
              await axios.post(`${BASE}/pipelines`, {
                name: newPipelineName.trim(),
                stages: [
                  { key: "new", label: "New", type: "open", color: "#3b82f6", probability: 10 },
                  { key: "in_progress", label: "In Progress", type: "open", color: "#6366f1", probability: 50 },
                  { key: "won", label: "Won", type: "won", color: "#10b981", probability: 100 },
                  { key: "lost", label: "Lost", type: "lost", color: "#ef4444", probability: 0 },
                ],
              });
              setNewPipelineName("");
              setNotice("Pipeline created.");
              loadAll();
            }}
            className="flex gap-2 max-w-md"
          >
            <input
              required
              placeholder="New pipeline name (e.g. Renewals Pipeline)"
              value={newPipelineName}
              onChange={(e) => setNewPipelineName(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
            />
            <button type="submit" className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add Pipeline
            </button>
          </form>

          {pipelines.map((p) => (
            <div key={p._id || p.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    {p.name}
                    {p.isDefault && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-semibold">
                        Default
                      </span>
                    )}
                  </h3>
                  <div className="text-xs text-slate-400 font-mono">{p.key}</div>
                </div>
              </div>

              <div className="space-y-2">
                {(p.stages || []).map((st, idx) => (
                  <div
                    key={st.key}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: st.color || "#6366f1" }} />
                      <span className="font-semibold text-slate-800">{st.label}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 uppercase text-slate-500">
                        {st.type}
                      </span>
                      <span className="text-slate-500">{st.probability}% win prob</span>
                      {st.slaHours > 0 && <span className="text-slate-400">SLA {st.slaHours}h</span>}
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" disabled={idx === 0} onClick={() => moveStage(p, idx, -1)} className="p-1 rounded hover:bg-white disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3.5 h-3.5" /></button>
                      <button type="button" disabled={idx === p.stages.length - 1} onClick={() => moveStage(p, idx, 1)} className="p-1 rounded hover:bg-white disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* LEAD STATUSES */}
      {tab === "statuses" && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await axios.post(`${BASE}/statuses`, newStatus);
              setNewStatus({ label: "", color: "#6366f1", category: "active" });
              setNotice("Lead status created.");
              loadAll();
            }}
            className="flex flex-wrap gap-2 items-center max-w-2xl"
          >
            <input required placeholder="Status Label (e.g. Site Visit Scheduled)" value={newStatus.label} onChange={(e) => setNewStatus({ ...newStatus, label: e.target.value })} className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm" />
            <input type="color" value={newStatus.color} onChange={(e) => setNewStatus({ ...newStatus, color: e.target.value })} className="w-10 h-9 rounded border border-slate-200 cursor-pointer" />
            <select value={newStatus.category} onChange={(e) => setNewStatus({ ...newStatus, category: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs">
              <option value="new">New</option>
              <option value="active">Active</option>
              <option value="followup">Follow-up</option>
              <option value="won">Won</option>
              <option value="lost">Lost</option>
              <option value="dnd">DND</option>
            </select>
            <button type="submit" className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add Status
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {statuses.map((st) => (
              <div key={st._id || st.id} className="p-4 rounded-2xl border border-slate-200 bg-white flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: st.color }} />
                  <div>
                    <div className="text-sm font-bold text-slate-900">{st.label}</div>
                    <div className="text-[11px] text-slate-400 font-mono">{st.key} · {st.category}</div>
                  </div>
                </div>
                {st.isSystem && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-semibold">
                    System
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SERVICES CUSTOMIZATION */}
      {tab === "services" && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await axios.post(`${BASE}/services`, serviceForm);
              setServiceForm({ name: "", category: "General", description: "", defaultPipelineId: "", defaultStageKey: "", welcomeTemplateName: "" });
              setNotice("Service configuration saved.");
              loadAll();
            }}
            className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-1 md:grid-cols-3 gap-3"
          >
            <input required placeholder="Service Name" value={serviceForm.name} onChange={(e) => setServiceForm({ ...serviceForm, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <input placeholder="Category (e.g. Residential)" value={serviceForm.category} onChange={(e) => setServiceForm({ ...serviceForm, category: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <input placeholder="WhatsApp Welcome Template Name" value={serviceForm.welcomeTemplateName} onChange={(e) => setServiceForm({ ...serviceForm, welcomeTemplateName: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <select value={serviceForm.defaultPipelineId} onChange={(e) => setServiceForm({ ...serviceForm, defaultPipelineId: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs">
              <option value="">Default Pipeline...</option>
              {pipelines.map((p) => (
                <option key={p._id || p.id} value={p._id || p.id}>{p.name}</option>
              ))}
            </select>
            <input placeholder="Description" value={serviceForm.description} onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs md:col-span-2" />
            <div className="md:col-span-3 flex justify-end">
              <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer">
                <Save className="w-3.5 h-3.5" /> Save Service
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {services.map((svc) => (
              <div key={svc._id || svc.id} className="p-4 rounded-2xl border border-slate-200 bg-white space-y-1">
                <div className="text-sm font-bold text-slate-900">{svc.name}</div>
                <div className="text-xs text-indigo-600 font-semibold">{svc.category}</div>
                {svc.description && <p className="text-xs text-slate-500">{svc.description}</p>}
                {svc.welcomeTemplateName && (
                  <div className="text-[11px] text-slate-400 font-mono">Template: {svc.welcomeTemplateName}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* WHATSAPP AUTOMATIONS */}
      {tab === "automations" && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await axios.post(`${BASE}/automations`, autoForm);
              setAutoForm({ name: "", trigger: "lead_created", actionType: "send_whatsapp_template", templateName: "", delayMinutes: 0 });
              setNotice("Automation rule created.");
              loadAll();
            }}
            className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-1 md:grid-cols-4 gap-3"
          >
            <input required placeholder="Rule Name (e.g. Welcome Residential)" value={autoForm.name} onChange={(e) => setAutoForm({ ...autoForm, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <select value={autoForm.trigger} onChange={(e) => setAutoForm({ ...autoForm, trigger: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs">
              <option value="lead_created">On Lead Created</option>
              <option value="status_changed">On Status Changed</option>
              <option value="stage_changed">On Stage Changed</option>
              <option value="missed_call">On Missed Call</option>
              <option value="followup_overdue">On Follow-up Overdue</option>
            </select>
            <input placeholder="Meta Template Name" value={autoForm.templateName} onChange={(e) => setAutoForm({ ...autoForm, templateName: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add Rule
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {automations.map((a) => (
              <div key={a._id || a.id} className="p-4 rounded-2xl border border-slate-200 bg-white flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-slate-900 text-sm">{a.name}</div>
                  <div className="text-slate-500 mt-0.5">
                    Trigger: <strong>{a.trigger}</strong> · Action: <strong>{a.actionType}</strong>
                    {a.templateName ? ` · Template: ${a.templateName}` : ""}
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${a.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                  {a.isActive ? "Active" : "Paused"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI SALES COACH */}
      {tab === "coach" && coachConfig && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Evaluation Rubric &amp; Weights</h3>
              <button
                type="button"
                onClick={async () => {
                  await axios.put(`${BASE}/coach-config`, {
                    coachRubric: coachConfig.coachRubric,
                    coachScenarios: coachConfig.coachScenarios,
                  });
                  setNotice("AI Sales Coach configuration saved.");
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Save Coach Config
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(coachConfig.coachRubric || []).map((c, idx) => (
                <div key={c.key} className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-800">{c.label}</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={c.weight}
                      onChange={(e) => {
                        const next = [...coachConfig.coachRubric];
                        next[idx] = { ...next[idx], weight: Number(e.target.value) };
                        setCoachConfig({ ...coachConfig, coachRubric: next });
                      }}
                      className="w-16 px-2 py-1 rounded border border-slate-200 bg-white text-right font-semibold"
                    />
                  </div>
                  <div className="text-slate-500">{c.guidance}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Custom Coaching Scenarios</h3>
            <div className="flex gap-2 max-w-md">
              <input
                value={newScenarioTitle}
                onChange={(e) => setNewScenarioTitle(e.target.value)}
                placeholder="Scenario title (e.g. Price Objection — Residential)"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!newScenarioTitle.trim()) return;
                  const next = [
                    ...(coachConfig.coachScenarios || []),
                    { title: newScenarioTitle.trim(), difficulty: "medium", language: "English" },
                  ];
                  await axios.put(`${BASE}/coach-config`, { coachScenarios: next });
                  setCoachConfig({ ...coachConfig, coachScenarios: next });
                  setNewScenarioTitle("");
                  setNotice("Coaching scenario added.");
                }}
                className="px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
              >
                Add
              </button>
            </div>
            <div className="space-y-1.5 text-xs">
              {(coachConfig.coachScenarios || []).map((sc, i) => (
                <div key={sc._id || i} className="p-2.5 rounded-lg border border-slate-100 bg-slate-50 font-medium text-slate-800">
                  {sc.title} <span className="text-slate-400">· {sc.difficulty} · {sc.language}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CALL INTELLIGENCE */}
      {tab === "calls" && coachConfig?.callIntelligence && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 max-w-2xl text-xs">
          <h3 className="text-sm font-bold text-slate-900">AI Call Recording &amp; Transcription Settings</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              ["autoRecord", "Auto-Record Calls"],
              ["autoTranscribe", "Auto-Transcribe Audio"],
              ["requireApprovalForFieldUpdates", "Require Approval Before Field Updates"],
            ].map(([k, lbl]) => (
              <label key={k} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 cursor-pointer">
                <span className="font-semibold text-slate-700">{lbl}</span>
                <input
                  type="checkbox"
                  checked={Boolean(coachConfig.callIntelligence[k])}
                  onChange={(e) =>
                    setCoachConfig({
                      ...coachConfig,
                      callIntelligence: { ...coachConfig.callIntelligence, [k]: e.target.checked },
                    })
                  }
                  className="w-4 h-4 accent-indigo-600"
                />
              </label>
            ))}
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200">
              <span className="font-semibold text-slate-700">Retention (Days)</span>
              <input
                type="number"
                value={coachConfig.callIntelligence.retentionDays}
                onChange={(e) =>
                  setCoachConfig({
                    ...coachConfig,
                    callIntelligence: { ...coachConfig.callIntelligence, retentionDays: Number(e.target.value) },
                  })
                }
                className="w-20 px-2 py-1 rounded border border-slate-200 text-right"
              />
            </label>
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Organization Analysis Prompt</label>
            <textarea
              rows={3}
              value={coachConfig.callIntelligence.analysisPrompt || ""}
              onChange={(e) =>
                setCoachConfig({
                  ...coachConfig,
                  callIntelligence: { ...coachConfig.callIntelligence, analysisPrompt: e.target.value },
                })
              }
              placeholder="Extract customer requirements, budget, timeline, objections, and next commitment..."
              className="w-full p-3 rounded-xl border border-slate-200"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={async () => {
                await axios.put(`${BASE}/call-intelligence`, coachConfig.callIntelligence);
                setNotice("Call intelligence settings saved.");
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> Save Settings
            </button>
          </div>
        </div>
      )}

      {/* ROLE DASHBOARDS */}
      {tab === "dashboards" && dashLayout && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 max-w-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">Configurable Dashboard Widgets</h3>
            <select
              value={dashRole}
              onChange={async (e) => {
                const nextRole = e.target.value;
                setDashRole(nextRole);
                const r = await axios.get(`${BASE}/dashboards/${encodeURIComponent(nextRole)}`);
                setDashLayout(r.data?.data || null);
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold"
            >
              <option value="sales manager">Sales Manager</option>
              <option value="sales person">Sales Representative</option>
            </select>
          </div>

          <div className="space-y-2">
            {(dashLayout.widgets || []).map((w, idx) => (
              <div key={w.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50/50 text-xs">
                <label className="flex items-center gap-2.5 cursor-pointer font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={Boolean(w.enabled)}
                    onChange={(e) => {
                      const next = [...dashLayout.widgets];
                      next[idx] = { ...next[idx], enabled: e.target.checked };
                      setDashLayout({ ...dashLayout, widgets: next });
                    }}
                    className="w-4 h-4 accent-indigo-600"
                  />
                  {w.label}
                </label>
                <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-500">
                  {w.size}
                </span>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={async () => {
                await axios.put(`${BASE}/dashboards/${encodeURIComponent(dashRole)}`, {
                  widgets: dashLayout.widgets,
                });
                setNotice(`Saved dashboard layout for ${dashRole}.`);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> Save Dashboard Layout
            </button>
          </div>
        </div>
      )}

      {/* SALES INSIGHTS */}
      {tab === "insights" && insights && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              ["Total Leads", insights.totalLeads],
              ["Conversion Rate", `${insights.conversionRate}%`],
              ["Avg First Response", insights.avgFirstResponseMinutes !== null ? `${insights.avgFirstResponseMinutes}m` : "—"],
              ["Follow-up Completion", `${insights.followups.completionRate}%`],
              ["Overdue Follow-ups", insights.followups.overdue],
            ].map(([label, val]) => (
              <div key={label} className="p-4 rounded-2xl border border-slate-200 bg-white">
                <div className="text-[11px] font-semibold uppercase text-slate-500">{label}</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">{val}</div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2 text-xs">
            <h3 className="text-sm font-bold text-slate-900">Leads by Pipeline Stage</h3>
            <div className="divide-y divide-slate-100">
              {Object.entries(insights.stageCounts || {}).map(([stage, count]) => (
                <div key={stage} className="flex justify-between py-2">
                  <span className="capitalize font-medium text-slate-700">{stage.replace(/_/g, " ")}</span>
                  <strong>{count}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
