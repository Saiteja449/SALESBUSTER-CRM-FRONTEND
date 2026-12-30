import React, { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Plus,
  Search,
  Edit2,
  Eye,
  X,
  Info,
  User,
  Phone,
  PhoneCall,
  Calendar,
  Clock,
  ExternalLink,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  FileSpreadsheet,
  Download,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  PhoneMissed,
  XCircle,
  DollarSign,
  Ban,
  RotateCcw,
  Filter,
  Check,
  Copy,
  RefreshCw,
  Inbox,
  UserCheck,
  Users,
  Building,
  ShieldCheck,
  Upload,
  Globe,
  MessageCircle,
  Mail,
  CalendarClock,
  CalendarX,
  GripVertical,
} from "lucide-react";
import axios from "axios";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import { useLeads } from "../LeadsContext.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";
import ImportLeadsModal from "../components/ImportLeadsModal.jsx";
import {
  formatDate,
  formatTime,
  formatDateTime,
  getStageColor,
  getServiceColor,
  getStatusColor,
  getSourceColor,
  filterLeads,
  normalizeServices,
  getRepName,
  exportToCSV,
  getLocalTodayDateString,
} from "../../../shared/lib/helpers.js";

// Helper components for UI
const Badge = ({ children, colorClass, className = "" }) => (
  <span
    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${colorClass} ${className}`}
  >
    {children}
  </span>
);

export default function Leads() {
  const navigate = useNavigate();
  const { statusParam } = useParams();
  const scrollContainerRef = useRef(null);

  const handleScroll = (direction) => {
    if (scrollContainerRef.current) {
      const scrollAmount = 250;
      scrollContainerRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  const {
    addLead,
    updateLead,
    deleteLead,
    activeServices = [],
    qualificationFields,
  } = useLeads();
  const { allUsers, currentUser, isAuthenticated } = useAuth();

  const isSalesRep =
    currentUser?.role === "Sales Representative" ||
    currentUser?.role === "sales person" ||
    currentUser?.role === "sales_person";
  const isSalesManager =
    String(currentUser?.role || "").trim().toLowerCase() === "sales manager";

  const paramToTab = {
    new: "New",
    missedcalls: "MissedCalls",
    todayfollowups: "TodayFollowup",
    upcomingfollowups: "UpcomingFollowup",
    notattended: "NotAttended",
    notresponding: "NotResponding",
    converted: "Converted",
    lost: "Lost",
    priceissue: "PriceIssue",
    notinterested: "NotInterested",
    futureleads: "FutureLeads",
    dnd: "DND",
    others: "Others",
    oldleads: "OldLeads",
  };

  const tabToParam = {
    New: "new",
    MissedCalls: "missedcalls",
    TodayFollowup: "todayfollowups",
    UpcomingFollowup: "upcomingfollowups",
    NotAttended: "notattended",
    NotResponding: "notresponding",
    Converted: "converted",
    Lost: "lost",
    PriceIssue: "priceissue",
    NotInterested: "notinterested",
    FutureLeads: "futureleads",
    DND: "dnd",
    Others: "others",
    OldLeads: "oldleads",
  };

  const [search, setSearch] = useState("");
  const [service, setService] = useState("All");
  const [salesperson, setSalesperson] = useState("All");
  const [status, setStatus] = useState("All");

  const leadTypeTab = paramToTab[statusParam?.toLowerCase()] || "New";

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [paginatedLeads, setPaginatedLeads] = useState([]);
  const [totalLeadsCount, setTotalLeadsCount] = useState(0);
  const [tabCounts, setTabCounts] = useState({});
  const [triggerFetch, setTriggerFetch] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);
  const [copiedPhoneId, setCopiedPhoneId] = useState(null);
  const [selectedLeadIds, setSelectedLeadIds] = useState(() => new Set());
  const [bulkAssignee, setBulkAssignee] = useState("");
  const [isBulkAssigning, setIsBulkAssigning] = useState(false);
  const [bulkNotice, setBulkNotice] = useState(null);

  const defaultFormFields = {
    name: "",
    phone: "",
    email: "",
    source: "Manual Entry",
    service: activeServices?.[0]?.code || "General Enquiry",
    assignedTo: isSalesRep
      ? currentUser?.id || currentUser?._id || "Unassigned"
      : "Unassigned",
    nextFollowUp: getLocalTodayDateString(),
    followupTime: "11:00",
    followupType: "Call",
    status: "New",
    leadType: "Client",
    notes: "",
  };

  const [formFields, setFormFields] = useState(defaultFormFields);
  const [formError, setFormError] = useState("");
  const [deleteId, setDeleteId] = useState(null);
  const [othersDropdownOpen, setOthersDropdownOpen] = useState(false);
  const othersDropdownRef = useRef(null);

  const DEFAULT_TAB_ORDER = [
    "OldLeads",
    "New",
    "MissedCalls",
    "NotAttended",
    "TodayFollowup",
    "UpcomingFollowup",
    "NotResponding",
  ];

  const tabOrderStorageKey = useMemo(() => {
    const uid = currentUser?.id || currentUser?._id || "anon";
    const oid = currentUser?.organizationId || currentUser?.orgId || "default";
    return `salesbuster_leads_tab_order_${oid}_${uid}`;
  }, [currentUser]);

  const [tabOrder, setTabOrder] = useState(DEFAULT_TAB_ORDER);
  const [draggedTab, setDraggedTab] = useState(null);
  const [dragOverTab, setDragOverTab] = useState(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(tabOrderStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((k) => DEFAULT_TAB_ORDER.includes(k));
          const missing = DEFAULT_TAB_ORDER.filter((k) => !valid.includes(k));
          setTabOrder([...valid, ...missing]);
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setTabOrder(DEFAULT_TAB_ORDER);
  }, [tabOrderStorageKey]);

  const reorderTabs = (fromName, toName) => {
    if (!fromName || !toName || fromName === toName) return;
    setTabOrder((prev) => {
      const next = [...prev];
      const fromIdx = next.indexOf(fromName);
      const toIdx = next.indexOf(toName);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      try {
        localStorage.setItem(tabOrderStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (othersDropdownRef.current && !othersDropdownRef.current.contains(e.target)) {
        setOthersDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isTabOrderCustom = useMemo(
    () => DEFAULT_TAB_ORDER.some((k, i) => tabOrder[i] !== k),
    [tabOrder]
  );

  const resetTabOrder = () => {
    setTabOrder(DEFAULT_TAB_ORDER);
    try {
      localStorage.removeItem(tabOrderStorageKey);
    } catch {
      // ignore storage errors
    }
  };

  const rawTabsData = [
    { name: "OldLeads", label: "Uploaded Data", count: tabCounts.OldLeads || 0 },
    { name: "New", label: "New Leads", count: tabCounts.New || 0 },
    {
      name: "MissedCalls",
      label: "Missed Calls",
      count: tabCounts.MissedCalls || 0,
    },
    {
      name: "NotAttended",
      label: "Not Attended",
      count: tabCounts.NotAttended || 0,
    },
    {
      name: "TodayFollowup",
      label: "Today Followups",
      count: tabCounts.TodayFollowup || 0,
    },
    {
      name: "UpcomingFollowup",
      label: "Upcoming Followups",
      count: tabCounts.UpcomingFollowup || 0,
    },
    {
      name: "NotResponding",
      label: "Not Responding",
      count: tabCounts.NotResponding || 0,
    },
  ];

  const tabsData = useMemo(() => {
    const map = new Map(rawTabsData.map((t) => [t.name, t]));
    return tabOrder.map((key) => map.get(key)).filter(Boolean);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabOrder, tabCounts]);

  const othersTabs = [
    { name: "Converted", label: "Converted", count: tabCounts.Converted || 0 },
    { name: "PriceIssue", label: "Price Issue", count: tabCounts.PriceIssue || 0 },
    { name: "NotInterested", label: "Not Interested", count: tabCounts.NotInterested || 0 },
    { name: "FutureLeads", label: "Future Leads", count: tabCounts.FutureLeads || 0 },
    { name: "DND", label: "DND", count: tabCounts.DND || 0 },
  ];
  const othersTotalCount = othersTabs.reduce((sum, t) => sum + (t.count || 0), 0);
  const activeOtherTab = othersTabs.find((t) => t.name === leadTypeTab);
  const isOthersActive = Boolean(activeOtherTab) || leadTypeTab === "Others" || leadTypeTab === "Lost";

  const sources = [
    "Email",
    "WhatsApp",
    "Instagram",
    "Meta Ads",
    "Google Ads",
    "YouTube",
    "Justdial",
    "LinkedIn Ads",
    "Website Form",
    "Website Chat",
    "Call",
    "Manual Entry",
    "Mobile App",
    "Excel Import",
    "Excel Imports",
  ];

  const todayStr = useMemo(() => getLocalTodayDateString(), []);

  // Fetch paginated leads
  useEffect(() => {
    let isCancelled = false;

    const fetchLeads = async () => {
      if (!isAuthenticated || !currentUser) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      setFetchError("");
      try {
        const queryParams = new URLSearchParams({
          page,
          limit: rowsPerPage,
          search,
          service,
          salesperson,
          salespersonId: salesperson !== "All" ? salesperson : "",
          status,
          leadTypeTab,
          currentUserRole: currentUser?.role || "",
          currentUserName: currentUser?.name || "",
          currentUserId: currentUser?.id || currentUser?._id || "",
          clientDate: getLocalTodayDateString(),
        });
        const res = await axios.get(
          `${API_ENDPOINTS.LEADS.BASE}/paginated?${queryParams}`,
        );
        if (!isCancelled) {
          setPaginatedLeads(res.data.leads || []);
          setTotalLeadsCount(res.data.totalCount || 0);
          setTabCounts(res.data.tabCounts || {});
        }
      } catch (error) {
        if (!isCancelled) {
          console.error("Error fetching paginated leads:", error);
          setFetchError(
            error.response?.data?.message ||
              "Failed to load leads directory. Please check your connection and retry.",
          );
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    if (currentUser) {
      fetchLeads();
    }

    return () => {
      isCancelled = true;
    };
  }, [
    page,
    rowsPerPage,
    search,
    service,
    salesperson,
    status,
    leadTypeTab,
    currentUser,
    triggerFetch,
  ]);

  useEffect(() => {
    sessionStorage.setItem(
      "lastLeadsPath",
      `/leads/${tabToParam[leadTypeTab] || "new"}`,
    );
  }, [leadTypeTab]);

  // Clear bulk selection when visible page or filters change
  useEffect(() => {
    setSelectedLeadIds(new Set());
  }, [page, rowsPerPage, search, service, salesperson, status, leadTypeTab]);

  const assignableReps = useMemo(
    () =>
      (allUsers || []).filter(
        (rep) => !rep.seatAccessPaused && rep.status !== "inactive",
      ),
    [allUsers],
  );

  const pageLeadIds = useMemo(
    () => paginatedLeads.map((l) => l.id || l._id).filter(Boolean),
    [paginatedLeads],
  );

  const allPageSelected =
    pageLeadIds.length > 0 &&
    pageLeadIds.every((id) => selectedLeadIds.has(id));
  const somePageSelected =
    pageLeadIds.some((id) => selectedLeadIds.has(id)) && !allPageSelected;

  const toggleLeadSelection = (id) => {
    setSelectedLeadIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAllOnPage = () => {
    setSelectedLeadIds((prev) => {
      if (allPageSelected) {
        return new Set();
      }
      return new Set(pageLeadIds);
    });
  };

  const clearLeadSelection = () => {
    setSelectedLeadIds(new Set());
    setBulkAssignee("");
  };

  const handleBulkAssign = async () => {
    if (!isSalesManager || selectedLeadIds.size === 0 || !bulkAssignee) return;
    setIsBulkAssigning(true);
    setBulkNotice(null);
    try {
      const leadIds = Array.from(selectedLeadIds);
      const res = await axios.patch(API_ENDPOINTS.LEADS.BULK_ASSIGN, {
        leadIds,
        assignedTo: bulkAssignee,
      });
      if (res.data?.success) {
        const repLabel =
          bulkAssignee === "Unassigned"
            ? "Unassigned"
            : getRepName(bulkAssignee, allUsers);
        setBulkNotice({
          type: "success",
          message:
            res.data.message ||
            `Assigned ${leadIds.length} lead${leadIds.length === 1 ? "" : "s"} to ${repLabel}.`,
        });
        setSelectedLeadIds(new Set());
        setBulkAssignee("");
        setTriggerFetch((prev) => prev + 1);
      }
    } catch (error) {
      console.error("Error bulk assigning leads:", error);
      setBulkNotice({
        type: "error",
        message:
          error.response?.data?.message ||
          "Failed to assign selected leads. Please try again.",
      });
    } finally {
      setIsBulkAssigning(false);
    }
  };

  const isAll = rowsPerPage === "All" || rowsPerPage === "all";
  const effectiveLimit = isAll ? totalLeadsCount || 1 : Number(rowsPerPage);
  const totalPages = isAll
    ? 1
    : Math.max(1, Math.ceil(totalLeadsCount / effectiveLimit));

  // Show the "Next Follow-up" column only on follow-up tabs
  const showFollowUpColumn =
    leadTypeTab === "TodayFollowup" || leadTypeTab === "UpcomingFollowup";

  // Filter state indicators
  const hasActiveFilters = Boolean(
    search.trim() !== "" ||
    service !== "All" ||
    salesperson !== "All" ||
    status !== "All",
  );

  const handleResetFilters = () => {
    setSearch("");
    setService("All");
    setSalesperson("All");
    setStatus("All");
    setPage(0);
  };

  const handleOpenAdd = () => {
    setFormFields({
      ...defaultFormFields,
      service: activeServices?.[0]?.code || "General Enquiry",
      nextFollowUp: getLocalTodayDateString(),
      followupTime: "11:00",
      assignedTo: isSalesRep
        ? currentUser?.id || currentUser?._id || "Unassigned"
        : "Unassigned",
    });
    setFormError("");
    setAddOpen(true);
  };

  const handleSaveAdd = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!formFields.name || !formFields.phone || !formFields.service) {
      const msg =
        "Please fill in required fields: Customer Name, Phone, and at least one Service.";
      setFormError(msg);
      return;
    }
    if (
      formFields.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formFields.email)
    ) {
      const msg = "Please enter a valid email address.";
      setFormError(msg);
      return;
    }
    const toSave = { ...formFields, status: formFields.status || "New" };
    if (toSave.status === "Follow Up" && !toSave.nextFollowUp) {
      toSave.nextFollowUp = getLocalTodayDateString();
    }
    try {
      await addLead(toSave, currentUser?.name || "System");
      setAddOpen(false);
      setTriggerFetch((prev) => prev + 1);
    } catch (error) {
      const errMsg =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Failed to add lead. Please try again.";
      setFormError(errMsg);
    }
  };

  const handleImportSuccess = () => {
    setTriggerFetch((prev) => prev + 1);
    setPage(0);
    navigate("/leads/oldleads");
  };

  const handleOpenEdit = (lead) => {
    setSelectedLead(lead);
    let currentAssignee = lead.assignedTo || "Unassigned";
    const foundUser = (allUsers || []).find(
      (u) =>
        u.id === currentAssignee ||
        u._id === currentAssignee ||
        u.name?.toLowerCase() === currentAssignee?.toLowerCase(),
    );
    if (foundUser) {
      currentAssignee = foundUser.id || foundUser._id;
    }

    setFormFields({
      name: lead.name,
      phone: lead.phone,
      email: lead.email || "",
      source: lead.source,
      service: normalizeServices(lead.service),
      assignedTo: currentAssignee,
      nextFollowUp: lead.nextFollowUp || getLocalTodayDateString(),
      followupTime: lead.followupTime || "11:00",
      followupType: lead.followupType || "Call",
      status: lead.status || "New",
      leadType: lead.leadType || "Client",
      notes: lead.notes || "",
    });
    setFormError("");
    setEditOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setFormError("");
    if (
      formFields.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formFields.email)
    ) {
      const msg = "Please enter a valid email address.";
      setFormError(msg);
      return;
    }
    try {
      await updateLead(
        selectedLead.id || selectedLead._id,
        formFields,
        currentUser?.name || "System",
      );
      setEditOpen(false);
      setTriggerFetch((prev) => prev + 1);
    } catch (error) {
      const errMsg =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Failed to update lead. Please try again.";
      setFormError(errMsg);
    }
  };

  // Multi-modal Status Badge (Semantic icon + text, never relying on color alone)
  const renderStatusBadge = (statusName) => {
    const s = (statusName || "New").toLowerCase().trim();
    switch (s) {
      case "new":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#EFF6FF] text-[#1D4ED8] dark:bg-blue-500/15 dark:text-blue-300 whitespace-nowrap">
            <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>New</span>
          </span>
        );
      case "missed call":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#FEE2E2] text-[#DC2626] dark:bg-rose-500/15 dark:text-rose-300 whitespace-nowrap">
            <PhoneMissed className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Missed Call</span>
          </span>
        );
      case "follow up":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#FEF3C7] text-[#B45309] dark:bg-amber-500/15 dark:text-amber-300 whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Follow Up</span>
          </span>
        );
      case "converted":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#ECFDF5] text-[#0B7D61] dark:bg-emerald-500/15 dark:text-emerald-300 whitespace-nowrap">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Converted</span>
          </span>
        );
      case "not attended":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#FEE2E2] text-[#B91C1C] dark:bg-red-500/15 dark:text-red-300 whitespace-nowrap">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Not Attended</span>
          </span>
        );
      case "not responding":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Not Responding</span>
          </span>
        );
      case "price issue":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#FFEDD5] text-[#C2410C] dark:bg-orange-500/15 dark:text-orange-300 whitespace-nowrap">
            <DollarSign className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Price Issue</span>
          </span>
        );
      case "future leads":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30">
            <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Future Leads</span>
          </span>
        );
      case "dnd":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border border-zinc-500/30">
            <Ban className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>DND</span>
          </span>
        );
      case "not interested":
      case "lost":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#F1F5F9] text-[#475569] dark:bg-slate-500/15 dark:text-slate-300 whitespace-nowrap">
            <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{statusName || "Lost"}</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#F1F5F9] text-[#334155] dark:bg-slate-500/15 dark:text-slate-300 whitespace-nowrap">
            <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{statusName}</span>
          </span>
        );
    }
  };

  // Follow-up Urgency Indicator
  const renderFollowUpIndicator = (lead) => {
    if (!lead.nextFollowUp) {
      return (
        <div className="flex flex-col text-[11.5px] text-[#94A3B8] dark:text-text-secondary">
          <span className="font-medium">—</span>
          <span>No Follow-up</span>
        </div>
      );
    }

    const fwDate = lead.nextFollowUp;
    const isOverdue = fwDate < todayStr && lead.status === "Follow Up";
    const isToday = fwDate === todayStr;

    if (isOverdue) {
      return (
        <div className="flex items-start gap-2">
          <div className="flex flex-col items-center">
            <CalendarX className="w-3.5 h-3.5 text-[#EF4444] shrink-0 mt-0.5" aria-hidden="true" />
            <span className="text-[10px] font-extrabold text-[#EF4444] leading-none mt-0.5">!</span>
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-[12px] font-semibold text-[#111827] dark:text-text-primary whitespace-nowrap">
              {formatDate(fwDate)}
            </span>
            {lead.followupTime && (
              <span className="text-[11px] font-semibold text-[#EF4444] mt-0.5">
                {lead.followupTime}
              </span>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="flex items-start gap-2">
        <Calendar
          className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${isToday ? "text-[#2563EB]" : "text-[#334155] dark:text-text-secondary"}`}
          aria-hidden="true"
        />
        <div className="flex flex-col leading-tight">
          <span className="text-[12px] font-semibold text-[#111827] dark:text-text-primary whitespace-nowrap">
            {formatDate(fwDate)}
          </span>
          {lead.followupTime && (
            <span className="text-[11px] text-[#64748B] dark:text-text-secondary mt-0.5">
              {lead.followupTime}
            </span>
          )}
        </div>
      </div>
    );
  };

  const handleCopyPhone = (id, phone) => {
    if (!phone) return;
    navigator.clipboard?.writeText(phone);
    setCopiedPhoneId(id);
    setTimeout(() => setCopiedPhoneId(null), 1500);
  };

  const handleExportLeads = () => {
    if (!paginatedLeads || paginatedLeads.length === 0) {
      alert("No leads available to export in the current view.");
      return;
    }
    const formattedData = paginatedLeads.map((lead) => ({
      "Lead Name": lead.name || "",
      "Phone Number": lead.phone || "",
      "Email Address": lead.email || "",
      "Service / Category": normalizeServices(lead.service) || "",
      Status: lead.status || "New",
      "Sales Representative": getRepName(lead.assignedTo, allUsers),
      "Next Follow Up": lead.nextFollowUp || "",
      "Follow Up Time": lead.followupTime || "",
      "Enquired Date & Time": formatDateTime(lead.joinedAt || lead.createdAt),
      Source: lead.source || "",
      Notes: lead.notes || "",
    }));
    exportToCSV(formattedData, `leads_${leadTypeTab.toLowerCase()}_export.csv`);
  };

  const getInitials = (name = "") =>
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || "?";

  const formatCompactCount = (n) => {
    const num = Number(n || 0);
    if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, "")}K`;
    return num.toLocaleString("en-IN");
  };

  const getTabMeta = (name) => {
    switch (name) {
      case "OldLeads":
        return { Icon: Clock, bg: "bg-[#F1F5F9] dark:bg-slate-800", text: "text-[#64748B]" };
      case "New":
        return { Icon: UserCheck, bg: "bg-[#EFF6FF] dark:bg-blue-500/15", text: "text-[#2563EB]" };
      case "MissedCalls":
        return { Icon: PhoneMissed, bg: "bg-[#EFF6FF] dark:bg-blue-500/15", text: "text-[#2563EB]" };
      case "TodayFollowup":
        return { Icon: Calendar, bg: "bg-[#EFF6FF] dark:bg-blue-500/15", text: "text-[#9333EA]" };
      case "UpcomingFollowup":
        return { Icon: CalendarClock, bg: "bg-[#EFF6FF] dark:bg-blue-500/15", text: "text-[#2563EB]" };
      case "NotAttended":
        return { Icon: Ban, bg: "bg-[#FEE2E2] dark:bg-rose-500/15", text: "text-[#EF4444]" };
      case "Converted":
        return { Icon: CheckCircle2, bg: "bg-[#ECFDF5] dark:bg-emerald-500/15", text: "text-[#0F9D78]" };
      case "Lost":
        return { Icon: XCircle, bg: "bg-[#FEE2E2] dark:bg-rose-500/15", text: "text-[#EF4444]" };
      default:
        return { Icon: Info, bg: "bg-[#F1F5F9]", text: "text-[#64748B]" };
    }
  };

  const renderSourceBadge = (lead) => {
    const isIgSource =
      lead.source?.toLowerCase().includes("instagram") ||
      Boolean(lead.instagramIgsid || lead.instagramUsername);
    const displaySource = isIgSource ? "Instagram" : lead.source || "Direct";
    const lower = displaySource.toLowerCase();

    if (lower.includes("whatsapp")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#ECFDF5] text-[#0B7D61] dark:bg-emerald-500/15 dark:text-emerald-300 whitespace-nowrap">
          <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>WhatsApp</span>
        </span>
      );
    }
    if (lower.includes("instagram")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#FCE7F3] text-[#BE185D] dark:bg-blue-500/15 dark:text-blue-300 whitespace-nowrap">
          <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Instagram</span>
        </span>
      );
    }
    if (lower.includes("meta")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#EFF6FF] text-[#4338CA] dark:bg-blue-500/15 dark:text-blue-300 whitespace-nowrap">
          <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{displaySource}</span>
        </span>
      );
    }
    if (lower.includes("website")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#E0F2FE] text-[#0369A1] dark:bg-blue-500/15 dark:text-blue-300 whitespace-nowrap">
          <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{displaySource}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#F1F5F9] text-[#475569] dark:bg-slate-500/15 dark:text-slate-300 whitespace-nowrap">
        <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{displaySource}</span>
      </span>
    );
  };

  const activeTabLabel =
    tabsData.find((t) => t.name === leadTypeTab)?.label || "New Leads";

  const visiblePageNumbers = useMemo(() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i);
    }
    const start = Math.max(0, Math.min(page - 1, totalPages - 3));
    return [start, start + 1, start + 2];
  }, [page, totalPages]);

  return (
    <div className="min-h-full bg-bg-main">
      <div className="p-4 sm:p-5 space-y-3.5 max-w-[1280px] mx-auto">
        {/* ── 1. Top Header & Action Buttons ──────────────────────────────── */}
        <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 pb-0.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#E8F0FE] dark:bg-blue-500/15 border border-[#E2E8F0] dark:border-blue-500/20 flex items-center justify-center text-[#2563EB] dark:text-blue-400 shadow-[0_2px_8px_-2px_rgba(37,99,235,0.16)] shrink-0">
              <Users className="w-[18px] h-[18px]" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-[20px] sm:text-[21px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.02em] leading-tight">
                  Leads Directory
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#EFF6FF] dark:bg-blue-500/15 text-[#1D4ED8] dark:text-blue-300 border border-[#E2E8F0] dark:border-blue-500/20">
                  <ShieldCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{isSalesRep ? "Representative Workspace" : "Management View"}</span>
                </span>
              </div>
              <p className="text-[12px] text-[#64748B] dark:text-text-secondary mt-0.5">
                Query, manage, schedule, and track customer lead profiles across the pipeline.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap w-full lg:w-auto justify-start lg:justify-end">
            <button
              type="button"
              onClick={handleExportLeads}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white dark:bg-bg-card hover:bg-[#F8FAFC] text-[#1E293B] dark:text-text-primary text-[12px] font-semibold rounded-xl border border-[#E2E8F0] dark:border-border-main transition-colors cursor-pointer shadow-[0_1px_3px_rgba(15,23,42,0.04)] focus-visible:ring-2 focus-visible:ring-blue-500"
              title="Export current leads view to CSV spreadsheet"
              aria-label="Export leads to spreadsheet with Sales Rep name"
            >
              <Download className="w-3.5 h-3.5 text-[#334155] dark:text-text-secondary" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white dark:bg-bg-card hover:bg-[#F8FAFC] text-[#1E293B] dark:text-text-primary text-[12px] font-semibold rounded-xl border border-[#E2E8F0] dark:border-border-main transition-colors cursor-pointer shadow-[0_1px_3px_rgba(15,23,42,0.04)] focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-label="Bulk import leads from Excel spreadsheet"
            >
              <Upload className="w-3.5 h-3.5 text-[#334155] dark:text-text-secondary" />
              <span>Import Excel</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAdd}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[12px] font-semibold rounded-xl transition-colors shadow-[0_2px_8px_rgba(37,99,235,0.28)] cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-label="Create a new customer lead"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Lead</span>
            </button>
          </div>
        </header>

        {/* ── 2. Pipeline Category Tabs Strip ────────────────────────────── */}
        <div className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] shadow-[0_2px_12px_-2px_rgba(30,64,175,0.04)]">
          <div className="flex items-stretch">
            <button
              type="button"
              onClick={() => handleScroll("left")}
              title="Scroll tabs left"
              aria-label="Scroll status tabs left"
              className="shrink-0 px-2 border-r border-[#F1F5F9] dark:border-border-main/50 text-slate-400 hover:text-slate-700 hover:bg-slate-50 rounded-l-[16px] cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div
              ref={scrollContainerRef}
              role="tablist"
              aria-label="Lead status pipeline tabs"
              className="flex-1 flex items-stretch overflow-x-auto scroll-smooth [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none'] divide-x divide-[#F1F5F9] dark:divide-border-main/50"
            >
              {tabsData.map((tab) => {
                const isActive = leadTypeTab === tab.name;
                const isDragging = draggedTab === tab.name;
                const isDragOver = dragOverTab === tab.name && draggedTab !== tab.name;
                const { Icon: TabIcon, bg, text } = getTabMeta(tab.name);
                return (
                  <button
                    key={tab.name}
                    type="button"
                    role="tab"
                    draggable
                    title="Click to view, or drag left/right to reorder"
                    aria-selected={isActive}
                    onDragStart={(e) => {
                      setDraggedTab(tab.name);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", tab.name);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      if (dragOverTab !== tab.name) setDragOverTab(tab.name);
                    }}
                    onDragLeave={() => {
                      if (dragOverTab === tab.name) setDragOverTab(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const from = e.dataTransfer.getData("text/plain") || draggedTab;
                      reorderTabs(from, tab.name);
                      setDraggedTab(null);
                      setDragOverTab(null);
                    }}
                    onDragEnd={() => {
                      setDraggedTab(null);
                      setDragOverTab(null);
                    }}
                    onClick={() => {
                      setPage(0);
                      setOthersDropdownOpen(false);
                      navigate(`/leads/${tabToParam[tab.name]}`);
                    }}
                    className={`group relative flex-1 min-w-[138px] flex items-center gap-2.5 px-3.5 py-3 text-left border-b-[2.5px] transition-all cursor-pointer active:cursor-grabbing select-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${
                      isActive
                        ? "border-[#2563EB] bg-[#F8FAFC] dark:bg-blue-500/10"
                        : "border-transparent hover:bg-[#EFF6FF] dark:hover:bg-bg-secondary/40"
                    } ${isDragging ? "opacity-40" : ""} ${
                      isDragOver ? "ring-2 ring-inset ring-[#2563EB] bg-[#EFF6FF]" : ""
                    }`}
                  >
                    <GripVertical
                      className="w-3 h-3 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity absolute left-1 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${bg} ${text}`}
                    >
                      <TabIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div
                        className={`text-[11px] truncate leading-tight ${
                          isActive
                            ? "font-semibold text-[#1D4ED8] dark:text-blue-400"
                            : "font-medium text-[#64748B] dark:text-text-secondary"
                        }`}
                      >
                        {tab.label}
                      </div>
                      <div
                        className={`text-[14px] font-bold tabular-nums leading-tight mt-0.5 ${
                          isActive
                            ? "text-[#1D4ED8] dark:text-blue-300"
                            : "text-[#111827] dark:text-text-primary"
                        }`}
                      >
                        {formatCompactCount(tab.count)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Scroll Arrow + Optional Reset Order */}
            <button
              type="button"
              onClick={() => handleScroll("right")}
              title="Scroll tabs right"
              aria-label="Scroll status tabs right"
              className="shrink-0 px-2 border-l border-[#F1F5F9] dark:border-border-main/50 text-slate-400 hover:text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            {isTabOrderCustom && (
              <button
                type="button"
                onClick={resetTabOrder}
                title="Reset tab order to default"
                aria-label="Reset tab order to default"
                className="shrink-0 px-2.5 border-l border-[#F1F5F9] dark:border-border-main/50 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50/60 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Others Dropdown Tab */}
            <div className="relative shrink-0 border-l border-[#F1F5F9] dark:border-border-main/50 flex items-stretch" ref={othersDropdownRef}>
              <button
                type="button"
                onClick={() => setOthersDropdownOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={othersDropdownOpen}
                className={`flex items-center gap-2 px-4 py-3 text-left border-b-[2.5px] whitespace-nowrap transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${
                  isOthersActive
                    ? "border-[#2563EB] bg-[#F8FAFC] dark:bg-blue-500/10"
                    : "border-transparent hover:bg-[#EFF6FF] dark:hover:bg-bg-secondary/40"
                }`}
              >
                <div className="min-w-0">
                  <div
                    className={`text-[11px] truncate leading-tight ${
                      isOthersActive
                        ? "font-semibold text-[#1D4ED8] dark:text-blue-400"
                        : "font-medium text-[#64748B] dark:text-text-secondary"
                    }`}
                  >
                    {activeOtherTab ? `Others: ${activeOtherTab.label}` : "Others"}
                  </div>
                  <div
                    className={`text-[14px] font-bold tabular-nums leading-tight mt-0.5 ${
                      isOthersActive
                        ? "text-[#1D4ED8] dark:text-blue-300"
                        : "text-[#111827] dark:text-text-primary"
                    }`}
                  >
                    {formatCompactCount(activeOtherTab ? activeOtherTab.count : othersTotalCount)}
                  </div>
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#64748B] transition-transform ${othersDropdownOpen ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </button>

              {othersDropdownOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-1.5 w-52 bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-xl shadow-xl py-1.5 z-50"
                >
                  {othersTabs.map((item) => {
                    const selected = leadTypeTab === item.name;
                    return (
                      <button
                        key={item.name}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setPage(0);
                          setOthersDropdownOpen(false);
                          navigate(`/leads/${tabToParam[item.name]}`);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                          selected
                            ? "bg-blue-50 dark:bg-blue-500/10 text-[#1D4ED8] dark:text-blue-400"
                            : "text-[#1E293B] dark:text-text-primary hover:bg-[#F8FAFC] dark:hover:bg-bg-secondary/40"
                        }`}
                      >
                        <span>{item.label}</span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#F1F5F9] dark:bg-bg-secondary text-[#475569] dark:text-text-secondary">
                          {item.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── 3. Error Banner ──────────────────────────────────────────────── */}
        {fetchError && (
          <div
            role="alert"
            className="p-4 rounded-[16px] bg-red-500/10 border border-red-500/30 flex items-center justify-between gap-3 text-red-600 dark:text-red-400"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span className="text-xs md:text-sm font-semibold">
                {fetchError}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setTriggerFetch((prev) => prev + 1)}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-600 text-white hover:bg-red-700 transition-colors cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* ── 4. Unified Search, Filter, Responsive Table & Pagination Card ── */}
        <div className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)] overflow-hidden">
          {/* Search & Filter Toolbar */}
          <div className="p-4 border-b border-[#F1F5F9] dark:border-border-main space-y-2.5">
            <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
              {/* Search Box */}
              <div className="relative flex-1 min-w-[220px]">
                <Search
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  placeholder="Search by name, phone, email, or service..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(0);
                  }}
                  className="w-full pl-9 pr-9 py-2 bg-[#EFF6FF] dark:bg-bg-main border border-[#E2E8F0] dark:border-border-main rounded-xl text-[12.5px] text-[#111827] dark:text-text-primary placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors"
                  aria-label="Search leads by customer name, phone number, email address, or service"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setPage(0);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#94A3B8] hover:text-[#111827] rounded-md transition-colors cursor-pointer"
                    title="Clear search text"
                    aria-label="Clear search text"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Filter Dropdowns */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <select
                    value={service}
                    onChange={(e) => {
                      setService(e.target.value);
                      setPage(0);
                    }}
                    aria-label="Filter leads by service category"
                    className="appearance-none bg-white dark:bg-bg-main border border-[#E2E8F0] dark:border-border-main rounded-xl pl-3 pr-8 py-2 text-[12px] font-medium text-[#1E293B] dark:text-text-primary focus:outline-none focus:border-[#2563EB] cursor-pointer"
                  >
                    <option value="All">All Services</option>
                    {activeServices.map((s) => (
                      <option key={s.code || s.id} value={s.code || s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#64748B] pointer-events-none"
                    aria-hidden="true"
                  />
                </div>

                {!isSalesRep && (
                  <div className="relative">
                    <select
                      value={salesperson}
                      onChange={(e) => {
                        setSalesperson(e.target.value);
                        setPage(0);
                      }}
                      aria-label="Filter leads by sales representative"
                      className="appearance-none bg-white dark:bg-bg-main border border-[#E2E8F0] dark:border-border-main rounded-xl pl-3 pr-8 py-2 text-[12px] font-medium text-[#1E293B] dark:text-text-primary focus:outline-none focus:border-[#2563EB] cursor-pointer"
                    >
                      <option value="All">All Reps</option>
                      {(allUsers || []).map((rep) => (
                        <option key={rep.id || rep._id} value={rep.id || rep._id}>
                          {rep.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#64748B] pointer-events-none"
                      aria-hidden="true"
                    />
                  </div>
                )}
              </div>

              {/* Results Count & Reset Filters */}
              <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
                <span className="text-[12.5px] font-bold text-[#111827] dark:text-text-primary tabular-nums">
                  {isLoading
                    ? "Loading..."
                    : `${totalLeadsCount.toLocaleString("en-IN")} Results`}
                </span>

                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-border-main bg-[#EFF6FF] hover:bg-[#EFF6FF] dark:bg-bg-main text-[#2563EB] dark:text-blue-400 text-[12px] font-semibold transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500"
                  aria-label="Reset all search and filter dropdowns to defaults"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Filters</span>
                </button>
              </div>
            </div>

            {/* Active Filter Chips */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#EFF6FF] dark:bg-blue-500/15 text-[#1D4ED8] dark:text-blue-300 border border-[#E2E8F0] dark:border-blue-500/20">
                <span>{activeTabLabel}</span>
              </span>

              {search && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#EFF6FF] text-[#1D4ED8] border border-[#E2E8F0]">
                  <span>Search: &quot;{search}&quot;</span>
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="hover:text-[#0F172A] cursor-pointer"
                    aria-label="Remove search filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {service !== "All" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#EFF6FF] text-[#1D4ED8] border border-[#E2E8F0]">
                  <span>{service}</span>
                  <button
                    type="button"
                    onClick={() => setService("All")}
                    className="hover:text-[#0F172A] cursor-pointer"
                    aria-label="Remove service filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {salesperson !== "All" && !isSalesRep && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#EFF6FF] text-[#1D4ED8] border border-[#E2E8F0]">
                  <span>{getRepName(salesperson, allUsers)}</span>
                  <button
                    type="button"
                    onClick={() => setSalesperson("All")}
                    className="hover:text-[#0F172A] cursor-pointer"
                    aria-label="Remove representative filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {status !== "All" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#EFF6FF] text-[#1D4ED8] border border-[#E2E8F0]">
                  <span>{status}</span>
                  <button
                    type="button"
                    onClick={() => setStatus("All")}
                    className="hover:text-[#0F172A] cursor-pointer"
                    aria-label="Remove status filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>
          </div>

          {/* Bulk Assignment Notice (Sales Manager Only) */}
          {isSalesManager && bulkNotice && (
            <div
              role="status"
              className={`px-4 py-2.5 border-b flex items-center justify-between gap-3 text-xs font-medium ${
                bulkNotice.type === "success"
                  ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                  : "bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300"
              }`}
            >
              <div className="flex items-center gap-2">
                {bulkNotice.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{bulkNotice.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setBulkNotice(null)}
                className="p-1 rounded hover:bg-black/5 cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Bulk Assign Toolbar (Sales Manager Only) */}
          {isSalesManager && selectedLeadIds.size > 0 && (
            <div className="px-4 py-2.5 bg-[#EFF6FF] dark:bg-blue-950/40 border-b border-[#BFDBFE] dark:border-blue-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1E40AF] dark:text-blue-200">
                <Users className="w-4 h-4 shrink-0" />
                <span>
                  {selectedLeadIds.size} lead{selectedLeadIds.size === 1 ? "" : "s"} selected
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Select sales representative to assign selected leads"
                  value={bulkAssignee}
                  onChange={(e) => setBulkAssignee(e.target.value)}
                  disabled={isBulkAssigning}
                  className="px-3 py-1.5 rounded-lg border border-[#BFDBFE] dark:border-blue-700 bg-white dark:bg-bg-main text-xs font-medium text-[#111827] dark:text-text-primary focus:outline-none focus:ring-2 focus:ring-[#2563EB] cursor-pointer disabled:opacity-50"
                >
                  <option value="">-- Assign to Rep --</option>
                  <option value="Unassigned">Unassigned</option>
                  {assignableReps.map((rep) => (
                    <option key={rep.id || rep._id} value={rep.id || rep._id}>
                      {rep.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleBulkAssign}
                  disabled={!bulkAssignee || isBulkAssigning}
                  className="px-3.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isBulkAssigning ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UserCheck className="w-3.5 h-3.5" />
                  )}
                  <span>{isBulkAssigning ? "Assigning..." : "Assign"}</span>
                </button>
                <button
                  type="button"
                  onClick={clearLeadSelection}
                  disabled={isBulkAssigning}
                  className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-border-main bg-white dark:bg-bg-main text-xs font-medium text-[#475569] dark:text-text-secondary hover:bg-[#F8FAFC] cursor-pointer disabled:opacity-50"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Desktop Responsive Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[980px]">
              <thead>
                <tr className="bg-[#EFF6FF] dark:bg-bg-main/60 border-b border-[#E2E8F0] dark:border-border-main text-[12px] font-semibold text-[#334155] dark:text-text-secondary">
                  {isSalesManager && (
                    <th className="w-10 px-4 py-3">
                      <input
                        type="checkbox"
                        checked={allPageSelected}
                        ref={(el) => {
                          if (el) el.indeterminate = somePageSelected;
                        }}
                        onChange={toggleSelectAllOnPage}
                        aria-label="Select all leads on this page"
                        className="w-4 h-4 rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
                      />
                    </th>
                  )}
                  <th className="px-4 py-3">Client &amp; Contact</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Status</th>
                  {showFollowUpColumn && (
                    <th className="px-4 py-3 whitespace-nowrap">Next Follow-up</th>
                  )}
                  {!isSalesRep && <th className="px-4 py-3">Assigned Rep</th>}
                  <th className="px-4 py-3">Enquired On</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] dark:divide-border-main/50 text-xs">
                {isLoading ? (
                  [
                    ...Array(
                      rowsPerPage === "All" ? 10 : Math.min(rowsPerPage, 8),
                    ),
                  ].map((_, i) => (
                    <tr key={`skeleton-${i}`} className="animate-pulse">
                      {isSalesManager && (
                        <td className="px-4 py-3.5">
                          <div className="w-4 h-4 rounded bg-[#EFF6FF]" />
                        </td>
                      )}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#EFF6FF]" />
                          <div>
                            <div className="h-3.5 bg-[#EFF6FF] rounded w-28 mb-1.5" />
                            <div className="h-3 bg-[#F1F5F9] rounded w-24" />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="h-3.5 bg-[#F1F5F9] rounded w-24" />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="h-6 bg-[#F1F5F9] rounded-full w-24" />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="h-6 bg-[#EFF6FF] rounded-full w-20" />
                      </td>
                      {showFollowUpColumn && (
                        <td className="px-4 py-3.5">
                          <div className="h-4 bg-[#F1F5F9] rounded w-24" />
                        </td>
                      )}
                      {!isSalesRep && (
                        <td className="px-4 py-3.5">
                          <div className="h-4 bg-[#F1F5F9] rounded w-24" />
                        </td>
                      )}
                      <td className="px-4 py-3.5">
                        <div className="h-4 bg-[#F1F5F9] rounded w-20" />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="h-7 bg-[#F1F5F9] rounded w-24 ml-auto" />
                      </td>
                    </tr>
                  ))
                ) : paginatedLeads.length === 0 ? (
                  <tr>
                    <td
                      colSpan={(!isSalesRep ? 7 : 6) + (showFollowUpColumn ? 1 : 0) + (isSalesManager ? 1 : 0)}
                      className="py-14 text-center"
                    >
                      <div className="flex flex-col items-center justify-center max-w-sm mx-auto px-4">
                        <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] flex items-center justify-center text-[#2563EB] mb-3">
                          <Inbox className="w-6 h-6" />
                        </div>
                        <h3 className="text-sm font-bold text-[#111827] dark:text-text-primary">
                          {hasActiveFilters
                            ? "No matching leads found"
                            : `No leads in ${activeTabLabel}`}
                        </h3>
                        <p className="text-xs text-[#64748B] dark:text-text-secondary mt-1 text-center">
                          {hasActiveFilters
                            ? "Try clearing or adjusting your search and filter criteria to view results."
                            : "New inquiries and assigned contacts in this category will appear here."}
                        </p>
                        <div className="mt-4">
                          {hasActiveFilters ? (
                            <button
                              type="button"
                              onClick={handleResetFilters}
                              className="px-3.5 py-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
                            >
                              Reset Filters
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={handleOpenAdd}
                              className="px-3.5 py-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
                            >
                              Add New Lead
                            </button>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedLeads.map((lead) => {
                    const leadId = lead.id || lead._id;
                    const serviceName = normalizeServices(lead.service);
                    const repName = getRepName(lead.assignedTo, allUsers);

                    return (
                      <tr
                        key={leadId}
                        className={`transition-colors group ${
                          isSalesManager && selectedLeadIds.has(leadId)
                            ? "bg-[#EFF6FF]/80 dark:bg-blue-950/30"
                            : "hover:bg-[#EFF6FF] dark:hover:bg-bg-secondary/30"
                        }`}
                      >
                        {isSalesManager && (
                          <td className="px-4 py-3.5">
                            <input
                              type="checkbox"
                              checked={selectedLeadIds.has(leadId)}
                              onChange={() => toggleLeadSelection(leadId)}
                              aria-label={`Select lead ${lead.name || leadId}`}
                              className="w-4 h-4 rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
                            />
                          </td>
                        )}
                        {/* 1. Client & Contact */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => navigate(`/lead-details/${leadId}`)}
                              className="w-9 h-9 rounded-full bg-[#EFF6FF] dark:bg-blue-500/15 text-[#2563EB] dark:text-blue-300 font-bold text-[12px] flex items-center justify-center shrink-0 cursor-pointer"
                              aria-label={`Open ${lead.name || "lead"} details`}
                            >
                              {getInitials(lead.name)}
                            </button>
                            <div className="min-w-0 flex flex-col">
                              <button
                                type="button"
                                onClick={() => navigate(`/lead-details/${leadId}`)}
                                className="text-[13px] font-bold text-[#111827] dark:text-text-primary hover:text-[#2563EB] text-left cursor-pointer truncate"
                              >
                                {lead.name || "Unnamed Client"}
                              </button>
                              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                <a
                                  href={`tel:${lead.phone}`}
                                  className="text-[11px] font-medium text-[#334155] dark:text-text-secondary hover:text-[#2563EB] inline-flex items-center gap-1"
                                  title="Call client"
                                >
                                  <Phone className="w-3 h-3 text-[#64748B]" />
                                  <span>{lead.phone}</span>
                                </a>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyPhone(leadId, lead.phone)
                                  }
                                  className="p-0.5 text-[#94A3B8] hover:text-[#111827] transition-colors cursor-pointer"
                                  title="Copy phone number"
                                  aria-label={`Copy phone number for ${lead.name}`}
                                >
                                  {copiedPhoneId === leadId ? (
                                    <Check className="w-3 h-3 text-emerald-500" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* 2. Service */}
                        <td className="px-4 py-3.5">
                          <span className="text-[12.5px] font-medium text-[#1E293B] dark:text-text-primary truncate max-w-[140px] block">
                            {serviceName}
                          </span>
                        </td>

                        {/* 3. Source */}
                        <td className="px-4 py-3.5">
                          {renderSourceBadge(lead)}
                        </td>

                        {/* 4. Status */}
                        <td className="px-4 py-3.5">
                          {renderStatusBadge(lead.status)}
                        </td>

                        {/* 5. Next Follow-up */}
                        {showFollowUpColumn && (
                          <td className="px-4 py-3.5">
                            {renderFollowUpIndicator(lead)}
                          </td>
                        )}

                        {/* 6. Assigned Rep */}
                        {!isSalesRep && (
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-[#EFF6FF] dark:bg-blue-500/15 text-[#2563EB] dark:text-blue-300 flex items-center justify-center text-[10px] font-bold shrink-0">
                                {getInitials(repName)}
                              </div>
                              <span className="text-[12.5px] font-medium text-[#1E293B] dark:text-text-primary truncate max-w-[120px]">
                                {repName}
                              </span>
                            </div>
                          </td>
                        )}

                        {/* 7. Enquired On */}
                        <td className="px-4 py-3.5">
                          {lead.joinedAt || lead.createdAt ? (
                            <div className="flex flex-col leading-tight">
                              <span className="text-[12px] font-medium text-[#334155] dark:text-text-primary whitespace-nowrap">
                                {formatDate(lead.joinedAt || lead.createdAt)}
                              </span>
                              <span className="text-[11px] text-[#64748B] dark:text-text-secondary mt-0.5">
                                {formatTime(lead.joinedAt || lead.createdAt)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-[#94A3B8]">—</span>
                          )}
                        </td>

                        {/* 8. Actions */}
                        <td className="px-4 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(lead)}
                              className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-main text-[#475569] hover:text-[#111827] hover:bg-[#F8FAFC] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500"
                              title="Edit customer lead details"
                              aria-label={`Edit lead details for ${lead.name}`}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => navigate(`/lead-details/${leadId}`)}
                              className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-main text-[#2563EB] hover:bg-[#EFF6FF] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500"
                              title="Open full lead profile workspace"
                              aria-label={`Open workspace details for ${lead.name}`}
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>

                            {!isSalesRep && (
                              <button
                                type="button"
                                onClick={() => setDeleteId(leadId)}
                                className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-main text-[#EF4444] hover:bg-rose-50 transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-red-500"
                                title="Delete customer record"
                                aria-label={`Delete customer record for ${lead.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Responsive Cards View */}
          <div className="block md:hidden divide-y divide-[#F1F5F9] dark:divide-border-main/50">
            {isLoading ? (
              <div className="p-4 space-y-3">
                {[...Array(4)].map((_, i) => (
                  <div
                    key={`mobile-skeleton-${i}`}
                    className="p-4 rounded-xl border border-[#E2E8F0] animate-pulse space-y-2.5"
                  >
                    <div className="h-4 bg-[#EFF6FF] rounded w-40" />
                    <div className="h-3 bg-[#F1F5F9] rounded w-28" />
                    <div className="h-6 bg-[#F1F5F9] rounded w-20" />
                  </div>
                ))}
              </div>
            ) : paginatedLeads.length === 0 ? (
              <div className="p-8 text-center">
                <Inbox className="w-8 h-8 text-[#94A3B8] mx-auto mb-2" />
                <h3 className="text-sm font-bold text-[#111827] dark:text-text-primary">
                  No matching leads
                </h3>
                <p className="text-xs text-[#64748B] mt-1">
                  {hasActiveFilters
                    ? "Adjust search or filters to see leads."
                    : "No customer leads in this category."}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-3 px-3.5 py-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            ) : (
              paginatedLeads.map((lead) => {
                const leadId = lead.id || lead._id;
                const serviceName = normalizeServices(lead.service);

                return (
                  <div
                    key={`mobile-lead-${leadId}`}
                    className={`p-4 space-y-3 transition-colors ${
                      isSalesManager && selectedLeadIds.has(leadId)
                        ? "bg-[#EFF6FF]/80 dark:bg-blue-950/30"
                        : "hover:bg-[#EFF6FF] dark:hover:bg-bg-secondary/20"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {isSalesManager && (
                          <input
                            type="checkbox"
                            checked={selectedLeadIds.has(leadId)}
                            onChange={() => toggleLeadSelection(leadId)}
                            aria-label={`Select lead ${lead.name || leadId}`}
                            className="w-4 h-4 rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB] shrink-0 cursor-pointer"
                          />
                        )}
                        <div className="w-9 h-9 rounded-full bg-[#EFF6FF] text-[#2563EB] font-bold text-xs flex items-center justify-center shrink-0">
                          {getInitials(lead.name)}
                        </div>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => navigate(`/lead-details/${leadId}`)}
                            className="text-[13.5px] font-bold text-[#111827] dark:text-text-primary hover:text-[#2563EB] text-left truncate block"
                          >
                            {lead.name || "Unnamed Client"}
                          </button>
                          {lead.company && (
                            <p className="text-[11px] text-[#64748B] truncate">
                              {lead.company}
                            </p>
                          )}
                        </div>
                      </div>
                      {renderStatusBadge(lead.status)}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div>
                        <span className="text-[10px] text-[#64748B] block uppercase font-semibold">
                          Phone
                        </span>
                        <a
                          href={`tel:${lead.phone}`}
                          className="font-semibold text-[#1E293B] dark:text-text-primary hover:text-[#2563EB] inline-flex items-center gap-1 mt-0.5"
                        >
                          <Phone className="w-3 h-3 text-[#64748B]" />
                          <span>{lead.phone}</span>
                        </a>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#64748B] block uppercase font-semibold">
                          Service &amp; Source
                        </span>
                        <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
                          <span className="font-medium text-[#1E293B] dark:text-text-primary truncate">
                            {serviceName}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9] dark:border-border-main/50">
                      <div className="flex items-center gap-2">
                        {renderSourceBadge(lead)}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(lead)}
                          className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC]"
                          aria-label={`Edit ${lead.name}`}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/lead-details/${leadId}`)}
                          className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#2563EB] hover:bg-[#EFF6FF]"
                          aria-label={`Open details for ${lead.name}`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                        {!isSalesRep && (
                          <button
                            type="button"
                            onClick={() => setDeleteId(leadId)}
                            className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#EF4444] hover:bg-rose-50"
                            aria-label={`Delete ${lead.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination Footer */}
          <div className="px-4 py-3 border-t border-[#F1F5F9] dark:border-border-main bg-white dark:bg-bg-card flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-[#475569] dark:text-text-secondary">
              <span className="font-medium">Rows per page:</span>
              <div className="relative">
                <select
                  value={rowsPerPage}
                  onChange={(e) => {
                    const val =
                      e.target.value === "All" ? "All" : Number(e.target.value);
                    setRowsPerPage(val);
                    setPage(0);
                  }}
                  aria-label="Select number of leads displayed per page"
                  className="appearance-none bg-white dark:bg-bg-main border border-[#E2E8F0] dark:border-border-main rounded-lg pl-2.5 pr-7 py-1 text-xs font-semibold text-[#111827] dark:text-text-primary focus:outline-none focus:border-[#2563EB] cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value="All">All</option>
                </select>
                <ChevronDown
                  className="w-3.5 h-3.5 text-[#64748B] pointer-events-none absolute right-2 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage(Math.max(0, page - 1))}
                disabled={page === 0 || isAll}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-main text-[#475569] hover:bg-[#F8FAFC] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Previous Page"
                aria-label="Go to previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {!isAll &&
                visiblePageNumbers.map((pIdx) => {
                  const active = pIdx === page;
                  return (
                    <button
                      key={pIdx}
                      type="button"
                      onClick={() => setPage(pIdx)}
                      className={`w-8 h-8 inline-flex items-center justify-center rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? "bg-[#2563EB] text-white shadow-[0_2px_6px_rgba(37,99,235,0.3)]"
                          : "border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-main text-[#334155] dark:text-text-primary hover:bg-[#F8FAFC]"
                      }`}
                    >
                      {pIdx + 1}
                    </button>
                  );
                })}

              <button
                type="button"
                onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                disabled={page >= totalPages - 1 || isAll}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-main text-[#475569] hover:bg-[#F8FAFC] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Next Page"
                aria-label="Go to next page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

      {/* ── 7. Add / Edit Lead Dialog Modal ──────────────────────────────── */}
      {(addOpen || editOpen) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lead-modal-title"
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => {
            setAddOpen(false);
            setEditOpen(false);
          }}
        >
          <div
            className="bg-bg-card border border-border-main rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 md:p-6 border-b border-border-main flex justify-between items-center bg-bg-card">
              <h2
                id="lead-modal-title"
                className="text-base md:text-lg font-bold text-text-primary"
              >
                {addOpen
                  ? "Register New Customer Entry"
                  : "Modify Customer Lead File"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setAddOpen(false);
                  setEditOpen(false);
                }}
                className="p-1 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-secondary transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-pilot-blue focus-visible:outline-none"
                aria-label="Close modal dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 md:p-6 overflow-y-auto">
              <form
                onSubmit={addOpen ? handleSaveAdd : handleSaveEdit}
                className="grid grid-cols-1 md:grid-cols-2 gap-4"
              >
                {formError && (
                  <div
                    role="alert"
                    className="md:col-span-2 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-2 text-red-500 text-xs font-semibold"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="lead-form-name"
                    className="block text-xs font-bold text-text-primary mb-1"
                  >
                    Customer Full Name *
                  </label>
                  <input
                    id="lead-form-name"
                    type="text"
                    required
                    value={formFields.name}
                    onChange={(e) =>
                      setFormFields({ ...formFields, name: e.target.value })
                    }
                    className="w-full bg-bg-secondary border border-border-main rounded-xl px-3.5 py-2.5 text-xs md:text-sm text-text-primary focus:outline-none focus:border-pilot-blue focus-visible:ring-2 focus-visible:ring-pilot-blue"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lead-form-phone"
                    className="block text-xs font-bold text-text-primary mb-1"
                  >
                    Contact Phone Number *
                  </label>
                  <input
                    id="lead-form-phone"
                    type="tel"
                    required
                    placeholder="+919876543210"
                    value={formFields.phone}
                    onChange={(e) =>
                      setFormFields({
                        ...formFields,
                        phone: e.target.value.replace(/[^0-9+]/g, ""),
                      })
                    }
                    className="w-full bg-bg-secondary border border-border-main rounded-xl px-3.5 py-2.5 text-xs md:text-sm text-text-primary focus:outline-none focus:border-pilot-blue focus-visible:ring-2 focus-visible:ring-pilot-blue"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lead-form-email"
                    className="block text-xs font-bold text-text-primary mb-1"
                  >
                    Contact Email Address
                  </label>
                  <input
                    id="lead-form-email"
                    type="email"
                    placeholder="client@company.com"
                    value={formFields.email}
                    onChange={(e) =>
                      setFormFields({ ...formFields, email: e.target.value })
                    }
                    className="w-full bg-bg-secondary border border-border-main rounded-xl px-3.5 py-2.5 text-xs md:text-sm text-text-primary focus:outline-none focus:border-pilot-blue focus-visible:ring-2 focus-visible:ring-pilot-blue"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lead-form-source"
                    className="block text-xs font-bold text-text-primary mb-1"
                  >
                    Lead Source Channel
                  </label>
                  <select
                    id="lead-form-source"
                    value={formFields.source}
                    onChange={(e) =>
                      setFormFields({ ...formFields, source: e.target.value })
                    }
                    className="w-full bg-bg-secondary border border-border-main rounded-xl px-3.5 py-2.5 text-xs md:text-sm text-text-primary focus:outline-none focus:border-pilot-blue focus-visible:ring-2 focus-visible:ring-pilot-blue cursor-pointer"
                  >
                    {sources.map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="lead-form-service"
                    className="block text-xs font-bold text-text-primary mb-1"
                  >
                    Service Offering *
                  </label>
                  <select
                    id="lead-form-service"
                    value={formFields.service}
                    onChange={(e) =>
                      setFormFields({
                        ...formFields,
                        service: e.target.value,
                      })
                    }
                    className="w-full bg-bg-secondary border border-border-main rounded-xl px-3.5 py-2.5 text-xs md:text-sm text-text-primary focus:outline-none focus:border-pilot-blue focus-visible:ring-2 focus-visible:ring-pilot-blue cursor-pointer"
                  >
                    {activeServices.map((s) => (
                      <option key={s.code || s.id} value={s.code || s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="lead-form-assignee"
                    className="block text-xs font-bold text-text-primary mb-1"
                  >
                    Assign Sales Representative
                  </label>
                  <select
                    id="lead-form-assignee"
                    value={formFields.assignedTo}
                    onChange={(e) =>
                      setFormFields({
                        ...formFields,
                        assignedTo: e.target.value,
                      })
                    }
                    disabled={isSalesRep}
                    className="w-full bg-bg-secondary border border-border-main rounded-xl px-3.5 py-2.5 text-xs md:text-sm text-text-primary focus:outline-none focus:border-pilot-blue disabled:opacity-50 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-pilot-blue cursor-pointer"
                  >
                    <option value="Unassigned">Unassigned (Auto-Assign)</option>
                    {(allUsers || []).filter((rep) => !rep.seatAccessPaused && rep.status !== "inactive").map((rep) => (
                      <option key={rep.id || rep._id} value={rep.id || rep._id}>
                        {rep.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="lead-form-status"
                    className="block text-xs font-bold text-text-primary mb-1"
                  >
                    Lead Status
                  </label>
                  <select
                    id="lead-form-status"
                    value={formFields.status || "New"}
                    onChange={(e) => {
                      const newStatus = e.target.value;
                      setFormFields((prev) => ({
                        ...prev,
                        status: newStatus,
                        nextFollowUp:
                          newStatus === "Follow Up" && !prev.nextFollowUp
                            ? getLocalTodayDateString()
                            : prev.nextFollowUp,
                        followupTime:
                          newStatus === "Follow Up" && !prev.followupTime
                            ? "11:00"
                            : prev.followupTime,
                      }));
                    }}
                    className="w-full bg-bg-secondary border border-border-main rounded-xl px-3.5 py-2.5 text-xs md:text-sm text-text-primary focus:outline-none focus:border-pilot-blue focus-visible:ring-2 focus-visible:ring-pilot-blue cursor-pointer"
                  >
                    <option value="New">New</option>
                    <option value="Missed Call">Missed Call</option>
                    <option value="Follow Up">Follow Up</option>
                    <option value="Not Interested">Not Interested</option>
                    <option value="Not Attended">Not Attended</option>
                    <option value="Not Responding">Not Responding</option>
                    <option value="Price Issue">Price Issue</option>
                    <option value="Future Leads">Future Leads</option>
                    <option value="DND">DND</option>
                    <option value="Converted">Converted</option>
                  </select>
                </div>

                {formFields.status === "Follow Up" && (
                  <>
                    <div>
                      <label
                        htmlFor="lead-form-fwtype"
                        className="block text-xs font-bold text-text-primary mb-1"
                      >
                        Follow Up Channel
                      </label>
                      <select
                        id="lead-form-fwtype"
                        value={formFields.followupType}
                        onChange={(e) =>
                          setFormFields({
                            ...formFields,
                            followupType: e.target.value,
                          })
                        }
                        className="w-full bg-bg-secondary border border-border-main rounded-xl px-3.5 py-2.5 text-xs md:text-sm text-text-primary focus:outline-none focus:border-pilot-blue focus-visible:ring-2 focus-visible:ring-pilot-blue cursor-pointer"
                      >
                        <option value="Call">Phone Call</option>
                        <option value="WhatsApp">WhatsApp</option>
                        <option value="Email">Email</option>
                        <option value="Meeting">Meeting</option>
                        <option value="Consultation">Consultation</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="lead-form-fwdate"
                        className="block text-xs font-bold text-text-primary mb-1"
                      >
                        Next Follow Up Date
                      </label>
                      <input
                        id="lead-form-fwdate"
                        type="date"
                        value={formFields.nextFollowUp}
                        onChange={(e) =>
                          setFormFields({
                            ...formFields,
                            nextFollowUp: e.target.value,
                          })
                        }
                        className="w-full bg-bg-secondary border border-border-main rounded-xl px-3.5 py-2.5 text-xs md:text-sm text-text-primary focus:outline-none focus:border-pilot-blue focus-visible:ring-2 focus-visible:ring-pilot-blue"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="lead-form-fwtime"
                        className="block text-xs font-bold text-text-primary mb-1"
                      >
                        Follow Up Time
                      </label>
                      <input
                        id="lead-form-fwtime"
                        type="time"
                        value={formFields.followupTime}
                        onChange={(e) =>
                          setFormFields({
                            ...formFields,
                            followupTime: e.target.value,
                          })
                        }
                        className="w-full bg-bg-secondary border border-border-main rounded-xl px-3.5 py-2.5 text-xs md:text-sm text-text-primary focus:outline-none focus:border-pilot-blue focus-visible:ring-2 focus-visible:ring-pilot-blue"
                      />
                    </div>
                  </>
                )}

                <div className="md:col-span-2">
                  <label
                    htmlFor="lead-form-notes"
                    className="block text-xs font-bold text-text-primary mb-1"
                  >
                    Client Requirements & Internal Notes
                  </label>
                  <textarea
                    id="lead-form-notes"
                    rows={3}
                    placeholder="Enter customer specific requirements, deal value, or conversation highlights..."
                    value={formFields.notes}
                    onChange={(e) =>
                      setFormFields({ ...formFields, notes: e.target.value })
                    }
                    className="w-full bg-bg-secondary border border-border-main rounded-xl px-3.5 py-2.5 text-xs md:text-sm text-text-primary focus:outline-none focus:border-pilot-blue focus-visible:ring-2 focus-visible:ring-pilot-blue resize-none"
                  />
                </div>
              </form>
            </div>

            <div className="p-4 md:p-6 border-t border-border-main bg-bg-card flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setAddOpen(false);
                  setEditOpen(false);
                }}
                className="px-4 py-2 text-xs md:text-sm font-bold text-text-secondary hover:text-text-primary rounded-xl border border-border-main transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-pilot-blue focus-visible:outline-none"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={addOpen ? handleSaveAdd : handleSaveEdit}
                className="px-6 py-2 bg-pilot-blue hover:bg-pilot-blue-hover text-white text-xs md:text-sm font-bold rounded-xl transition-all shadow-xs cursor-pointer focus-visible:ring-2 focus-visible:ring-pilot-blue focus-visible:outline-none"
              >
                {addOpen ? "Register Lead" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 8. Delete Confirmation Modal ─────────────────────────────────── */}
      {deleteId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-lead-modal-title"
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fadeIn"
        >
          <div className="bg-bg-card border border-border-main rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3
                  id="delete-lead-modal-title"
                  className="text-base font-bold text-text-primary"
                >
                  Delete Customer Lead
                </h3>
                <p className="text-xs text-text-secondary">
                  Irreversible action
                </p>
              </div>
            </div>

            <p className="text-xs text-text-secondary leading-relaxed">
              Are you sure you want to permanently delete this lead? This will
              also purge all linked activities, notes, and scheduled follow-up
              alerts.
            </p>

            <div className="mt-5 pt-4 border-t border-border-main flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteId(null)}
                className="px-4 py-2 text-xs font-bold text-text-secondary hover:text-text-primary rounded-xl border border-border-main transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-pilot-blue focus-visible:outline-none"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await deleteLead(deleteId);
                    setDeleteId(null);
                    setTriggerFetch((prev) => prev + 1);
                  } catch (error) {
                    alert("Failed to delete lead. Please try again.");
                  }
                }}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Bulk Import Leads Modal ───────────────────────────────────── */}
      <ImportLeadsModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        onImportSuccess={handleImportSuccess}
      />
      </div>
    </div>
  );
}
