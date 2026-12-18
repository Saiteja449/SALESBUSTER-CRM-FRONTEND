import React, { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import {
  Sparkles,
  Bot,
  LifeBuoy,
  Ticket,
  Send,
  CheckCircle2,
  AlertCircle,
  Clock,
  Headphones,
  Check,
  RefreshCw,
  ExternalLink,
  MessageSquare,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useSupportModal } from "../SupportModalContext.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";

const QUICK_PROMPTS = [
  "How do I pair WhatsApp via code or QR?",
  "Why are call recordings not syncing from Android?",
  "How to assign incoming leads to sales reps?",
  "How do I import leads from Excel / CSV?",
];

const CATEGORIES = [
  { id: "technical_issue", label: "Technical Bug / Issue" },
  { id: "whatsapp_meta", label: "WhatsApp & Meta Coexistence" },
  { id: "call_recording", label: "Call Recording & Mobile App" },
  { id: "leads_pipeline", label: "Leads Directory & Pipeline" },
  { id: "billing", label: "Billing & Subscriptions" },
  { id: "feature_request", label: "Feature Request" },
  { id: "general", label: "General Inquiry" },
];

const CALENDLY_BASE_URL = "https://calendly.com/team-salesbuster/30min";

export default function SupportCenter() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get("tab");

  const {
    activeTab: contextTab,
    setActiveTab: setContextTab,
    handoffData,
    setHandoffData,
    meetingContext,
  } = useSupportModal();

  const { currentUser, organization } = useAuth();

  // Primary active tab state synchronized with URL query params
  const activeTab = urlTab || contextTab || "instant_ai";

  const handleTabChange = (tabId) => {
    setSearchParams({ tab: tabId });
    setContextTab(tabId);
  };

  // --- Tab 1: AI Chat State ---
  const [chatMessages, setChatMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I am your SalesBuster Instant Support Assistant. Ask me anything about WhatsApp pairing, call recording, lead management, or setup. How can I assist you today?",
      timestamp: new Date(),
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [resolvedSuccessToast, setResolvedSuccessToast] = useState(false);
  const chatBottomRef = useRef(null);

  // --- Tab 2: Report Form State ---
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("technical_issue");
  const [priority, setPriority] = useState("medium");
  const [description, setDescription] = useState("");
  const [isSubmittingTicket, setIsSubmittingTicket] = useState(false);
  const [ticketSuccess, setTicketSuccess] = useState(null);

  // --- Tab 3: Tickets Tracker State ---
  const [tickets, setTickets] = useState([]);
  const [isLoadingTickets, setIsLoadingTickets] = useState(false);
  const [ticketFilter, setTicketFilter] = useState("all");
  const [selectedTicketId, setSelectedTicketId] = useState(null);

  // Auto-scroll chat
  useEffect(() => {
    if (activeTab === "instant_ai") {
      chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, activeTab]);

  // Handle handoff pre-fill when escalated from AI chat
  useEffect(() => {
    if (handoffData) {
      if (handoffData.subject) setSubject(handoffData.subject);
      if (handoffData.category) setCategory(handoffData.category);
      if (handoffData.description) setDescription(handoffData.description);
    }
  }, [handoffData]);

  // Fetch tickets on mount & when My Tickets tab is active
  useEffect(() => {
    fetchTickets();
  }, []);

  useEffect(() => {
    if (activeTab === "my_tickets") {
      fetchTickets();
    }
  }, [activeTab]);

  const fetchTickets = async () => {
    try {
      setIsLoadingTickets(true);
      const res = await axios.get(API_ENDPOINTS.SUPPORT.TICKETS);
      if (res.data?.success) {
        setTickets(res.data.tickets || []);
      }
    } catch (err) {
      console.error("Error fetching tickets:", err);
    } finally {
      setIsLoadingTickets(false);
    }
  };

  // 1. Send Message to AI Support
  const handleSendAiMessage = async (textToSend) => {
    const query = (textToSend || chatInput).trim();
    if (!query || isAiLoading) return;

    const userMsg = { role: "user", content: query, timestamp: new Date() };
    const newHistory = [...chatMessages, userMsg];
    setChatMessages(newHistory);
    setChatInput("");
    setIsAiLoading(true);

    try {
      const res = await axios.post(API_ENDPOINTS.SUPPORT.AI_CHAT, {
        message: query,
        history: newHistory.map((m) => ({ role: m.role, content: m.content })),
      });

      if (res.data?.success) {
        const assistantMsg = {
          role: "assistant",
          content: res.data.reply,
          timestamp: new Date(),
          suggestedSubject: res.data.suggestedSubject,
          suggestedCategory: res.data.suggestedCategory,
        };
        setChatMessages((prev) => [...prev, assistantMsg]);
      }
    } catch (err) {
      setChatMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "I encountered a temporary connection issue. You can click 'Still need help? Report an Issue' below to raise a ticket directly with our engineering team.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsAiLoading(false);
    }
  };

  // 2. Mark AI Issue as Resolved
  const handleMarkResolved = () => {
    setResolvedSuccessToast(true);
    setTimeout(() => {
      setResolvedSuccessToast(false);
    }, 4000);
  };

  // 3. One-Click Escalation from AI Chat to Ticket
  const handleEscalateToTicket = (lastMsg) => {
    const fullTranscript = chatMessages.map((m) => ({
      role: m.role,
      content: m.content,
      timestamp: m.timestamp,
    }));

    const firstUserMsg = chatMessages.find((m) => m.role === "user");
    const summary =
      lastMsg?.suggestedSubject || firstUserMsg?.content?.slice(0, 70) || "CRM Technical Inquiry";

    setHandoffData({
      subject: summary,
      category: lastMsg?.suggestedCategory || "technical_issue",
      description: `Issue raised from AI Chat:\n"${firstUserMsg?.content || summary}"`,
      aiChatHistory: fullTranscript,
      aiSummary: summary,
    });

    handleTabChange("report_issue");
  };

  // 4. Submit Human Support Ticket
  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;

    try {
      setIsSubmittingTicket(true);
      const payload = {
        subject: subject.trim(),
        category,
        priority,
        description: description.trim(),
        aiChatHistory: handoffData?.aiChatHistory || [],
        aiSummary: handoffData?.aiSummary || subject.trim(),
      };

      const res = await axios.post(API_ENDPOINTS.SUPPORT.TICKETS, payload);
      if (res.data?.success) {
        setTicketSuccess(res.data.ticket);
        setSubject("");
        setDescription("");
        setHandoffData(null);
        fetchTickets();
        setTimeout(() => {
          setTicketSuccess(null);
          handleTabChange("my_tickets");
        }, 1500);
      }
    } catch (err) {
      alert(err.response?.data?.error || "Failed to submit ticket. Please try again.");
    } finally {
      setIsSubmittingTicket(false);
    }
  };

  // Filtered tickets
  const filteredTickets = tickets.filter((t) => {
    if (ticketFilter === "all") return true;
    return t.status === ticketFilter;
  });

  const openTicketsCount = tickets.filter((t) => t.status === "open" || t.status === "in_progress").length;

  return (
    <div className="min-h-full bg-bg-main">
      <div className="p-4 sm:p-5 space-y-3.5 max-w-[1280px] mx-auto">
        {/* Top Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 pb-0.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#E8F0FE] dark:bg-blue-500/15 border border-[#E2E8F0] dark:border-blue-500/20 flex items-center justify-center text-[#2563EB] dark:text-blue-400 shadow-[0_2px_8px_-2px_rgba(37,99,235,0.16)] shrink-0">
              <LifeBuoy className="w-[18px] h-[18px]" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-[20px] sm:text-[21px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.02em] leading-tight">
                  Support &amp; Help Center
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#EFF6FF] dark:bg-blue-500/15 text-[#1D4ED8] dark:text-blue-300 border border-[#E2E8F0] dark:border-blue-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  24/7 AI &amp; Engineering Support
                </span>
              </div>
              <p className="text-[12px] text-[#64748B] dark:text-text-secondary mt-0.5">
                Ask instant technical questions, submit tickets directly to engineering, and track resolution in real time.
              </p>
            </div>
          </div>

          {/* Quick Stats Pills */}
          <div className="flex items-center gap-2.5 self-start md:self-auto">
            <div className="px-3.5 py-2 rounded-[14px] bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main shadow-[0_2px_8px_-2px_rgba(15,23,42,0.04)]">
              <span className="text-[#64748B] dark:text-text-secondary block text-[10px] uppercase font-semibold tracking-wider">
                Active Tickets
              </span>
              <span className="font-bold text-[#111827] dark:text-text-primary text-[14px] tabular-nums">
                {openTicketsCount}
              </span>
            </div>
            <div className="px-3.5 py-2 rounded-[14px] bg-white dark:bg-bg-card border border-[#E2E8F0] dark:border-border-main shadow-[0_2px_8px_-2px_rgba(15,23,42,0.04)]">
              <span className="text-[#64748B] dark:text-text-secondary block text-[10px] uppercase font-semibold tracking-wider">
                Avg Response
              </span>
              <span className="font-bold text-[#0F9D78] dark:text-emerald-400 text-[14px]">
                —
              </span>
            </div>
          </div>
        </header>

      {/* Tabs Navigation Bar */}
      <div role="tablist" aria-label="Support options" className="flex items-center gap-1.5 rounded-[16px] border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card p-1.5 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.04)] overflow-x-auto">
        {/* Tab 1: Instant Support (AI) */}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "instant_ai"}
          onClick={() => handleTabChange("instant_ai")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "instant_ai"
              ? "bg-[#2563EB] text-white shadow-[0_2px_8px_rgba(37,99,235,0.28)]"
              : "bg-transparent text-[#64748B] dark:text-text-secondary hover:text-[#111827] dark:hover:text-text-primary hover:bg-[#F8FAFC] dark:hover:bg-bg-secondary/40"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Instant Support</span>
          <span className="text-[11px] opacity-80">(AI Help)</span>
        </button>

        {/* Tab 2: Report an Issue */}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "report_issue"}
          onClick={() => handleTabChange("report_issue")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "report_issue"
              ? "bg-[#2563EB] text-white shadow-[0_2px_8px_rgba(37,99,235,0.28)]"
              : "bg-transparent text-[#64748B] dark:text-text-secondary hover:text-[#111827] dark:hover:text-text-primary hover:bg-[#F8FAFC] dark:hover:bg-bg-secondary/40"
          }`}
        >
          <AlertCircle className="w-3.5 h-3.5" />
          <span>Report an Issue</span>
          <span className="text-[11px] opacity-80">(Human Support)</span>
        </button>

        {/* Tab 3: My Tickets Tracker */}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "my_tickets"}
          onClick={() => handleTabChange("my_tickets")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "my_tickets"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-bg-card border border-border-main text-text-secondary hover:text-text-primary hover:bg-bg-secondary/40"
          }`}
        >
          <Ticket className="w-4 h-4" />
          <span>My Tickets</span>
          {tickets.length > 0 && (
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                activeTab === "my_tickets"
                  ? "bg-white/20 text-white"
                  : "bg-bg-secondary text-text-primary"
              }`}
            >
              {tickets.length}
            </span>
          )}
        </button>

        {/* Tab 4: 1-on-1 Consultation */}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "consultation"}
          onClick={() => handleTabChange("consultation")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "consultation"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-bg-card border border-border-main text-text-secondary hover:text-text-primary hover:bg-bg-secondary/40"
          }`}
        >
          <Headphones className="w-4 h-4" />
          <span>Book 1-on-1 Consultation</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: INSTANT SUPPORT (AI HELP) */}
      {/* ========================================================================= */}
      {activeTab === "instant_ai" && (
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.75fr)_minmax(320px,0.9fr)] items-start gap-4">
        <div className="bg-bg-card border border-border-main rounded-2xl shadow-xs overflow-hidden flex flex-col min-h-[540px] h-[min(700px,75vh)]">
          {/* AI Status Banner */}
          <div className="px-5 py-3 border-b border-border-main bg-gradient-to-r from-bg-card via-blue-500/5 to-bg-card flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-text-secondary">
              <Bot className="w-4 h-4 text-blue-500" />
              <span>
                Connected to <strong>SalesBuster Knowledge Base</strong> (WhatsApp Coexistence, Call Sync, Leads & Setup).
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleTabChange("report_issue")}
              className="text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline flex items-center gap-1"
            >
              Need human engineers? Raise Ticket &rarr;
            </button>
          </div>

          {resolvedSuccessToast && (
            <div className="bg-emerald-500/15 border-b border-emerald-500/30 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-300 font-semibold flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Awesome! We are glad your issue was resolved automatically.
            </div>
          )}

          {/* Chat Messages Scroll */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {chatMessages.map((msg, idx) => {
              const isAssistant = msg.role === "assistant";
              return (
                <div
                  key={idx}
                  className={`flex items-start gap-3 ${
                    isAssistant ? "justify-start" : "justify-end"
                  }`}
                >
                  {isAssistant && (
                    <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Bot className="w-5 h-5" />
                    </div>
                  )}
                  <div
                    className={`max-w-[85%] md:max-w-[75%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                      isAssistant
                        ? "bg-bg-secondary/40 border border-border-main text-text-primary shadow-xs"
                        : "bg-blue-600 text-white rounded-br-xs shadow-xs"
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{msg.content}</div>

                    {/* Resolution Choices for Assistant responses (except intro) */}
                    {isAssistant && idx > 0 && (
                      <div className="mt-3.5 pt-3 border-t border-border-main/60 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleMarkResolved}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-700/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 transition-all cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Issue Resolved
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEscalateToTicket(msg)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/20 transition-all cursor-pointer"
                        >
                          <AlertCircle className="w-3.5 h-3.5" />
                          Still need help? Report an Issue
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isAiLoading && (
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
                  <Bot className="w-5 h-5" />
                </div>
                <div className="bg-bg-secondary/40 border border-border-main rounded-2xl px-4 py-2.5 text-xs text-text-secondary flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                  Analyzing CRM knowledge base...
                </div>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Quick Prompt Pills */}
          <div className="px-4 sm:px-6 py-2.5 border-t border-border-main/50 bg-bg-secondary/20 flex items-center gap-2 overflow-x-auto">
            <span className="text-[10px] font-bold text-text-secondary uppercase tracking-wider shrink-0">
              Suggested:
            </span>
            {QUICK_PROMPTS.map((prompt, pIdx) => (
              <button
                key={pIdx}
                type="button"
                onClick={() => handleSendAiMessage(prompt)}
                disabled={isAiLoading}
                className="px-3 py-1.5 rounded-full text-xs bg-bg-card hover:bg-bg-secondary border border-border-main text-text-secondary hover:text-text-primary whitespace-nowrap transition-colors cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <div className="p-3 sm:p-4 border-t border-border-main bg-bg-card flex items-center gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendAiMessage()}
              placeholder="Ask anything about WhatsApp pairing, call recordings, leads, setup..."
              disabled={isAiLoading}
              className="flex-1 bg-bg-secondary/40 border border-border-main rounded-xl px-4 py-3 text-xs sm:text-sm text-text-primary focus:outline-hidden focus:ring-1 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={() => handleSendAiMessage()}
              disabled={!chatInput.trim() || isAiLoading}
              className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40 transition-all cursor-pointer font-semibold flex items-center gap-2 shadow-xs"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </div>
        <aside className="space-y-4">
          <section className="bg-bg-card border border-border-main rounded-2xl shadow-xs overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-border-main bg-bg-secondary/20 px-4 py-3">
              <AlertCircle className="h-4 w-4 text-blue-600" aria-hidden="true" />
              <div className="min-w-0"><h2 className="text-sm font-bold text-text-primary">Report an Issue</h2><p className="text-[11px] text-text-secondary">Human support</p></div>
              <button type="button" onClick={() => handleTabChange("report_issue")} className="ml-auto rounded text-xs font-semibold text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">Full form</button>
            </div>
            {ticketSuccess ? (
              <div className="p-4" role="status"><p className="text-sm font-semibold text-emerald-700">Ticket {ticketSuccess.ticketNumber} was submitted.</p><p className="mt-1 text-xs text-text-secondary">Opening your ticket list…</p></div>
            ) : (
              <form onSubmit={handleSubmitTicket} className="space-y-3 p-4">
                <div><label htmlFor="support-inline-subject" className="mb-1 block text-xs font-semibold text-text-primary">Subject <span className="text-red-500">*</span></label><input id="support-inline-subject" required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Briefly describe the issue" className="w-full rounded-lg border border-border-main bg-bg-card px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" /></div>
                <div className="grid grid-cols-2 gap-2">
                  <div><label htmlFor="support-inline-category" className="mb-1 block text-xs font-semibold text-text-primary">Category</label><select id="support-inline-category" value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-lg border border-border-main bg-bg-card px-2.5 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">{CATEGORIES.map((cat) => <option key={cat.id} value={cat.id}>{cat.label}</option>)}</select></div>
                  <div><label htmlFor="support-inline-priority" className="mb-1 block text-xs font-semibold text-text-primary">Priority</label><select id="support-inline-priority" value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full rounded-lg border border-border-main bg-bg-card px-2.5 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></div>
                </div>
                <div><label htmlFor="support-inline-description" className="mb-1 block text-xs font-semibold text-text-primary">Detailed explanation <span className="text-red-500">*</span></label><textarea id="support-inline-description" required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What happened? Include any error message." className="w-full resize-y rounded-lg border border-border-main bg-bg-card px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" /></div>
                {handoffData?.aiChatHistory?.length > 0 && <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-800 dark:text-emerald-300">AI troubleshooting transcript will be attached to this ticket.</p>}
                <button type="submit" disabled={isSubmittingTicket} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">{isSubmittingTicket ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Ticket className="h-3.5 w-3.5" />}{isSubmittingTicket ? "Submitting…" : "Submit Ticket"}</button>
              </form>
            )}
          </section>

          <section className="bg-bg-card border border-border-main rounded-2xl shadow-xs overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-border-main bg-bg-secondary/20 px-4 py-3"><div className="flex items-center gap-2"><Ticket className="h-4 w-4 text-blue-600" aria-hidden="true" /><h2 className="text-sm font-bold text-text-primary">My Tickets <span className="text-text-secondary">({tickets.length})</span></h2></div><button type="button" onClick={() => handleTabChange("my_tickets")} className="rounded text-xs font-semibold text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">View all <span aria-hidden="true">→</span></button></div>
            <div className="divide-y divide-border-main/70 px-4">
              {isLoadingTickets ? <p className="py-4 text-xs text-text-secondary">Loading tickets…</p> : tickets.length === 0 ? <p className="py-4 text-xs text-text-secondary">No tickets yet. Submit an issue if you need help.</p> : tickets.slice(0, 3).map((ticket) => <button type="button" key={ticket._id} onClick={() => { setSelectedTicketId(ticket._id); handleTabChange("my_tickets"); }} className="flex w-full items-center gap-3 py-3 text-left hover:bg-bg-secondary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-text-primary">{ticket.subject}</span><span className="mt-0.5 block text-[10px] text-text-secondary">{ticket.ticketNumber} · {new Date(ticket.createdAt).toLocaleDateString()}</span></span><span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${ticket.status === "open" ? "bg-emerald-500/10 text-emerald-700" : ticket.status === "in_progress" ? "bg-amber-500/10 text-amber-700" : "bg-bg-secondary text-text-secondary"}`}>{ticket.status?.replace("_", " ")}</span></button>)}
            </div>
          </section>

          <section className="flex items-center gap-3 rounded-2xl border border-border-main bg-bg-card p-4 shadow-xs"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-700"><Headphones className="h-5 w-5" aria-hidden="true" /></div><div className="min-w-0 flex-1"><h2 className="text-sm font-bold text-text-primary">Book a consultation</h2><p className="mt-0.5 text-xs text-text-secondary">Get one-on-one setup and workflow help.</p></div><button type="button" onClick={() => handleTabChange("consultation")} className="shrink-0 rounded-lg border border-blue-300 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">Book</button></section>
        </aside>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: REPORT AN ISSUE (HUMAN SUPPORT & TICKETING) */}
      {/* ========================================================================= */}
      {activeTab === "report_issue" && (
        <div className="bg-bg-card border border-border-main rounded-2xl p-6 sm:p-8 shadow-xs">
          {ticketSuccess ? (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h3 className="text-lg font-bold text-text-primary">
                Support Ticket Raised Successfully!
              </h3>
              <p className="text-xs sm:text-sm text-text-secondary max-w-md">
                Ticket <strong>{ticketSuccess.ticketNumber}</strong> has been logged. Our engineering
                team will review your issue and attached conversation history immediately.
              </p>
              <div className="pt-2 text-xs text-blue-600 font-semibold animate-pulse">
                Redirecting to My Tickets...
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitTicket} className="space-y-5 max-w-3xl mx-auto">
              <div className="border-b border-border-main pb-4">
                <h2 className="text-base sm:text-lg font-bold text-text-primary">
                  Submit a Support Ticket
                </h2>
                <p className="text-xs text-text-secondary mt-1">
                  Our technical engineering team will review your diagnostic logs and ticket details.
                </p>
              </div>

              {/* Auto Handoff Notice */}
              {handoffData?.aiChatHistory?.length > 0 && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3">
                  <Check className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-300">
                    <strong>AI Chat Transcript Attached:</strong> Our support engineers can view the full
                    troubleshooting conversation. You do not need to re-explain the issue.
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs sm:text-sm font-bold text-text-primary mb-1.5">
                  Issue Subject / Summary <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. WhatsApp pairing code expired repeatedly"
                  className="w-full bg-bg-secondary/40 border border-border-main rounded-xl px-4 py-2.5 text-xs sm:text-sm text-text-primary focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs sm:text-sm font-bold text-text-primary mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-bg-secondary/40 border border-border-main rounded-xl px-4 py-2.5 text-xs sm:text-sm text-text-primary focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs sm:text-sm font-bold text-text-primary mb-1.5">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full bg-bg-secondary/40 border border-border-main rounded-xl px-4 py-2.5 text-xs sm:text-sm text-text-primary focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="low">Low (General question)</option>
                    <option value="medium">Medium (Standard issue)</option>
                    <option value="high">High (Urgent production issue)</option>
                    <option value="urgent">Urgent (System down / Blocking)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-bold text-text-primary mb-1.5">
                  Detailed Explanation <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={5}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide any additional details or error messages encountered..."
                  className="w-full bg-bg-secondary/40 border border-border-main rounded-xl p-4 text-xs sm:text-sm text-text-primary focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Submitter Details Auto-Filled */}
              <div className="p-3.5 rounded-xl bg-bg-secondary/30 border border-border-main text-xs text-text-secondary flex flex-wrap items-center gap-4">
                <span>
                  <strong>Reporter:</strong> {currentUser?.name || "User"}
                </span>
                <span>
                  <strong>Email:</strong> {currentUser?.email}
                </span>
                <span>
                  <strong>Organization:</strong> {organization?.name || "Client"}
                </span>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => handleTabChange("instant_ai")}
                  className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-text-secondary hover:text-text-primary hover:bg-bg-secondary/50 transition-colors"
                >
                  Back to AI Help
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTicket}
                  className="px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white transition-all cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {isSubmittingTicket ? "Submitting Ticket..." : "Submit Support Ticket"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: MY TICKETS (STATUS TRACKING & HISTORY) */}
      {/* ========================================================================= */}
      {activeTab === "my_tickets" && (
        <div className="bg-bg-card border border-border-main rounded-2xl shadow-xs overflow-hidden flex flex-col">
          {/* Filter Bar */}
          <div className="px-5 py-3.5 border-b border-border-main bg-bg-secondary/20 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {["all", "open", "in_progress", "resolved"].map((st) => (
                <button
                  key={st}
                  onClick={() => setTicketFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                    ticketFilter === st
                      ? "bg-blue-600 text-white"
                      : "text-text-secondary hover:text-text-primary hover:bg-bg-secondary"
                  }`}
                >
                  {st.replace("_", " ")}
                </button>
              ))}
            </div>
            <button
              onClick={fetchTickets}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-main text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-bg-secondary transition-colors"
              title="Refresh tickets"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingTickets ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>

          {/* Tickets List */}
          <div className="p-5 sm:p-6">
            {isLoadingTickets ? (
              <div className="py-16 text-center text-xs text-text-secondary">
                Loading tickets...
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="py-16 flex flex-col items-center justify-center text-center space-y-2">
                <Ticket className="w-12 h-12 text-text-secondary/40" />
                <p className="text-sm font-bold text-text-primary">No Support Tickets Found</p>
                <p className="text-xs text-text-secondary max-w-sm">
                  You currently have no tickets matching this filter. If you have an issue, submit a ticket in the Report an Issue tab.
                </p>
                <button
                  type="button"
                  onClick={() => handleTabChange("report_issue")}
                  className="mt-3 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
                >
                  Create First Ticket
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredTickets.map((t) => {
                  const isSelected = selectedTicketId === t._id;
                  return (
                    <div
                      key={t._id}
                      className={`p-4 sm:p-5 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? "bg-blue-500/5 border-blue-500/40 shadow-xs"
                          : "bg-bg-secondary/20 border-border-main hover:border-blue-500/30"
                      }`}
                      onClick={() => setSelectedTicketId(isSelected ? null : t._id)}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-md">
                            {t.ticketNumber}
                          </span>
                          <span className="text-sm font-bold text-text-primary">{t.subject}</span>
                        </div>

                        {/* Status Pill */}
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              t.status === "open"
                                ? "bg-blue-500/10 text-blue-600 border border-blue-500/20"
                                : t.status === "in_progress"
                                ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                                : "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                            }`}
                          >
                            {t.status.replace("_", " ")}
                          </span>
                          {isSelected ? (
                            <ChevronUp className="w-4 h-4 text-text-secondary" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-text-secondary" />
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between text-xs text-text-secondary gap-2">
                        <span>Category: <strong>{t.category.replace("_", " ")}</strong></span>
                        <span>Created: {new Date(t.createdAt).toLocaleString()}</span>
                      </div>

                      {/* Expanded Drawer Details */}
                      {isSelected && (
                        <div className="mt-4 pt-4 border-t border-border-main/60 space-y-3.5 text-xs sm:text-sm">
                          <div>
                            <strong className="text-text-primary block mb-1">Problem Description:</strong>
                            <p className="text-text-secondary whitespace-pre-wrap leading-relaxed">
                              {t.description}
                            </p>
                          </div>

                          {/* Resolution Notes from Super Admin */}
                          {t.resolutionNotes && (
                            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                              <strong className="text-emerald-700 dark:text-emerald-300 block mb-1">
                                Support Team Resolution Notes:
                              </strong>
                              <p className="text-emerald-900 dark:text-emerald-100 whitespace-pre-wrap leading-relaxed">
                                {t.resolutionNotes}
                              </p>
                              {t.resolvedAt && (
                                <div className="mt-2 text-[11px] text-emerald-600">
                                  Resolved on {new Date(t.resolvedAt).toLocaleString()} by{" "}
                                  {t.resolvedBy || "Support Engineer"}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Attached AI Chat Transcript */}
                          {t.aiChatHistory && t.aiChatHistory.length > 0 && (
                            <div className="p-3.5 rounded-xl bg-bg-secondary/40 border border-border-main">
                              <strong className="text-text-primary text-xs block mb-2">
                                Attached AI Troubleshooting Transcript ({t.aiChatHistory.length}{" "}
                                messages):
                              </strong>
                              <div className="space-y-2 max-h-48 overflow-y-auto text-xs">
                                {t.aiChatHistory.map((m, mIdx) => (
                                  <div key={mIdx}>
                                    <span className="font-bold text-text-secondary">
                                      {m.role === "assistant" ? "AI Assistant" : "User"}:
                                    </span>{" "}
                                    <span className="text-text-primary">{m.content}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: 1-ON-1 CONSULTATION (CALENDLY EMBED / MEETING) */}
      {/* ========================================================================= */}
      {activeTab === "consultation" && (
        <div className="bg-bg-card border border-border-main rounded-2xl shadow-xs overflow-hidden h-[750px] relative flex flex-col">
          <div className="p-4 border-b border-border-main bg-bg-secondary/20 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-text-primary">
                Book 1-on-1 Human Technical Assistance
              </h3>
              <p className="text-xs text-text-secondary">
                Select a convenient 30-minute slot with our solutions engineering team.
              </p>
            </div>
            <a
              href={`${CALENDLY_BASE_URL}?name=${encodeURIComponent(
                currentUser?.name || organization?.name || ""
              )}&email=${encodeURIComponent(currentUser?.email || organization?.email || "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-xs"
            >
              <span>Open in New Tab</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          <div className="flex-1 relative">
            <iframe
              src={`${CALENDLY_BASE_URL}?name=${encodeURIComponent(
                currentUser?.name || organization?.name || ""
              )}&email=${encodeURIComponent(currentUser?.email || organization?.email || "")}`}
              width="100%"
              height="100%"
              frameBorder="0"
              title="Calendly Consultation"
            />
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
