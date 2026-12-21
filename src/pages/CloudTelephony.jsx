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
  CheckCircle2,
  Clock,
  Coins,
  Bot,
  Copy,
  Loader2,
  FileText,
  X,
} from "lucide-react";
import SarvamVoicePlatformPanel from "../components/voice/SarvamVoicePlatformPanel";

const formatVoiceDuration = (rawSec) => {
  const sec = Math.max(0, Math.round(Number(rawSec || 0)));
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
};

const KpiSparkline = ({ color = "#6366f1", path = "M2 22 C 12 18, 18 24, 28 14 C 38 6, 46 18, 56 10 C 64 4, 72 12, 78 6" }) => (
  <svg viewBox="0 0 80 28" className="w-20 h-7 shrink-0 overflow-visible" aria-hidden="true">
    <defs>
      <linearGradient id={`grad-${color.replace("#", "")}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={color} stopOpacity="0.22" />
        <stop offset="100%" stopColor={color} stopOpacity="0.0" />
      </linearGradient>
    </defs>
    <path d={`${path} L 78 28 L 2 28 Z`} fill={`url(#grad-${color.replace("#", "")})`} />
    <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CallAnalyticsCard = ({ usageSummary, calls = [] }) => {
  const total = Number(usageSummary?.totalCalls || 0);
  const connected = Number(usageSummary?.connectedCalls || 0);
  const missed = Number(usageSummary?.missedCalls || 0);
  const other = Math.max(0, total - connected - missed);
  const connectedPct = total > 0 ? Math.round((connected / total) * 100) : 0;

  const r = 42;
  const circ = 2 * Math.PI * r;
  const connLen = total > 0 ? (connected / total) * circ : 0;
  const missLen = total > 0 ? (missed / total) * circ : 0;
  const otherLen = total > 0 ? (other / total) * circ : 0;

  // Group recent calls by date for the trend line chart (last 6 days with activity)
  const byDate = {};
  (calls || []).forEach((c) => {
    const raw = c.calledAt || c.createdAt;
    if (!raw) return;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return;
    const key = d.toISOString().slice(0, 10);
    if (!byDate[key]) {
      byDate[key] = {
        key,
        label: d.toLocaleDateString("en-US", { month: "short", day: "2-digit" }),
        connected: 0,
        missed: 0,
      };
    }
    const st = String(c.callStatus || "").toLowerCase();
    if (st === "connected" || st === "answered" || st === "completed") {
      byDate[key].connected += 1;
    } else if (st === "missed" || st === "no_answer" || st === "no-answer") {
      byDate[key].missed += 1;
    }
  });

  const series = Object.values(byDate)
    .sort((a, b) => a.key.localeCompare(b.key))
    .slice(-6);

  const maxVal = Math.max(4, ...series.flatMap((s) => [s.connected, s.missed]));
  const w = 360;
  const h = 116;
  const padX = 24;
  const padY = 14;
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;

  const toPoints = (key) =>
    series.map((s, idx) => {
      const x = series.length === 1 ? padX + innerW / 2 : padX + (idx / (series.length - 1)) * innerW;
      const y = padY + innerH - (s[key] / maxVal) * innerH;
      return { x, y, val: s[key], label: s.label };
    });

  const connPts = toPoints("connected");
  const missPts = toPoints("missed");
  const poly = (pts) => pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <BarChart3 className="w-4 h-4 text-indigo-600" />
          Executive Call Performance (All)
        </div>
        <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            Connected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            Missed
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* Donut + Legend */}
        <div className="md:col-span-5 flex items-center gap-4">
          <div className="relative w-28 h-28 shrink-0">
            <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
              <circle cx="55" cy="55" r={r} fill="none" stroke="#f1f5f9" strokeWidth="12" />
              {total > 0 && (
                <>
                  <circle
                    cx="55"
                    cy="55"
                    r={r}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="12"
                    strokeDasharray={`${connLen} ${circ}`}
                    strokeDashoffset={0}
                    strokeLinecap="round"
                  />
                  <circle
                    cx="55"
                    cy="55"
                    r={r}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="12"
                    strokeDasharray={`${missLen} ${circ}`}
                    strokeDashoffset={-connLen}
                  />
                  {otherLen > 0 && (
                    <circle
                      cx="55"
                      cy="55"
                      r={r}
                      fill="none"
                      stroke="#94a3b8"
                      strokeWidth="12"
                      strokeDasharray={`${otherLen} ${circ}`}
                      strokeDashoffset={-(connLen + missLen)}
                    />
                  )}
                </>
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xl font-bold text-slate-900 leading-none">{connectedPct}%</span>
              <span className="text-[10px] font-medium text-slate-500 mt-1">Connected</span>
            </div>
          </div>

          <div className="space-y-2 text-xs flex-1 min-w-[110px]">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Connected
              </span>
              <span className="font-bold text-slate-900">{connected}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                Missed
              </span>
              <span className="font-bold text-slate-900">{missed}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-2 h-2 rounded-full bg-slate-400" />
                Other
              </span>
              <span className="font-bold text-slate-900">{other}</span>
            </div>
          </div>
        </div>

        {/* Trend Line Chart */}
        <div className="md:col-span-7">
          {series.length === 0 ? (
            <div className="h-28 rounded-xl border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">
              No recent call activity to plot yet.
            </div>
          ) : (
            <div>
              <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-32 overflow-visible">
                {[0, 0.5, 1].map((frac, idx) => {
                  const y = padY + innerH * frac;
                  const val = Math.round(maxVal * (1 - frac));
                  return (
                    <g key={idx}>
                      <line x1={padX} y1={y} x2={w - padX} y2={y} stroke="#f1f5f9" strokeWidth="1" />
                      <text x={padX - 6} y={y + 3} textAnchor="end" fontSize="9" fill="#94a3b8">
                        {val}
                      </text>
                    </g>
                  );
                })}
                {connPts.length > 1 && (
                  <polyline fill="none" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" points={poly(connPts)} />
                )}
                {missPts.length > 1 && (
                  <polyline fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" points={poly(missPts)} />
                )}
                {connPts.map((p, i) => (
                  <circle key={`c-${i}`} cx={p.x} cy={p.y} r="3.2" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
                ))}
                {missPts.map((p, i) => (
                  <circle key={`m-${i}`} cx={p.x} cy={p.y} r="3.2" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
                ))}
                {connPts.map((p, i) => (
                  <text key={`lbl-${i}`} x={p.x} y={h - 1} textAnchor="middle" fontSize="9" fill="#64748b">
                    {p.label}
                  </text>
                ))}
              </svg>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
import { telephonyService } from "../services/telephonyService.js";
import AddonUpgradePrompt from "../components/AddonUpgradePrompt.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import axios from "axios";
import { API_BASE_URL } from "../utils/constants.js";

function RecordingPlayer({ recordingUrl }) {
  if (!recordingUrl) return <span className="text-xs text-slate-400">None</span>;
  return <audio controls preload="none" src={recordingUrl} className="h-8 w-44" />;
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
  const [filters, setFilters] = useState({
    callType: "all",
    callStatus: "all",
    search: "",
    startDate: "",
    endDate: "",
  });
  const [ivrDateFilters, setIvrDateFilters] = useState({ startDate: "", endDate: "" });

  // Config & Teams state
  const [config, setConfig] = useState({
    provider: "callerdesk",
    mode: "reseller",
    enabled: true,
    virtualNumber: "",
    existingBusinessNumber: "",
    callerdeskBaseUrl: "https://app.callerdesk.io/api",
    callerdeskAuthcode: "",
    callerdeskApiKey: "",
    recordingEnabled: true,
    missedCallAutoFollowup: true,
    isSuperAdmin: false,
  });
  const [teams, setTeams] = useState([]);
  const [members, setMembers] = useState([]);
  const [newMember, setNewMember] = useState({ name: "", phone: "", email: "", department: "" });
  const [addingMember, setAddingMember] = useState(false);
  const [newTeam, setNewTeam] = useState({ name: "", department: "", memberIds: [] });
  const [editingTeamId, setEditingTeamId] = useState(null);
  const [editingMemberIds, setEditingMemberIds] = useState([]);
  const [availability, setAvailability] = useState("available");
  const [savingConfig, setSavingConfig] = useState(false);

  // Reseller Admin state
  const [adminOrgs, setAdminOrgs] = useState([]);
  const [loadingAdminOrgs, setLoadingAdminOrgs] = useState(false);
  const [providerOverview, setProviderOverview] = useState(null);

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
  const [syncingCallerDesk, setSyncingCallerDesk] = useState(false);
  const [callerDeskDirectory, setCallerDeskDirectory] = useState({ members: [], callGroups: [] });
  const [analyzingId, setAnalyzingId] = useState(null);
  const [performanceRows, setPerformanceRows] = useState([]);
  const [usageSummary, setUsageSummary] = useState(null);
  const [liveCalls, setLiveCalls] = useState([]);
  const [showLiveCalls, setShowLiveCalls] = useState(false);
  const [breakStatusRows, setBreakStatusRows] = useState([]);
  const [blockPhoneInput, setBlockPhoneInput] = useState("");
  const [voicePrompts, setVoicePrompts] = useState([]);
  const [newPromptUrl, setNewPromptUrl] = useState("");
  const [uploadingPrompt, setUploadingPrompt] = useState(false);
  const [quickDialPhone, setQuickDialPhone] = useState("");
  const [dialingQuick, setDialingQuick] = useState(false);
  const [groupScheduleView, setGroupScheduleView] = useState({ groupId: null, data: null });
  const [callerDeskInsights, setCallerDeskInsights] = useState(null);
  const [memberReports, setMemberReports] = useState([]);
  const [loadingMemberReports, setLoadingMemberReports] = useState(false);
  const [memberDateFilters, setMemberDateFilters] = useState({ startDate: "", endDate: "" });

  // Sarvam AI Voice Agent state
  const [sarvamConfig, setSarvamConfig] = useState({
    enabled: false,
    apiKey: "",
    apiKeyMasked: "",
    hasApiKey: false,
    orgId: "",
    workspaceId: "",
    appId: "",
    appVersion: 1,
    connectionId: "",
    agentPhoneNumber: "",
  });
  const [sarvamDeployments, setSarvamDeployments] = useState([]);
  const [savingSarvam, setSavingSarvam] = useState(false);
  const [loadingSarvamDeployments, setLoadingSarvamDeployments] = useState(false);
  const [sarvamCallForm, setSarvamCallForm] = useState({ customerName: "", customerPhone: "" });
  const [callingSarvam, setCallingSarvam] = useState(false);
  const [syncingSarvam, setSyncingSarvam] = useState(false);
  const [sarvamAudioUrls, setSarvamAudioUrls] = useState({});
  const [sarvamSpec, setSarvamSpec] = useState(null);
  const [loadingSarvamSpec, setLoadingSarvamSpec] = useState(false);
  const [selectedTranscriptCall, setSelectedTranscriptCall] = useState(null);
  const [loadingTranscript, setLoadingTranscript] = useState(false);

  const tabs = [
    { id: "history", label: "Call History & Recordings", icon: PhoneCall },
    { id: "memberReports", label: "Member Call Reports", icon: BarChart3 },
    { id: "settings", label: "Numbers & Teams", icon: Settings },
    { id: "ivr", label: "Call Flow & IVR (Add-On)", icon: GitBranch },
    { id: "ivrReports", label: "IVR Reports (Add-On)", icon: BarChart3 },
    { id: "aiAgent", label: "AI Voice Agent", icon: Bot },
    ...(isSuperAdmin || config.isSuperAdmin
      ? [{ id: "reseller", label: "Reseller Provisioning", icon: Building2 }]
      : []),
  ];

  const loadCalls = async (sync = true) => {
    setLoadingCalls(true);
    try {
      const [res, perfRes, usageRes, liveRes] = await Promise.all([
        telephonyService.getCallHistory({
          ...filters,
          limit: 100,
          ...(sync ? { sync: "1" } : {}),
        }),
        telephonyService.getExecutivePerformance().catch(() => null),
        telephonyService.getUsage({ startDate: filters.startDate, endDate: filters.endDate }).catch(() => null),
        telephonyService.getLiveCalls().catch(() => null),
      ]);
      setCalls(res.data || []);
      if (perfRes?.data) setPerformanceRows(perfRes.data);
      if (usageRes?.data) setUsageSummary(usageRes.data);
      if (liveRes?.data) setLiveCalls(liveRes.data);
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
      await telephonyService.syncCallerDeskDirectory(true).catch(() => null);
      const [cfgRes, teamsRes, membersRes, breakRes] = await Promise.all([
        telephonyService.getTelephonyConfig(),
        telephonyService.getTeams(),
        telephonyService.getMembers().catch(() => null),
        telephonyService.getMemberBreakStatus().catch(() => null),
      ]);
      if (cfgRes?.data) setConfig((prev) => ({ ...prev, ...cfgRes.data }));
      setTeams(teamsRes?.data || []);
      if (membersRes?.data) setMembers(membersRes.data);
      if (breakRes?.data) setBreakStatusRows(breakRes.data);
    } catch (err) {
      if (err?.response?.status === 403) setTelephonyLocked(true);
    }
  };

  const loadIvr = async (dateOverride = null) => {
    try {
      const repParams = dateOverride || ivrDateFilters;
      const [cfgRes, repRes, teamsRes, promptsRes] = await Promise.all([
        telephonyService.getIvrConfig(),
        telephonyService.getIvrReports(repParams),
        telephonyService.getTeams().catch(() => null),
        telephonyService.getVoicePrompts().catch(() => null),
      ]);
      if (cfgRes?.data) setIvrConfig(cfgRes.data);
      setIvrReports(repRes?.data || []);
      if (teamsRes?.data) setTeams(teamsRes.data);
      if (promptsRes?.data) setVoicePrompts(promptsRes.data);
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
      const [res, ovRes] = await Promise.all([
        telephonyService.adminListOrgs(),
        telephonyService.adminGetProviderOverview().catch(() => null),
      ]);
      setAdminOrgs(res.data || []);
      if (ovRes?.data) setProviderOverview(ovRes.data);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load organizations");
    } finally {
      setLoadingAdminOrgs(false);
    }
  };

  const loadMemberReports = async (override = null) => {
    setLoadingMemberReports(true);
    try {
      const params = override || memberDateFilters;
      const [res, insRes] = await Promise.all([
        telephonyService.getMemberReports(params),
        telephonyService.getCallerDeskInsights().catch(() => null),
      ]);
      setMemberReports(res?.data || []);
      if (insRes?.data) setCallerDeskInsights(insRes.data);
    } catch (err) {
      if (err?.response?.status === 403) setTelephonyLocked(true);
      else toast.error(err?.response?.data?.message || "Failed to load member reports");
    } finally {
      setLoadingMemberReports(false);
    }
  };

  const loadSarvam = async () => {
    try {
      const res = await telephonyService.getSarvamConfig();
      if (res?.data) {
        setSarvamConfig((prev) => ({
          ...prev,
          ...res.data,
          apiKey: "",
        }));
      }
    } catch (err) {
      if (err?.response?.status === 403) setTelephonyLocked(true);
    }
  };

  useEffect(() => {
    if (activeTab === "history") loadCalls();
    if (activeTab === "memberReports") loadMemberReports();
    if (activeTab === "settings") loadSettings();
    if (activeTab === "ivr" || activeTab === "ivrReports") loadIvr();
    if (activeTab === "aiAgent") {
      loadSarvam();
      loadCalls(false);
    }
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

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!newMember.name.trim() || !newMember.phone.trim()) return;
    setAddingMember(true);
    try {
      const res = await telephonyService.addMember(newMember);
      setNewMember({ name: "", phone: "", email: "", department: "" });
      const syncMsg = res?.providerSync?.success
        ? "Member added to CRM & CallerDesk"
        : res?.providerSync?.warning
        ? `Member added to CRM (CallerDesk: ${res.providerSync.warning})`
        : "Member added to CRM";
      toast.success(syncMsg);
      loadSettings();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to add member");
    } finally {
      setAddingMember(false);
    }
  };

  const handleCreateTeam = async () => {
    if (!newTeam.name.trim()) return;
    try {
      const res = await telephonyService.createTeam(newTeam);
      setNewTeam({ name: "", department: "", memberIds: [] });
      const msg = res?.providerSync?.success
        ? "Team added in CRM & CallerDesk"
        : res?.providerSync?.warning
        ? `Team added in CRM (CallerDesk: ${res.providerSync.warning})`
        : "Team added";
      toast.success(msg);
      loadSettings();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to create team");
    }
  };

  const handleSaveTeamMembers = async (teamId) => {
    try {
      await telephonyService.updateTeam(teamId, { memberIds: editingMemberIds });
      setEditingTeamId(null);
      setEditingMemberIds([]);
      toast.success("Team members updated");
      loadSettings();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update team members");
    }
  };

  const handleAvailabilityChange = async (workingStatusLabel) => {
    const mapped =
      workingStatusLabel === "Working"
        ? "available"
        : workingStatusLabel === "Wrap Time"
        ? "busy"
        : "offline";
    setAvailability(workingStatusLabel);
    try {
      await telephonyService.updateMyAvailability({
        callAvailability: mapped,
        workingStatus: workingStatusLabel,
      });
      toast.success(`Status set to ${workingStatusLabel} (synced with CallerDesk)`);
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

  const handleSyncCallerDeskDirectory = async () => {
    setSyncingCallerDesk(true);
    try {
      const res = await telephonyService.syncCallerDeskDirectory(true);
      const data = res?.data || {};
      setCallerDeskDirectory({
        members: data.members || [],
        callGroups: data.callGroups || [],
      });
      if (data.syncedTeams > 0 || data.syncedMembers > 0) {
        const [teamsRes, membersRes] = await Promise.all([
          telephonyService.getTeams().catch(() => null),
          telephonyService.getMembers().catch(() => null),
        ]);
        if (teamsRes?.data) setTeams(teamsRes.data);
        if (membersRes?.data) setMembers(membersRes.data);
      }
      toast.success(
        `Synced ${data.callGroups?.length || 0} Call Groups & ${data.members?.length || 0} Members from CallerDesk`
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || "CallerDesk directory sync failed");
    } finally {
      setSyncingCallerDesk(false);
    }
  };

  const handleAdminSaveOrg = async (org) => {
    try {
      await telephonyService.adminAssignVirtualNumber(org.organizationId, {
        virtualNumber: org.virtualNumber,
        numberStatus: org.numberStatus,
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
    <div className="min-h-screen bg-[#F6F7FB] p-4 md:p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 shadow-2xs">
            <PhoneCall className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
              Cloud Telephony &amp; Call Flow
            </h1>
            <p className="text-xs md:text-sm text-slate-500">
              Virtual business numbers, existing number forwarding, masked click-to-call, recordings &amp; IVR routing.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <span className="text-xs font-medium text-slate-500">Break / Work Status:</span>
          <div className="inline-flex items-center gap-2 bg-white border border-slate-200/90 rounded-full px-3 py-1.5 shadow-2xs">
            <span
              className={`w-2 h-2 rounded-full ${
                availability === "available" || availability === "Working"
                  ? "bg-emerald-500"
                  : availability === "busy" || availability === "Wrap Time"
                  ? "bg-amber-500"
                  : "bg-slate-400"
              }`}
            />
            <select
              value={availability === "available" ? "Working" : availability === "busy" ? "Wrap Time" : availability === "offline" ? "Break Time" : availability}
              onChange={(e) => handleAvailabilityChange(e.target.value)}
              className="text-xs font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer pr-1"
            >
              <option value="Working">Working (Available)</option>
              <option value="Wrap Time">Wrap Time (Busy)</option>
              <option value="Break Time">Break Time</option>
              <option value="Lunch">Lunch Break</option>
              <option value="Training">Training</option>
            </select>
          </div>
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
      <div className="flex flex-wrap gap-2 pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs md:text-sm font-semibold transition cursor-pointer ${
                active
                  ? "bg-indigo-600 text-white shadow-sm shadow-indigo-200"
                  : "bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Persistent 5-Card KPI Strip */}
      {usageSummary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <PhoneCall className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 truncate">Total Calls</div>
                <div className="text-2xl font-bold text-slate-900 leading-tight mt-0.5">{usageSummary.totalCalls || 0}</div>
              </div>
            </div>
            <KpiSparkline color="#3b82f6" />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 truncate">Connected</div>
                <div className="text-2xl font-bold text-slate-900 leading-tight mt-0.5">{usageSummary.connectedCalls || 0}</div>
              </div>
            </div>
            <KpiSparkline color="#10b981" path="M2 24 C 14 20, 22 14, 32 18 C 44 22, 54 8, 66 12 C 72 14, 76 6, 78 4" />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <PhoneMissed className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 truncate">Missed</div>
                <div className="text-2xl font-bold text-slate-900 leading-tight mt-0.5">{usageSummary.missedCalls || 0}</div>
              </div>
            </div>
            <KpiSparkline color="#f59e0b" path="M2 16 C 14 22, 24 12, 34 18 C 46 24, 58 10, 68 14 C 74 16, 76 12, 78 10" />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 truncate">Talk Duration</div>
                <div className="text-xl font-bold text-slate-900 leading-tight mt-0.5">
                  {Math.floor((usageSummary.totalTalkSeconds || 0) / 60)}m {(usageSummary.totalTalkSeconds || 0) % 60}s
                </div>
              </div>
            </div>
            <KpiSparkline color="#8b5cf6" path="M2 20 C 14 14, 24 22, 36 12 C 48 4, 58 16, 68 8 C 74 4, 76 8, 78 5" />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                <Coins className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 truncate">Credits Used</div>
                <div className="text-2xl font-bold text-slate-900 leading-tight mt-0.5">{usageSummary.totalCoins || 0}</div>
              </div>
            </div>
            <KpiSparkline color="#64748b" path="M2 22 C 16 20, 26 18, 40 20 C 52 22, 62 16, 78 18" />
          </div>
        </div>
      )}

      {/* TAB 1: CALL HISTORY */}
      {activeTab === "history" && (
        <div className="space-y-4">
          {/* Analytics Row + Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <CallAnalyticsCard usageSummary={usageSummary} calls={calls} />
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 flex flex-col justify-between space-y-3">
              <div>
                <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  Quick Actions
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dial any customer number with business number masking.
                </p>
              </div>
              <input
                type="text"
                placeholder="Enter 10-digit customer phone..."
                value={quickDialPhone}
                onChange={(e) => setQuickDialPhone(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
              />
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={dialingQuick || !quickDialPhone.trim()}
                  title="Dials your phone first, then bridges to customer with virtual number masking"
                  onClick={async () => {
                    setDialingQuick(true);
                    try {
                      await telephonyService.clickToCall({ customerPhone: quickDialPhone.trim() });
                      toast.success("Masked Click-to-Call initiated — ringing your phone");
                      setQuickDialPhone("");
                      loadCalls(false);
                    } catch (e) {
                      toast.error(
                        e?.response?.data?.message ||
                          e?.response?.data?.error ||
                          (e?.response?.status ? `HTTP ${e.response.status}: ${e.message}` : e?.message) ||
                          "Click-to-Call failed"
                      );
                    } finally {
                      setDialingQuick(false);
                    }
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60 shadow-xs shadow-indigo-200 transition"
                >
                  <PhoneCall className="w-4 h-4" />
                  Make a Call (Masked)
                </button>
                <button
                  type="button"
                  disabled={dialingQuick || !quickDialPhone.trim()}
                  title="Single-leg mobile call via CallerDesk"
                  onClick={async () => {
                    setDialingQuick(true);
                    try {
                      await telephonyService.singleLegCall(quickDialPhone.trim());
                      toast.success("Single-leg mobile call initiated");
                      setQuickDialPhone("");
                      loadCalls(false);
                    } catch (e) {
                      toast.error(
                        e?.response?.data?.message ||
                          e?.response?.data?.error ||
                          (e?.response?.status ? `HTTP ${e.response.status}: ${e.message}` : e?.message) ||
                          "Single-leg call failed"
                      );
                    } finally {
                      setDialingQuick(false);
                    }
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-60 transition"
                >
                  <PhoneOutgoing className="w-3.5 h-3.5 text-indigo-600" />
                  Single-Leg Call
                </button>
              </div>
            </div>
          </div>

          {performanceRows.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-3">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                AI Call Coaching Summary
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
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
              className="text-sm border border-slate-200 rounded-xl px-3 py-2"
              title="From Date"
            />
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
              className="text-sm border border-slate-200 rounded-xl px-3 py-2"
              title="To Date"
            />
            <button
              type="button"
              onClick={() => {
                const headers = ["Date", "Customer", "Phone", "Executive", "Direction", "Status", "Duration(s)", "Recording"];
                const rows = calls.map((c) => [
                  c.calledAt ? new Date(c.calledAt).toISOString() : "",
                  c.customerName || "",
                  c.customerPhone || "",
                  c.salespersonName || "",
                  c.callType || "",
                  c.callStatus || "",
                  c.duration || 0,
                  c.recordingUrl || "",
                ]);
                const csv = [headers, ...rows]
                  .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
                  .join("\n");
                const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "call-history.csv";
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
            >
              Export CSV
            </button>
            <button
              onClick={() => loadCalls(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loadingCalls ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => {
                setShowLiveCalls((s) => !s);
                telephonyService.getLiveCalls().then((r) => setLiveCalls(r?.data || [])).catch(() => {});
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                liveCalls.length > 0
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "bg-slate-50 border-slate-200 text-slate-600"
              }`}
              title="Click to view & refresh active live calls"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  liveCalls.length > 0 ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                }`}
              />
              Live Calls: {liveCalls.length}
            </button>
          </div>

          {showLiveCalls && (
            <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-2">
              <div className="text-xs font-bold text-emerald-950">Active Live Calls (CallerDesk)</div>
              {liveCalls.length === 0 ? (
                <div className="text-xs text-slate-500">No active calls right now.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {liveCalls.map((lc, i) => (
                    <div key={i} className="bg-white p-2.5 rounded-lg border border-emerald-200 flex justify-between">
                      <span>Caller: <strong>{lc.caller_num || lc.SourceNumber || "—"}</strong></span>
                      <span>Agent: <strong>{lc.member_name || lc.member_num || "Ringing"}</strong></span>
                      <span className="text-emerald-700 font-semibold">{lc.status || lc.callstatus || "Live"}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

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
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span>{c.customerPhone}</span>
                          {c.customerPhone && (
                            <button
                              type="button"
                              onClick={() =>
                                telephonyService
                                  .blockNumber(c.customerPhone)
                                  .then(() => toast.success(`Blocked ${c.customerPhone} in CallerDesk`))
                                  .catch((e) => toast.error(e?.response?.data?.message || "Block failed"))
                              }
                              className="text-[10px] text-rose-600 hover:underline cursor-pointer"
                            >
                              Block
                            </button>
                          )}
                        </div>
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
                Managed by SalesBuster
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

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
            <div className="space-y-2.5 pb-4 border-b border-slate-100">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Telephony Members (Agents)</h2>
                  <p className="text-xs text-slate-500">
                    Add team members with their 10-digit phone number — synced automatically with CallerDesk for Click-to-Call &amp; Call Groups.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSyncCallerDeskDirectory}
                  disabled={syncingCallerDesk}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingCallerDesk ? "animate-spin" : ""}`} />
                  {syncingCallerDesk ? "Syncing..." : "Sync from CallerDesk"}
                </button>
              </div>
              <form onSubmit={handleAddMember} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Member name *"
                  value={newMember.name}
                  onChange={(e) => setNewMember((m) => ({ ...m, name: e.target.value }))}
                  className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  required
                />
                <input
                  type="text"
                  placeholder="10-digit Phone *"
                  value={newMember.phone}
                  onChange={(e) => setNewMember((m) => ({ ...m, phone: e.target.value }))}
                  className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  required
                />
                <input
                  type="email"
                  placeholder="Email (optional)"
                  value={newMember.email}
                  onChange={(e) => setNewMember((m) => ({ ...m, email: e.target.value }))}
                  className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Department"
                    value={newMember.department}
                    onChange={(e) => setNewMember((m) => ({ ...m, department: e.target.value }))}
                    className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={addingMember}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <Plus className="w-4 h-4" /> {addingMember ? "Adding..." : "Add Member"}
                  </button>
                </div>
              </form>
              {members.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {members.map((m) => (
                    <span
                      key={m._id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-xs text-slate-700"
                    >
                      <strong>{m.name || m.email}</strong>
                      {m.phone ? <span className="text-slate-500">({m.phone})</span> : <span className="text-amber-600">(No phone)</span>}
                      <button
                        type="button"
                        title="Remove member"
                        onClick={() =>
                          telephonyService
                            .deleteMember(m._id)
                            .then(() => {
                              toast.success("Member removed");
                              loadSettings();
                            })
                            .catch((e) => toast.error(e?.response?.data?.message || "Failed to remove member"))
                        }
                        className="text-rose-500 hover:text-rose-700 font-bold ml-0.5 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">Call Groups &amp; Routing Teams</h2>
              <p className="text-xs text-slate-500">
                Group members into CallerDesk Call Groups (e.g. callgroup1) for incoming IVR &amp; Round-Robin routing.
              </p>
            </div>
            <div className="space-y-2.5">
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
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add
                </button>
              </div>
              {(members.length > 0 ? members : allUsers).length > 0 && (
                <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-semibold text-slate-500 mr-1 self-center">Members:</span>
                  {(members.length > 0 ? members : allUsers).map((u) => {
                    const uid = u._id || u.id;
                    const checked = (newTeam.memberIds || []).includes(uid);
                    return (
                      <label
                        key={uid}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs cursor-pointer border ${
                          checked
                            ? "bg-indigo-50 border-indigo-300 text-indigo-700 font-semibold"
                            : "bg-white border-slate-200 text-slate-600"
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="hidden"
                          checked={checked}
                          onChange={() =>
                            setNewTeam((t) => ({
                              ...t,
                              memberIds: checked
                                ? t.memberIds.filter((id) => id !== uid)
                                : [...(t.memberIds || []), uid],
                            }))
                          }
                        />
                        {u.name || u.email}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="divide-y divide-slate-100">
              {teams.length === 0 ? (
                <p className="text-sm text-slate-400 py-4">No teams created yet.</p>
              ) : (
                teams.map((t) => {
                  const isEditing = editingTeamId === t._id;
                  const memberNames = (t.memberIds || [])
                    .map((m) => (typeof m === "object" ? m.name || m.email : ""))
                    .filter(Boolean);
                  return (
                    <div key={t._id} className="py-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-sm text-slate-800">{t.name}</div>
                          <div className="text-xs text-slate-500">
                            {t.department || "General"} • {t.memberIds?.length || 0} members
                            {memberNames.length > 0 ? ` (${memberNames.join(", ")})` : ""}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {t.callerdeskGroupId && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (groupScheduleView.groupId === t._id) {
                                  setGroupScheduleView({ groupId: null, data: null });
                                  return;
                                }
                                const r = await telephonyService.getGroupSchedule(t.callerdeskGroupId).catch(() => null);
                                setGroupScheduleView({ groupId: t._id, data: r?.data || { note: "No schedule configured" } });
                              }}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 cursor-pointer"
                            >
                              Schedule
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (isEditing) {
                                setEditingTeamId(null);
                              } else {
                                setEditingTeamId(t._id);
                                setEditingMemberIds(
                                  (t.memberIds || []).map((m) => (typeof m === "object" ? m._id || m.id : m))
                                );
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                          >
                            {isEditing ? "Cancel" : "Edit Members"}
                          </button>
                          <button
                            type="button"
                            onClick={() => telephonyService.deleteTeam(t._id).then(loadSettings)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      {groupScheduleView.groupId === t._id && (
                        <div className="p-2.5 rounded-xl bg-indigo-50/60 border border-indigo-200 text-xs text-indigo-900">
                          <strong>Group Schedule:</strong>{" "}
                          {groupScheduleView.data?.note ||
                            groupScheduleView.data?.schedule ||
                            (Array.isArray(groupScheduleView.data?.result) && groupScheduleView.data.result.length > 0
                              ? groupScheduleView.data.result
                                  .map((s) => `${s.day || "Daily"}: ${s.start_time || "00:00"}–${s.end_time || "23:59"}`)
                                  .join(" • ")
                              : "24×7 Active (No time restriction)")}
                        </div>
                      )}
                      {isEditing && (
                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                          <div className="flex flex-wrap gap-1.5">
                            {(members.length > 0 ? members : allUsers).map((u) => {
                              const uid = u._id || u.id;
                              const checked = editingMemberIds.includes(uid);
                              return (
                                <label
                                  key={uid}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs cursor-pointer border ${
                                    checked
                                      ? "bg-indigo-50 border-indigo-300 text-indigo-700 font-semibold"
                                      : "bg-white border-slate-200 text-slate-600"
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    className="hidden"
                                    checked={checked}
                                    onChange={() =>
                                      setEditingMemberIds((prev) =>
                                        checked ? prev.filter((id) => id !== uid) : [...prev, uid]
                                      )
                                    }
                                  />
                                  {u.name || u.email}
                                </label>
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSaveTeamMembers(t._id)}
                            className="px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            Save Members
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Block / Unblock Caller Number & Break Status */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="text-sm font-bold text-slate-900">Block / Unblock Caller Number</div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  placeholder="10-digit caller number"
                  value={blockPhoneInput}
                  onChange={(e) => setBlockPhoneInput(e.target.value)}
                  className="flex-1 min-w-[180px] border border-slate-200 rounded-xl px-3 py-1.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    telephonyService
                      .blockNumber(blockPhoneInput)
                      .then(() => {
                        toast.success(`Blocked ${blockPhoneInput} in CallerDesk`);
                        setBlockPhoneInput("");
                      })
                      .catch((e) => toast.error(e?.response?.data?.message || "Block failed"))
                  }
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Block Number
                </button>
                <button
                  type="button"
                  onClick={() =>
                    telephonyService
                      .unblockNumber(blockPhoneInput)
                      .then(() => {
                        toast.success(`Unblocked ${blockPhoneInput} in CallerDesk`);
                        setBlockPhoneInput("");
                      })
                      .catch((e) => toast.error(e?.response?.data?.message || "Unblock failed"))
                  }
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Unblock Number
                </button>
              </div>
              {breakStatusRows.length > 0 && (
                <div className="pt-2">
                  <div className="text-xs font-semibold text-slate-600 mb-1.5">Live CallerDesk Member Break Status</div>
                  <div className="flex flex-wrap gap-1.5">
                    {breakStatusRows.map((b, idx) => (
                      <span key={idx} className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs text-slate-700">
                        <strong>{b.member_name || b.name}</strong>: {b.working_status || b.status || "Working"}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CALLERDESK IVR KEY MAPPING & DIRECTORY SYNC */}
      {activeTab === "ivr" &&
        (ivrLocked ? (
          <AddonUpgradePrompt addon="ivrSystem" />
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left: IVR Call Breakdown Summary */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <BarChart3 className="w-4 h-4 text-indigo-600" />
                    IVR Call Breakdown
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("ivrReports")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-indigo-600 text-xs font-semibold cursor-pointer transition"
                  >
                    View Detailed Report
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400 border-b border-slate-100">
                        <th className="py-2.5 pr-3">Digit</th>
                        <th className="py-2.5 pr-3">Option</th>
                        <th className="py-2.5 pr-3">Department</th>
                        <th className="py-2.5 pr-3 text-right">Total Calls</th>
                        <th className="py-2.5 pr-3 text-right">Answered</th>
                        <th className="py-2.5 pr-3 text-right">Missed</th>
                        <th className="py-2.5 pr-3 text-right">Backup</th>
                        <th className="py-2.5 text-right">Avg Duration</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ivrReports.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-xs text-slate-400">
                            No IVR call data recorded yet. Map keypad digits on the right to label incoming IVR selections.
                          </td>
                        </tr>
                      ) : (
                        ivrReports.map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/70">
                            <td className="py-2.5 pr-3 font-bold text-slate-900">{row.digit}</td>
                            <td className="py-2.5 pr-3 font-medium text-slate-800">{row.label || "-"}</td>
                            <td className="py-2.5 pr-3 text-slate-600">{row.department || "-"}</td>
                            <td className="py-2.5 pr-3 text-right font-semibold text-emerald-600">{row.totalCalls}</td>
                            <td className="py-2.5 pr-3 text-right font-semibold text-emerald-600">{row.answered}</td>
                            <td className="py-2.5 pr-3 text-right font-semibold text-rose-500">{row.missed}</td>
                            <td className="py-2.5 pr-3 text-right text-slate-600">{row.backupRouted}</td>
                            <td className="py-2.5 text-right text-slate-700">{row.avgDuration}s</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Right: CallerDesk IVR Key Mapping & Sync */}
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 text-indigo-600" />
                      CallerDesk IVR Key Mapping &amp; Sync
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Configure your live IVR in CallerDesk, then map keypad digits here for reporting.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer border border-emerald-200 bg-emerald-50 text-emerald-700 shrink-0">
                    <input
                      type="checkbox"
                      checked={ivrConfig.enabled}
                      onChange={(e) => setIvrConfig({ ...ivrConfig, enabled: e.target.checked })}
                      className="sr-only"
                    />
                    <span className={`w-2 h-2 rounded-full ${ivrConfig.enabled ? "bg-emerald-500" : "bg-slate-400"}`} />
                    {ivrConfig.enabled ? "Enabled" : "Disabled"}
                  </label>
                </div>

                {/* CallerDesk Call Groups & Members Sync */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-indigo-200/80 bg-indigo-50/50">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-indigo-950">CallerDesk Call Groups &amp; Members Sync</div>
                    <div className="text-[11px] text-indigo-700 mt-0.5">
                      Pull Call Groups and Agents into CRM Teams.
                      {(callerDeskDirectory.callGroups.length > 0 || callerDeskDirectory.members.length > 0) &&
                        ` (${callerDeskDirectory.callGroups.length} groups, ${callerDeskDirectory.members.length} members)`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSyncCallerDeskDirectory}
                    disabled={syncingCallerDesk}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60 shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingCallerDesk ? "animate-spin" : ""}`} />
                    {syncingCallerDesk ? "Syncing..." : "Sync from CallerDesk"}
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Keypad Label Mapping</span>
                  <button
                    type="button"
                    onClick={handleAddIvrOption}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Key
                  </button>
                </div>

                <div className="space-y-2">
                  {(ivrConfig.options || []).length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500 text-center">
                      No keypad labels mapped yet. Click <strong>Add Key</strong> to map CallerDesk keys (e.g. Key 1 → Sales).
                    </div>
                  ) : (
                    (ivrConfig.options || []).map((opt, idx) => {
                      const updateOpt = (patch) => {
                        const next = [...ivrConfig.options];
                        next[idx] = { ...opt, ...patch };
                        setIvrConfig({ ...ivrConfig, options: next });
                      };
                      return (
                        <div
                          key={idx}
                          className="grid grid-cols-12 gap-2 items-center p-2 rounded-xl border border-slate-200/80 bg-slate-50/50"
                        >
                          <input
                            type="text"
                            value={opt.digit}
                            placeholder="Key"
                            onChange={(e) => updateOpt({ digit: e.target.value })}
                            className="col-span-2 border border-slate-200 rounded-lg px-2 py-1.5 text-xs bg-white text-center font-semibold"
                          />
                          <input
                            type="text"
                            value={opt.label}
                            placeholder="Label (Sales)"
                            onChange={(e) => updateOpt({ label: e.target.value })}
                            className="col-span-4 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                          />
                          <input
                            type="text"
                            value={opt.department || ""}
                            placeholder="Dept / Group"
                            onChange={(e) =>
                              updateOpt({
                                targetType: "department",
                                department: e.target.value,
                                targetId: e.target.value,
                              })
                            }
                            className="col-span-4 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const next = ivrConfig.options.filter((_, i) => i !== idx);
                              setIvrConfig({ ...ivrConfig, options: next });
                            }}
                            className="col-span-2 inline-flex items-center justify-center gap-1 text-rose-600 hover:bg-rose-50 rounded-lg py-1.5 px-1 text-xs font-semibold cursor-pointer"
                            title="Remove key"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span className="hidden sm:inline">Remove</span>
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleSaveIvr}
                  disabled={savingIvr}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer shadow-xs shadow-indigo-200"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingIvr ? "Saving..." : "Save Call Flow"}
                </button>
              </div>
            </div>

            {/* Bottom Full-Width: CallerDesk Voice Prompts */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-3">
              <div>
                <div className="text-sm font-bold text-slate-900">CallerDesk Voice Prompts</div>
                <div className="text-xs text-slate-500">
                  Upload a public audio URL (.wav / .mp3) to CallerDesk or view existing prompts.
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <input
                  type="url"
                  placeholder="https://.../welcome.wav"
                  value={newPromptUrl}
                  onChange={(e) => setNewPromptUrl(e.target.value)}
                  className="flex-1 min-w-[240px] border border-slate-200 rounded-xl px-3.5 py-2 text-sm bg-slate-50/40"
                />
                <button
                  type="button"
                  disabled={uploadingPrompt || !newPromptUrl.trim()}
                  onClick={async () => {
                    setUploadingPrompt(true);
                    try {
                      await telephonyService.uploadVoicePrompt({ voiceClipType: "1", voiceClipUrl: newPromptUrl });
                      toast.success("Voice prompt uploaded to CallerDesk");
                      setNewPromptUrl("");
                      const p = await telephonyService.getVoicePrompts().catch(() => null);
                      if (p?.data) setVoicePrompts(p.data);
                    } catch (e) {
                      toast.error(e?.response?.data?.message || "Voice prompt upload failed");
                    } finally {
                      setUploadingPrompt(false);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {uploadingPrompt ? "Uploading..." : "Upload Voice Prompt"}
                </button>
              </div>
              {voicePrompts.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {voicePrompts.map((vp, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs text-slate-700">
                      {vp.prompt_name || vp.voice_clip_name || vp.id || `Prompt ${i + 1}`}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

      {/* TAB 4: IVR REPORTS */}
      {activeTab === "ivrReports" &&
        (ivrLocked ? (
          <AddonUpgradePrompt addon="ivrSystem" />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-lg font-bold text-slate-900">IVR Call Breakdown</h2>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={ivrDateFilters.startDate}
                  onChange={(e) => setIvrDateFilters((f) => ({ ...f, startDate: e.target.value }))}
                  className="text-xs border border-slate-200 rounded-xl px-2.5 py-1.5"
                />
                <input
                  type="date"
                  value={ivrDateFilters.endDate}
                  onChange={(e) => setIvrDateFilters((f) => ({ ...f, endDate: e.target.value }))}
                  className="text-xs border border-slate-200 rounded-xl px-2.5 py-1.5"
                />
                <button
                  type="button"
                  onClick={() => loadIvr(ivrDateFilters)}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Apply
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const headers = ["Digit", "Label", "Department", "Total Calls", "Answered", "Missed", "Backup Routed", "Avg Duration(s)"];
                    const rows = ivrReports.map((r) => [
                      r.digit,
                      r.label || "",
                      r.department || "",
                      r.totalCalls || 0,
                      r.answeredCalls || 0,
                      r.missedCalls || 0,
                      r.backupRoutedCalls || 0,
                      r.avgDurationSeconds || 0,
                    ]);
                    const csv = [headers, ...rows]
                      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
                      .join("\n");
                    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "ivr-reports.csv";
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Export CSV
                </button>
              </div>
            </div>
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

      {/* TAB 2B: MEMBER WISE CALL REPORTS */}
      {activeTab === "memberReports" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Member-Wise Call Reports</h2>
              <p className="text-xs text-slate-500">
                Per-executive breakdown of incoming, outgoing, answered, missed, talk duration, and credits used.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={memberDateFilters.startDate}
                onChange={(e) => setMemberDateFilters((f) => ({ ...f, startDate: e.target.value }))}
                className="text-xs border border-slate-200 rounded-xl px-2.5 py-1.5"
              />
              <input
                type="date"
                value={memberDateFilters.endDate}
                onChange={(e) => setMemberDateFilters((f) => ({ ...f, endDate: e.target.value }))}
                className="text-xs border border-slate-200 rounded-xl px-2.5 py-1.5"
              />
              <button
                type="button"
                onClick={() => loadMemberReports(memberDateFilters)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingMemberReports ? "animate-spin" : ""}`} />
                Apply
              </button>
              <button
                type="button"
                onClick={() => {
                  const headers = ["Member", "Total Calls", "Incoming", "Outgoing", "Answered", "Missed", "Failed", "Talk Time(s)", "Avg Duration(s)", "Credits"];
                  const rows = memberReports.map((r) => [
                    r.salespersonName,
                    r.totalCalls,
                    r.incomingCalls,
                    r.outgoingCalls,
                    r.connectedCalls,
                    r.missedCalls,
                    r.failedCalls,
                    r.totalTalkSeconds,
                    r.avgDurationSeconds,
                    r.totalCoins,
                  ]);
                  const csv = [headers, ...rows]
                    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
                    .join("\n");
                  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "member-call-reports.csv";
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Export CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 bg-slate-50">
                <tr>
                  <th className="px-3 py-2.5">Member</th>
                  <th className="px-3 py-2.5">Total</th>
                  <th className="px-3 py-2.5">Incoming</th>
                  <th className="px-3 py-2.5">Outgoing</th>
                  <th className="px-3 py-2.5">Answered</th>
                  <th className="px-3 py-2.5">Missed</th>
                  <th className="px-3 py-2.5">Failed</th>
                  <th className="px-3 py-2.5">Talk Time</th>
                  <th className="px-3 py-2.5">Avg</th>
                  <th className="px-3 py-2.5">Credits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingMemberReports ? (
                  <tr>
                    <td colSpan={10} className="px-3 py-8 text-center text-slate-400">
                      Loading member reports...
                    </td>
                  </tr>
                ) : memberReports.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-3 py-8 text-center text-slate-400">
                      No call records found for the selected range.
                    </td>
                  </tr>
                ) : (
                  memberReports.map((r, i) => (
                    <tr key={r.salespersonId || i} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 font-semibold text-slate-900">{r.salespersonName}</td>
                      <td className="px-3 py-2.5 font-bold">{r.totalCalls}</td>
                      <td className="px-3 py-2.5 text-emerald-700">{r.incomingCalls}</td>
                      <td className="px-3 py-2.5 text-indigo-700">{r.outgoingCalls}</td>
                      <td className="px-3 py-2.5 text-emerald-600 font-semibold">{r.connectedCalls}</td>
                      <td className="px-3 py-2.5 text-rose-600">{r.missedCalls}</td>
                      <td className="px-3 py-2.5 text-slate-500">{r.failedCalls}</td>
                      <td className="px-3 py-2.5">
                        {Math.floor((r.totalTalkSeconds || 0) / 60)}m {(r.totalTalkSeconds || 0) % 60}s
                      </td>
                      <td className="px-3 py-2.5">{r.avgDurationSeconds || 0}s</td>
                      <td className="px-3 py-2.5">{r.totalCoins || 0}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {callerDeskInsights?.activityTrail?.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-1.5">
              <div className="text-xs font-bold text-slate-700">Recent CallerDesk Activity Trail</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                {callerDeskInsights.activityTrail.slice(0, 6).map((act, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 flex items-center justify-between gap-2">
                    <span className="font-medium">
                      {act.activity || act.description || act.action || act.message || "Activity Event"}
                    </span>
                    {act.create_date || act.date ? (
                      <span className="text-[11px] text-slate-400 shrink-0">{act.create_date || act.date}</span>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: SARVAM AI VOICE AGENT */}
      {activeTab === "aiAgent" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Sarvam AI Voice Agent Configuration */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Bot className="w-4 h-4 text-indigo-600" />
                    Sarvam AI Voice Agent (Samvaad)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Connect your Sarvam Voice Agent workspace to trigger AI outbound calls and sync call transcripts into SalesBuster.
                  </p>
                </div>
                <label
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer border transition shrink-0 select-none ${
                    sarvamConfig.enabled
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-amber-200 bg-amber-50 text-amber-700"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={sarvamConfig.enabled}
                    onChange={(e) => setSarvamConfig({ ...sarvamConfig, enabled: e.target.checked })}
                    className="w-3.5 h-3.5 accent-emerald-600 cursor-pointer"
                  />
                  {sarvamConfig.enabled ? "Enabled" : "Disabled (Click to Enable)"}
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Sarvam API Key (X-API-Key)
                  </label>
                  <input
                    type="password"
                    value={sarvamConfig.apiKey}
                    placeholder={sarvamConfig.hasApiKey ? `Saved (${sarvamConfig.apiKeyMasked}) — enter new key to replace` : "Enter Sarvam X-API-Key"}
                    onChange={(e) => setSarvamConfig({ ...sarvamConfig, apiKey: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Organization ID (org_id)</label>
                  <input
                    type="text"
                    value={sarvamConfig.orgId}
                    placeholder="e.g. org_..."
                    onChange={(e) => setSarvamConfig({ ...sarvamConfig, orgId: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Workspace ID (workspace_id)</label>
                  <input
                    type="text"
                    value={sarvamConfig.workspaceId}
                    placeholder="e.g. ws_..."
                    onChange={(e) => setSarvamConfig({ ...sarvamConfig, workspaceId: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Voice Agent App ID (app_id)</label>
                  <input
                    type="text"
                    value={sarvamConfig.appId}
                    placeholder="e.g. app_..."
                    onChange={(e) => setSarvamConfig({ ...sarvamConfig, appId: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">App Version</label>
                  <input
                    type="number"
                    min={1}
                    value={sarvamConfig.appVersion}
                    onChange={(e) => setSarvamConfig({ ...sarvamConfig, appVersion: Number(e.target.value) || 1 })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Connection ID (connection_id)</label>
                  <input
                    type="text"
                    value={sarvamConfig.connectionId}
                    placeholder="From Sarvam Deploy → Phone Numbers"
                    onChange={(e) => setSarvamConfig({ ...sarvamConfig, connectionId: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Agent Phone Number (Caller ID)</label>
                  <input
                    type="text"
                    value={sarvamConfig.agentPhoneNumber}
                    placeholder="e.g. +918065754821"
                    onChange={(e) => setSarvamConfig({ ...sarvamConfig, agentPhoneNumber: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={savingSarvam}
                  onClick={async () => {
                    setSavingSarvam(true);
                    try {
                      const payload = {
                        ...sarvamConfig,
                        enabled:
                          !sarvamConfig.hasApiKey && !sarvamConfig.enabled && (sarvamConfig.apiKey || sarvamConfig.appId)
                            ? true
                            : sarvamConfig.enabled,
                      };
                      const res = await telephonyService.saveSarvamConfig(payload);
                      if (res?.data) setSarvamConfig((prev) => ({ ...prev, ...res.data, apiKey: "" }));
                      toast.success("Sarvam AI Voice Agent configuration saved");
                    } catch (e) {
                      toast.error(e?.response?.data?.message || "Failed to save Sarvam settings");
                    } finally {
                      setSavingSarvam(false);
                    }
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingSarvam ? "Saving..." : "Save Sarvam Settings"}
                </button>

                <button
                  type="button"
                  disabled={loadingSarvamDeployments}
                  onClick={async () => {
                    setLoadingSarvamDeployments(true);
                    try {
                      const res = await telephonyService.getSarvamDeployments({
                        orgId: sarvamConfig.orgId,
                        workspaceId: sarvamConfig.workspaceId,
                        ...(sarvamConfig.apiKey ? { apiKey: sarvamConfig.apiKey } : {}),
                      });
                      const list = Array.isArray(res?.data) ? res.data : [];
                      setSarvamDeployments(list);
                      toast.success(`Loaded ${list.length} deployment(s) from Sarvam`);
                    } catch (e) {
                      toast.error(e?.response?.data?.message || "Failed to fetch Sarvam deployments");
                    } finally {
                      setLoadingSarvamDeployments(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingSarvamDeployments ? "animate-spin" : ""}`} />
                  {loadingSarvamDeployments ? "Fetching..." : "Fetch Deployments"}
                </button>
              </div>

              {sarvamDeployments.length > 0 && (
                <div className="p-3 rounded-xl border border-indigo-200/80 bg-indigo-50/40 space-y-2">
                  <div className="text-xs font-bold text-indigo-950">Published Sarvam Deployments (click to select):</div>
                  <div className="flex flex-wrap gap-2">
                    {sarvamDeployments.map((d, i) => {
                      const appId = d.app_id || d.id || "";
                      const appVersion = d.app_version || d.version || 1;
                      const label = d.name || d.app_name || appId || `Agent ${i + 1}`;
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setSarvamConfig((prev) => ({ ...prev, appId, appVersion: Number(appVersion) || 1 }))}
                          className="px-3 py-1.5 rounded-lg bg-white border border-indigo-200 hover:border-indigo-400 text-xs font-semibold text-indigo-900 cursor-pointer"
                        >
                          {label} (v{appVersion})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold uppercase text-slate-400">Sarvam Webhook Callback URL</div>
                  <div className="text-xs font-mono text-slate-700 truncate">
                    {`${window.location.origin}/api/telephony/webhooks/sarvam/status`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(`${window.location.origin}/api/telephony/webhooks/sarvam/status`);
                    toast.success("Sarvam webhook URL copied");
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </button>
              </div>

              <div className="p-3 rounded-xl border border-indigo-200/70 bg-indigo-50/40 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-800">SalesBuster Voice Agent Spec (Ananya)</div>
                    <div className="text-[11px] text-slate-500">
                      Custom Tools Base URL: <span className="font-mono">{`${window.location.origin}/api/voice`}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={loadingSarvamSpec}
                    onClick={async () => {
                      if (sarvamSpec) {
                        setSarvamSpec(null);
                        return;
                      }
                      try {
                        setLoadingSarvamSpec(true);
                        const resp = await telephonyService.getSarvamSpec();
                        setSarvamSpec(resp?.data || null);
                      } catch (err) {
                        toast.error(err?.response?.data?.message || "Failed to load Sarvam spec");
                      } finally {
                        setLoadingSarvamSpec(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-white hover:bg-indigo-50 text-xs font-semibold text-indigo-700 cursor-pointer"
                  >
                    {loadingSarvamSpec ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bot className="w-3.5 h-3.5" />}
                    {sarvamSpec ? "Hide Spec" : "Load Prompts & Tools"}
                  </button>
                </div>

                {sarvamSpec && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(sarvamSpec.systemPrompt || "");
                        toast.success("Ananya System Prompt copied");
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy System Prompt
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(
                          `${sarvamSpec.postCallPrompt}\n\nExpected JSON output:\n${JSON.stringify(sarvamSpec.postCallSchema, null, 2)}`
                        );
                        toast.success("Post-Call Analysis Prompt & Schema copied");
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy Post-Call Prompt
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(JSON.stringify(sarvamSpec.customTools || [], null, 2));
                        toast.success("11 Custom Tool Schemas copied");
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy Tool Schemas ({sarvamSpec.customTools?.length || 0})
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Trigger Instant AI Outbound Call */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  Launch Instant AI Outbound Call
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Have your Sarvam AI Voice Agent call a lead or customer and log the outcome &amp; transcript automatically.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Customer Name (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Rahul Sharma"
                    value={sarvamCallForm.customerName}
                    onChange={(e) => setSarvamCallForm({ ...sarvamCallForm, customerName: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Customer Phone Number *</label>
                  <input
                    type="text"
                    placeholder="e.g. +919876543210 or 9876543210"
                    value={sarvamCallForm.customerPhone}
                    onChange={(e) => setSarvamCallForm({ ...sarvamCallForm, customerPhone: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
                <button
                  type="button"
                  disabled={callingSarvam || !sarvamCallForm.customerPhone.trim()}
                  onClick={async () => {
                    setCallingSarvam(true);
                    try {
                      await telephonyService.triggerSarvamOutbound({
                        customerName: sarvamCallForm.customerName.trim(),
                        customerPhone: sarvamCallForm.customerPhone.trim(),
                      });
                      toast.success("Sarvam AI Voice Agent call initiated");
                      setSarvamCallForm({ customerName: "", customerPhone: "" });
                      loadCalls(false);
                    } catch (e) {
                      toast.error(e?.response?.data?.message || "Failed to launch AI voice call");
                    } finally {
                      setCallingSarvam(false);
                    }
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  <Bot className="w-4 h-4" />
                  {callingSarvam ? "Dialing via Sarvam AI..." : "Launch AI Voice Call"}
                </button>
              </div>
            </div>
          </div>

          {/* Multi-Agent Platform: Agents, Number Binding, Campaigns, Analytics & Usage */}
          <SarvamVoicePlatformPanel sarvamConfig={sarvamConfig} toast={toast} />

          {/* Bottom Full-Width: Recent Sarvam AI Voice Agent Calls & Transcripts */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-slate-900">Recent AI Voice Agent Calls &amp; Transcripts</div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={syncingSarvam}
                  onClick={async () => {
                    setSyncingSarvam(true);
                    try {
                      const res = await telephonyService.syncSarvamCalls();
                      const d = res?.data || {};
                      toast.success(`Synced ${d.synced || 0} of ${d.fetched || 0} previous Sarvam calls`);
                      loadCalls(false);
                    } catch (e) {
                      toast.error(e?.response?.data?.message || "Failed to sync previous Sarvam calls");
                    } finally {
                      setSyncingSarvam(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingSarvam ? "animate-spin" : ""}`} />
                  {syncingSarvam ? "Syncing..." : "Sync Previous Calls"}
                </button>
                <button
                  type="button"
                  onClick={() => loadCalls(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Refresh
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400 border-b border-slate-100">
                    <th className="py-2.5 pr-3">Customer</th>
                    <th className="py-2.5 pr-3">Phone</th>
                    <th className="py-2.5 pr-3">Outcome</th>
                    <th className="py-2.5 pr-3">Duration</th>
                    <th className="py-2.5 pr-3">Date / Time</th>
                    <th className="py-2.5 pr-3">Recording</th>
                    <th className="py-2.5">AI Summary / Transcript</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {calls.filter((c) => c.provider === "sarvam" || c.source === "SarvamVoiceAgent").length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-xs text-slate-400">
                        No Sarvam AI Voice Agent calls yet. Click <strong>Sync Previous Calls</strong> or launch an AI call above.
                      </td>
                    </tr>
                  ) : (
                    calls
                      .filter((c) => c.provider === "sarvam" || c.source === "SarvamVoiceAgent")
                      .map((c) => {
                        const hasPlayableAudio = Boolean(
                          c.recordingUrl ||
                            (c.callStatus === "connected" && (c.durationSeconds || c.duration || 0) > 0)
                        );
                        const interactionId = hasPlayableAudio
                          ? String(c.recordingUrl || c.callEventId || "").replace(/^sarvam:\/\//, "")
                          : "";
                        const audioSrc = sarvamAudioUrls[c._id];
                        const summaryText = c.aiAnalysis?.summary || c.aiSummary || "";
                        const transcriptText = c.notes || "";
                        const previewText = summaryText || transcriptText || "Pending webhook callback...";
                        return (
                          <tr key={c._id} className="hover:bg-slate-50/70 align-middle">
                            <td className="py-3 pr-3 font-semibold text-slate-900 whitespace-nowrap">
                              {c.customerName || "-"}
                            </td>
                            <td className="py-3 pr-3 text-slate-600 font-mono text-xs whitespace-nowrap">
                              {c.customerPhone}
                            </td>
                            <td className="py-3 pr-3 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                  c.callStatus === "connected"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                                    : "bg-amber-50 text-amber-700 border border-amber-200/70"
                                }`}
                              >
                                {c.callStatus}
                              </span>
                            </td>
                            <td className="py-3 pr-3 text-slate-700 font-medium whitespace-nowrap">
                              {formatVoiceDuration(c.durationSeconds || c.duration)}
                            </td>
                            <td className="py-3 pr-3 text-xs text-slate-500 whitespace-nowrap">
                              {c.calledAt ? new Date(c.calledAt).toLocaleString() : "-"}
                            </td>
                            <td className="py-3 pr-3 whitespace-nowrap">
                              {audioSrc ? (
                                <audio controls autoPlay src={audioSrc} className="h-8 w-44" />
                              ) : interactionId ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      const blob = await telephonyService.fetchSarvamRecordingBlob(interactionId);
                                      const url = URL.createObjectURL(blob);
                                      setSarvamAudioUrls((prev) => ({ ...prev, [c._id]: url }));
                                    } catch (e) {
                                      toast.error(e?.response?.data?.message || "Recording not available");
                                    }
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/50 hover:bg-indigo-50 text-xs font-semibold text-indigo-700 cursor-pointer whitespace-nowrap"
                                >
                                  Play Audio
                                </button>
                              ) : (
                                <span className="text-xs text-slate-400">-</span>
                              )}
                            </td>
                            <td className="py-3 text-xs text-slate-600 max-w-md">
                              <div className="flex items-start justify-between gap-2">
                                <span className="line-clamp-2 text-slate-600">{previewText}</span>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    setSelectedTranscriptCall(c);
                                    if (!c.notes) {
                                      const iid = String(c.recordingUrl || c.callEventId || "").replace(/^sarvam:\/\//, "");
                                      if (iid) {
                                        setLoadingTranscript(true);
                                        try {
                                          const resp = await telephonyService.fetchSarvamTranscript(iid, c._id);
                                          const d = resp?.data || {};
                                          if (d.transcript || d.aiSummary || d.recordingUrl) {
                                            const merged = {
                                              ...c,
                                              notes: d.transcript || c.notes,
                                              aiSummary: d.aiSummary || c.aiSummary,
                                              recordingUrl: d.recordingUrl || c.recordingUrl,
                                            };
                                            setSelectedTranscriptCall(merged);
                                            setCalls((prev) =>
                                              prev.map((row) => (row._id === c._id ? merged : row))
                                            );
                                          }
                                        } catch {
                                          // Keep modal open even if transcript is unavailable
                                        } finally {
                                          setLoadingTranscript(false);
                                        }
                                      }
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer shrink-0 whitespace-nowrap"
                                >
                                  <FileText className="w-3 h-3 text-indigo-600" />
                                  View Transcript
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {selectedTranscriptCall && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Bot className="w-4 h-4 text-indigo-600" />
                      {selectedTranscriptCall.customerName || selectedTranscriptCall.customerPhone || "Call Conversation"}
                    </h3>
                    <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                      <span className="font-mono">{selectedTranscriptCall.customerPhone}</span>
                      <span>·</span>
                      <span>{formatVoiceDuration(selectedTranscriptCall.durationSeconds || selectedTranscriptCall.duration)}</span>
                      <span>·</span>
                      <span>
                        {selectedTranscriptCall.calledAt
                          ? new Date(selectedTranscriptCall.calledAt).toLocaleString()
                          : "-"}
                      </span>
                      {selectedTranscriptCall.aiAnalysis?.leadTemperature && (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold uppercase text-[10px]">
                          {selectedTranscriptCall.aiAnalysis.leadTemperature}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedTranscriptCall(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 overflow-y-auto space-y-4">
                  {/* Audio Player */}
                  {(() => {
                    const iid = String(
                      selectedTranscriptCall.recordingUrl || selectedTranscriptCall.callEventId || ""
                    ).replace(/^sarvam:\/\//, "");
                    const src = sarvamAudioUrls[selectedTranscriptCall._id];
                    if (!iid) return null;
                    return (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                        <span className="text-xs font-semibold text-slate-700">Call Recording</span>
                        {src ? (
                          <audio controls src={src} className="h-8 flex-1 max-w-sm" />
                        ) : (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const blob = await telephonyService.fetchSarvamRecordingBlob(iid);
                                const url = URL.createObjectURL(blob);
                                setSarvamAudioUrls((prev) => ({
                                  ...prev,
                                  [selectedTranscriptCall._id]: url,
                                }));
                              } catch (e) {
                                toast.error(e?.response?.data?.message || "Recording not available");
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            Load Recording
                          </button>
                        )}
                      </div>
                    );
                  })()}

                  {/* AI Summary */}
                  {(selectedTranscriptCall.aiAnalysis?.summary || selectedTranscriptCall.aiSummary) && (
                    <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-200/70 space-y-1">
                      <div className="text-[11px] font-bold uppercase text-indigo-700">AI Call Summary</div>
                      <p className="text-xs text-slate-800 leading-relaxed">
                        {selectedTranscriptCall.aiAnalysis?.summary || selectedTranscriptCall.aiSummary}
                      </p>
                    </div>
                  )}

                  {/* Full Conversation Transcript */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase text-slate-500">Full Conversation</span>
                      {selectedTranscriptCall.notes && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(selectedTranscriptCall.notes);
                            toast.success("Transcript copied");
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" /> Copy
                        </button>
                      )}
                    </div>

                    {loadingTranscript ? (
                      <div className="p-4 rounded-xl border border-slate-200 flex items-center justify-center gap-2 text-xs text-slate-500">
                        <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                        Loading full conversation transcript...
                      </div>
                    ) : selectedTranscriptCall.notes ? (
                      <div className="space-y-2">
                        {selectedTranscriptCall.notes
                          .split("\n")
                          .reduce((turns, rawLine) => {
                            const line = rawLine.trim();
                            if (!line) return turns;
                            const match = line.match(
                              /^(agent|assistant|bot|ananya|sarvam|user|customer|caller|human|turn)\s*:\s*(.*)$/i
                            );
                            if (match) {
                              turns.push({
                                speaker: match[1].trim(),
                                message: match[2].trim(),
                              });
                            } else if (turns.length > 0) {
                              turns[turns.length - 1].message += `\n${line}`;
                            } else {
                              turns.push({ speaker: "", message: line });
                            }
                            return turns;
                          }, [])
                          .map((turn, idx) => {
                            const isAgent = /^(agent|assistant|bot|ananya|sarvam)/i.test(turn.speaker);
                            return (
                              <div
                                key={idx}
                                className={`flex flex-col ${isAgent ? "items-start" : "items-end"}`}
                              >
                                <div
                                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed whitespace-pre-line ${
                                    isAgent
                                      ? "bg-slate-100 text-slate-800 rounded-tl-xs"
                                      : "bg-indigo-600 text-white rounded-tr-xs"
                                  }`}
                                >
                                  {turn.speaker && (
                                    <div
                                      className={`text-[10px] font-bold uppercase mb-0.5 ${
                                        isAgent ? "text-indigo-600" : "text-indigo-100"
                                      }`}
                                    >
                                      {turn.speaker}
                                    </div>
                                  )}
                                  {turn.message}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                        Transcript is not available for this call yet. Click <strong>Sync Previous Calls</strong> after the call finishes.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: SUPER ADMIN RESELLER PROVISIONING */}
      {activeTab === "reseller" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">SaaS Client Virtual Number Provisioning</h2>
              <p className="text-xs text-slate-500">
                Assign CallerDesk virtual numbers from your master reseller account and toggle Cloud Telephony / IVR add-ons per client.
              </p>
            </div>
            <button
              onClick={loadAdminOrgs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAdminOrgs ? "animate-spin" : ""}`} /> Refresh
            </button>
          </div>

          {providerOverview && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-slate-800 mr-1">CallerDesk Deskphones:</span>
                {(providerOverview.deskphones || []).length > 0 ? (
                  providerOverview.deskphones.map((d) => (
                    <button
                      key={d.didId || d.number}
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(d.number);
                        toast.success(`Copied ${d.number}`);
                      }}
                      className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 font-mono cursor-pointer"
                      title="Click to copy deskphone number"
                    >
                      {d.number} (ID: {d.didId})
                    </button>
                  ))
                ) : (
                  <span className="text-slate-500">None returned</span>
                )}
              </div>
              {providerOverview.profile?.balance !== undefined && (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-semibold">
                  Balance: {providerOverview.profile.balance}
                </span>
              )}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 bg-slate-50">
                <tr>
                  <th className="px-3 py-2">Organization</th>
                  <th className="px-3 py-2">Assigned Virtual Number</th>
                  <th className="px-3 py-2">Number Status</th>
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
                        placeholder="e.g. 08065754821"
                        onChange={(e) => {
                          const next = [...adminOrgs];
                          next[idx] = { ...org, virtualNumber: e.target.value };
                          setAdminOrgs(next);
                        }}
                        className="border border-slate-200 rounded-lg px-2.5 py-1 text-sm w-44"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={org.numberStatus || "assigned"}
                        onChange={(e) => {
                          const next = [...adminOrgs];
                          next[idx] = { ...org, numberStatus: e.target.value };
                          setAdminOrgs(next);
                        }}
                        className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white"
                      >
                        <option value="pending">Pending</option>
                        <option value="kyc_pending">KYC Pending</option>
                        <option value="available">Available</option>
                        <option value="assigned">Assigned</option>
                        <option value="suspended">Suspended</option>
                        <option value="released">Released</option>
                      </select>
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
