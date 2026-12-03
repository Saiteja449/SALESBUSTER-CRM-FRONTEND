import React, { useEffect, useState } from "react";
import {
  PhoneCall,
  PhoneIncoming,
  PhoneOutgoing,
  PhoneMissed,
  Settings,
  GitBranch,
  BarChart3,
  Plus,
  Trash2,
  Save,
  Search,
  RefreshCw,
  ArrowRight,
  Building2,
  PhoneForwarded,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { telephonyService } from "../services/telephonyService.js";
import AddonUpgradePrompt from "../components/AddonUpgradePrompt.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import axios from "axios";
import { API_BASE_URL } from "../utils/constants.js";

function RecordingPlayer({ callId, recordingUrl }) {
  const [blobUrl, setBlobUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!recordingUrl) return <span className="text-xs text-slate-400">None</span>;
  if (!/exotel\.com/i.test(recordingUrl)) {
    return <audio controls preload="none" src={recordingUrl} className="h-8 w-44" />;
  }
  if (blobUrl) {
    return <audio controls autoPlay src={blobUrl} className="h-8 w-44" />;
  }

  const loadAudio = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API_BASE_URL}/telephony/calls/${callId}/recording`, {
        responseType: "blob",
      });
      const audioBlob = new Blob([res.data], {
        type: res.headers?.["content-type"] || "audio/mpeg",
      });
      setBlobUrl(URL.createObjectURL(audioBlob));
    } catch (err) {
      setError(err?.response?.status ? `HTTP ${err.response.status}` : "Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={loadAudio}
        disabled={loading}
        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
      >
        {loading ? "Loading..." : "Play Recording"}
      </button>
      {error && <span className="text-[10px] text-rose-600">{error}</span>}
    </div>
  );
}

export default function CloudTelephony() {
  const { currentUser, allUsers = [] } = useAuth();
  const isSuperAdmin =
    currentUser?.role === "super_admin" || currentUser?.role === "Super Admin";

  const [activeTab, setActiveTab] = useState("history");
  const [telephonyLocked, setTelephonyLocked] = useState(false);
  const [ivrLocked, setIvrLocked] = useState(false);
  const [notice, setNotice] = useState(null);

  const toast = {
    success: (msg) => {
      setNotice({ type: "success", text: msg });
      setTimeout(() => setNotice(null), 4000);
    },
    error: (msg) => {
      setNotice({ type: "error", text: msg });
      setTimeout(() => setNotice(null), 5000);
    },
  };

  // History state
  const [calls, setCalls] = useState([]);
  const [loadingCalls, setLoadingCalls] = useState(false);
  const [filters, setFilters] = useState({ callType: "all", callStatus: "all", search: "" });

  // Config & Teams state
  const [config, setConfig] = useState({
    provider: "exotel",
    mode: "reseller",
    enabled: true,
    virtualNumber: "",
    existingBusinessNumber: "",
    exotelSubdomain: "api.exotel.com",
    exotelAccountSid: "",
    exotelApiKey: "",
    exotelApiToken: "",
    recordingEnabled: true,
    missedCallAutoFollowup: true,
    isSuperAdmin: false,
  });
  const [teams, setTeams] = useState([]);
  const [newTeam, setNewTeam] = useState({ name: "", department: "" });
  const [availability, setAvailability] = useState("available");
  const [savingConfig, setSavingConfig] = useState(false);

  // Reseller Admin state
  const [adminOrgs, setAdminOrgs] = useState([]);
  const [loadingAdminOrgs, setLoadingAdminOrgs] = useState(false);

  // IVR state
  const [ivrConfig, setIvrConfig] = useState({
    enabled: false,
    greetingText: "Welcome. Press 1 for Sales, Press 2 for Support, Press 3 for Accounts.",
    timeoutSeconds: 8,
    maxRetries: 2,
    options: [],
  });
  const [ivrReports, setIvrReports] = useState([]);
  const [savingIvr, setSavingIvr] = useState(false);
  const [analyzingId, setAnalyzingId] = useState(null);
  const [performanceRows, setPerformanceRows] = useState([]);

  const tabs = [
    { id: "history", label: "Call History & Recordings", icon: PhoneCall },
    { id: "settings", label: "Numbers & Teams", icon: Settings },
    { id: "ivr", label: "Call Flow & IVR (Add-On)", icon: GitBranch },
    { id: "ivrReports", label: "IVR Reports (Add-On)", icon: BarChart3 },
    ...(isSuperAdmin || config.isSuperAdmin
      ? [{ id: "reseller", label: "Reseller Provisioning", icon: Building2 }]
      : []),
  ];

  const loadCalls = async (sync = true) => {
    setLoadingCalls(true);
    try {
      const [res, perfRes] = await Promise.all([
        telephonyService.getCallHistory({
          ...filters,
          ...(sync ? { sync: "1" } : {}),
        }),
        telephonyService.getExecutivePerformance().catch(() => null),
      ]);
      setCalls(res.data || []);
      if (perfRes?.data) setPerformanceRows(perfRes.data);
      setTelephonyLocked(false);
    } catch (err) {
      if (err?.response?.status === 403 && err?.response?.data?.addonRequired === "cloudTelephony") {
        setTelephonyLocked(true);
      } else {
        toast.error(err?.response?.data?.message || "Failed to load call history");
      }
    } finally {
      setLoadingCalls(false);
    }
  };

  const loadSettings = async () => {
    try {
      const [cfgRes, teamsRes] = await Promise.all([
        telephonyService.getTelephonyConfig(),
        telephonyService.getTeams(),
      ]);
      if (cfgRes?.data) setConfig((prev) => ({ ...prev, ...cfgRes.data }));
      setTeams(teamsRes?.data || []);
    } catch (err) {
      if (err?.response?.status === 403) setTelephonyLocked(true);
    }
  };

  const loadIvr = async () => {
    try {
      const [cfgRes, repRes, teamsRes] = await Promise.all([
        telephonyService.getIvrConfig(),
        telephonyService.getIvrReports(),
        telephonyService.getTeams().catch(() => null),
      ]);
      if (cfgRes?.data) setIvrConfig(cfgRes.data);
      setIvrReports(repRes?.data || []);
      if (teamsRes?.data) setTeams(teamsRes.data);
      setIvrLocked(false);
    } catch (err) {
      if (err?.response?.status === 403 && err?.response?.data?.addonRequired === "ivrSystem") {
        setIvrLocked(true);
      }
    }
  };

  const loadAdminOrgs = async () => {
    setLoadingAdminOrgs(true);
    try {
      const res = await telephonyService.adminListOrgs();
      setAdminOrgs(res.data || []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load organizations");
    } finally {
      setLoadingAdminOrgs(false);
    }
  };

  useEffect(() => {
    if (activeTab === "history") loadCalls();
    if (activeTab === "settings") loadSettings();
    if (activeTab === "ivr" || activeTab === "ivrReports") loadIvr();
    if (activeTab === "reseller") loadAdminOrgs();
  }, [activeTab]);

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await telephonyService.saveTelephonyConfig({ ...config, enabled: true });
      toast.success("Cloud Telephony settings saved");
      loadSettings();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save settings");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleCreateTeam = async () => {
    if (!newTeam.name.trim()) return;
    try {
      await telephonyService.createTeam(newTeam);
      setNewTeam({ name: "", department: "" });
      toast.success("Team added");
      loadSettings();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to create team");
    }
  };

  const handleAvailabilityChange = async (val) => {
    setAvailability(val);
    try {
      await telephonyService.updateMyAvailability({ callAvailability: val });
      toast.success(`Call availability set to ${val}`);
    } catch {
      toast.error("Failed to update availability");
    }
  };

  const handleAddIvrOption = () => {
    setIvrConfig((prev) => ({
      ...prev,
      options: [
        ...(prev.options || []),
        {
          digit: String((prev.options?.length || 0) + 1),
          label: "Sales",
          department: "Sales",
          targetType: "department",
          targetId: "",
          routingStrategy: "lead_owner",
          backupTargetType: "none",
          backupTargetId: "",
        },
      ],
    }));
  };

  const handleSaveIvr = async () => {
    setSavingIvr(true);
    try {
      await telephonyService.saveIvrConfig(ivrConfig);
      toast.success("Call Flow & IVR configuration saved");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save IVR config");
    } finally {
      setSavingIvr(false);
    }
  };

  const handleAdminSaveOrg = async (org) => {
    try {
      await telephonyService.adminAssignVirtualNumber(org.organizationId, {
        virtualNumber: org.virtualNumber,
        cloudTelephony: org.cloudTelephony,
        ivrSystem: org.ivrSystem,
      });
      toast.success(`Updated ${org.name}`);
      loadAdminOrgs();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update organization");
    }
  };

  const handleAnalyzeCall = async (callId) => {
    setAnalyzingId(callId);
    try {
      const res = await telephonyService.analyzeCall(callId);
      setCalls((prev) =>
        prev.map((c) => (c._id === callId ? { ...c, aiAnalysis: res.data } : c))
      );
      toast.success("AI call analysis completed");
      telephonyService.getExecutivePerformance().then((p) => {
        if (p?.data) setPerformanceRows(p.data);
      }).catch(() => {});
    } catch (err) {
      toast.error(err?.response?.data?.message || "AI call analysis failed");
    } finally {
      setAnalyzingId(null);
    }
  };

  if (telephonyLocked) {
    return <AddonUpgradePrompt addon="cloudTelephony" />;
  }

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <PhoneCall className="w-6 h-6 text-indigo-600" />
            Cloud Telephony &amp; Call Flow
          </h1>
          <p className="text-sm text-slate-500">
            Virtual business numbers, existing number forwarding, masked click-to-call, recordings &amp; IVR routing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500">My Status:</span>
          <select
            value={availability}
            onChange={(e) => handleAvailabilityChange(e.target.value)}
            className="text-xs font-semibold rounded-lg border border-slate-200 px-3 py-1.5 bg-white"
          >
            <option value="available">Available</option>
            <option value="busy">Busy</option>
            <option value="offline">Offline</option>
          </select>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-2.5 rounded-xl text-sm font-medium ${
            notice.type === "error"
              ? "bg-rose-50 text-rose-700 border border-rose-200"
              : "bg-emerald-50 text-emerald-700 border border-emerald-200"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                active ? "bg-indigo-600 text-white" : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: CALL HISTORY */}
      {activeTab === "history" && (
        <div className="space-y-4">
          {performanceRows.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-3">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                Executive Call Performance (AI)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {performanceRows.map((p, idx) => (
                  <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-slate-900">{p.salespersonName}</span>
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700">
                        {p.avgScore}/100
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {p.analyzedCalls} analyzed • +{p.positiveCount} / ~{p.neutralCount} / -{p.negativeCount}
                    </div>
                    {p.topObjections?.length > 0 && (
                      <div className="text-[11px] text-amber-800 truncate">
                        Top objections: {p.topObjections.join(", ")}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search customer, phone, or executive..."
                value={filters.search}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <select
              value={filters.callType}
              onChange={(e) => setFilters((f) => ({ ...f, callType: e.target.value }))}
              className="text-sm border border-slate-200 rounded-xl px-3 py-2"
            >
              <option value="all">All Directions</option>
              <option value="incoming">Incoming</option>
              <option value="outgoing">Outgoing</option>
              <option value="missed">Missed</option>
            </select>
            <select
              value={filters.callStatus}
              onChange={(e) => setFilters((f) => ({ ...f, callStatus: e.target.value }))}
              className="text-sm border border-slate-200 rounded-xl px-3 py-2"
            >
              <option value="all">All Statuses</option>
              <option value="connected">Answered</option>
              <option value="missed">Missed</option>
              <option value="not-connected">Failed</option>
            </select>
            <button
              onClick={() => loadCalls(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold"
            >
              <RefreshCw className={`w-4 h-4 ${loadingCalls ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 bg-slate-50">
                <tr>
                  <th className="px-3 py-2.5">Direction</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Executive</th>
                  <th className="px-3 py-2.5">IVR Option</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Duration</th>
                  <th className="px-3 py-2.5">Date/Time</th>
                  <th className="px-3 py-2.5">Recording</th>
                  <th className="px-3 py-2.5">AI Insights</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {calls.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-8 text-slate-400">
                      {loadingCalls ? "Loading call records..." : "No call records found."}
                    </td>
                  </tr>
                ) : (
                  calls.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5">
                        {c.callType === "incoming" ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <PhoneIncoming className="w-3.5 h-3.5" /> Incoming
                          </span>
                        ) : c.callType === "outgoing" ? (
                          <span className="inline-flex items-center gap-1 text-indigo-700 font-medium">
                            <PhoneOutgoing className="w-3.5 h-3.5" /> Outgoing
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-700 font-medium">
                            <PhoneMissed className="w-3.5 h-3.5" /> Missed
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-slate-900">{c.customerName || "Unknown"}</div>
                        <div className="text-xs text-slate-500">{c.customerPhone}</div>
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">{c.salespersonName || "Unassigned"}</td>
                      <td className="px-3 py-2.5">
                        {c.ivrSelection?.digit ? (
                          <span className="px-2 py-0.5 rounded-full text-xs bg-indigo-50 text-indigo-700 font-medium">
                            Press {c.ivrSelection.digit} • {c.ivrSelection.label}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 capitalize">{c.callStatus}</td>
                      <td className="px-3 py-2.5">{c.duration || 0}s</td>
                      <td className="px-3 py-2.5 text-xs text-slate-500">
                        {c.calledAt ? new Date(c.calledAt).toLocaleString() : "—"}
                      </td>
                      <td className="px-3 py-2.5">
                        <RecordingPlayer callId={c._id} recordingUrl={c.recordingUrl} />
                      </td>
                      <td className="px-3 py-2.5 max-w-xs">
                        {c.aiAnalysis?.analyzedAt ? (
                          <div className="space-y-1 text-xs">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`px-2 py-0.5 rounded-full font-semibold capitalize ${
                                  c.aiAnalysis.sentiment === "positive"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : c.aiAnalysis.sentiment === "negative"
                                    ? "bg-rose-50 text-rose-700"
                                    : "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {c.aiAnalysis.sentiment}
                              </span>
                              {c.aiAnalysis.performanceScore != null && (
                                <span className="font-bold text-indigo-700">
                                  {c.aiAnalysis.performanceScore}/100
                                </span>
                              )}
                            </div>
                            <p className="text-slate-600 line-clamp-2">{c.aiAnalysis.summary}</p>
                            {c.aiAnalysis.objections?.length > 0 && (
                              <div className="text-[11px] text-amber-700">
                                Objections: {c.aiAnalysis.objections.join("; ")}
                              </div>
                            )}
                          </div>
                        ) : c.recordingUrl ? (
                          <button
                            type="button"
                            disabled={analyzingId === c._id}
                            onClick={() => handleAnalyzeCall(c._id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            {analyzingId === c._id ? "Analyzing..." : "Analyze AI"}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}

      {/* TAB 2: NUMBERS, EXISTING NUMBER FORWARDING & TEAMS */}
      {activeTab === "settings" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleSaveConfig} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Business Number &amp; Forwarding</h2>
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
                <ShieldCheck className="w-3.5 h-3.5" />
                {config.mode === "byo" ? "BYO Exotel" : "Managed by SalesBuster"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-600">Assigned Virtual Number</label>
                <input
                  type="text"
                  value={config.virtualNumber}
                  readOnly={config.mode === "reseller" && !config.isSuperAdmin && !isSuperAdmin && Boolean(config.virtualNumber)}
                  onChange={(e) => setConfig({ ...config, virtualNumber: e.target.value })}
                  placeholder="Assigned by Super Admin (e.g. 04045900032)"
                  className="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50 font-semibold text-slate-900"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Your Existing Business Number</label>
                <input
                  type="text"
                  value={config.existingBusinessNumber || ""}
                  onChange={(e) => setConfig({ ...config, existingBusinessNumber: e.target.value })}
                  placeholder="+91 98XXXXXXXX (optional)"
                  className="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-600">
                  Default / Fallback Executive (Receives Unassigned Inbound Calls)
                </label>
                <select
                  value={config.fallbackExecutiveId || ""}
                  onChange={(e) => setConfig({ ...config, fallbackExecutiveId: e.target.value || null })}
                  className="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  <option value="">Auto-pick first active executive</option>
                  {allUsers.map((u) => (
                    <option key={u._id || u.id} value={u._id || u.id}>
                      {u.name || u.email} {u.phone ? `(${u.phone})` : "(No phone)"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {config.virtualNumber && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-1.5">
                <div className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                  <PhoneForwarded className="w-4 h-4 text-emerald-600" />
                  Connect Your Existing Number via Call Forwarding
                </div>
                <p className="text-xs text-emerald-800">
                  Keep publishing your existing number. Dial from your business phone to forward incoming calls into SalesBuster:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs font-mono text-emerald-950 pt-1">
                  <div className="bg-white/80 px-2.5 py-1.5 rounded-lg border border-emerald-200">
                    All Calls: <strong>*21*{config.virtualNumber}#</strong>
                  </div>
                  <div className="bg-white/80 px-2.5 py-1.5 rounded-lg border border-emerald-200">
                    If Busy/No Answer: <strong>*67*{config.virtualNumber}#</strong>
                  </div>
                </div>
              </div>
            )}

            <div className="pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.mode === "byo"}
                  onChange={(e) => setConfig({ ...config, mode: e.target.checked ? "byo" : "reseller" })}
                />
                Use my own Exotel Account (BYO Credentials)
              </label>
            </div>

            {(config.mode === "byo" || isSuperAdmin || config.isSuperAdmin) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Exotel Subdomain</label>
                  <input
                    type="text"
                    value={config.exotelSubdomain}
                    onChange={(e) => setConfig({ ...config, exotelSubdomain: e.target.value })}
                    placeholder="api.exotel.com"
                    className="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Account SID</label>
                  <input
                    type="text"
                    value={config.exotelAccountSid}
                    onChange={(e) => setConfig({ ...config, exotelAccountSid: e.target.value })}
                    className="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">API Key</label>
                  <input
                    type="text"
                    value={config.exotelApiKey}
                    onChange={(e) => setConfig({ ...config, exotelApiKey: e.target.value })}
                    className="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">API Token</label>
                  <input
                    type="password"
                    value={config.exotelApiToken}
                    onChange={(e) => setConfig({ ...config, exotelApiToken: e.target.value })}
                    className="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-4 pt-2 text-sm">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={config.recordingEnabled}
                  onChange={(e) => setConfig({ ...config, recordingEnabled: e.target.checked })}
                />
                Enable Call Recording
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={config.missedCallAutoFollowup}
                  onChange={(e) => setConfig({ ...config, missedCallAutoFollowup: e.target.checked })}
                />
                Auto-create Follow-up on Missed Call
              </label>
            </div>

            <button
              type="submit"
              disabled={savingConfig}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              <Save className="w-4 h-4" />
              {savingConfig ? "Saving..." : "Save Telephony Settings"}
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Departments &amp; Routing Teams</h2>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Team name (e.g. Sales Team)"
                value={newTeam.name}
                onChange={(e) => setNewTeam((t) => ({ ...t, name: e.target.value }))}
                className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Department"
                value={newTeam.department}
                onChange={(e) => setNewTeam((t) => ({ ...t, department: e.target.value }))}
                className="w-36 border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={handleCreateTeam}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold"
              >
                <Plus className="w-4 h-4" /> Add
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {teams.length === 0 ? (
                <p className="text-sm text-slate-400 py-4">No teams created yet.</p>
              ) : (
                teams.map((t) => (
                  <div key={t._id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-sm text-slate-800">{t.name}</div>
                      <div className="text-xs text-slate-500">
                        {t.department || "General"} • {t.memberIds?.length || 0} members
                      </div>
                    </div>
                    <button
                      onClick={() => telephonyService.deleteTeam(t._id).then(loadSettings)}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: VISUAL CALL FLOW & IVR BUILDER */}
      {activeTab === "ivr" &&
        (ivrLocked ? (
          <AddonUpgradePrompt addon="ivrSystem" />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Visual Call Flow &amp; IVR Builder</h2>
                <p className="text-xs text-slate-500">
                  Configure your inbound greeting, DTMF menu branches, routing rules, and backup fallback directly in SalesBuster.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={ivrConfig.enabled}
                  onChange={(e) => setIvrConfig({ ...ivrConfig, enabled: e.target.checked })}
                />
                Enable IVR Call Flow
              </label>
            </div>

            {/* Visual Flow Pipeline Header */}
            <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800">1. Call Start</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-800">2. Welcome Greeting</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="px-2.5 py-1 rounded-lg bg-violet-100 text-violet-800">3. DTMF Branches ({ivrConfig.options?.length || 0})</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800">4. Connect / Backup Fallback</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-800">5. Auto Log &amp; Follow-up</span>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Step 2: Welcome Greeting Prompt</label>
              <textarea
                rows={2}
                value={ivrConfig.greetingText}
                onChange={(e) => setIvrConfig({ ...ivrConfig, greetingText: e.target.value })}
                className="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700">Step 3 &amp; 4: DTMF Menu Branches &amp; Routing</span>
              <button
                type="button"
                onClick={handleAddIvrOption}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Branch
              </button>
            </div>

            <div className="space-y-3">
              {(ivrConfig.options || []).map((opt, idx) => {
                const updateOpt = (patch) => {
                  const next = [...ivrConfig.options];
                  next[idx] = { ...opt, ...patch };
                  setIvrConfig({ ...ivrConfig, options: next });
                };
                return (
                  <div key={idx} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
                    <div className="grid grid-cols-1 md:grid-cols-6 gap-2">
                      <input
                        type="text"
                        value={opt.digit}
                        placeholder="Key (1)"
                        onChange={(e) => updateOpt({ digit: e.target.value })}
                        className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm bg-white"
                      />
                      <input
                        type="text"
                        value={opt.label}
                        placeholder="Label (Sales)"
                        onChange={(e) => updateOpt({ label: e.target.value })}
                        className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm bg-white"
                      />
                      <select
                        value={opt.targetType || "department"}
                        onChange={(e) => updateOpt({ targetType: e.target.value, targetId: "" })}
                        className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm bg-white"
                      >
                        <option value="department">Assign: Department</option>
                        <option value="team">Assign: Team</option>
                        <option value="executive">Assign: Executive</option>
                      </select>

                      {(opt.targetType || "department") === "team" ? (
                        <select
                          value={opt.targetId || ""}
                          onChange={(e) => updateOpt({ targetId: e.target.value })}
                          className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm bg-white"
                        >
                          <option value="">Select Team...</option>
                          {teams.map((t) => (
                            <option key={t._id} value={t._id}>{t.name}</option>
                          ))}
                        </select>
                      ) : (opt.targetType || "department") === "executive" ? (
                        <select
                          value={opt.targetId || ""}
                          onChange={(e) => updateOpt({ targetId: e.target.value })}
                          className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm bg-white"
                        >
                          <option value="">Select Executive...</option>
                          {allUsers.map((u) => (
                            <option key={u._id || u.id} value={u._id || u.id}>{u.name || u.email}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={opt.department || ""}
                          placeholder="Department (e.g. Sales)"
                          onChange={(e) => updateOpt({ department: e.target.value, targetId: e.target.value })}
                          className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm bg-white"
                        />
                      )}

                      <select
                        value={opt.routingStrategy}
                        onChange={(e) => updateOpt({ routingStrategy: e.target.value })}
                        className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm bg-white"
                      >
                        <option value="lead_owner">Lead Owner</option>
                        <option value="round_robin">Round-Robin</option>
                        <option value="available">Available Executive</option>
                        <option value="team">Specific Team</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          const next = ivrConfig.options.filter((_, i) => i !== idx);
                          setIvrConfig({ ...ivrConfig, options: next });
                        }}
                        className="inline-flex items-center justify-center text-rose-600 hover:bg-rose-50 rounded-lg px-2 py-1.5 text-xs font-semibold"
                      >
                        <Trash2 className="w-4 h-4 mr-1" /> Remove
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-1 border-t border-slate-200/70">
                      <div className="text-xs font-medium text-slate-500 flex items-center">
                        If no answer, route to backup:
                      </div>
                      <select
                        value={opt.backupTargetType || "none"}
                        onChange={(e) => updateOpt({ backupTargetType: e.target.value, backupTargetId: "" })}
                        className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                      >
                        <option value="none">No Backup</option>
                        <option value="department">Backup: Department</option>
                        <option value="team">Backup: Team</option>
                        <option value="executive">Backup: Executive</option>
                      </select>
                      {opt.backupTargetType === "team" ? (
                        <select
                          value={opt.backupTargetId || ""}
                          onChange={(e) => updateOpt({ backupTargetId: e.target.value })}
                          className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                        >
                          <option value="">Select Backup Team...</option>
                          {teams.map((t) => (
                            <option key={t._id} value={t._id}>{t.name}</option>
                          ))}
                        </select>
                      ) : opt.backupTargetType === "executive" ? (
                        <select
                          value={opt.backupTargetId || ""}
                          onChange={(e) => updateOpt({ backupTargetId: e.target.value })}
                          className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                        >
                          <option value="">Select Backup Executive...</option>
                          {allUsers.map((u) => (
                            <option key={u._id || u.id} value={u._id || u.id}>{u.name || u.email}</option>
                          ))}
                        </select>
                      ) : opt.backupTargetType === "department" ? (
                        <input
                          type="text"
                          value={opt.backupTargetId || ""}
                          placeholder="Backup Department name"
                          onChange={(e) => updateOpt({ backupTargetId: e.target.value })}
                          className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                        />
                      ) : (
                        <div />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleSaveIvr}
              disabled={savingIvr}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              <Save className="w-4 h-4" />
              {savingIvr ? "Saving..." : "Save Call Flow"}
            </button>
          </div>
        ))}

      {/* TAB 4: IVR REPORTS */}
      {activeTab === "ivrReports" &&
        (ivrLocked ? (
          <AddonUpgradePrompt addon="ivrSystem" />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h2 className="text-lg font-bold text-slate-900 mb-4">IVR Call Breakdown</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-slate-500 bg-slate-50">
                  <tr>
                    <th className="px-3 py-2">Digit</th>
                    <th className="px-3 py-2">Option</th>
                    <th className="px-3 py-2">Department</th>
                    <th className="px-3 py-2">Total Calls</th>
                    <th className="px-3 py-2">Answered</th>
                    <th className="px-3 py-2">Missed</th>
                    <th className="px-3 py-2">Backup Routed</th>
                    <th className="px-3 py-2">Avg Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ivrReports.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-slate-400">
                        No IVR call data recorded yet.
                      </td>
                    </tr>
                  ) : (
                    ivrReports.map((r, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 font-bold">Press {r.digit}</td>
                        <td className="px-3 py-2">{r.label}</td>
                        <td className="px-3 py-2">{r.department || "—"}</td>
                        <td className="px-3 py-2">{r.totalCalls}</td>
                        <td className="px-3 py-2 text-emerald-700 font-medium">{r.answeredCalls}</td>
                        <td className="px-3 py-2 text-rose-700 font-medium">{r.missedCalls}</td>
                        <td className="px-3 py-2">{r.backupRoutedCalls}</td>
                        <td className="px-3 py-2">{r.avgDurationSeconds}s</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ))}

      {/* TAB 5: SUPER ADMIN RESELLER PROVISIONING */}
      {activeTab === "reseller" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">SaaS Client Virtual Number Provisioning</h2>
              <p className="text-xs text-slate-500">
                Assign Exotel ExoPhones from your master reseller account and toggle Cloud Telephony / IVR add-ons per client.
              </p>
            </div>
            <button
              onClick={loadAdminOrgs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAdminOrgs ? "animate-spin" : ""}`} /> Refresh
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 bg-slate-50">
                <tr>
                  <th className="px-3 py-2">Organization</th>
                  <th className="px-3 py-2">Assigned Virtual Number</th>
                  <th className="px-3 py-2">Cloud Telephony</th>
                  <th className="px-3 py-2">IVR Add-On</th>
                  <th className="px-3 py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {adminOrgs.map((org, idx) => (
                  <tr key={org.organizationId}>
                    <td className="px-3 py-2 font-semibold text-slate-900">{org.name}</td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={org.virtualNumber}
                        placeholder="e.g. 04045900032"
                        onChange={(e) => {
                          const next = [...adminOrgs];
                          next[idx] = { ...org, virtualNumber: e.target.value };
                          setAdminOrgs(next);
                        }}
                        className="border border-slate-200 rounded-lg px-2.5 py-1 text-sm w-44"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        checked={org.cloudTelephony}
                        onChange={(e) => {
                          const next = [...adminOrgs];
                          next[idx] = { ...org, cloudTelephony: e.target.checked };
                          setAdminOrgs(next);
                        }}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        checked={org.ivrSystem}
                        onChange={(e) => {
                          const next = [...adminOrgs];
                          next[idx] = { ...org, ivrSystem: e.target.checked };
                          setAdminOrgs(next);
                        }}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => handleAdminSaveOrg(org)}
                        className="px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
                      >
                        Save
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
