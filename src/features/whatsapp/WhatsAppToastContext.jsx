import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { socket } from "../../shared/lib/socket.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { useLeads } from "../leads/LeadsContext.jsx";
import { useNotifications } from "../notifications/NotificationContext.jsx";
import WhatsAppLeadToastContainer, { playLeadAlertChime } from "./components/WhatsAppLeadToast.jsx";

const WhatsAppToastContext = createContext(null);

export function WhatsAppToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const { isAuthenticated, organization, currentUser } = useAuth();
  const { refreshData } = useLeads();
  const { refreshNotifications } = useNotifications();

  // Alert deduplication cache to prevent duplicate alerts within 5 seconds
  const recentAlertsRef = useRef(new Map());
  const isDuplicateAlert = useCallback((key, windowMs = 5000) => {
    if (!key) return false;
    const now = Date.now();
    const lastSeen = recentAlertsRef.current.get(key);
    if (lastSeen && now - lastSeen < windowMs) {
      return true;
    }
    recentAlertsRef.current.set(key, now);
    if (recentAlertsRef.current.size > 100) {
      for (const [k, time] of recentAlertsRef.current.entries()) {
        if (now - time > 30000) {
          recentAlertsRef.current.delete(k);
        }
      }
    }
    return false;
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearToasts = useCallback(() => {
    setToasts([]);
  }, []);

  const addLeadToast = useCallback(
    ({ lead, message, assignedRepName, timestamp }) => {
      const leadKey = `lead_${lead?._id || lead?.id || lead?.phone || ""}`;
      if (isDuplicateAlert(leadKey)) {
        return;
      }

      const newToast = {
        id: "wa_lead_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
        lead,
        message,
        assignedRepName: assignedRepName || "Unassigned",
        timestamp: timestamp || new Date(),
      };

      // Play audio chime alert
      playLeadAlertChime();

      // Show toast (stack max 3 active alerts)
      setToasts((prev) => [newToast, ...prev.slice(0, 2)]);

      // Seamlessly sync leads and notifications in background
      if (typeof refreshData === "function") {
        refreshData();
      }
      if (typeof refreshNotifications === "function") {
        refreshNotifications();
      }
    },
    [refreshData, refreshNotifications, isDuplicateAlert]
  );

  const addAiFollowupToast = useCallback(
    ({ followup, lead, message, assignedRepName, timestamp }) => {
      const followupId = followup?.id || followup?._id;
      const leadId = lead?._id || lead?.id || followup?.leadId || "lead";
      const dateKey = followup?.date || "";
      const timeKey = followup?.time || "";
      const dedupKey = followupId
        ? `ai_followup_${followupId}`
        : `ai_followup_${leadId}_${dateKey}_${timeKey}`;

      if (isDuplicateAlert(dedupKey)) {
        return;
      }

      const cleanText = (val, fallback = "") => {
        if (!val) return fallback;
        const s = String(val).trim();
        if (
          s.toLowerCase() === "null" ||
          s.toLowerCase() === "undefined" ||
          s.toLowerCase() === "none" ||
          s.toLowerCase() === "n/a"
        ) {
          return fallback;
        }
        return s;
      };

      const cleanNotes =
        cleanText(message) ||
        cleanText(followup?.notes) ||
        (lead?.service ? `Follow-up scheduled for ${cleanText(lead.service)}` : "Follow-up scheduled by AI Agent");

      const newToast = {
        id: "ai_followup_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
        toastType: "ai_followup",
        followup: followup ? { ...followup, notes: cleanNotes } : null,
        lead,
        message: cleanNotes,
        assignedRepName: cleanText(assignedRepName, "Unassigned"),
        timestamp: timestamp || new Date(),
      };

      // Play audio chime alert
      playLeadAlertChime();

      // Show toast (stack max 3 active alerts)
      setToasts((prev) => [newToast, ...prev.slice(0, 2)]);

      // Seamlessly sync leads, followups and notifications in background
      if (typeof refreshData === "function") {
        refreshData();
      }
      if (typeof refreshNotifications === "function") {
        refreshNotifications();
      }
    },
    [refreshData, refreshNotifications, isDuplicateAlert]
  );

  useEffect(() => {
    if (!isAuthenticated) return;

    // Ensure client joins organization room for tenant scoped events
    const orgId = organization?.id || organization?._id || currentUser?.organizationId;
    if (orgId) {
      socket.emit("join_organization", orgId);
    }

    const handleWhatsAppNewLead = (data) => {
      console.log("[DEBUG] Received whatsapp_new_lead socket event:", data);
      if (data && data.lead) {
        addLeadToast({
          lead: data.lead,
          message: data.message,
          assignedRepName: data.assignedRepName,
          timestamp: data.timestamp,
        });
      }
    };

    const handleAiNewFollowup = (data) => {
      console.log("[DEBUG] Received ai_new_followup socket event:", data);
      if (data && (data.followup || data.lead)) {
        addAiFollowupToast({
          followup: data.followup,
          lead: data.lead,
          message: data.message || data.followup?.notes,
          assignedRepName: data.assignedRepName,
          timestamp: data.timestamp,
        });
      }
    };

    socket.on("whatsapp_new_lead", handleWhatsAppNewLead);
    socket.on("new_lead", handleWhatsAppNewLead);
    socket.on("ai_new_followup", handleAiNewFollowup);

    return () => {
      socket.off("whatsapp_new_lead", handleWhatsAppNewLead);
      socket.off("new_lead", handleWhatsAppNewLead);
      socket.off("ai_new_followup", handleAiNewFollowup);
    };
  }, [
    isAuthenticated,
    organization?.id,
    organization?._id,
    currentUser?.organizationId,
    addLeadToast,
    addAiFollowupToast,
  ]);

  return (
    <WhatsAppToastContext.Provider
      value={{
        toasts,
        dismissToast,
        clearToasts,
        addLeadToast,
        addAiFollowupToast,
      }}
    >
      {children}
      <WhatsAppLeadToastContainer toasts={toasts} onDismiss={dismissToast} />
    </WhatsAppToastContext.Provider>
  );
}

export function useWhatsAppToast() {
  const context = useContext(WhatsAppToastContext);
  if (!context) {
    throw new Error("useWhatsAppToast must be used within a WhatsAppToastProvider");
  }
  return context;
}
