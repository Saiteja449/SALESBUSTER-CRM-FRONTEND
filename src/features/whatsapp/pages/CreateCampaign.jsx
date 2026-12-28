import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import {
  Send,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  AlertCircle,
  FileText,
  Users,
  Calendar,
  Sparkles,
  Zap,
  Clock,
  Layers,
  Phone,
  Radio,
  Search,
  Filter,
  X,
  HelpCircle,
  RotateCcw,
  Megaphone,
} from "lucide-react";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import { useLeads } from "../../leads/LeadsContext.jsx";
import CloudSettingsModal from "../components/CloudSettingsModal.jsx";
import MetaPaymentBanner, { EnablePaymentBadge } from "../components/MetaPaymentBanner.jsx";

const STEPS = [
  { id: 1, title: "Campaign Info", icon: Layers, desc: "Name & Purpose" },
  { id: 2, title: "Target Audience", icon: Users, desc: "Segments & Filters" },
  { id: 3, title: "Select Template", icon: FileText, desc: "Meta Approved" },
  { id: 4, title: "Variable Mapping", icon: Sparkles, desc: "Personalize Tags" },
  { id: 5, title: "Review & Launch", icon: Send, desc: "Schedule & Send" },
];

export default function CreateCampaign() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedTemplateId = searchParams.get("templateId");
  const { activeServices } = useLeads();

  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cloudStatus, setCloudStatus] = useState(null);
  const [checkingCloudStatus, setCheckingCloudStatus] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Step 1: Campaign details
  const [campaignName, setCampaignName] = useState("");

  // Step 2: Audience criteria
  const [includeDirectLeads, setIncludeDirectLeads] = useState(true);
  const [includeUploadedLeads, setIncludeUploadedLeads] = useState(true);
  const [audienceCriteria, setAudienceCriteria] = useState({
    filterType: "filtered",
    leadType: "all",
    leadStatus: [],
    services: [],
    cities: [],
    tags: [],
    dateRange: { start: "", end: "" },
    requireConsent: true,
  });
  const [audienceEstimate, setAudienceEstimate] = useState(null);
  const [estimating, setEstimating] = useState(false);
  const [availableBatches, setAvailableBatches] = useState([]);
  const [loadingBatches, setLoadingBatches] = useState(false);
  const [selectedBatchTag, setSelectedBatchTag] = useState("");

  // Step 3: Templates
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [templateSearch, setTemplateSearch] = useState("");
  const [templateCategoryFilter, setTemplateCategoryFilter] = useState("All");

  // Step 4: Variable mappings & Header media
  const [variableMappings, setVariableMappings] = useState([]);
  const [headerMediaUrl, setHeaderMediaUrl] = useState("");
  const [headerMediaName, setHeaderMediaName] = useState("");

  // Step 5: Rate & Launch & Scheduling Options
  const messagesPerSecond = 5;
  const [scheduleMode, setScheduleMode] = useState("immediate"); // "immediate" | "once" | "recurring"
  const [scheduledDate, setScheduledDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split("T")[0];
  });
  const [scheduledTime, setScheduledTime] = useState("10:00");
  const [recurringFrequency, setRecurringFrequency] = useState("daily"); // "daily" | "weekly" | "custom_dates"
  const [recurringDays, setRecurringDays] = useState([1, 2, 3, 4, 5]); // Mon-Fri
  const [customDatesList, setCustomDatesList] = useState([]);
  const [newDateInput, setNewDateInput] = useState("");
  const [preventDuplicateLeads, setPreventDuplicateLeads] = useState(true);
  const [scheduleEndDate, setScheduleEndDate] = useState("");

  useEffect(() => {
    checkCloudStatus();
    fetchTemplates();
    fetchBatches();
  }, []);

  const handleLeadGroupToggle = (nextDirect, nextUploaded) => {
    setIncludeDirectLeads(nextDirect);
    setIncludeUploadedLeads(nextUploaded);

    let nextLeadType = "none";
    if (nextDirect && nextUploaded) nextLeadType = "all";
    else if (nextUploaded) nextLeadType = "old_leads_only";
    else if (nextDirect) nextLeadType = "new_leads_only";

    if (!nextUploaded) {
      setSelectedBatchTag("");
    }

    setAudienceCriteria((prev) => ({
      ...prev,
      leadType: nextLeadType,
      tags: nextUploaded ? prev.tags : [],
    }));
  };

  const fetchBatches = async () => {
    setLoadingBatches(true);
    try {
      const res = await axios.get(API_ENDPOINTS.WHATSAPP_CLOUD.AUDIENCE_BATCHES);
      if (res.data?.success) {
        setAvailableBatches(res.data.data?.batches || []);
      }
    } catch (err) {
      console.error("Error loading audience batches:", err);
    } finally {
      setLoadingBatches(false);
    }
  };

  const checkCloudStatus = async (forceRefresh = false) => {
    setCheckingCloudStatus(true);
    try {
      const url = forceRefresh
        ? `${API_ENDPOINTS.WHATSAPP_CLOUD.STATUS}?refresh=true`
        : API_ENDPOINTS.WHATSAPP_CLOUD.STATUS;
      const res = await axios.get(url);
      if (res.data.success) {
        setCloudStatus(res.data.data);
        if (!res.data.data?.isConfigured) {
          setSettingsOpen(true);
        }
      }
    } catch (err) {
      console.error("Error checking Cloud API status:", err);
    } finally {
      setCheckingCloudStatus(false);
    }
  };

  useEffect(() => {
    if (templates.length > 0 && preselectedTemplateId) {
      const found = templates.find(
        (t) =>
          t.id === preselectedTemplateId ||
          t._id === preselectedTemplateId ||
          t.metaTemplateId === preselectedTemplateId
      );
      if (found) {
        handleSelectTemplate(found);
      }
    }
  }, [templates, preselectedTemplateId]);

  // Refresh batches when entering audience step
  useEffect(() => {
    if (currentStep === 2) {
      fetchBatches();
    }
  }, [currentStep]);

  // Re-estimate audience when criteria change
  useEffect(() => {
    if (currentStep === 2) {
      estimateAudienceCount();
    }
  }, [audienceCriteria, currentStep]);

  const fetchTemplates = async () => {
    try {
      const res = await axios.get(API_ENDPOINTS.WHATSAPP_CLOUD.TEMPLATES);
      if (res.data.success) {
        const approved = (res.data.data || []).filter(
          (t) => t.status === "APPROVED"
        );
        setTemplates(approved);
      }
    } catch (err) {
      console.error("Error loading templates:", err);
    } finally {
      setLoadingTemplates(false);
    }
  };

  const estimateAudienceCount = async () => {
    setEstimating(true);
    try {
      const res = await axios.post(
        API_ENDPOINTS.WHATSAPP_CLOUD.AUDIENCE_ESTIMATE,
        { audienceCriteria }
      );
      if (res.data.success) {
        setAudienceEstimate(res.data.data);
      }
    } catch (err) {
      console.error("Error estimating audience:", err);
    } finally {
      setEstimating(false);
    }
  };

  const handleSelectTemplate = (template) => {
    setSelectedTemplate(template);

    // Initialize mapping array based on template variables
    const initialMappings = (template.variableNames || []).map((paramIndex) => {
      let defaultField = "name";
      if (paramIndex === "2") defaultField = "service";
      if (paramIndex === "3") defaultField = "city";
      return {
        paramIndex,
        sourceType: "lead_field",
        fieldKey: defaultField,
        staticValue: "",
        fallback: paramIndex === "1" ? "Valued Customer" : "",
      };
    });

    setVariableMappings(initialMappings);
  };

  const handleUpdateMapping = (index, updates) => {
    setVariableMappings((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], ...updates };
      return copy;
    });
  };

  // Compute live rendered preview text for the WhatsApp previewer
  const getRenderedPreviewText = () => {
    if (!selectedTemplate) return "";
    const bodyComp = selectedTemplate.components?.find(
      (c) => c.type === "BODY"
    );
    if (!bodyComp || !bodyComp.text) return "";

    let rendered = bodyComp.text;
    const sampleValues = {
      name: "John Doe",
      service: "Premium Service",
      city: "Mumbai",
      phone: "+91 98765 43210",
      companyName: "SalesBuster AI",
      assignedTo: "Rahul Sharma",
    };

    variableMappings.forEach((m) => {
      let val = "";
      if (m.sourceType === "static_value") {
        val = m.staticValue || m.fallback || `{{${m.paramIndex}}}`;
      } else {
        val = sampleValues[m.fieldKey] || m.fallback || `{{${m.paramIndex}}}`;
      }
      rendered = rendered.replace(
        new RegExp(`\\{\\{${m.paramIndex}\\}\\}`, "g"),
        `*${val}*`
      );
    });

    return rendered;
  };

  const handleCreateAndLaunch = async (autoStart = false) => {
    setError("");

    if (!campaignName.trim()) {
      setError("Please provide a campaign name.");
      setCurrentStep(1);
      return;
    }

    if (!selectedTemplate) {
      setError("Please select an approved WhatsApp template.");
      setCurrentStep(3);
      return;
    }

    const resolvedTemplateId =
      selectedTemplate.id ||
      selectedTemplate._id ||
      selectedTemplate.metaTemplateId;

    if (!resolvedTemplateId) {
      setError("Selected template ID could not be determined. Please re-select the template.");
      setCurrentStep(3);
      return;
    }

    const isScheduled = scheduleMode !== "immediate";

    if (!isScheduled && audienceEstimate && audienceEstimate.eligibleCount === 0) {
      setError("Target audience has 0 eligible recipients right now for immediate launch.");
      setCurrentStep(2);
      return;
    }

    if (scheduleMode === "once" && !scheduledDate) {
      setError("Please select a valid scheduled date.");
      return;
    }

    if (
      scheduleMode === "recurring" &&
      recurringFrequency === "custom_dates" &&
      customDatesList.length === 0
    ) {
      setError("Please add at least one run date for specific dates scheduling.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: campaignName.trim(),
        templateId: resolvedTemplateId,
        template: selectedTemplate,
        variableMappings,
        audienceCriteria,
        headerMedia: headerMediaUrl
          ? {
              type: "IMAGE",
              url: headerMediaUrl.trim(),
              fileName: headerMediaName.trim() || undefined,
            }
          : undefined,
        messagesPerSecond: Number(messagesPerSecond) || 5,
        scheduleType:
          scheduleMode === "immediate"
            ? "immediate"
            : scheduleMode === "once"
            ? "once"
            : recurringFrequency === "custom_dates"
            ? "specific_dates"
            : "recurring",
        scheduledAt:
          scheduleMode === "once"
            ? new Date(`${scheduledDate}T${scheduledTime || "10:00"}:00`)
            : undefined,
        scheduledDates:
          scheduleMode === "recurring" && recurringFrequency === "custom_dates"
            ? customDatesList
            : [],
        recurringSchedule:
          scheduleMode === "recurring"
            ? {
                frequency: recurringFrequency,
                daysOfWeek: recurringDays,
                time: scheduledTime || "10:00",
                endDate: scheduleEndDate
                  ? new Date(`${scheduleEndDate}T23:59:59.999`)
                  : null,
              }
            : undefined,
        preventDuplicateLeads: preventDuplicateLeads !== false,
        dynamicAudience: true,
        autoStart: scheduleMode === "immediate" && !!autoStart,
      };

      const res = await axios.post(
        API_ENDPOINTS.WHATSAPP_CLOUD.CAMPAIGNS,
        payload
      );

      if (res.data.success) {
        const newCampaign = res.data.campaign;
        navigate(
          `/whatsapp/campaigns/${newCampaign?.id || newCampaign?._id || ""}`
        );
      }
    } catch (err) {
      console.error("Create campaign error:", err);
      setError(
        err.response?.data?.message ||
          "Failed to create campaign. Check template parameters."
      );
    } finally {
      setLoading(false);
    }
  };

  const filteredTemplates = templates.filter((t) => {
    const matchSearch =
      !templateSearch ||
      t.name?.toLowerCase().includes(templateSearch.toLowerCase()) ||
      t.components?.some((c) =>
        c.text?.toLowerCase().includes(templateSearch.toLowerCase())
      );
    const categoryStr =
      typeof t.category === "object" ? t.category?.name : t.category;
    const matchCat =
      templateCategoryFilter === "All" || categoryStr === templateCategoryFilter;
    return matchSearch && matchCat;
  });

  return (
    <div className="min-h-full bg-bg-main">
      <div className="p-4 sm:p-6 space-y-4 max-w-[1200px] mx-auto w-full">
       

        {/* Top Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-blue-500/15 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-[22px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.02em] leading-tight">
                Create WhatsApp Campaign
              </h1>
              <p className="text-[12.5px] text-[#64748B] dark:text-text-secondary mt-0.5">
                Reach your contacts with personalized messages
              </p>
            </div>
          </div>
        </header>

        {/* Cloud API Not Configured Banner */}
        {cloudStatus && !cloudStatus.isConfigured && (
          <div className="p-4 rounded-[16px] bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
            <div className="flex items-start gap-3">
              <Radio className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 animate-pulse" />
              <div>
                <h4 className="text-xs font-bold text-amber-900 dark:text-amber-200">
                  WhatsApp Cloud API is not connected
                </h4>
                <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-0.5">
                  Connect your Meta Business Account credentials to ensure templates load and campaigns can be dispatched.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white transition-all shadow-xs shrink-0 self-start sm:self-auto cursor-pointer"
            >
              Setup Cloud API
            </button>
          </div>
        )}

        {cloudStatus?.isConfigured && cloudStatus?.paymentStatus === "missing" && (
          <MetaPaymentBanner
            billingUrl={cloudStatus?.metaBillingUrl}
            wabaSettingsUrl={cloudStatus?.metaWabaSettingsUrl}
            errorMessage={cloudStatus?.paymentErrorMessage}
            onRecheck={() => checkCloudStatus(true)}
            rechecking={checkingCloudStatus}
          />
        )}

        {/* Stepper Wizard Bar */}
        <div className="bg-white dark:bg-bg-card px-4 py-3 rounded-[16px] border border-[#E2E8F0] dark:border-border-main shadow-[0_2px_10px_-2px_rgba(30,64,175,0.04)]">
          <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
            {STEPS.map((step, idx) => {
              const isDone = currentStep > step.id;
              const isCurrent = currentStep === step.id;

              return (
                <React.Fragment key={step.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (step.id < currentStep) setCurrentStep(step.id);
                    }}
                    className={`flex flex-col items-center gap-1 pb-1.5 border-b-[2.5px] min-w-[90px] transition-all ${
                      step.id < currentStep ? "cursor-pointer" : "cursor-default"
                    } ${
                      isCurrent
                        ? "border-[#2563EB] text-[#1D4ED8] dark:text-blue-400"
                        : isDone
                        ? "border-transparent text-[#334155] dark:text-text-primary"
                        : "border-transparent text-[#94A3B8]"
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold transition-all ${
                        isCurrent
                          ? "bg-[#2563EB] text-white shadow-[0_2px_6px_rgba(37,99,235,0.35)]"
                          : isDone
                          ? "bg-[#0B7D61] text-white"
                          : "bg-[#F1F5F9] dark:bg-bg-secondary text-[#64748B]"
                      }`}
                    >
                      {isDone ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : step.id}
                    </div>
                    <span className={`text-[11.5px] whitespace-nowrap ${isCurrent ? "font-bold" : "font-medium"}`}>
                      {step.title}
                    </span>
                  </button>
                  {idx < STEPS.length - 1 && (
                    <div className="hidden sm:block flex-1 h-[1.5px] bg-[#E2E8F0] dark:bg-border-main -mt-4" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-start gap-3 animate-fadeIn">
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="text-xs text-rose-700 dark:text-rose-300 font-medium leading-relaxed">
              {error}
            </div>
          </div>
        )}

        {/* Step Contents */}
        <div className="bg-white dark:bg-bg-card rounded-[16px] border border-[#E2E8F0] dark:border-border-main p-5 sm:p-6 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)]">
        {/* ================= STEP 1: CAMPAIGN INFO ================= */}
        {currentStep === 1 && (
          <div className="space-y-6 max-w-xl">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
                Campaign Information
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Give your WhatsApp campaign a clear, identifiable title to track results
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Campaign Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. March Product Launch Special"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                This name is only visible internally within your CRM team.
              </p>
            </div>
          </div>
        )}

        {/* ================= STEP 2: AUDIENCE BUILDER ================= */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
                  Target Audience Selection
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Select which leads should receive this broadcast
                </p>
              </div>

              {/* Estimate Badge */}
              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/80 flex items-center gap-3">
                <Users className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    {estimating ? (
                      <span className="animate-pulse">Calculating estimate...</span>
                    ) : (
                      <>
                        <span className="text-base text-blue-600 dark:text-blue-400">
                          {audienceEstimate?.eligibleCount || 0}
                        </span>{" "}
                        Eligible Recipients
                      </>
                    )}
                  </div>
                  {audienceEstimate?.optedOutCount > 0 && (
                    <div className="text-[10px] text-amber-600 dark:text-amber-400">
                      {audienceEstimate.optedOutCount} opted-out contacts excluded
                    </div>
                  )}
                  {audienceEstimate?.unconsentedCount > 0 && (
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      {audienceEstimate.unconsentedCount} non-consenting leads excluded
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Lead Type Checkboxes: Direct Leads & Uploaded Leads (Excel Leads) */}
            <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/20 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
                  Select Lead Group
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                      includeDirectLeads
                        ? "bg-blue-600/10 border-blue-500 text-slate-900 dark:text-white"
                        : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={includeDirectLeads}
                      onChange={(e) =>
                        handleLeadGroupToggle(e.target.checked, includeUploadedLeads)
                      }
                      className="mt-0.5 w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 dark:border-slate-600"
                    />
                    <div>
                      <div className="text-xs font-bold">Direct Leads</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        CRM leads from Ads, Website, WhatsApp, Calls, Manual Entry, etc.
                      </div>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                      includeUploadedLeads
                        ? "bg-blue-600/10 border-blue-500 text-slate-900 dark:text-white"
                        : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={includeUploadedLeads}
                      onChange={(e) =>
                        handleLeadGroupToggle(includeDirectLeads, e.target.checked)
                      }
                      className="mt-0.5 w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 dark:border-slate-600"
                    />
                    <div>
                      <div className="text-xs font-bold">Uploaded Leads (Excel Leads)</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Bulk contacts uploaded via Excel / CSV imports (including legacy Old Leads).
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {!includeDirectLeads && !includeUploadedLeads && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-700 dark:text-amber-300 font-medium">
                  Select <strong>Direct Leads</strong> and/or <strong>Uploaded Leads (Excel Leads)</strong> above to configure audience filters.
                </div>
              )}

              {/* Target Import Batch (Tag) — shown only when Uploaded Leads is checked */}
              {includeUploadedLeads && (
                <div className="pt-3 border-t border-blue-500/20">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <span>Target Import Batch (Tag)</span>
                      <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full">
                        Excel &amp; Legacy Batches
                      </span>
                    </label>
                    {selectedBatchTag && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBatchTag("");
                          setAudienceCriteria((prev) => ({ ...prev, tags: [] }));
                        }}
                        className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                      >
                        Clear Batch Filter
                      </button>
                    )}
                  </div>

                  {loadingBatches ? (
                    <div className="text-xs text-slate-400 py-2">Loading import batches...</div>
                  ) : availableBatches.length > 0 ? (
                    <select
                      value={selectedBatchTag}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedBatchTag(val);
                        setAudienceCriteria((prev) => ({
                          ...prev,
                          tags: val ? [val] : [],
                        }));
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border border-blue-300 dark:border-blue-700/60 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none shadow-xs"
                    >
                      <option value="">
                        -- All Uploaded Batches Combined --
                      </option>
                      {availableBatches.map((b) => (
                        <option key={b.batchTag} value={b.batchTag}>
                          🏷️ {b.batchTag} ({b.count} {b.count === 1 ? "lead" : "leads"})
                          {b.lastImported
                            ? ` • ${new Date(b.lastImported).toLocaleDateString()}`
                            : ""}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                      No import batches detected yet. All uploaded leads will be targeted.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Filter Controls — shown when at least one lead group is checked */}
            {(includeDirectLeads || includeUploadedLeads) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                {/* Status filter */}
                <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Lead Status
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                        {audienceCriteria.leadStatus.length > 0
                          ? `${audienceCriteria.leadStatus.length} selected`
                          : "All"}
                      </span>
                    </div>
                    {audienceCriteria.leadStatus.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setAudienceCriteria((prev) => ({ ...prev, leadStatus: [] }))
                        }
                        className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[
                      "New",
                      "Follow Up",
                      "Converted",
                      "Not Interested",
                      "Price Issue",
                      "Not Attended",
                      "Not Responding",
                      "Future Leads",
                      "DND",
                    ].map((status) => {
                      const active = audienceCriteria.leadStatus.includes(status);
                      return (
                        <label
                          key={status}
                          className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-all select-none ${
                            active
                              ? "bg-blue-600/10 border-blue-500 text-blue-700 dark:text-blue-300 font-semibold shadow-2xs"
                              : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-400/60"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={() => {
                              setAudienceCriteria((prev) => ({
                                ...prev,
                                leadStatus: active
                                  ? prev.leadStatus.filter((s) => s !== status)
                                  : [...prev.leadStatus, status],
                              }));
                            }}
                            className="w-3.5 h-3.5 rounded text-blue-600 focus:ring-blue-500 border-slate-300 dark:border-slate-600 shrink-0"
                          />
                          <span className="truncate">{status}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Services filter */}
                <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Service / Product
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                        {audienceCriteria.services.length > 0
                          ? `${audienceCriteria.services.length} selected`
                          : "All"}
                      </span>
                    </div>
                    {audienceCriteria.services.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setAudienceCriteria((prev) => ({ ...prev, services: [] }))
                        }
                        className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-0.5">
                    {(activeServices || ["General Enquiry"]).map((service, idx) => {
                      const serviceName =
                        typeof service === "string"
                          ? service
                          : service.name || service.code || "General Enquiry";
                      const serviceKey =
                        typeof service === "string"
                          ? service
                          : service.id || service._id || `svc_${idx}`;
                      const active = audienceCriteria.services.includes(serviceName);
                      return (
                        <label
                          key={serviceKey}
                          className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-all select-none ${
                            active
                              ? "bg-blue-600/10 border-blue-500 text-blue-700 dark:text-blue-300 font-semibold shadow-2xs"
                              : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-400/60"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={() => {
                              setAudienceCriteria((prev) => ({
                                ...prev,
                                services: active
                                  ? prev.services.filter((s) => s !== serviceName)
                                  : [...prev.services, serviceName],
                              }));
                            }}
                            className="w-3.5 h-3.5 rounded text-blue-600 focus:ring-blue-500 border-slate-300 dark:border-slate-600 shrink-0"
                          />
                          <span className="truncate">{serviceName}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Explicit Consent Requirement */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={audienceCriteria.requireConsent !== false}
                  onChange={(e) =>
                    setAudienceCriteria((prev) => ({
                      ...prev,
                      requireConsent: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 dark:border-slate-600"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Require Explicit WhatsApp Consent
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Only include leads with confirmed WhatsApp opt-in consent to ensure compliance with Meta messaging guidelines.
                  </p>
                </div>
              </label>
            </div>
          </div>
        )}

        {/* ================= STEP 3: SELECT TEMPLATE ================= */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
                  Select Approved WhatsApp Template
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Choose the pre-approved Meta template for this campaign
                </p>
              </div>

              {/* Template Search Bar */}
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search templates..."
                  value={templateSearch}
                  onChange={(e) => setTemplateSearch(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                />
                {templateSearch && (
                  <button
                    type="button"
                    onClick={() => setTemplateSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Category Filter Pills */}
            {!loadingTemplates && templates.length > 0 && (
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  {["All", "UTILITY", "MARKETING", "AUTHENTICATION"].map((cat) => {
                    const active = templateCategoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setTemplateCategoryFilter(cat)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? "bg-blue-600 text-white shadow-xs"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                        }`}
                      >
                        {cat === "All" ? "All Categories" : cat}
                      </button>
                    );
                  })}
                </div>
                {selectedTemplate && (
                  <div className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1.5 bg-blue-500/10 px-3 py-1.5 rounded-xl border border-blue-500/20">
                    <Check className="w-3.5 h-3.5" />
                    <span>Selected: {selectedTemplate.name}</span>
                  </div>
                )}
              </div>
            )}

            {loadingTemplates ? (
              <div className="py-12 text-center text-slate-400 text-xs animate-pulse">
                Loading approved templates...
              </div>
            ) : filteredTemplates.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700">
                <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                <p className="text-xs text-slate-700 dark:text-slate-300 font-bold mb-1">
                  No matching approved templates found
                </p>
                <p className="text-xs text-slate-500 mb-3">
                  {templateSearch
                    ? "Try clearing the search term."
                    : "Please visit the Templates section to create or sync your Meta templates."}
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/whatsapp/templates")}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white cursor-pointer"
                >
                  Go to Templates
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTemplates.map((template, idx) => {
                  const tId =
                    template._id ||
                    template.id ||
                    template.metaTemplateId ||
                    `tpl_${idx}`;
                  const selectedId =
                    selectedTemplate?._id ||
                    selectedTemplate?.id ||
                    selectedTemplate?.metaTemplateId;
                  const isSelected = selectedId === tId;
                  const body =
                    template.components?.find((c) => c.type === "BODY")?.text || "";

                  return (
                    <div
                      key={tId}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleSelectTemplate(template)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleSelectTemplate(template);
                        }
                      }}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between group ${
                        isSelected
                          ? "border-blue-600 bg-blue-50/40 dark:bg-blue-950/25 ring-2 ring-blue-600 shadow-sm"
                          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/30 hover:border-blue-400 hover:shadow-sm"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400">
                              {typeof template.category === "object"
                                ? template.category?.name
                                : template.category || "UTILITY"}
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium">
                              {template.variableCount || 0} vars
                            </span>
                          </div>
                          {/* Radio Selection Indicator */}
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all shrink-0 ${
                              isSelected
                                ? "bg-blue-600 border-blue-600 text-white"
                                : "border-slate-300 dark:border-slate-600 group-hover:border-blue-500"
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3" />}
                          </span>
                        </div>

                        <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-2 truncate">
                          {template.name}
                        </h4>
                        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80">
                          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                            {body || "No message body preview."}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                        <span className="text-[10px] font-medium text-slate-400">
                          {template.language || "en_US"}
                        </span>
                        <span
                          className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors flex items-center gap-1 ${
                            isSelected
                              ? "bg-blue-600 text-white"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 group-hover:bg-blue-600 group-hover:text-white"
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <Check className="w-3 h-3" /> Selected
                            </>
                          ) : (
                            "Select Template"
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= STEP 4: VARIABLE MAPPING & PREVIEW ================= */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
                Map Template Variables
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Connect template dynamic tags ({"{{1}}"}, {"{{2}}"}) to CRM lead fields
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Mappings Form */}
              <div className="lg:col-span-7 space-y-4">
                {/* Header image attachment if applicable */}
                {selectedTemplate?.components?.some((c) => c.type === "HEADER") && (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Header Media URL (Optional Image/Banner)
                    </label>
                    <input
                      type="url"
                      placeholder="https://your-domain.com/banner.jpg"
                      value={headerMediaUrl}
                      onChange={(e) => setHeaderMediaUrl(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}

                {variableMappings.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 dark:bg-slate-800/30 rounded-xl">
                    This template does not require any dynamic variables.
                  </div>
                ) : (
                  variableMappings.map((mapping, idx) => (
                    <div
                      key={mapping.paramIndex}
                      className="p-4 rounded-xl bg-slate-50/60 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2.5 py-0.5 rounded-md">
                          Tag {"{{" + mapping.paramIndex + "}}"}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateMapping(idx, {
                                sourceType: "lead_field",
                              })
                            }
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md cursor-pointer ${
                              mapping.sourceType === "lead_field"
                                ? "bg-blue-600 text-white"
                                : "text-slate-400"
                            }`}
                          >
                            CRM Field
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateMapping(idx, {
                                sourceType: "static_value",
                              })
                            }
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md cursor-pointer ${
                              mapping.sourceType === "static_value"
                                ? "bg-blue-600 text-white"
                                : "text-slate-400"
                            }`}
                          >
                            Custom Static
                          </button>
                        </div>
                      </div>

                      {mapping.sourceType === "lead_field" ? (
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">
                              Lead Field
                            </label>
                            <select
                              value={mapping.fieldKey}
                              onChange={(e) =>
                                handleUpdateMapping(idx, {
                                  fieldKey: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 outline-none"
                            >
                              <option value="name">Lead Full Name</option>
                              <option value="service">Service / Product</option>
                              <option value="city">City / Location</option>
                              <option value="phone">Phone Number</option>
                              <option value="email">Email</option>
                              <option value="assignedTo">Assigned Sales Rep</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">
                              Fallback Value
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. Valued Customer"
                              value={mapping.fallback}
                              onChange={(e) =>
                                handleUpdateMapping(idx, {
                                  fallback: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 outline-none"
                            />
                          </div>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">
                            Static Text Value
                          </label>
                          <input
                            type="text"
                            placeholder="Enter text to insert for every recipient..."
                            value={mapping.staticValue}
                            onChange={(e) =>
                              handleUpdateMapping(idx, {
                                staticValue: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 outline-none"
                          />
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Right Column: Live WhatsApp Chat Bubble Previewer */}
              <div className="lg:col-span-5">
                <div className="sticky top-6 p-4 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                    <span>Live WhatsApp Simulation</span>
                  </div>

                  {/* Bubble */}
                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md space-y-2">
                    {headerMediaUrl && (
                      <div className="w-full h-32 rounded-xl bg-slate-200 dark:bg-slate-700 overflow-hidden mb-2">
                        <img
                          src={headerMediaUrl}
                          alt="Banner Preview"
                          className="w-full h-full object-cover"
                          onError={(e) => (e.target.style.display = "none")}
                        />
                      </div>
                    )}
                    <div className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line font-sans">
                      {getRenderedPreviewText() || "Select a template to preview."}
                    </div>
                    <div className="text-[10px] text-slate-400 text-right">
                      12:00 PM ✓✓
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-2 block text-center">
                    Simulated using sample lead: John Doe
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= STEP 5: REVIEW & LAUNCH ================= */}
        {currentStep === 5 && (
          <div className="space-y-6 max-w-xl">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
                Scheduling &amp; Launch Options
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Review your campaign details and launch immediately to eligible leads, or save as a draft.
              </p>
            </div>

            {/* Scheduling Mode Cards */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Dispatch Schedule Mode
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* 1. Immediate */}
                <div
                  onClick={() => setScheduleMode("immediate")}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                    scheduleMode === "immediate"
                      ? "border-blue-600 bg-blue-50/60 dark:bg-blue-950/30 ring-2 ring-blue-500/20"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <Zap
                      className={`w-4 h-4 ${
                        scheduleMode === "immediate"
                          ? "text-blue-600 dark:text-blue-400"
                          : "text-slate-400"
                      }`}
                    />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      Immediate
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    Launch now to currently eligible leads at safe throttle speed.
                  </p>
                </div>

                {/* 2. One-Time Schedule */}
                <div
                  onClick={() => setScheduleMode("once")}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                    scheduleMode === "once"
                      ? "border-blue-600 bg-blue-50/60 dark:bg-blue-950/30 ring-2 ring-blue-500/20"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <Clock
                      className={`w-4 h-4 ${
                        scheduleMode === "once"
                          ? "text-blue-600 dark:text-blue-400"
                          : "text-slate-400"
                      }`}
                    />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      Schedule Once
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    Run once on a specific future date and time.
                  </p>
                </div>

                {/* 3. Recurring / Multi-Date */}
                <div
                  onClick={() => setScheduleMode("recurring")}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                    scheduleMode === "recurring"
                      ? "border-blue-600 bg-blue-50/60 dark:bg-blue-950/30 ring-2 ring-blue-500/20"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <Calendar
                      className={`w-4 h-4 ${
                        scheduleMode === "recurring"
                          ? "text-blue-600 dark:text-blue-400"
                          : "text-slate-400"
                      }`}
                    />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      Recurring Checks
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    Check on dates & message matching status/service leads.
                  </p>
                </div>
              </div>
            </div>

            {/* Configuration for Schedule Once */}
            {scheduleMode === "once" && (
              <div className="p-4 rounded-2xl bg-blue-50/40 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/50 space-y-3.5 animate-fadeIn">
                <div className="flex items-center gap-2 text-xs font-bold text-blue-700 dark:text-blue-300">
                  <Clock className="w-4 h-4" />
                  <span>One-Time Scheduled Launch Date & Time</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      Target Date *
                    </label>
                    <input
                      type="date"
                      min={new Date().toISOString().split("T")[0]}
                      value={scheduledDate}
                      onChange={(e) => setScheduledDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      Execution Time *
                    </label>
                    <input
                      type="time"
                      value={scheduledTime}
                      onChange={(e) => setScheduledTime(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                    />
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  ⚡ When the scheduled time arrives, SalesBuster checks for all leads matching your selected Status and Service and starts broadcasting.
                </p>
              </div>
            )}

            {/* Configuration for Recurring / Multi-Date Check */}
            {scheduleMode === "recurring" && (
              <div className="p-4 rounded-2xl bg-blue-50/40 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/50 space-y-4 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-700 dark:text-blue-300">
                    <Calendar className="w-4 h-4" />
                    <span>Recurring Schedule Configuration</span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-200 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200">
                    Dynamic Check on Run Dates
                  </span>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1.5">
                    Run Frequency
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: "daily", label: "Every Day" },
                      { id: "weekly", label: "Weekly on Days" },
                      { id: "custom_dates", label: "Specific Run Dates" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setRecurringFrequency(f.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          recurringFrequency === f.id
                            ? "bg-blue-600 text-white shadow-xs font-bold"
                            : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {recurringFrequency === "weekly" && (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1.5">
                      Select Days to Run
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { day: 1, label: "Mon" },
                        { day: 2, label: "Tue" },
                        { day: 3, label: "Wed" },
                        { day: 4, label: "Thu" },
                        { day: 5, label: "Fri" },
                        { day: 6, label: "Sat" },
                        { day: 0, label: "Sun" },
                      ].map((item) => {
                        const active = recurringDays.includes(item.day);
                        return (
                          <button
                            key={item.day}
                            type="button"
                            onClick={() => {
                              setRecurringDays((prev) =>
                                active
                                  ? prev.filter((d) => d !== item.day)
                                  : [...prev, item.day]
                              );
                            }}
                            className={`w-9 h-9 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              active
                                ? "bg-blue-600 text-white shadow-xs"
                                : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500"
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {recurringFrequency === "custom_dates" && (
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                      Add Target Dates to Run
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="date"
                        min={new Date().toISOString().split("T")[0]}
                        value={newDateInput}
                        onChange={(e) => setNewDateInput(e.target.value)}
                        className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (newDateInput && !customDatesList.includes(newDateInput)) {
                            setCustomDatesList((prev) => [...prev, newDateInput].sort());
                            setNewDateInput("");
                          }
                        }}
                        className="px-3.5 py-2 text-xs font-bold rounded-xl bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                      >
                        + Add Date
                      </button>
                    </div>

                    {customDatesList.length > 0 ? (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {customDatesList.map((d) => (
                          <span
                            key={d}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                          >
                            <span>📅 {d}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setCustomDatesList((prev) =>
                                  prev.filter((item) => item !== d)
                                )
                              }
                              className="text-blue-600 dark:text-blue-400 hover:text-rose-600 ml-1 font-bold cursor-pointer"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-400 italic">
                        No specific dates added yet. Pick a date above and click &quot;+ Add Date&quot;.
                      </p>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      Check Time of Day *
                    </label>
                    <input
                      type="time"
                      value={scheduledTime}
                      onChange={(e) => setScheduledTime(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      End Date (Optional)
                    </label>
                    <input
                      type="date"
                      min={new Date().toISOString().split("T")[0]}
                      value={scheduleEndDate}
                      onChange={(e) => setScheduleEndDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-blue-200/60 dark:border-blue-800/40">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preventDuplicateLeads}
                      onChange={(e) => setPreventDuplicateLeads(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 dark:border-slate-600 mt-0.5"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Prevent Duplicate Sends to Same Lead (Recommended)
                      </span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        On each scheduled check, automatically skip contacts that were already sent this campaign in earlier checks. Only newly matching leads will receive the WhatsApp template.
                      </p>
                    </div>
                  </label>
                </div>
              </div>
            )}

            {/* Campaign Summary Card */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Campaign Name:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {campaignName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Schedule Mode:</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {scheduleMode === "immediate"
                    ? "Immediate Dispatch"
                    : scheduleMode === "once"
                    ? `Scheduled Once (${scheduledDate} at ${scheduledTime})`
                    : `Recurring (${recurringFrequency === 'daily' ? 'Daily' : recurringFrequency === 'weekly' ? 'Weekly' : `${customDatesList.length} Selected Dates`} at ${scheduledTime})`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Target Lead Status:</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {audienceCriteria.leadStatus.length > 0
                    ? audienceCriteria.leadStatus.join(", ")
                    : "All Statuses"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Target Services:</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {audienceCriteria.services.length > 0
                    ? audienceCriteria.services.join(", ")
                    : "All Services"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Current Matching Leads:</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {audienceEstimate?.eligibleCount || 0} Leads
                  {scheduleMode !== "immediate" && " (re-checked on run dates)"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Template:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {selectedTemplate?.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Consent Requirement:</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {audienceCriteria.requireConsent !== false ? "Enforced (Opt-in only)" : "All Selected"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Wizard Footer Nav Buttons */}
        <div className="flex items-center justify-between pt-6 border-t border-[#F1F5F9] dark:border-border-main mt-6">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={() => setCurrentStep(currentStep - 1)}
              className="px-4 py-2 rounded-xl text-[12px] font-semibold border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-main text-[#334155] dark:text-text-primary hover:bg-[#F8FAFC] transition-colors cursor-pointer"
            >
              Previous
            </button>
          ) : (
            <div />
          )}

          {currentStep < 5 ? (
            <button
              type="button"
              onClick={() => {
                if (currentStep === 1 && !campaignName.trim()) {
                  setError("Please enter a campaign name.");
                  return;
                }
                if (currentStep === 3 && !selectedTemplate) {
                  setError("Please select a template.");
                  return;
                }
                setError("");
                setCurrentStep(currentStep + 1);
              }}
              className="px-5 py-2 rounded-xl text-[12px] font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-all shadow-[0_2px_8px_rgba(37,99,235,0.28)] flex items-center gap-1.5 cursor-pointer"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleCreateAndLaunch(false)}
                className="px-4 py-2 rounded-xl text-[12px] font-semibold border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-main text-[#334155] dark:text-text-primary hover:bg-[#F8FAFC] transition-colors cursor-pointer"
              >
                Save Draft
              </button>

              {cloudStatus?.paymentStatus === "missing" && (
                <EnablePaymentBadge billingUrl={cloudStatus?.metaBillingUrl} />
              )}

              <button
                type="button"
                disabled={loading || cloudStatus?.paymentStatus === "missing"}
                title={
                  cloudStatus?.paymentStatus === "missing"
                    ? "Enable payment in Meta Business Manager before running or scheduling campaigns"
                    : undefined
                }
                onClick={() => handleCreateAndLaunch(true)}
                className="px-5 py-2 rounded-xl text-[12px] font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-all shadow-[0_2px_8px_rgba(37,99,235,0.28)] flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {scheduleMode === "immediate" ? (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>{loading ? "Launching..." : "Launch Now"}</span>
                  </>
                ) : (
                  <>
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{loading ? "Scheduling..." : "Schedule Campaign"}</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Cloud Settings Modal */}
      <CloudSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onUpdated={async () => {
          await checkCloudStatus();
          fetchTemplates();
        }}
      />
      </div>
    </div>
  );
}
