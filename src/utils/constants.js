export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "https://betaapi.salesbuster.ai/api";

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: `${API_BASE_URL}/auth/login`,
  },
  USERS: {
    BASE: `${API_BASE_URL}/users`,
  },
  NOTIFICATIONS: {
    BASE: `${API_BASE_URL}/notifications`,
  },
  LEADS: {
    BASE: `${API_BASE_URL}/leads`,
    IMPORT_EXCEL: `${API_BASE_URL}/leads/import-excel`,
  },
  ACTIVITIES: {
    BASE: `${API_BASE_URL}/activities`,
  },
  FOLLOWUPS: {
    BASE: `${API_BASE_URL}/followups`,
  },
  WHATSAPP: {
    CONNECT: `${API_BASE_URL}/whatsapp/connect`,
    STATUS: `${API_BASE_URL}/whatsapp/status`,
    LOGOUT: `${API_BASE_URL}/whatsapp/logout`,
    QR: `${API_BASE_URL}/whatsapp/qr`,
    PAIRING_CODE: `${API_BASE_URL}/whatsapp/pairing-code`,
    CONVERSATIONS: `${API_BASE_URL}/whatsapp/conversations`,
    CONVERSATION: (leadId) => `${API_BASE_URL}/whatsapp/conversation/${leadId}`,
    SEND_MESSAGE: `${API_BASE_URL}/whatsapp/message/send`,
    AI_TOGGLE: `${API_BASE_URL}/whatsapp/ai/toggle`,
    SETTINGS: `${API_BASE_URL}/whatsapp/settings`,
    MY_AI_TOGGLE: `${API_BASE_URL}/whatsapp/my-ai-toggle`,
    // AI Chat Summarization — POST with optional { forceRefresh: true } body
    SUMMARIZE_CONVERSATION: (leadId) =>
      `${API_BASE_URL}/whatsapp/conversation/${leadId}/summarize`,
    // Admin team WhatsApp status overview
    TEAM_STATUS: `${API_BASE_URL}/whatsapp/team-status`,
  },
  WHATSAPP_CLOUD: {
    STATUS: `${API_BASE_URL}/whatsapp/cloud/status`,
    CONNECT: `${API_BASE_URL}/whatsapp/cloud/connect`,
    DISCONNECT: `${API_BASE_URL}/whatsapp/cloud/disconnect`,
    TEMPLATES: `${API_BASE_URL}/whatsapp/cloud/templates`,
    CREATE_TEMPLATE: `${API_BASE_URL}/whatsapp/cloud/templates`,
    DELETE_TEMPLATE: (id) => `${API_BASE_URL}/whatsapp/cloud/templates/${id}`,
    SYNC_TEMPLATES: `${API_BASE_URL}/whatsapp/cloud/templates/sync`,
    AUDIENCE_ESTIMATE: `${API_BASE_URL}/whatsapp/cloud/audience/estimate`,
    AUDIENCE_BATCHES: `${API_BASE_URL}/whatsapp/cloud/audience/batches`,
    CAMPAIGNS: `${API_BASE_URL}/whatsapp/cloud/campaigns`,
    CAMPAIGN: (id) => `${API_BASE_URL}/whatsapp/cloud/campaigns/${id}`,
    START: (id) => `${API_BASE_URL}/whatsapp/cloud/campaigns/${id}/start`,
    PAUSE: (id) => `${API_BASE_URL}/whatsapp/cloud/campaigns/${id}/pause`,
    RESUME: (id) => `${API_BASE_URL}/whatsapp/cloud/campaigns/${id}/resume`,
    CANCEL: (id) => `${API_BASE_URL}/whatsapp/cloud/campaigns/${id}/cancel`,
    RESCHEDULE: (id) =>
      `${API_BASE_URL}/whatsapp/cloud/campaigns/${id}/reschedule`,
    RETRY_FAILED: (id) =>
      `${API_BASE_URL}/whatsapp/cloud/campaigns/${id}/retry-failed`,
    RECIPIENTS: (id) =>
      `${API_BASE_URL}/whatsapp/cloud/campaigns/${id}/recipients`,
    ANALYTICS: (id) =>
      `${API_BASE_URL}/whatsapp/cloud/campaigns/${id}/analytics`,
  },
  ANALYTICS: {
    BASE: `${API_BASE_URL}/analytics`,
    DASHBOARD: `${API_BASE_URL}/analytics/dashboard`,
    TODAY: `${API_BASE_URL}/analytics/today`,
    AI_LIMITS: `${API_BASE_URL}/analytics/ai-limits`,
    AI_LIMITS_REFRESH: `${API_BASE_URL}/analytics/ai-limits/refresh`,
    DAILY_LEADS: (salesperson) =>
      `${API_BASE_URL}/analytics/${encodeURIComponent(salesperson)}/daily-leads`,
  },
  ORGANIZATIONS: {
    MY_ORG: `${API_BASE_URL}/organizations/my-org`,
    AI_SETTINGS: `${API_BASE_URL}/organizations/my-org/ai-settings`,
    VALIDATE_GEMINI_KEY: `${API_BASE_URL}/organizations/my-org/validate-gemini-key`,
    KNOWLEDGE_UPLOAD: `${API_BASE_URL}/organizations/my-org/knowledge-base/upload`,
    KNOWLEDGE_DELETE: (docId) =>
      `${API_BASE_URL}/organizations/my-org/knowledge-base/${docId}`,
    SERVICE_IMAGE_UPLOAD: `${API_BASE_URL}/organizations/my-org/services/upload-image`,
  },
  AI_ASSISTANT: {
    CHAT: `${API_BASE_URL}/ai-assistant/chat`,
    SESSIONS: `${API_BASE_URL}/ai-assistant/sessions`,
    SESSION: (id) => `${API_BASE_URL}/ai-assistant/sessions/${id}`,
    CONFIRM_EMAIL_REPORT: `${API_BASE_URL}/ai-assistant/confirm-email-report`,
  },
  EVENTS: {
    BASE: `${API_BASE_URL}/events`,
    EVENT: (id) => `${API_BASE_URL}/events/${id}`,
    CONTACTS: (id) => `${API_BASE_URL}/events/${id}/contacts`,
    CONTACT_STATUS: (id, contactId) => `${API_BASE_URL}/events/${id}/contacts/${contactId}/status`,
    SUMMARIZE_TEXT: `${API_BASE_URL}/events/summarize-text`,
  },
  SUPPORT: {
    AI_CHAT: `${API_BASE_URL}/support/ai-chat`,
    TICKETS: `${API_BASE_URL}/support/tickets`,
    TICKET: (id) => `${API_BASE_URL}/support/tickets/${id}`,
  },
};

export const BACKEND_URL = API_BASE_URL.replace(/\/api$/, "");

export const ENABLE_AI_AUDIO_ANALYSIS =
  import.meta.env.VITE_ENABLE_AI_AUDIO_ANALYSIS !== "false";
