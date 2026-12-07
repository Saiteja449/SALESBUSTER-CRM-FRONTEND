import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Calendar,
  Users,
  MessageSquare,
  Send,
  ExternalLink,
  Plus,
  Search,
  Download,
  RefreshCw,
  CheckCircle2,
  Clock,
  Building2,
  Phone,
  Copy,
  Check,
  X,
  MapPin,
  Mic,
  CalendarDays,
  ChevronRight,
  ChevronLeft,
  AlertCircle,
  FileSpreadsheet,
  Edit,
  Eye,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useAuth } from "../context/AuthContext.jsx";
import { eventService } from "../services/eventService.js";

export default function EventDashboard() {
  const { currentUser, isManager } = useAuth();

  // State
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | 'whatsapp_opened' | 'pending'
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;
  const [error, setError] = useState(null);

  // Modals
  const [showCreateEventModal, setShowCreateEventModal] = useState(false);
  const [showEditEventModal, setShowEditEventModal] = useState(false);
  const [showAttendeeModal, setShowAttendeeModal] = useState(false);
  const [activeAttendee, setActiveAttendee] = useState(null);
  const [attendeeDrawerTab, setAttendeeDrawerTab] = useState("overview");
  const [copiedId, setCopiedId] = useState(null);

  // Create Event Form State
  const [newEventData, setNewEventData] = useState({
    name: "",
    description: "",
    location: "",
    eventDate: new Date().toISOString().split("T")[0],
  });
  const [creatingEvent, setCreatingEvent] = useState(false);

  // Edit Event Form State
  const [editEventData, setEditEventData] = useState({
    name: "",
    description: "",
    location: "",
    eventDate: "",
  });
  const [updatingEvent, setUpdatingEvent] = useState(false);

  // Fetch Events
  const loadEvents = useCallback(async (selectId = null) => {
    try {
      setLoadingEvents(true);
      setError(null);
      const data = await eventService.getEvents();
      setEvents(data);

      if (data.length > 0) {
        const nextId =
          selectId && data.some((e) => e._id === selectId)
            ? selectId
            : selectedEventId && data.some((e) => e._id === selectedEventId)
            ? selectedEventId
            : data[0]._id;
        setSelectedEventId(nextId);
        const cur = data.find((e) => e._id === nextId) || data[0];
        setSelectedEvent(cur);
      } else {
        setSelectedEventId("");
        setSelectedEvent(null);
        setContacts([]);
      }
    } catch (err) {
      console.error("Failed to load events:", err);
      setError(err.message || "Failed to load events list.");
    } finally {
      setLoadingEvents(false);
    }
  }, [selectedEventId]);

  // Fetch Contacts for selected event
  const loadContacts = useCallback(async (eventId) => {
    if (!eventId) {
      setContacts([]);
      return;
    }
    try {
      setLoadingContacts(true);
      const res = await eventService.getEventContacts(eventId, { limit: 200 });
      setContacts(res.contacts || []);
    } catch (err) {
      console.error("Failed to load event contacts:", err);
    } finally {
      setLoadingContacts(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadEvents();
  }, []);

  // When selected event changes
  useEffect(() => {
    if (selectedEventId) {
      const match = events.find((e) => e._id === selectedEventId);
      if (match) setSelectedEvent(match);
      loadContacts(selectedEventId);
    }
  }, [selectedEventId, events, loadContacts]);

  // Filtered contacts
  const filteredContacts = useMemo(() => {
    return contacts.filter((c) => {
      // Status filter
      if (
        statusFilter === "whatsapp_opened" &&
        c.status !== "whatsapp_opened" &&
        c.status !== "completed"
      ) {
        return false;
      }
      if (
        statusFilter === "pending" &&
        (c.status === "whatsapp_opened" || c.status === "completed")
      ) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = c.name?.toLowerCase().includes(q);
        const matchPhone = c.phone?.toLowerCase().includes(q);
        const matchCompany = c.companyName?.toLowerCase().includes(q);
        const matchDesignation = c.designation?.toLowerCase().includes(q);
        const matchSummary = c.summary?.toLowerCase().includes(q);
        const matchRep = c.capturedByName?.toLowerCase().includes(q);
        return matchName || matchPhone || matchCompany || matchSummary || matchRep;
      }

      return true;
    });
  }, [contacts, statusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredContacts.length / pageSize));
  const visibleContacts = filteredContacts.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const pageNumbers = totalPages <= 6
    ? Array.from({ length: totalPages }, (_, index) => index + 1)
    : currentPage <= 3
      ? [1, 2, 3, 4, 5, "…", totalPages]
      : currentPage >= totalPages - 2
        ? [1, "…", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
        : [1, "…", currentPage - 1, currentPage, currentPage + 1, "…", totalPages];

  // Metrics
  const metrics = useMemo(() => {
    const totalCaptured = contacts.length;
    const sentCount = contacts.filter(
      (c) => c.status === "whatsapp_opened" || c.status === "completed"
    ).length;
    const pendingCount = totalCaptured - sentCount;
    const sentRate =
      totalCaptured > 0 ? Math.round((sentCount / totalCaptured) * 100) : 0;

    return {
      totalCaptured,
      sentCount,
      pendingCount,
      sentRate,
    };
  }, [contacts]);

  // Create Event Submit
  const handleCreateEvent = async (e) => {
    e.preventDefault();
    if (!newEventData.name.trim()) return;

    try {
      setCreatingEvent(true);
      const created = await eventService.createEvent(newEventData);
      setShowCreateEventModal(false);
      setNewEventData({
        name: "",
        description: "",
        location: "",
        eventDate: new Date().toISOString().split("T")[0],
      });
      await loadEvents(created._id);
    } catch (err) {
      alert(err.message || "Failed to create event");
    } finally {
      setCreatingEvent(false);
    }
  };

  // Open Edit Event Modal
  const handleOpenEditEvent = (evt = selectedEvent) => {
    if (!evt) return;
    setEditEventData({
      name: evt.name || "",
      description: evt.customMessage || evt.description || evt.whatsappTemplate || "",
      location: evt.venue || evt.location || "",
      eventDate: evt.eventDate
        ? new Date(evt.eventDate).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0],
    });
    setShowEditEventModal(true);
  };

  // Update Event Submit
  const handleUpdateEvent = async (e) => {
    e.preventDefault();
    if (!editEventData.name.trim() || !selectedEventId) return;

    try {
      setUpdatingEvent(true);
      await eventService.updateEvent(selectedEventId, {
        name: editEventData.name.trim(),
        venue: editEventData.location.trim(),
        location: editEventData.location.trim(),
        eventDate: editEventData.eventDate,
        customMessage: editEventData.description.trim(),
        description: editEventData.description.trim(),
      });
      setShowEditEventModal(false);
      await loadEvents(selectedEventId);
    } catch (err) {
      console.error("Failed to update event:", err);
      alert(err.message || "Failed to update event");
    } finally {
      setUpdatingEvent(false);
    }
  };

  // Copy WhatsApp Message
  const handleCopyMessage = (text, id) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Launch WhatsApp Web directly
  const handleDirectWhatsApp = (contact) => {
    if (!contact?.phone) return;
    const cleanDigits = contact.phone.replace(/\D/g, "");
    const intlPhone = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
    const encodedText = encodeURIComponent(
      contact.messageText ||
        `Hello ${contact.name || ""}, it was great connecting with you!`
    );
    const waUrl = `https://wa.me/${intlPhone}?text=${encodedText}`;

    // Mark as whatsapp_opened
    eventService
      .updateContactStatus(selectedEventId, contact._id, "whatsapp_opened")
      .then(() => {
        setContacts((prev) =>
          prev.map((item) =>
            item._id === contact._id
              ? { ...item, status: "whatsapp_opened", sentAt: new Date() }
              : item
          )
        );
      })
      .catch((e) => console.warn("Status update notice:", e));

    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const openAttendeeDetails = (contact) => {
    setActiveAttendee(contact);
    setAttendeeDrawerTab("overview");
    setShowAttendeeModal(true);
  };

  // Export
  const handleExport = () => {
    if (!filteredContacts.length) {
      alert("No contacts available to export for this event.");
      return;
    }
    eventService.exportToExcel(
      filteredContacts,
      selectedEvent?.name || "Event_Attendees"
    );
  };

  return (
    <div className="min-h-full bg-bg-main">
      <div className="p-4 sm:p-5 space-y-3.5 max-w-[1280px] mx-auto">
        {/* ── 1. Top Header & Primary Actions ──────────────────────────────── */}
        <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 pb-0.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#E8F0FE] dark:bg-blue-500/15 border border-[#E2E8F0] dark:border-blue-500/20 flex items-center justify-center text-[#2563EB] dark:text-blue-400 shadow-[0_2px_8px_-2px_rgba(37,99,235,0.16)] shrink-0">
              <CalendarDays className="w-[18px] h-[18px]" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-[20px] sm:text-[21px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.02em] leading-tight">
                  Event Networking Hub
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#EFF6FF] dark:bg-blue-500/15 text-[#1D4ED8] dark:text-blue-300 border border-[#E2E8F0] dark:border-blue-500/20">
                  <Mic className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>Voice AI Capture</span>
                </span>
              </div>
              <p className="text-[12px] text-[#64748B] dark:text-text-secondary mt-0.5">
                Capture event conversations, manage attendees, and send WhatsApp follow-ups.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap w-full lg:w-auto justify-start lg:justify-end">
            <button
              type="button"
              onClick={() => {
                loadEvents();
                if (selectedEventId) loadContacts(selectedEventId);
              }}
              disabled={loadingEvents || loadingContacts}
              title="Refresh events and contacts"
              aria-label="Refresh events and contacts"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white dark:bg-bg-card hover:bg-[#F8FAFC] dark:hover:bg-bg-secondary text-[#1E293B] dark:text-text-primary text-[12px] font-semibold rounded-xl border border-[#E2E8F0] dark:border-border-main transition-colors cursor-pointer shadow-[0_1px_3px_rgba(15,23,42,0.04)] focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  loadingEvents || loadingContacts ? "animate-spin text-[#2563EB]" : "text-[#334155] dark:text-text-secondary"
                }`}
              />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleExport}
              disabled={!filteredContacts.length}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white dark:bg-bg-card hover:bg-[#F8FAFC] dark:hover:bg-bg-secondary text-[#1E293B] dark:text-text-primary text-[12px] font-semibold rounded-xl border border-[#E2E8F0] dark:border-border-main transition-colors cursor-pointer shadow-[0_1px_3px_rgba(15,23,42,0.04)] focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Export Excel</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCreateEventModal(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[12px] font-semibold rounded-xl transition-colors shadow-[0_2px_8px_rgba(37,99,235,0.28)] cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
            >
              <Plus className="w-4 h-4" />
              <span>Create Event</span>
            </button>
          </div>
        </header>

      {/* ── Error Banner (If present) ────────────────────────────────────── */}
      {error && (
        <div
          role="alert"
          className="p-4 rounded-[16px] bg-red-500/10 border border-red-500/30 flex items-start justify-between gap-3 text-xs md:text-sm text-red-600 dark:text-red-400 shadow-2xs"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-red-500 hover:text-red-700 cursor-pointer p-0.5"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── 2. Data Isolation & Privacy Banner ────────────────────────────── */}
      <div className="flex items-start sm:items-center gap-3 rounded-[16px] border border-emerald-200 dark:border-emerald-500/30 bg-[#ECFDF5] dark:bg-emerald-500/10 px-4 py-3 text-[12.5px] text-emerald-950 dark:text-emerald-200 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.03)]">
        <div className="flex items-start sm:items-center gap-3">
          <div className="shrink-0 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 p-2 text-emerald-700 dark:text-emerald-300">
            <Phone className="h-4 w-4" />
          </div>
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3.5">
            <span className="whitespace-nowrap font-bold text-emerald-800 dark:text-emerald-300">
              <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
              Mobile Live Sync Active
            </span>
            <span className="hidden h-4 border-l border-emerald-200 dark:border-emerald-500/30 sm:block" />
            <span className="text-[12px] text-emerald-950/80 dark:text-emerald-200/80">
              Event attendees remain separate from general CRM leads. Captured contacts and recordings stay within their event.
            </span>
          </div>
        </div>
      </div>

      {/* ── 3. Active Event Selector and Summary ─────────────────────────── */}
      <div className="grid grid-cols-1 items-stretch gap-3.5 lg:grid-cols-[minmax(250px,0.75fr)_minmax(0,2fr)]">
        <section className="rounded-[16px] border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card p-4 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)]">
          <h2 className="mb-2 text-[13px] font-bold text-[#111827] dark:text-text-primary">Active Event</h2>
          {events.length > 0 ? (
            <select
              value={selectedEventId}
              onChange={(e) => { setCurrentPage(1); setSelectedEventId(e.target.value); }}
              className="w-full rounded-xl border border-[#E2E8F0] dark:border-border-main bg-[#F8FAFC] dark:bg-bg-main px-3.5 py-2.5 text-[13px] font-semibold text-text-primary focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            >
              {events.map((ev) => <option key={ev._id} value={ev._id}>{ev.name}</option>)}
            </select>
          ) : (
            <p className="rounded-xl border border-dashed border-border-main px-3.5 py-2.5 text-[12.5px] text-text-secondary">No events created yet.</p>
          )}
        </section>

        <section className="flex flex-col justify-center gap-2 rounded-[16px] border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card p-4 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[15px] sm:text-[16px] font-bold text-[#111827] dark:text-text-primary">{selectedEvent?.name || "No active event"}</h2>
              {selectedEvent && <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-500/30 bg-[#ECFDF5] dark:bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400"/>Live (Active)</span>}
            </div>
            {selectedEvent && <button type="button" onClick={() => handleOpenEditEvent(selectedEvent)} className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-secondary/50 px-3 py-1.5 text-[12px] font-semibold text-[#2563EB] dark:text-blue-400 transition hover:bg-[#EFF6FF] dark:hover:bg-blue-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer"><Edit className="h-3.5 w-3.5"/>Edit Event</button>}
          </div>
          {selectedEvent && <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#64748B] dark:text-text-secondary">
            {selectedEvent.location && <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-[#2563EB] dark:text-blue-400"/>{selectedEvent.location}</span>}
            {selectedEvent.eventDate && <span className="inline-flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-[#2563EB] dark:text-blue-400"/>{new Date(selectedEvent.eventDate).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</span>}
          </div>}
          {selectedEvent?.description && <p className="text-[12px] leading-relaxed text-[#64748B] dark:text-text-secondary">{selectedEvent.description}</p>}
        </section>
      </div>

      {/* ── 4. Event Metrics ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center gap-3 rounded-[16px] border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card p-4 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] dark:bg-blue-500/15 text-[#2563EB] dark:text-blue-400"><Users className="h-5 w-5"/></span>
          <div className="min-w-0 flex-1">
            <h3 className="text-[12.5px] font-semibold text-[#111827] dark:text-text-primary">Total Captured</h3>
            <p className="text-[11px] text-[#64748B] dark:text-text-secondary">Attendees</p>
          </div>
          <span className="text-[22px] font-extrabold text-[#111827] dark:text-text-primary tabular-nums">{metrics.totalCaptured}</span>
        </div>
        <div className="flex items-center gap-3 rounded-[16px] border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card p-4 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] dark:bg-emerald-500/15 text-[#0F9D78] dark:text-emerald-400"><FaWhatsapp className="h-5 w-5"/></span>
          <div className="min-w-0 flex-1">
            <h3 className="text-[12.5px] font-semibold text-[#111827] dark:text-text-primary">WhatsApp Sent</h3>
            <p className="text-[11px] text-[#64748B] dark:text-text-secondary">Follow-ups launched</p>
          </div>
          <span className="text-[22px] font-extrabold text-[#0F9D78] dark:text-emerald-400 tabular-nums">{metrics.sentCount}</span>
        </div>
        <div className="flex items-center gap-3 rounded-[16px] border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card p-4 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] dark:bg-blue-500/15 text-[#2563EB] dark:text-blue-400"><Send className="h-5 w-5"/></span>
          <div className="min-w-0 flex-1">
            <h3 className="text-[12.5px] font-semibold text-[#111827] dark:text-text-primary">Sent Rate</h3>
            <p className="text-[11px] text-[#64748B] dark:text-text-secondary">Follow-up rate</p>
          </div>
          <span className="text-[22px] font-extrabold text-[#2563EB] dark:text-blue-400 tabular-nums">{metrics.sentRate}%</span>
        </div>
        <div className="flex items-center gap-3 rounded-[16px] border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card p-4 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] dark:bg-amber-500/15 text-[#D97706] dark:text-amber-400"><Clock className="h-5 w-5"/></span>
          <div className="min-w-0 flex-1">
            <h3 className="text-[12.5px] font-semibold text-[#111827] dark:text-text-primary">Pending Outreach</h3>
            <p className="text-[11px] text-[#64748B] dark:text-text-secondary">Awaiting follow-up</p>
          </div>
          <span className="text-[22px] font-extrabold text-[#D97706] dark:text-amber-400 tabular-nums">{metrics.pendingCount}</span>
        </div>
      </div>

      {/* ── 5. Search, Filter & Attendees Directory ─────────────────────── */}
      <div className="bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main rounded-[16px] shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)] overflow-hidden">
        <div className="flex flex-col gap-0.5 px-4 pb-3 pt-4 sm:px-5">
          <h2 className="text-[15px] sm:text-[16px] font-bold text-[#111827] dark:text-text-primary">Attendees Directory ({contacts.length})</h2>
          <p className="text-[12px] text-[#64748B] dark:text-text-secondary">Manage event attendees and send personalized WhatsApp follow-ups.</p>
        </div>
        {/* Controls Toolbar */}
        <div className="flex flex-col items-stretch justify-between gap-3 border-b border-border-main bg-bg-card px-4 py-3 sm:flex-row sm:items-center sm:px-5">
          {/* Search bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setCurrentPage(1); setSearchQuery(e.target.value); }}
              placeholder="Search by name, phone, company, or discussion..."
              className="w-full bg-bg-main border border-border-main text-text-primary text-xs md:text-sm rounded-xl pl-9 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-pilot-blue/40 focus:border-pilot-blue shadow-2xs"
            />
            {searchQuery && (
              <button
                type="button"
              onClick={() => { setCurrentPage(1); setSearchQuery(""); }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary cursor-pointer p-0.5"
                aria-label="Clear search query"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 self-start sm:self-auto overflow-x-auto text-xs font-bold">
            <button
              type="button"
              onClick={() => { setCurrentPage(1); setStatusFilter("all"); }}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === "all"
                  ? "bg-pilot-blue text-white shadow-2xs"
                  : "bg-bg-main border border-border-main text-text-secondary hover:text-text-primary hover:bg-bg-secondary"
              }`}
            >
              All ({contacts.length})
            </button>
            <button
              type="button"
              onClick={() => { setCurrentPage(1); setStatusFilter("whatsapp_opened"); }}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                statusFilter === "whatsapp_opened"
                  ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40 shadow-2xs"
                  : "bg-bg-main border border-border-main text-text-secondary hover:text-text-primary hover:bg-bg-secondary"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>WhatsApp Sent ({metrics.sentCount})</span>
            </button>
            <button
              type="button"
              onClick={() => { setCurrentPage(1); setStatusFilter("pending"); }}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                statusFilter === "pending"
                  ? "bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/40 shadow-2xs"
                  : "bg-bg-main border border-border-main text-text-secondary hover:text-text-primary hover:bg-bg-secondary"
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              <span>Pending ({metrics.pendingCount})</span>
            </button>
          </div>
        </div>

        {/* Directory Content */}
        {loadingContacts ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-text-secondary">
            <RefreshCw className="w-7 h-7 animate-spin text-pilot-blue" />
            <span className="text-xs md:text-sm font-bold text-text-primary">
              Loading event attendees...
            </span>
          </div>
        ) : filteredContacts.length === 0 ? (
          <div className="py-16 text-center px-4 flex flex-col items-center justify-center">
            <div className="w-14 h-14 rounded-2xl bg-pilot-blue/10 border border-pilot-blue/20 text-pilot-blue flex items-center justify-center mb-3 shadow-2xs">
              <Users className="w-7 h-7" />
            </div>
            <h3 className="text-sm md:text-base font-bold text-text-primary">
              No Attendees Captured Yet
            </h3>
            <p className="text-xs text-text-secondary max-w-md mt-1 mb-4 leading-relaxed">
              {searchQuery
                ? `No attendee matches "${searchQuery}". Try clearing search filters.`
                : "Open the SalesBuster Mobile App, select this event, and tap the Voice Microphone to record conversations and auto-generate WhatsApp messages in real-time."}
            </p>
            {events.length === 0 && (
              <button
                type="button"
                onClick={() => setShowCreateEventModal(true)}
                className="px-4 py-2 rounded-xl bg-pilot-blue hover:bg-pilot-blue-hover text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
              >
                Create First Event
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[1020px] border-collapse text-left text-xs md:text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] dark:border-border-main bg-[#EFF6FF] dark:bg-bg-secondary/60 text-[#1E293B] dark:text-text-secondary font-semibold text-[11px] uppercase tracking-wider">
                    <th className="py-3 px-4">Attendee Name</th>
                    <th className="py-3 px-4">Company / Designation</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4">Captured By</th>
                    <th className="py-3 px-4">Discussion Summary (Voice AI)</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Message Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-main/60">
                  {visibleContacts.map((contact) => {
                    const isSent =
                      contact.status === "whatsapp_opened" ||
                      contact.status === "completed";

                    return (
                      <tr
                        key={contact._id}
                        className="hover:bg-bg-secondary/30 transition-colors group cursor-pointer"
                        onClick={() => {
                          openAttendeeDetails(contact);
                        }}
                      >
                        {/* Attendee Name */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-xs font-bold uppercase text-blue-700">
                              {contact.name ? contact.name.slice(0, 2) : "??"}
                            </div>
                            <div className="min-w-0">
                              <div className="truncate font-bold text-text-primary text-xs md:text-sm">
                                {contact.name || "Unknown Attendee"}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4"><div className="max-w-[180px] truncate font-semibold text-text-primary">{contact.companyName || "—"}</div><div className="mt-0.5 max-w-[180px] truncate text-[11px] text-text-secondary">{contact.designation || "—"}</div></td>

                        {/* Phone Number */}
                        <td className="py-3.5 px-4 font-mono text-xs">
                          {contact.phone ? (
                            <a
                              href={`tel:${contact.phone}`}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1.5 text-text-primary hover:text-pilot-blue transition-colors font-semibold"
                              title={`Call ${contact.phone}`}
                            >
                              <FaWhatsapp className="h-4 w-4 shrink-0 text-emerald-600" />
                              <span>{contact.phone}</span>
                            </a>
                          ) : (
                            <span className="text-text-secondary/50 italic">
                              No Phone
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-xs">
                          <div className="font-bold text-text-primary">
                            {contact.capturedByName || "Sales Rep"}
                          </div>
                          {contact.createdAt && (
                            <div className="text-[11px] text-text-secondary mt-0.5">
                              {new Date(contact.createdAt).toLocaleDateString(
                                undefined,
                                {
                                  month: "short",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                }
                              )}
                            </div>
                          )}
                        </td>

                        <td className="max-w-[260px] py-3.5 px-4"><p className="line-clamp-2 text-xs leading-relaxed text-text-secondary">{contact.summary || <span className="italic text-text-secondary/50">No discussion summary</span>}</p></td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          {isSent ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>WhatsApp Sent</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                              <Clock className="w-3.5 h-3.5" />
                              <span>Pending</span>
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td
                          className="py-3.5 px-4 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-end gap-1.5">
                            <button type="button" onClick={() => openAttendeeDetails(contact)} title="View attendee details" aria-label={`View details for ${contact.name || "attendee"}`} className="rounded-lg border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card p-2 text-[#2563EB] dark:text-blue-400 transition hover:bg-[#EFF6FF] dark:hover:bg-blue-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer"><Eye className="h-4 w-4"/></button>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyMessage(contact.messageText, contact._id)
                              }
                              title="Copy personalized message"
                              aria-label="Copy personalized message"
                              className="rounded-lg border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card p-2 text-text-secondary transition-colors hover:bg-bg-secondary focus-visible:ring-2 focus-visible:ring-pilot-blue focus-visible:outline-none cursor-pointer"
                            >
                              {copiedId === contact._id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDirectWhatsApp(contact)}
                              title="Open WhatsApp Web & Send"
                              aria-label={`Open WhatsApp Web & Send message to ${contact.name || "attendee"}`}
                              className="inline-flex items-center justify-center rounded-lg bg-green-600 p-2 text-white transition-colors hover:bg-green-700 focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:outline-none"
                            >
                              <FaWhatsapp className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Directory View */}
            <div className="block md:hidden divide-y divide-border-main/60">
              {visibleContacts.map((contact) => {
                const isSent =
                  contact.status === "whatsapp_opened" ||
                  contact.status === "completed";

                return (
                  <div
                    key={contact._id}
                    onClick={() => {
                      openAttendeeDetails(contact);
                    }}
                    className="p-4 hover:bg-bg-secondary/30 transition-colors space-y-3 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-blue-600 text-white flex items-center justify-center font-bold text-xs uppercase shrink-0 shadow-2xs">
                          {contact.name ? contact.name.slice(0, 2) : "??"}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-text-primary text-sm truncate">
                            {contact.name || "Unknown Attendee"}
                          </div>
                          {contact.companyName && (
                            <div className="text-[11px] text-text-secondary flex items-center gap-1 mt-0.5 truncate">
                              <Building2 className="w-3 h-3 text-text-secondary/70 shrink-0" />
                              <span>{contact.companyName}</span>
                              {contact.designation && (
                                <span className="text-text-secondary/70"> • {contact.designation}</span>
                              )}
                            </div>
                          )}
                          {!contact.companyName && contact.designation && (
                            <div className="text-[11px] text-text-secondary flex items-center gap-1 mt-0.5 truncate">
                              <span>{contact.designation}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Status */}
                      {isSent ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shrink-0">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Sent</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 shrink-0">
                          <Clock className="w-3 h-3" />
                          <span>Pending</span>
                        </span>
                      )}
                    </div>

                    {/* Phone & Rep row */}
                    <div className="flex items-center justify-between text-xs text-text-secondary">
                      {contact.phone ? (
                        <span className="font-mono font-semibold text-text-primary flex items-center gap-1">
                          <Phone className="w-3 h-3 text-pilot-blue shrink-0" />
                          {contact.phone}
                        </span>
                      ) : (
                        <span className="italic text-text-secondary/50">No Phone</span>
                      )}

                      <span className="text-[11px] font-medium">
                        Rep: <strong className="text-text-primary">{contact.capturedByName || "SR"}</strong>
                      </span>
                    </div>

                    {/* Discussion Summary */}
                    {contact.summary && (
                      <p className="text-xs text-text-secondary line-clamp-2 leading-relaxed bg-bg-main p-2 rounded-lg border border-border-main/50">
                        {contact.summary}
                      </p>
                    )}

                    {/* Actions row */}
                    <div
                      className="flex items-center justify-end gap-2 pt-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyMessage(contact.messageText, contact._id)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border-main bg-bg-card text-text-secondary hover:text-text-primary text-xs font-semibold"
                      >
                        {copiedId === contact._id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-500" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy Msg</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDirectWhatsApp(contact)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white font-bold text-xs shadow-2xs"
                      >
                        <FaWhatsapp className="w-3.5 h-3.5" />
                        <span>Launch WhatsApp</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            {filteredContacts.length > 0 && (
              <div className="flex flex-col gap-3 border-t border-border-main px-4 py-3.5 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <span className="text-text-secondary">Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filteredContacts.length)} of {filteredContacts.length} attendees</span>
                <nav aria-label="Attendee pages" className="flex items-center justify-end gap-1">
                  <button type="button" disabled={currentPage === 1} onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} aria-label="Previous page" className="rounded-lg border border-border-main bg-bg-card p-2 text-text-secondary hover:bg-bg-secondary disabled:opacity-40"><ChevronLeft className="h-4 w-4"/></button>
                  {pageNumbers.map((page, index) => page === "…" ? <span key={`ellipsis-${index}`} className="px-1.5 text-text-secondary">…</span> : <button type="button" key={page} aria-current={currentPage === page ? "page" : undefined} onClick={() => setCurrentPage(page)} className={`min-w-8 rounded-lg border px-2.5 py-2 font-semibold ${currentPage === page ? "border-blue-600 bg-blue-600 text-white" : "border-border-main bg-bg-card text-text-primary hover:bg-bg-secondary"}`}>{page}</button>)}
                  <button type="button" disabled={currentPage >= totalPages} onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))} aria-label="Next page" className="rounded-lg border border-border-main bg-bg-card p-2 text-text-secondary hover:bg-bg-secondary disabled:opacity-40"><ChevronRight className="h-4 w-4"/></button>
                </nav>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── 5. Attendee Detail Slide-Over Modal ───────────────────────────── */}
      {showAttendeeModal && activeAttendee && (
        <div
          className="fixed inset-0 z-50 flex justify-start bg-black/45 backdrop-blur-[2px] animate-in fade-in duration-150"
          onClick={() => setShowAttendeeModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="attendee-drawer-title"
            className="flex h-full max-h-[100dvh] w-full max-w-md animate-in slide-in-from-left duration-200 flex-col border-r border-border-main bg-bg-card shadow-2xl sm:m-3 sm:h-[calc(100dvh-24px)] sm:rounded-2xl sm:border"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border-main px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-blue-600 text-white font-bold flex items-center justify-center text-sm shadow-2xs">
                  {activeAttendee.name ? activeAttendee.name.slice(0, 2) : "??"}
                </div>
                <div>
                  <h3 id="attendee-drawer-title" className="font-bold text-text-primary text-base">
                    {activeAttendee.name || "Unknown Attendee"}
                  </h3>
                  <p className="text-xs text-text-secondary">
                    {activeAttendee.companyName || "No Company Specified"}
                    {activeAttendee.designation ? ` • ${activeAttendee.designation}` : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAttendeeModal(false)}
                aria-label="Close attendee details"
                className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-secondary transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div role="tablist" aria-label="Attendee detail sections" className="mx-5 flex border-b border-border-main sm:mx-6">
              {[{ id: "overview", label: "Overview" }, { id: "contact", label: "Contact Details" }].map((tab) => <button key={tab.id} type="button" role="tab" aria-selected={attendeeDrawerTab === tab.id} onClick={() => setAttendeeDrawerTab(tab.id)} className={`min-h-11 border-b-2 px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 ${attendeeDrawerTab === tab.id ? "border-blue-600 text-blue-700" : "border-transparent text-text-secondary hover:text-text-primary"}`}>{tab.label}</button>)}
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-xs md:text-sm sm:px-6">
              {attendeeDrawerTab === "overview" ? (
                <>
                  <section className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                    <h4 className="mb-2 flex items-center gap-2 font-bold text-text-primary"><Mic className="h-4 w-4 text-blue-700"/>Voice AI Capture — Discussion Summary</h4>
                    <p className="leading-relaxed text-text-secondary">{activeAttendee.summary || "No discussion summary available."}</p>
                  </section>
                  <section className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
                    <div className="mb-2 flex items-center justify-between gap-2"><h4 className="flex items-center gap-2 font-bold text-text-primary"><FaWhatsapp className="h-4 w-4 text-emerald-600"/>Personalized WhatsApp Follow-up</h4><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${activeAttendee.status === "whatsapp_opened" || activeAttendee.status === "completed" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{activeAttendee.status === "whatsapp_opened" || activeAttendee.status === "completed" ? "Sent" : "Pending"}</span></div>
                    <div className="whitespace-pre-wrap rounded-lg border border-border-main bg-bg-card p-3 leading-relaxed text-text-primary">{activeAttendee.messageText || "No message text available."}</div>
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <button type="button" onClick={() => handleCopyMessage(activeAttendee.messageText, "modal-attendee")} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-border-main bg-bg-card px-3 py-2.5 text-xs font-bold text-text-primary hover:bg-bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">{copiedId === "modal-attendee" ? <Check className="h-4 w-4 text-emerald-600"/> : <Copy className="h-4 w-4"/>}{copiedId === "modal-attendee" ? "Copied" : "Copy Message"}</button>
                      <button type="button" onClick={() => handleDirectWhatsApp(activeAttendee)} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"><FaWhatsapp className="h-4 w-4"/>Open WhatsApp</button>
                    </div>
                    <p className="mt-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-[11px] leading-relaxed text-blue-900">WhatsApp opens with the message filled in. The status updates when you launch the message.</p>
                  </section>
                </>
              ) : (
                <section className="divide-y divide-border-main rounded-xl border border-border-main bg-bg-card px-4">
                  {[["Phone", activeAttendee.phone], ["Company", activeAttendee.companyName], ["Designation", activeAttendee.designation], ["Captured by", activeAttendee.capturedByName], ["Captured time", activeAttendee.createdAt ? new Date(activeAttendee.createdAt).toLocaleString() : null]].map(([label, value]) => <div key={label} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"><span className="font-semibold text-text-secondary">{label}</span><span className="break-all font-medium text-text-primary">{value || "Not provided"}</span></div>)}
                </section>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-border-main px-5 py-4 sm:px-6">
              <button
                type="button"
                onClick={() => setShowAttendeeModal(false)}
                className="px-4 py-2 rounded-xl border border-border-main bg-bg-card text-text-primary font-bold text-xs cursor-pointer hover:bg-bg-secondary transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleDirectWhatsApp(activeAttendee)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-xs cursor-pointer shadow-xs transition-colors"
              >
                <FaWhatsapp className="w-4 h-4" />
                <span>Launch WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 6. Create Event Modal ────────────────────────────────────────── */}
      {showCreateEventModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setShowCreateEventModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-event-title"
            className="bg-bg-card border border-border-main rounded-2xl w-full max-w-xl shadow-2xl p-5 md:p-6 space-y-4 max-h-[90dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3.5 border-b border-border-main">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-pilot-blue/10 border border-pilot-blue/20 text-pilot-blue flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <h3 id="create-event-title" className="font-bold text-text-primary text-base">
                  Create New Event
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateEventModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-secondary transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-4 text-xs md:text-sm">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                  Event Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Tech Expo 2026, Global Summit"
                  value={newEventData.name}
                  onChange={(e) =>
                    setNewEventData({ ...newEventData, name: e.target.value })
                  }
                  className="w-full bg-bg-main border border-border-main rounded-xl px-3.5 py-2.5 text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:ring-2 focus:ring-pilot-blue/40 focus:border-pilot-blue transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                  Event Date
                </label>
                <input
                  type="date"
                  value={newEventData.eventDate}
                  onChange={(e) =>
                    setNewEventData({ ...newEventData, eventDate: e.target.value })
                  }
                  className="w-full bg-bg-main border border-border-main rounded-xl px-3.5 py-2.5 text-text-primary focus:outline-none focus:ring-2 focus:ring-pilot-blue/40 focus:border-pilot-blue transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                  Location / Venue
                </label>
                <input
                  type="text"
                  placeholder="e.g., Hall 4, HITEX Hyderabad"
                  value={newEventData.location}
                  onChange={(e) =>
                    setNewEventData({ ...newEventData, location: e.target.value })
                  }
                  className="w-full bg-bg-main border border-border-main rounded-xl px-3.5 py-2.5 text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:ring-2 focus:ring-pilot-blue/40 focus:border-pilot-blue transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                  Description / Topic (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Target audience, discussion context..."
                  value={newEventData.description}
                  onChange={(e) =>
                    setNewEventData({
                      ...newEventData,
                      description: e.target.value,
                    })
                  }
                  className="w-full bg-bg-main border border-border-main rounded-xl px-3.5 py-2.5 text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:ring-2 focus:ring-pilot-blue/40 focus:border-pilot-blue transition-all resize-none"
                />
              </div>

              <div className="pt-3.5 border-t border-border-main flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCreateEventModal(false)}
                  className="px-4 py-2 rounded-xl border border-border-main bg-bg-card text-text-primary font-bold text-xs cursor-pointer hover:bg-bg-secondary transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingEvent || !newEventData.name.trim()}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-pilot-blue hover:bg-pilot-blue-hover text-white font-bold text-xs cursor-pointer shadow-xs active:scale-98 transition-all disabled:opacity-50"
                >
                  {creatingEvent && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{creatingEvent ? "Creating..." : "Save Event"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ── Edit Event Modal ────────────────────────────────────────── */}
      {showEditEventModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setShowEditEventModal(false)}
        >
          <div
            className="bg-bg-card border border-border-main rounded-2xl w-full max-w-md shadow-2xl p-5 md:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3.5 border-b border-border-main">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Edit className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-text-primary text-base">
                  Edit Event
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEditEventModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-secondary transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateEvent} className="space-y-4 text-xs md:text-sm">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                  Event Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Tech Expo 2026, Global Summit"
                  value={editEventData.name}
                  onChange={(e) =>
                    setEditEventData({ ...editEventData, name: e.target.value })
                  }
                  className="w-full bg-bg-main border border-border-main rounded-xl px-3.5 py-2.5 text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:ring-2 focus:ring-pilot-blue/40 focus:border-pilot-blue transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                  Event Date
                </label>
                <input
                  type="date"
                  value={editEventData.eventDate}
                  onChange={(e) =>
                    setEditEventData({ ...editEventData, eventDate: e.target.value })
                  }
                  className="w-full bg-bg-main border border-border-main rounded-xl px-3.5 py-2.5 text-text-primary focus:outline-none focus:ring-2 focus:ring-pilot-blue/40 focus:border-pilot-blue transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                  Location / Venue
                </label>
                <input
                  type="text"
                  placeholder="e.g., Hall 4, HITEX Hyderabad"
                  value={editEventData.location}
                  onChange={(e) =>
                    setEditEventData({ ...editEventData, location: e.target.value })
                  }
                  className="w-full bg-bg-main border border-border-main rounded-xl px-3.5 py-2.5 text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:ring-2 focus:ring-pilot-blue/40 focus:border-pilot-blue transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                  Custom Message / Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Custom WhatsApp text or event notes..."
                  value={editEventData.description}
                  onChange={(e) =>
                    setEditEventData({
                      ...editEventData,
                      description: e.target.value,
                    })
                  }
                  className="w-full bg-bg-main border border-border-main rounded-xl px-3.5 py-2.5 text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:ring-2 focus:ring-pilot-blue/40 focus:border-pilot-blue transition-all resize-none"
                />
              </div>

              <div className="pt-3.5 border-t border-border-main flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowEditEventModal(false)}
                  className="px-4 py-2 rounded-xl border border-border-main bg-bg-card text-text-primary font-bold text-xs cursor-pointer hover:bg-bg-secondary transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingEvent || !editEventData.name.trim()}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-pilot-blue hover:bg-pilot-blue-hover text-white font-bold text-xs cursor-pointer shadow-xs active:scale-98 transition-all disabled:opacity-50"
                >
                  {updatingEvent && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{updatingEvent ? "Updating..." : "Update Event"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
