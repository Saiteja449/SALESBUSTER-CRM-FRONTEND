import React, { useEffect, useState } from "react";
import {
  Bot,
  Phone,
  Megaphone,
  BarChart3,
  Gauge,
  Plus,
  Play,
  Pause,
  XCircle,
  Trash2,
  Link2,
  Unlink,
  Loader2,
  BookOpen,
  Copy,
  Save,
  Upload,
} from "lucide-react";
import telephonyService from "../../services/telephonyService";

const DEFAULT_TOAST = { success: () => {}, error: () => {} };

const FOLDER_OPTIONS = [
  "New Leads",
  "Not Attended",
  "Priority",
  "Upcoming Followup",
  "Not Responding",
];

export default function SarvamVoicePlatformPanel({ sarvamConfig = {}, toast = DEFAULT_TOAST }) {
  const [subTab, setSubTab] = useState("agents");
  const [loading, setLoading] = useState(false);

  const [agents, setAgents] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [usage, setUsage] = useState(null);

  const [showCreateAgent, setShowCreateAgent] = useState(false);
  const [agentForm, setAgentForm] = useState({
    name: "",
    persona: "Ananya",
    role: "sales",
    direction: "both",
    sarvamAppId: sarvamConfig.appId || "",
    connectionId: sarvamConfig.connectionId || "",
    agentPhoneNumber: sarvamConfig.agentPhoneNumber || "",
    defaultLanguage: "English",
  });

  const [connectingAgentId, setConnectingAgentId] = useState(null);
  const [numberForm, setNumberForm] = useState({
    agentPhoneNumber: sarvamConfig.agentPhoneNumber || "",
    connectionId: sarvamConfig.connectionId || "",
  });

  const [showCreateCampaign, setShowCreateCampaign] = useState(false);
  const [campaignForm, setCampaignForm] = useState({
    name: "",
    agentId: "",
    folders: ["New Leads"],
    callingWindowStart: "09:00",
    callingWindowEnd: "20:00",
    startImmediately: true,
  });

  const [localKbContent, setLocalKbContent] = useState("");
  const [savingKb, setSavingKb] = useState(false);
  const [sarvamKbs, setSarvamKbs] = useState([]);
  const [newKbForm, setNewKbForm] = useState({ kbName: "", description: "SalesBuster CRM product knowledge base" });
  const [creatingKb, setCreatingKb] = useState(false);
  const [syncingKbId, setSyncingKbId] = useState("");
  const [selectedPromptAgentId, setSelectedPromptAgentId] = useState("");
  const [promptDraft, setPromptDraft] = useState({ systemPrompt: "", postCallPrompt: "" });
  const [savingPrompt, setSavingPrompt] = useState(false);

  const loadTabData = async (tab = subTab) => {
    try {
      setLoading(true);
      if (tab === "agents") {
        const res = await telephonyService.listVoiceAgents();
        setAgents(res?.data || []);
      } else if (tab === "campaigns") {
        const [campRes, agentRes] = await Promise.all([
          telephonyService.listVoiceCampaigns(),
          telephonyService.listVoiceAgents(),
        ]);
        setCampaigns(campRes?.data || []);
        const list = agentRes?.data || [];
        setAgents(list);
        if (!campaignForm.agentId && list.length > 0) {
          setCampaignForm((p) => ({ ...p, agentId: list[0]._id }));
        }
      } else if (tab === "analytics") {
        const res = await telephonyService.getVoiceAnalytics();
        setAnalytics(res?.data || null);
      } else if (tab === "usage") {
        const res = await telephonyService.getVoiceUsage({ days: 30 });
        setUsage(res?.data || null);
      } else if (tab === "kb") {
        const [localRes, kbRes, agentRes, specRes] = await Promise.all([
          telephonyService.getLocalKb().catch(() => null),
          telephonyService.listSarvamKbs().catch(() => null),
          telephonyService.listVoiceAgents().catch(() => null),
          telephonyService.getSarvamSpec().catch(() => null),
        ]);
        if (localRes?.data?.content !== undefined) {
          setLocalKbContent(localRes.data.content);
        }
        setSarvamKbs(Array.isArray(kbRes?.data) ? kbRes.data : []);
        const agentList = agentRes?.data || [];
        setAgents(agentList);
        if (!selectedPromptAgentId && agentList.length > 0) {
          const first = agentList[0];
          setSelectedPromptAgentId(first._id);
          setPromptDraft({
            systemPrompt: first.systemPrompt || specRes?.data?.systemPrompt || "",
            postCallPrompt: first.postCallPrompt || specRes?.data?.postCallPrompt || "",
          });
        } else if (!selectedPromptAgentId && specRes?.data) {
          setPromptDraft({
            systemPrompt: specRes.data.systemPrompt || "",
            postCallPrompt: specRes.data.postCallPrompt || "",
          });
        }
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load voice platform data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTabData(subTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTab]);

  const handleCreateAgent = async (e) => {
    e.preventDefault();
    try {
      await telephonyService.createVoiceAgent(agentForm);
      toast.success("Voice agent created");
      setShowCreateAgent(false);
      setAgentForm({
        name: "",
        persona: "Ananya",
        role: "sales",
        direction: "both",
        sarvamAppId: sarvamConfig.appId || "",
        connectionId: sarvamConfig.connectionId || "",
        agentPhoneNumber: "",
        defaultLanguage: "English",
      });
      loadTabData("agents");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to create agent");
    }
  };

  const handleConnectNumber = async (e) => {
    e.preventDefault();
    if (!connectingAgentId) return;
    try {
      await telephonyService.connectAgentNumber(connectingAgentId, numberForm);
      toast.success("Number connected to agent");
      setConnectingAgentId(null);
      loadTabData("agents");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to connect number");
    }
  };

  const handleCreateCampaign = async (e) => {
    e.preventDefault();
    try {
      await telephonyService.createVoiceCampaign({
        name: campaignForm.name,
        agentId: campaignForm.agentId,
        audienceCriteria: { folders: campaignForm.folders, excludeDnc: true },
        schedule: {
          callingWindowStart: campaignForm.callingWindowStart,
          callingWindowEnd: campaignForm.callingWindowEnd,
        },
        startImmediately: campaignForm.startImmediately,
      });
      toast.success("Voice call campaign created");
      setShowCreateCampaign(false);
      setCampaignForm((p) => ({ ...p, name: "" }));
      loadTabData("campaigns");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to create campaign");
    }
  };

  const subTabs = [
    { id: "agents", label: "Agents & Numbers", icon: Bot },
    { id: "campaigns", label: "Call Campaigns", icon: Megaphone },
    { id: "analytics", label: "Agent Analytics", icon: BarChart3 },
    { id: "usage", label: "Usage & Quota", icon: Gauge },
    { id: "kb", label: "KB & Prompts", icon: BookOpen },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">AI Voice Platform</h3>
          <p className="text-xs text-slate-500">
            Create AI agents, connect phone numbers, run outbound call campaigns, and monitor analytics &amp; monthly minute usage.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {subTabs.map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                  active
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-slate-500 py-4">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
          Loading...
        </div>
      )}

      {/* 1. AGENTS & NUMBERS */}
      {subTab === "agents" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-slate-600">
              {agents.length} configured agent{agents.length === 1 ? "" : "s"}
            </span>
            <button
              type="button"
              onClick={() => setShowCreateAgent((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Create Agent
            </button>
          </div>

          {showCreateAgent && (
            <form onSubmit={handleCreateAgent} className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/40 grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                required
                placeholder="Agent Name (e.g. Ananya Sales)"
                value={agentForm.name}
                onChange={(e) => setAgentForm({ ...agentForm, name: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
              />
              <input
                placeholder="Persona (e.g. Ananya)"
                value={agentForm.persona}
                onChange={(e) => setAgentForm({ ...agentForm, persona: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
              />
              <select
                value={agentForm.role}
                onChange={(e) => setAgentForm({ ...agentForm, role: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
              >
                <option value="sales">Sales Consultant</option>
                <option value="qualification">Lead Qualification</option>
                <option value="support">Customer Support</option>
                <option value="custom">Custom</option>
              </select>
              <select
                value={agentForm.direction}
                onChange={(e) => setAgentForm({ ...agentForm, direction: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
              >
                <option value="both">Inbound &amp; Outbound</option>
                <option value="inbound">Inbound Only</option>
                <option value="outbound">Outbound Only</option>
              </select>
              <input
                placeholder="Sarvam App ID (app_id)"
                value={agentForm.sarvamAppId}
                onChange={(e) => setAgentForm({ ...agentForm, sarvamAppId: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
              />
              <input
                placeholder="Phone Number (e.g. +918064271740)"
                value={agentForm.agentPhoneNumber}
                onChange={(e) => setAgentForm({ ...agentForm, agentPhoneNumber: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
              />
              <div className="md:col-span-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateAgent(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Save Agent
                </button>
              </div>
            </form>
          )}

          {connectingAgentId && (
            <form onSubmit={handleConnectNumber} className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 flex flex-wrap items-center gap-3">
              <div className="text-xs font-bold text-slate-800">Connect Phone Number:</div>
              <input
                required
                placeholder="Agent Phone (+918064271740)"
                value={numberForm.agentPhoneNumber}
                onChange={(e) => setNumberForm({ ...numberForm, agentPhoneNumber: e.target.value })}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
              />
              <input
                placeholder="Sarvam Connection ID"
                value={numberForm.connectionId}
                onChange={(e) => setNumberForm({ ...numberForm, connectionId: e.target.value })}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
              />
              <button type="submit" className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer">
                Connect
              </button>
              <button
                type="button"
                onClick={() => setConnectingAgentId(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {agents.map((a) => (
              <div key={a._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      {a.name}
                      {a.isDefault && (
                        <span className="px-1.5 py-0.5 text-[10px] rounded bg-indigo-100 text-indigo-700 font-semibold">
                          Default
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      Persona: {a.persona} · {a.role} · {a.direction}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      a.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {a.status}
                  </span>
                </div>

                <div className="text-xs text-slate-600 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {a.agentPhoneNumber ? (
                    <span className="font-mono font-semibold text-slate-800">{a.agentPhoneNumber}</span>
                  ) : (
                    <span className="text-amber-600">No number connected</span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setConnectingAgentId(a._id);
                      setNumberForm({
                        agentPhoneNumber: a.agentPhoneNumber || sarvamConfig.agentPhoneNumber || "",
                        connectionId: a.connectionId || sarvamConfig.connectionId || "",
                      });
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    <Link2 className="w-3 h-3" />
                    {a.agentPhoneNumber ? "Change Number" : "Connect Number"}
                  </button>
                  {a.agentPhoneNumber && (
                    <button
                      type="button"
                      onClick={async () => {
                        await telephonyService.disconnectAgentNumber(a._id);
                        toast.success("Number disconnected");
                        loadTabData("agents");
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
                    >
                      <Unlink className="w-3 h-3" />
                      Disconnect
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await telephonyService.deleteVoiceAgent(a._id);
                      toast.success("Agent deleted");
                      loadTabData("agents");
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-xs font-semibold text-rose-600 cursor-pointer ml-auto"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
            {agents.length === 0 && !loading && (
              <div className="md:col-span-2 text-xs text-slate-500 py-6 text-center">
                No AI Voice Agents created yet. Click <strong>Create Agent</strong> to set up Ananya or specialized agents.
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. CALL CAMPAIGNS */}
      {subTab === "campaigns" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-slate-600">
              {campaigns.length} outbound campaign{campaigns.length === 1 ? "" : "s"}
            </span>
            <button
              type="button"
              onClick={() => setShowCreateCampaign((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Call Campaign
            </button>
          </div>

          {showCreateCampaign && (
            <form onSubmit={handleCreateCampaign} className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/40 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  required
                  placeholder="Campaign Name (e.g. Dec Real Estate Follow-up)"
                  value={campaignForm.name}
                  onChange={(e) => setCampaignForm({ ...campaignForm, name: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                />
                <select
                  required
                  value={campaignForm.agentId}
                  onChange={(e) => setCampaignForm({ ...campaignForm, agentId: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                >
                  <option value="">Select Voice Agent...</option>
                  {agents.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name} ({a.agentPhoneNumber || "No number"})
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-600">IST Window:</span>
                  <input
                    type="time"
                    value={campaignForm.callingWindowStart}
                    onChange={(e) => setCampaignForm({ ...campaignForm, callingWindowStart: e.target.value })}
                    className="px-2 py-1.5 rounded border border-slate-200 bg-white text-xs"
                  />
                  <span>–</span>
                  <input
                    type="time"
                    value={campaignForm.callingWindowEnd}
                    onChange={(e) => setCampaignForm({ ...campaignForm, callingWindowEnd: e.target.value })}
                    className="px-2 py-1.5 rounded border border-slate-200 bg-white text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Target Lead Folders:</span>
                {FOLDER_OPTIONS.map((f) => {
                  const selected = campaignForm.folders.includes(f);
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() =>
                        setCampaignForm((p) => ({
                          ...p,
                          folders: selected ? p.folders.filter((x) => x !== f) : [...p.folders, f],
                        }))
                      }
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                        selected ? "bg-indigo-600 text-white" : "bg-white border border-slate-200 text-slate-600"
                      }`}
                    >
                      {f}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={campaignForm.startImmediately}
                    onChange={(e) => setCampaignForm({ ...campaignForm, startImmediately: e.target.checked })}
                  />
                  Start dialing immediately (DNC numbers auto-excluded)
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateCampaign(false)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer">
                    Launch Campaign
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="space-y-2.5">
            {campaigns.map((c) => {
              const total = c.metrics?.total || 0;
              const done = (c.metrics?.completed || 0) + (c.metrics?.failed || 0) + (c.metrics?.skippedDnc || 0);
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;
              return (
                <div key={c._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{c.name}</div>
                      <div className="text-xs text-slate-500">
                        Agent: {c.agentName || "AI Agent"} · Window: {c.schedule?.callingWindowStart}–{c.schedule?.callingWindowEnd} IST
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-100 text-indigo-700">
                        {c.status}
                      </span>
                      {["draft", "paused"].includes(c.status) && (
                        <button
                          type="button"
                          onClick={async () => {
                            await telephonyService.startVoiceCampaign(c._id);
                            toast.success("Campaign started");
                            loadTabData("campaigns");
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          <Play className="w-3 h-3" /> Start
                        </button>
                      )}
                      {c.status === "running" && (
                        <button
                          type="button"
                          onClick={async () => {
                            await telephonyService.pauseVoiceCampaign(c._id);
                            toast.success("Campaign paused");
                            loadTabData("campaigns");
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-500 text-white text-xs font-semibold cursor-pointer"
                        >
                          <Pause className="w-3 h-3" /> Pause
                        </button>
                      )}
                      {!["completed", "cancelled"].includes(c.status) && (
                        <button
                          type="button"
                          onClick={async () => {
                            await telephonyService.cancelVoiceCampaign(c._id);
                            toast.success("Campaign cancelled");
                            loadTabData("campaigns");
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-rose-200 bg-white text-rose-600 text-xs font-semibold cursor-pointer"
                        >
                          <XCircle className="w-3 h-3" /> Cancel
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full bg-indigo-600 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex flex-wrap gap-4 text-[11px] text-slate-600">
                    <span>Total: <strong>{total}</strong></span>
                    <span>Queued: <strong>{c.metrics?.queued || 0}</strong></span>
                    <span>Connected: <strong>{c.metrics?.connected || 0}</strong></span>
                    <span>Demos: <strong>{c.metrics?.demosBooked || 0}</strong></span>
                    <span>DNC Skipped: <strong>{c.metrics?.skippedDnc || 0}</strong></span>
                  </div>
                </div>
              );
            })}
            {campaigns.length === 0 && !loading && (
              <div className="text-xs text-slate-500 py-6 text-center">No outbound voice campaigns created yet.</div>
            )}
          </div>
        </div>
      )}

      {/* 3. AGENT ANALYTICS */}
      {subTab === "analytics" && analytics && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { label: "Total Calls", value: analytics.overview?.totalCalls ?? 0 },
              { label: "Connection Rate", value: `${analytics.overview?.connectionRate ?? 0}%` },
              { label: "Avg Talk Time", value: `${analytics.overview?.avgDurationSeconds ?? 0}s` },
              { label: "Demos Booked", value: analytics.overview?.demosBooked ?? 0 },
              { label: "Callbacks", value: analytics.overview?.callbacksRequired ?? 0 },
            ].map((kpi) => (
              <div key={kpi.label} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-[11px] font-semibold text-slate-500 uppercase">{kpi.label}</div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">{kpi.value}</div>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                <tr>
                  <th className="px-3 py-2">Agent</th>
                  <th className="px-3 py-2">Phone</th>
                  <th className="px-3 py-2">Calls</th>
                  <th className="px-3 py-2">Connected</th>
                  <th className="px-3 py-2">Avg Duration</th>
                  <th className="px-3 py-2">Demos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(analytics.agents || []).map((a, idx) => (
                  <tr key={a.agentId || idx}>
                    <td className="px-3 py-2 font-semibold text-slate-800">{a.agentName}</td>
                    <td className="px-3 py-2 font-mono text-slate-600">{a.agentPhoneNumber || "—"}</td>
                    <td className="px-3 py-2">{a.totalCalls}</td>
                    <td className="px-3 py-2">{a.connectedCalls} ({a.connectionRate}%)</td>
                    <td className="px-3 py-2">{a.avgDurationSeconds}s</td>
                    <td className="px-3 py-2 font-semibold text-emerald-700">{a.demosBooked}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. USAGE & QUOTA */}
      {subTab === "usage" && usage && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800">
                Monthly Voice Minute Cap ({usage.monthly?.month})
              </span>
              <span className="font-mono font-semibold text-slate-700">
                {usage.monthly?.minutesUsed || 0} / {usage.monthly?.monthlyMinuteLimit || "Unlimited"} mins
              </span>
            </div>
            {usage.monthly?.monthlyMinuteLimit > 0 && (
              <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    usage.monthly.quotaExceeded ? "bg-rose-600" : "bg-indigo-600"
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((usage.monthly.minutesUsed / usage.monthly.monthlyMinuteLimit) * 100)
                    )}%`,
                  }}
                />
              </div>
            )}
            <div className="text-[11px] text-slate-500">
              Total calls this month: <strong>{usage.monthly?.callsPlaced || 0}</strong>
              {usage.monthly?.remainingMinutes !== null && (
                <> · Remaining: <strong>{usage.monthly.remainingMinutes} mins</strong></>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl border border-slate-200">
              <div className="text-xs font-bold text-slate-800 mb-2">Daily Usage (Last 30 Days)</div>
              <div className="space-y-1 max-h-48 overflow-y-auto text-xs">
                {(usage.daily || []).map((d) => (
                  <div key={d.date} className="flex justify-between py-1 border-b border-slate-100">
                    <span className="font-mono text-slate-600">{d.date}</span>
                    <span className="text-slate-800 font-semibold">{d.calls} calls · {d.minutes} mins</span>
                  </div>
                ))}
                {(usage.daily || []).length === 0 && (
                  <div className="text-slate-400">No usage recorded in this period.</div>
                )}
              </div>
            </div>
            <div className="p-3 rounded-xl border border-slate-200">
              <div className="text-xs font-bold text-slate-800 mb-2">Minutes by Agent</div>
              <div className="space-y-1 max-h-48 overflow-y-auto text-xs">
                {(usage.byAgent || []).map((a, idx) => (
                  <div key={a.agentId || idx} className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-700 font-semibold">{a.agentName}</span>
                    <span className="text-slate-800">{a.calls} calls · {a.minutes} mins</span>
                  </div>
                ))}
                {(usage.byAgent || []).length === 0 && (
                  <div className="text-slate-400">No agent call data yet.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. KNOWLEDGE BASE & PROMPTS */}
      {subTab === "kb" && (
        <div className="space-y-5">
          {/* Local CRM Knowledge Base Editor */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-slate-900">CRM Knowledge Base (Live Tool Source)</div>
                <div className="text-xs text-slate-500">
                  Saved to <span className="font-mono">salesbuster_kb_2026-12-16.md</span> — immediately used by <span className="font-mono">/api/voice/knowledge-base/search</span>.
                </div>
              </div>
              <button
                type="button"
                disabled={savingKb}
                onClick={async () => {
                  try {
                    setSavingKb(true);
                    await telephonyService.saveLocalKb(localKbContent);
                    toast.success("CRM Knowledge Base saved");
                  } catch (err) {
                    toast.error(err?.response?.data?.message || "Failed to save KB");
                  } finally {
                    setSavingKb(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {savingKb ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Save CRM KB
              </button>
            </div>
            <textarea
              rows={10}
              value={localKbContent}
              onChange={(e) => setLocalKbContent(e.target.value)}
              placeholder="# SalesBuster Knowledge Base..."
              className="w-full p-3 rounded-lg border border-slate-200 bg-white font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          {/* Sarvam Remote Knowledge Bases (sarvam-kb) */}
          <div className="p-4 rounded-xl border border-indigo-200/70 bg-indigo-50/30 space-y-3">
            <div>
              <div className="text-sm font-bold text-slate-900">Sarvam Knowledge Bases (Sync to Samvaad)</div>
              <div className="text-xs text-slate-500">
                Create or select a Sarvam KB and push your CRM Knowledge Base directly via <span className="font-mono">apps.sarvam.ai/api/sarvam-kb</span>.
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  setCreatingKb(true);
                  await telephonyService.createSarvamKb(newKbForm);
                  toast.success("Sarvam Knowledge Base created");
                  setNewKbForm({ kbName: "", description: "SalesBuster CRM product knowledge base" });
                  loadTabData("kb");
                } catch (err) {
                  toast.error(err?.response?.data?.message || "Failed to create Sarvam KB");
                } finally {
                  setCreatingKb(false);
                }
              }}
              className="flex flex-wrap gap-2"
            >
              <input
                required
                placeholder="KB Name (e.g. salesbuster_kb)"
                value={newKbForm.kbName}
                onChange={(e) => setNewKbForm({ ...newKbForm, kbName: e.target.value })}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs flex-1 min-w-[160px]"
              />
              <input
                placeholder="Description (when agent should search this KB)"
                value={newKbForm.description}
                onChange={(e) => setNewKbForm({ ...newKbForm, description: e.target.value })}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs flex-[2] min-w-[220px]"
              />
              <button
                type="submit"
                disabled={creatingKb}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {creatingKb ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                Create KB
              </button>
            </form>

            <div className="space-y-2">
              {sarvamKbs.map((kb, idx) => {
                const kbId = kb.kb_id || kb.id || kb._id || "";
                const kbName = kb.kb_name || kb.name || kbId || `KB ${idx + 1}`;
                return (
                  <div key={kbId || idx} className="p-3 rounded-lg border border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800">{kbName}</div>
                      <div className="text-[11px] text-slate-500 font-mono truncate">
                        {kbId} {kb.description ? `· ${kb.description}` : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!kbId || syncingKbId === kbId}
                      onClick={async () => {
                        try {
                          setSyncingKbId(kbId);
                          await telephonyService.syncLocalKbToSarvam(kbId, localKbContent);
                          toast.success(`Uploaded CRM KB to "${kbName}"`);
                        } catch (err) {
                          toast.error(err?.response?.data?.message || "Failed to sync KB to Sarvam");
                        } finally {
                          setSyncingKbId("");
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-xs font-semibold text-indigo-700 cursor-pointer disabled:opacity-60"
                    >
                      {syncingKbId === kbId ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                      Sync CRM KB → Sarvam
                    </button>
                  </div>
                );
              })}
              {sarvamKbs.length === 0 && !loading && (
                <div className="text-xs text-slate-400 py-2">
                  No Sarvam Knowledge Bases listed yet. Create one above to sync your CRM KB automatically.
                </div>
              )}
            </div>
          </div>

          {/* Agent Instructions / Prompt Editor */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-slate-900">Agent Instructions (System &amp; Post-Call Prompts)</div>
                <div className="text-xs text-slate-500">
                  Edit and save instructions in SalesBuster CRM, then copy into Sarvam Samvaad (Sarvam&apos;s public API does not expose direct prompt-text overwrite).
                </div>
              </div>
              {agents.length > 0 && (
                <select
                  value={selectedPromptAgentId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedPromptAgentId(id);
                    const found = agents.find((a) => a._id === id);
                    if (found) {
                      setPromptDraft({
                        systemPrompt: found.systemPrompt || "",
                        postCallPrompt: found.postCallPrompt || "",
                      });
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                >
                  {agents.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">System Prompt</label>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(promptDraft.systemPrompt || "");
                    toast.success("System Prompt copied");
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 cursor-pointer"
                >
                  <Copy className="w-3 h-3" /> Copy
                </button>
              </div>
              <textarea
                rows={8}
                value={promptDraft.systemPrompt}
                onChange={(e) => setPromptDraft({ ...promptDraft, systemPrompt: e.target.value })}
                className="w-full p-3 rounded-lg border border-slate-200 bg-white font-mono text-xs text-slate-800"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">Post-Call Analysis Prompt</label>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(promptDraft.postCallPrompt || "");
                    toast.success("Post-Call Prompt copied");
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 cursor-pointer"
                >
                  <Copy className="w-3 h-3" /> Copy
                </button>
              </div>
              <textarea
                rows={4}
                value={promptDraft.postCallPrompt}
                onChange={(e) => setPromptDraft({ ...promptDraft, postCallPrompt: e.target.value })}
                className="w-full p-3 rounded-lg border border-slate-200 bg-white font-mono text-xs text-slate-800"
              />
            </div>

            {selectedPromptAgentId && (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={savingPrompt}
                  onClick={async () => {
                    try {
                      setSavingPrompt(true);
                      await telephonyService.updateVoiceAgent(selectedPromptAgentId, promptDraft);
                      toast.success("Agent prompts saved in CRM");
                      loadTabData("kb");
                    } catch (err) {
                      toast.error(err?.response?.data?.message || "Failed to save prompts");
                    } finally {
                      setSavingPrompt(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {savingPrompt ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  Save Prompts
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
