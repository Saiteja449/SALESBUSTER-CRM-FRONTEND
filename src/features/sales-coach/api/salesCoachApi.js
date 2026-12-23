import axios from "axios";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const salesCoachApi = {
  getMeta: async () => {
    const res = await axios.get(API_ENDPOINTS.SALES_COACH.META, { headers: authHeaders() });
    return res.data?.data;
  },
  getMyProgress: async (params = null) => {
    const query =
      typeof params === "string"
        ? { userId: params }
        : params && typeof params === "object"
          ? params
          : {};
    const res = await axios.get(API_ENDPOINTS.SALES_COACH.MY_PROGRESS, {
      headers: authHeaders(),
      params: query,
    });
    return res.data?.data;
  },
  getActiveInsight: async (userId = null) => {
    const res = await axios.get(API_ENDPOINTS.SALES_COACH.ACTIVE_INSIGHT, {
      headers: authHeaders(),
      params: userId ? { userId } : {},
    });
    return res.data?.data;
  },
  markInsightViewed: async (insightId) => {
    const res = await axios.post(
      API_ENDPOINTS.SALES_COACH.MARK_INSIGHT_VIEWED(insightId),
      {},
      { headers: authHeaders() }
    );
    return res.data?.data;
  },
  startSession: async (payload) => {
    const res = await axios.post(API_ENDPOINTS.SALES_COACH.SESSIONS, payload, {
      headers: authHeaders(),
    });
    return res.data?.data;
  },
  completeSession: async (sessionId, payload = {}) => {
    const res = await axios.post(
      API_ENDPOINTS.SALES_COACH.COMPLETE_SESSION(sessionId),
      payload,
      { headers: authHeaders() }
    );
    return res.data?.data;
  },
  listSessions: async (params = {}) => {
    const res = await axios.get(API_ENDPOINTS.SALES_COACH.SESSIONS, {
      headers: authHeaders(),
      params,
    });
    return res.data;
  },
  getSession: async (sessionId) => {
    const res = await axios.get(API_ENDPOINTS.SALES_COACH.SESSION(sessionId), {
      headers: authHeaders(),
    });
    return res.data?.data;
  },
  deleteSession: async (sessionId) => {
    const res = await axios.delete(API_ENDPOINTS.SALES_COACH.SESSION(sessionId), {
      headers: authHeaders(),
    });
    return res.data;
  },
  listAssignments: async (params = {}) => {
    const res = await axios.get(API_ENDPOINTS.SALES_COACH.ASSIGNMENTS, {
      headers: authHeaders(),
      params,
    });
    return res.data?.data || [];
  },
  createAssignments: async (payload) => {
    const res = await axios.post(API_ENDPOINTS.SALES_COACH.ASSIGNMENTS, payload, {
      headers: authHeaders(),
    });
    return res.data?.data || [];
  },
  deleteAssignment: async (assignmentId) => {
    const res = await axios.delete(API_ENDPOINTS.SALES_COACH.ASSIGNMENT(assignmentId), {
      headers: authHeaders(),
    });
    return res.data;
  },
  getDashboard: async (params = {}) => {
    const res = await axios.get(API_ENDPOINTS.SALES_COACH.DASHBOARD, {
      headers: authHeaders(),
      params,
    });
    return res.data?.data;
  },
};
