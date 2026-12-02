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
  Lock,
  Search,
  RefreshCw,
} from "lucide-react";
import { telephonyService } from "../services/telephonyService.js";

const TABS = [
  { id: "history", label: "Call History & Recordings", icon: PhoneCall },
  { id: "settings", label: "Exotel & Teams", icon: Settings },
  { id: "ivr", label: "IVR Builder (Add-On)", icon: GitBranch },
  { id: "ivrReports", label: "IVR Reports (Add-On)", icon: BarChart3 },
];

export default function CloudTelephony() {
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
    enabled: true,
    virtualNumber: "",
    exotelSubdomain: "api.exotel.com",
    exotelAccountSid: "",
    exotelApiKey: "",
    exotelApiToken: "",
    recordingEnabled: true,
    missedCallAutoFollowup: true,
  });
  const [teams, setTeams] = useState([]);
  const [newTeam, setNewTeam] = useState({ name: "", department: "" });
  const [availability, setAvailability] = useState("available");
  const [savingConfig, setSavingConfig] = useState(false);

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

  const loadCalls = async () => {
    setLoadingCalls(true);
    try {
      const res = await telephonyService.getCallHistory(filters);
      setCalls(res.data || []);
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
      const [cfgRes, repRes] = await Promise.all([
        telephonyService.getIvrConfig(),
        telephonyService.getIvrReports(),
      ]);
      if (cfgRes?.data) setIvrConfig(cfgRes.data);
      setIvrReports(repRes?.data || []);
      setIvrLocked(false);
    } catch (err) {
      if (err?.response?.status === 403 && err?.response?.data?.addonRequired === "ivrSystem") {
        setIvrLocked(true);
      }
    }
  };

  useEffect(() => {
    if (activeTab === "history") loadCalls();
    if (activeTab === "settings") loadSettings();
    if (activeTab === "ivr" || activeTab === "ivrReports") loadIvr();
  }, [activeTab]);

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await telephonyService.saveTelephonyConfig(config);
      toast.success("Exotel Cloud Telephony settings saved");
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
      toast.success("IVR configuration saved");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save IVR config");
    } finally {
      setSavingIvr(false);
    }
  };

  if (telephonyLocked) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center">
          <Lock className="w-10 h-10 text-amber-600 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-slate-900">Cloud Telephony Add-On Required</h2>
          <p className="text-sm text-slate-600 mt-2">
            Enable the <strong>Cloud Telephony</strong> module for your organization to make click-to-call calls with number masking, record calls, and track missed-call follow-ups via Exotel.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <PhoneCall className="w-6 h-6 text-indigo-600" />
            Cloud Telephony &amp; IVR
          </h1>
          <p className="text-sm text-slate-500">
            Exotel virtual business numbers, masked click-to-call, call recordings, and modular IVR routing.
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

      {/* Tabs */}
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
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {TABS.map((tab) => {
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
              onClick={loadCalls}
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
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {calls.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-slate-400">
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
                        {c.recordingUrl ? (
                          <audio controls preload="none" src={c.recordingUrl} className="h-8 w-44" />
                        ) : (
                          <span className="text-xs text-slate-400">None</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: EXOTEL CONFIG & TEAMS */}
      {activeTab === "settings" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleSaveConfig} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Exotel Virtual Number Configuration</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-600">Virtual Number (Exophone)</label>
                <input
                  type="text"
                  required
                  value={config.virtualNumber}
                  onChange={(e) => setConfig({ ...config, virtualNumber: e.target.value })}
                  placeholder="0804568XXXX"
                  className="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>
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
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-600">API Token</label>
                <input
                  type="password"
                  value={config.exotelApiToken}
                  onChange={(e) => setConfig({ ...config, exotelApiToken: e.target.value })}
                  className="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>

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
              {savingConfig ? "Saving..." : "Save Exotel Config"}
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

      {/* TAB 3: IVR BUILDER */}
      {activeTab === "ivr" &&
        (ivrLocked ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center">
            <Lock className="w-10 h-10 text-amber-600 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-900">IVR System Add-On Not Active</h2>
            <p className="text-sm text-slate-600 mt-1">
              IVR is an optional add-on on top of Cloud Telephony. Ask your Super Admin to enable the <strong>IVR System</strong> add-on for your organization.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">IVR Menu &amp; Routing Rules</h2>
              <label className="inline-flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={ivrConfig.enabled}
                  onChange={(e) => setIvrConfig({ ...ivrConfig, enabled: e.target.checked })}
                />
                Enable IVR
              </label>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Welcome Greeting Message</label>
              <textarea
                rows={2}
                value={ivrConfig.greetingText}
                onChange={(e) => setIvrConfig({ ...ivrConfig, greetingText: e.target.value })}
                className="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700">Menu Options (DTMF)</span>
              <button
                type="button"
                onClick={handleAddIvrOption}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Option
              </button>
            </div>

            <div className="space-y-3">
              {(ivrConfig.options || []).map((opt, idx) => (
                <div key={idx} className="grid grid-cols-1 md:grid-cols-5 gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                  <input
                    type="text"
                    value={opt.digit}
                    placeholder="Digit (1)"
                    onChange={(e) => {
                      const next = [...ivrConfig.options];
                      next[idx] = { ...opt, digit: e.target.value };
                      setIvrConfig({ ...ivrConfig, options: next });
                    }}
                    className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm bg-white"
                  />
                  <input
                    type="text"
                    value={opt.label}
                    placeholder="Label (Sales)"
                    onChange={(e) => {
                      const next = [...ivrConfig.options];
                      next[idx] = { ...opt, label: e.target.value };
                      setIvrConfig({ ...ivrConfig, options: next });
                    }}
                    className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm bg-white"
                  />
                  <input
                    type="text"
                    value={opt.department}
                    placeholder="Department"
                    onChange={(e) => {
                      const next = [...ivrConfig.options];
                      next[idx] = { ...opt, department: e.target.value };
                      setIvrConfig({ ...ivrConfig, options: next });
                    }}
                    className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm bg-white"
                  />
                  <select
                    value={opt.routingStrategy}
                    onChange={(e) => {
                      const next = [...ivrConfig.options];
                      next[idx] = { ...opt, routingStrategy: e.target.value };
                      setIvrConfig({ ...ivrConfig, options: next });
                    }}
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
              ))}
            </div>

            <button
              type="button"
              onClick={handleSaveIvr}
              disabled={savingIvr}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              <Save className="w-4 h-4" />
              {savingIvr ? "Saving..." : "Save IVR Menu"}
            </button>
          </div>
        ))}

      {/* TAB 4: IVR REPORTS */}
      {activeTab === "ivrReports" &&
        (ivrLocked ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center">
            <Lock className="w-10 h-10 text-amber-600 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-900">IVR Reports Locked</h2>
            <p className="text-sm text-slate-600 mt-1">Enable the IVR System add-on to view IVR call analytics.</p>
          </div>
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
    </div>
  );
}
