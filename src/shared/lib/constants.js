export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "https://betaapi.salesbuster.ai/api";

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: `${API_BASE_URL}/auth/login`,
    ACCESS_SUMMARY: `${API_BASE_URL}/auth/access-summary`,
    FORGOT_PASSWORD: `${API_BASE_URL}/auth/forgot-password`,
    RESET_PASSWORD: `${API_BASE_URL}/auth/reset-password`,
    SEND_OTP: `${API_BASE_URL}/auth/send-otp`,
    TRIAL_SIGNUP: `${API_BASE_URL}/auth/trial-signup`,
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
    BULK_ASSIGN: `${API_BASE_URL}/leads/bulk-assign`,
  },
  ACTIVITIES: {
    BASE: `${API_BASE_URL}/activities`,
  },
  FOLLOWUPS: {
    BASE: `${API_BASE_URL}/followups`,
  },
  WHATSAPP: {
    STATUS: `${API_BASE_URL}/whatsapp/status`,
    LOGOUT: `${API_BASE_URL}/whatsapp/logout`,
    CONVERSATIONS: `${API_BASE_URL}/whatsapp/conversations`,
    CONVERSATION: (leadId) => `${API_BASE_URL}/whatsapp/conversation/${leadId}`,
    MARK_READ: (leadId) =>
      `${API_BASE_URL}/whatsapp/conversation/${leadId}/read`,
    SEND_MESSAGE: `${API_BASE_URL}/whatsapp/message/send`,
    AI_TOGGLE: `${API_BASE_URL}/whatsapp/ai/toggle`,
    SETTINGS: `${API_BASE_URL}/whatsapp/settings`,
    // AI Chat Summarization — POST with optional { forceRefresh: true } body
    SUMMARIZE_CONVERSATION: (leadId) =>
      `${API_BASE_URL}/whatsapp/conversation/${leadId}/summarize`,
    // Admin team WhatsApp status overview
    TEAM_STATUS: `${API_BASE_URL}/whatsapp/team-status`,
  },
  INSTAGRAM: {
    STATUS: `${API_BASE_URL}/instagram/status`,
    ONBOARD: `${API_BASE_URL}/instagram/onboard`,
    DISCONNECT: `${API_BASE_URL}/instagram/disconnect`,
    RULES: `${API_BASE_URL}/instagram/rules`,
    RULE: (id) => `${API_BASE_URL}/instagram/rules/${id}`,
    CONVERSATIONS: `${API_BASE_URL}/instagram/conversations`,
    MESSAGES: (contactId) =>
      `${API_BASE_URL}/instagram/conversation/${contactId}/messages`,
    MARK_READ: (contactId) =>
      `${API_BASE_URL}/instagram/conversation/${contactId}/read`,
    SEND_MESSAGE: `${API_BASE_URL}/instagram/message/send`,
    REPLY_COMMENT: `${API_BASE_URL}/instagram/comment/reply`,
    PAGE_POSTS: `${API_BASE_URL}/instagram/page-posts`,
  },
  WHATSAPP_CLOUD: {
    STATUS: `${API_BASE_URL}/whatsapp/cloud/status`,
    DISCONNECT: `${API_BASE_URL}/whatsapp/cloud/disconnect`,
    TEMPLATES: `${API_BASE_URL}/whatsapp/cloud/templates`,
    CREATE_TEMPLATE: `${API_BASE_URL}/whatsapp/cloud/templates`,
    DELETE_TEMPLATE: (id) => `${API_BASE_URL}/whatsapp/cloud/templates/${id}`,
    SYNC_TEMPLATES: `${API_BASE_URL}/whatsapp/cloud/templates/sync`,
    UPLOAD_HEADER_MEDIA: `${API_BASE_URL}/whatsapp/cloud/header-media`,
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
  WHATSAPP_AUTOMATIONS: {
    SETTINGS: `${API_BASE_URL}/organizations/my-org/ai-settings`,
  },
  ANALYTICS: {
    BASE: `${API_BASE_URL}/analytics`,
    DASHBOARD: `${API_BASE_URL}/analytics/dashboard`,
    ROOT_CAUSE: `${API_BASE_URL}/analytics/root-cause`,
    TODAY: `${API_BASE_URL}/analytics/today`,
    AI_LIMITS: `${API_BASE_URL}/analytics/ai-limits`,
    AI_LIMITS_REFRESH: `${API_BASE_URL}/analytics/ai-limits/refresh`,
    DAILY_LEADS: (salesperson) =>
      `${API_BASE_URL}/analytics/${encodeURIComponent(salesperson)}/daily-leads`,
  },
  ORGANIZATIONS: {
    MY_ORG: `${API_BASE_URL}/organizations/my-org`,
    SERVICES: `${API_BASE_URL}/organizations/services`,
    AI_SETTINGS: `${API_BASE_URL}/organizations/my-org/ai-settings`,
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
    CONTACT_STATUS: (id, contactId) =>
      `${API_BASE_URL}/events/${id}/contacts/${contactId}/status`,
    SUMMARIZE_TEXT: `${API_BASE_URL}/events/summarize-text`,
  },
  SUPPORT: {
    AI_CHAT: `${API_BASE_URL}/support/ai-chat`,
    TICKETS: `${API_BASE_URL}/support/tickets`,
    TICKET: (id) => `${API_BASE_URL}/support/tickets/${id}`,
  },
  MARKETING_ROI: {
    DASHBOARD: `${API_BASE_URL}/marketing-roi/dashboard`,
    CAMPAIGNS: `${API_BASE_URL}/marketing-roi/campaigns`,
    CAMPAIGN: `${API_BASE_URL}/marketing-roi/campaign`,
    CAMPAIGN_ITEM: (id) => `${API_BASE_URL}/marketing-roi/campaign/${id}`,
    SYNC: `${API_BASE_URL}/marketing-roi/sync`,
    EXPORT: `${API_BASE_URL}/marketing-roi/export`,
  },
  PAYMENT: {
    CREATE_ORDER: `${API_BASE_URL}/payment/cashfree/create-order`,
    ORDER_STATUS: (orderId) =>
      `${API_BASE_URL}/payment/cashfree/order/${orderId}`,
    INVOICE: (orderId) =>
      `${API_BASE_URL}/payment/cashfree/order/${orderId}/invoice`,
    HISTORY: `${API_BASE_URL}/payment/cashfree/history`,
    ADMIN_ORDERS: `${API_BASE_URL}/payment/cashfree/admin/orders`,
    PRICING_CONFIG: `${API_BASE_URL}/payment/cashfree/public/pricing-config`,
    ADDON_QUOTE: `${API_BASE_URL}/payment/cashfree/addon-quote`,
    RECORDING_SEATS: `${API_BASE_URL}/payment/cashfree/recording-seats`,
    RENEWAL_CHANNELS: `${API_BASE_URL}/payment/cashfree/renewal-channels`,
    RECORDING_ACCESS: `${API_BASE_URL}/payment/cashfree/recording-access`,
    SEAT_QUOTE: `${API_BASE_URL}/payment/cashfree/seat-quote`,
    ADMIN_PRICING_SETTINGS: `${API_BASE_URL}/payment/cashfree/admin/pricing-settings`,
  },
  WALLET: {
    SUMMARY: `${API_BASE_URL}/wallet/summary`,
    TRANSACTIONS: `${API_BASE_URL}/wallet/transactions`,
  },
  SALES_COACH: {
    META: `${API_BASE_URL}/sales-coach/meta`,
    MY_PROGRESS: `${API_BASE_URL}/sales-coach/my-progress`,
    ACTIVE_INSIGHT: `${API_BASE_URL}/sales-coach/insights/active`,
    MARK_INSIGHT_VIEWED: (id) => `${API_BASE_URL}/sales-coach/insights/${id}/mark-viewed`,
    SESSIONS: `${API_BASE_URL}/sales-coach/sessions`,
    SESSION: (id) => `${API_BASE_URL}/sales-coach/sessions/${id}`,
    COMPLETE_SESSION: (id) => `${API_BASE_URL}/sales-coach/sessions/${id}/complete`,
    ASSIGNMENTS: `${API_BASE_URL}/sales-coach/assignments`,
    ASSIGNMENT: (id) => `${API_BASE_URL}/sales-coach/assignments/${id}`,
    DASHBOARD: `${API_BASE_URL}/sales-coach/dashboard`,
    MATERIALS: `${API_BASE_URL}/sales-coach/materials`,
    MATERIAL: (id) => `${API_BASE_URL}/sales-coach/materials/${id}`,
    MATERIAL_FILE: (id) => `${API_BASE_URL}/sales-coach/materials/${id}/file`,
  },
};

export const BACKEND_URL = API_BASE_URL.replace(/\/api$/, "");

export const ENABLE_AI_AUDIO_ANALYSIS =
  import.meta.env.VITE_ENABLE_AI_AUDIO_ANALYSIS !== "false";
