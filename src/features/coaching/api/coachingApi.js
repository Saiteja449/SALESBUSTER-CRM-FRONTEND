import axios from "axios";
import { API_BASE_URL } from "../../../shared/lib/constants.js";

const COACHING_BASE = `${API_BASE_URL}/coaching`;

function getAuthHeaders() {
  const token =
    localStorage.getItem("token") ||
    localStorage.getItem("authToken") ||
    sessionStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchCoachingCapabilities() {
  const { data } = await axios.get(`${COACHING_BASE}/capabilities`, {
    headers: getAuthHeaders(),
  });
  return data;
}

export async function fetchCoachingPlaybooks() {
  const { data } = await axios.get(`${COACHING_BASE}/playbooks`, {
    headers: getAuthHeaders(),
  });
  return data;
}

export async function saveCoachingPlaybook(id, payload) {
  const { data } = await axios.put(`${COACHING_BASE}/playbooks/${id || "default"}`, payload, {
    headers: getAuthHeaders(),
  });
  return data;
}

export async function analyzeForCoaching(payload) {
  const { data } = await axios.post(`${COACHING_BASE}/analyze`, payload, {
    headers: getAuthHeaders(),
  });
  return data;
}

export async function fetchCoachingReviews(params = {}) {
  const { data } = await axios.get(`${COACHING_BASE}/reviews`, {
    params,
    headers: getAuthHeaders(),
  });
  return data;
}

export async function fetchCoachingReviewById(id) {
  const { data } = await axios.get(`${COACHING_BASE}/reviews/${id}`, {
    headers: getAuthHeaders(),
  });
  return data;
}

export async function updateCoachingFeedback(id, payload) {
  const { data } = await axios.patch(`${COACHING_BASE}/reviews/${id}/feedback`, payload, {
    headers: getAuthHeaders(),
  });
  return data;
}

export async function fetchTeamCoachingOverview(params = {}) {
  const { data } = await axios.get(`${COACHING_BASE}/team-overview`, {
    params,
    headers: getAuthHeaders(),
  });
  return data;
}

export async function fetchSuggestedReply(payload) {
  const { data } = await axios.post(`${COACHING_BASE}/suggest-reply`, payload, {
    headers: getAuthHeaders(),
  });
  return data;
}
