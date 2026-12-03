import axios from "axios";
import { API_BASE_URL } from "../utils/constants.js";

export const telephonyService = {
  async clickToCall({ leadId = null, customerPhone = "", customerName = "" }) {
    const res = await axios.post(`${API_BASE_URL}/telephony/call`, {
      leadId,
      customerPhone,
      customerName,
    });
    return res.data;
  },

  async getCallHistory(params = {}) {
    const res = await axios.get(`${API_BASE_URL}/telephony/calls`, { params });
    return res.data;
  },

  async getTelephonyConfig() {
    const res = await axios.get(`${API_BASE_URL}/telephony/config`);
    return res.data;
  },

  async saveTelephonyConfig(payload) {
    const res = await axios.put(`${API_BASE_URL}/telephony/config`, payload);
    return res.data;
  },

  async getTeams() {
    const res = await axios.get(`${API_BASE_URL}/telephony/teams`);
    return res.data;
  },

  async createTeam(payload) {
    const res = await axios.post(`${API_BASE_URL}/telephony/teams`, payload);
    return res.data;
  },

  async deleteTeam(id) {
    const res = await axios.delete(`${API_BASE_URL}/telephony/teams/${id}`);
    return res.data;
  },

  async updateMyAvailability(payload) {
    const res = await axios.patch(`${API_BASE_URL}/telephony/availability`, payload);
    return res.data;
  },

  async getIvrConfig() {
    const res = await axios.get(`${API_BASE_URL}/ivr/config`);
    return res.data;
  },

  async saveIvrConfig(payload) {
    const res = await axios.put(`${API_BASE_URL}/ivr/config`, payload);
    return res.data;
  },

  async getIvrReports() {
    const res = await axios.get(`${API_BASE_URL}/ivr/reports`);
    return res.data;
  },

  async adminListOrgs() {
    const res = await axios.get(`${API_BASE_URL}/telephony/admin/orgs`);
    return res.data;
  },

  async adminAssignVirtualNumber(orgId, payload) {
    const res = await axios.put(`${API_BASE_URL}/telephony/admin/assign/${orgId}`, payload);
    return res.data;
  },

  async analyzeCall(callId) {
    const res = await axios.post(`${API_BASE_URL}/telephony/calls/${callId}/analyze`);
    return res.data;
  },

  async getExecutivePerformance() {
    const res = await axios.get(`${API_BASE_URL}/telephony/performance`);
    return res.data;
  },

  async fetchRecordingBlob(callId) {
    const res = await axios.get(`${API_BASE_URL}/telephony/calls/${callId}/recording`, {
      responseType: "blob",
    });
    return res.data;
  },
};

export default telephonyService;
