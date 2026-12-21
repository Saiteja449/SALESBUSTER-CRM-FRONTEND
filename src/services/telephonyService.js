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

  async getMembers() {
    const res = await axios.get(`${API_BASE_URL}/telephony/members`);
    return res.data;
  },

  async addMember(payload) {
    const res = await axios.post(`${API_BASE_URL}/telephony/members`, payload);
    return res.data;
  },

  async updateMember(id, payload) {
    const res = await axios.put(`${API_BASE_URL}/telephony/members/${id}`, payload);
    return res.data;
  },

  async deleteMember(id) {
    const res = await axios.delete(`${API_BASE_URL}/telephony/members/${id}`);
    return res.data;
  },

  async blockNumber(phone) {
    const res = await axios.post(`${API_BASE_URL}/telephony/block`, { phone });
    return res.data;
  },

  async unblockNumber(phone) {
    const res = await axios.post(`${API_BASE_URL}/telephony/unblock`, { phone });
    return res.data;
  },

  async getLiveCalls() {
    const res = await axios.get(`${API_BASE_URL}/telephony/live-calls`);
    return res.data;
  },

  async adminGetProviderOverview() {
    const res = await axios.get(`${API_BASE_URL}/telephony/admin/provider-overview`);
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

  async updateTeam(id, payload) {
    const res = await axios.put(`${API_BASE_URL}/telephony/teams/${id}`, payload);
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

  async getMemberBreakStatus() {
    const res = await axios.get(`${API_BASE_URL}/telephony/member-break-status`);
    return res.data;
  },

  async getVoicePrompts() {
    const res = await axios.get(`${API_BASE_URL}/telephony/prompts`);
    return res.data;
  },

  async uploadVoicePrompt(payload) {
    const res = await axios.post(`${API_BASE_URL}/telephony/prompts`, payload);
    return res.data;
  },

  async getCallerDeskInsights() {
    const res = await axios.get(`${API_BASE_URL}/telephony/callerdesk/insights`);
    return res.data;
  },

  async getGroupSchedule(groupId) {
    const res = await axios.get(`${API_BASE_URL}/telephony/groups/${groupId}/schedule`);
    return res.data;
  },

  async getCallerDeskContacts() {
    const res = await axios.get(`${API_BASE_URL}/telephony/contacts`);
    return res.data;
  },

  async syncCallerDeskContact(payload) {
    const res = await axios.post(`${API_BASE_URL}/telephony/contacts/sync`, payload);
    return res.data;
  },

  async singleLegCall(customerPhone) {
    const res = await axios.post(`${API_BASE_URL}/telephony/single-leg-call`, { customerPhone });
    return res.data;
  },

  async getCallerDeskNotifications() {
    const res = await axios.get(`${API_BASE_URL}/telephony/notifications`);
    return res.data;
  },

  async updateCallerDeskNotifications(payload) {
    const res = await axios.put(`${API_BASE_URL}/telephony/notifications`, payload);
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

  async getIvrReports(params = {}) {
    const res = await axios.get(`${API_BASE_URL}/ivr/reports`, { params });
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

  async getUsage(params = {}) {
    const res = await axios.get(`${API_BASE_URL}/telephony/usage`, { params });
    return res.data;
  },

  async getMemberReports(params = {}) {
    const res = await axios.get(`${API_BASE_URL}/telephony/member-reports`, { params });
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

  async syncCallerDeskDirectory(syncTeams = true) {
    const res = await axios.post(`${API_BASE_URL}/telephony/callerdesk/directory`, null, {
      params: { syncTeams: syncTeams ? "1" : "0" },
    });
    return res.data;
  },

  async getSarvamConfig() {
    const res = await axios.get(`${API_BASE_URL}/telephony/sarvam/config`);
    return res.data;
  },

  async saveSarvamConfig(payload) {
    const res = await axios.put(`${API_BASE_URL}/telephony/sarvam/config`, payload);
    return res.data;
  },

  async getSarvamDeployments(params = {}) {
    const res = await axios.get(`${API_BASE_URL}/telephony/sarvam/deployments`, { params });
    return res.data;
  },

  async triggerSarvamOutbound(payload) {
    const res = await axios.post(`${API_BASE_URL}/telephony/sarvam/outbound`, payload);
    return res.data;
  },

  async syncSarvamCalls(payload = {}) {
    const res = await axios.post(`${API_BASE_URL}/telephony/sarvam/sync`, payload);
    return res.data;
  },

  async fetchSarvamRecordingBlob(interactionId) {
    const res = await axios.get(`${API_BASE_URL}/telephony/sarvam/recording`, {
      params: { interactionId },
      responseType: "blob",
    });
    return res.data;
  },

  async fetchSarvamTranscript(interactionId, callRecordId = "") {
    const res = await axios.get(`${API_BASE_URL}/telephony/sarvam/transcript`, {
      params: { interactionId, callRecordId },
    });
    return res.data;
  },

  async getSarvamSpec() {
    const res = await axios.get(`${API_BASE_URL}/telephony/sarvam/spec`);
    return res.data;
  },

  async listVoiceAgents() {
    const res = await axios.get(`${API_BASE_URL}/telephony/sarvam/agents`);
    return res.data;
  },

  async createVoiceAgent(payload) {
    const res = await axios.post(`${API_BASE_URL}/telephony/sarvam/agents`, payload);
    return res.data;
  },

  async updateVoiceAgent(id, payload) {
    const res = await axios.put(`${API_BASE_URL}/telephony/sarvam/agents/${id}`, payload);
    return res.data;
  },

  async deleteVoiceAgent(id) {
    const res = await axios.delete(`${API_BASE_URL}/telephony/sarvam/agents/${id}`);
    return res.data;
  },

  async connectAgentNumber(id, payload) {
    const res = await axios.post(`${API_BASE_URL}/telephony/sarvam/agents/${id}/connect-number`, payload);
    return res.data;
  },

  async disconnectAgentNumber(id) {
    const res = await axios.post(`${API_BASE_URL}/telephony/sarvam/agents/${id}/disconnect-number`);
    return res.data;
  },

  async listVoiceCampaigns() {
    const res = await axios.get(`${API_BASE_URL}/telephony/sarvam/campaigns`);
    return res.data;
  },

  async createVoiceCampaign(payload) {
    const res = await axios.post(`${API_BASE_URL}/telephony/sarvam/campaigns`, payload);
    return res.data;
  },

  async startVoiceCampaign(id) {
    const res = await axios.post(`${API_BASE_URL}/telephony/sarvam/campaigns/${id}/start`);
    return res.data;
  },

  async pauseVoiceCampaign(id) {
    const res = await axios.post(`${API_BASE_URL}/telephony/sarvam/campaigns/${id}/pause`);
    return res.data;
  },

  async cancelVoiceCampaign(id) {
    const res = await axios.post(`${API_BASE_URL}/telephony/sarvam/campaigns/${id}/cancel`);
    return res.data;
  },

  async getVoiceAnalytics(params = {}) {
    const res = await axios.get(`${API_BASE_URL}/telephony/sarvam/analytics`, { params });
    return res.data;
  },

  async getVoiceUsage(params = {}) {
    const res = await axios.get(`${API_BASE_URL}/telephony/sarvam/usage`, { params });
    return res.data;
  },

  async getLocalKb() {
    const res = await axios.get(`${API_BASE_URL}/telephony/sarvam/kb/local`);
    return res.data;
  },

  async saveLocalKb(content) {
    const res = await axios.put(`${API_BASE_URL}/telephony/sarvam/kb/local`, { content });
    return res.data;
  },

  async listSarvamKbs() {
    const res = await axios.get(`${API_BASE_URL}/telephony/sarvam/kb`);
    return res.data;
  },

  async createSarvamKb(payload) {
    const res = await axios.post(`${API_BASE_URL}/telephony/sarvam/kb`, payload);
    return res.data;
  },

  async syncLocalKbToSarvam(kbId, content) {
    const res = await axios.post(`${API_BASE_URL}/telephony/sarvam/kb/${encodeURIComponent(kbId)}/sync`, { content });
    return res.data;
  },
};

export default telephonyService;
