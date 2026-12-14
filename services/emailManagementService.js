import apiClient from "../api/apiClient";

// Emails Management (admin panel) — thin wrappers over /api/admin/emails/*.
// Same convention as adminService.js: unwrap `data` and let apiClient's interceptor toast errors.
const B = "/admin/emails";
const qs = (params = {}) => {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""));
  return new URLSearchParams(clean).toString();
};

export const getEmailOverview = async () => (await apiClient.get(`${B}/overview`)).data.data;

export const getEmailEvents = async () => (await apiClient.get(`${B}/events`)).data.data;
export const setEmailEventEnabled = async (key, enabled) => (await apiClient.patch(`${B}/events/${key}`, { enabled })).data;

export const getEmailJobs = async () => (await apiClient.get(`${B}/jobs`)).data.data;
export const updateEmailJob = async (key, patch) => (await apiClient.patch(`${B}/jobs/${key}`, patch)).data;
export const runEmailJobNow = async (key, body = {}) => (await apiClient.post(`${B}/jobs/${key}/run`, body)).data;

export const searchEmailRecipients = async (audience, q) => (await apiClient.get(`${B}/recipients?${qs({ audience, q })}`)).data.data;
export const previewEmailExecution = async (body) => (await apiClient.post(`${B}/execute/preview`, body)).data.data;
export const executeEmailEvent = async (body) => (await apiClient.post(`${B}/execute`, body)).data;
export const getEmailRuns = async (params) => (await apiClient.get(`${B}/runs?${qs(params)}`)).data.data;
export const getEmailRun = async (id) => (await apiClient.get(`${B}/runs/${id}`)).data.data;

export const getEmailLogs = async (params) => (await apiClient.get(`${B}/logs?${qs(params)}`)).data.data;

export const getEmailTemplates = async () => (await apiClient.get(`${B}/templates`)).data.data;
export const createEmailTemplate = async (body) => (await apiClient.post(`${B}/templates`, body)).data;
export const updateEmailTemplate = async (key, body) => (await apiClient.put(`${B}/templates/${key}`, body)).data;
export const resetEmailTemplate = async (key) => (await apiClient.post(`${B}/templates/${key}/reset`)).data;
export const deleteEmailTemplate = async (key) => (await apiClient.delete(`${B}/templates/${key}`)).data;
export const previewEmailTemplate = async (body) => (await apiClient.post(`${B}/templates/preview`, body)).data.data;

export const getEmailSettings = async () => (await apiClient.get(`${B}/settings`)).data.data;
export const updateEmailSettings = async (patch) => (await apiClient.put(`${B}/settings`, patch)).data;

export const getPitchLeads = async (params) => (await apiClient.get(`${B}/pitch/leads?${qs(params)}`)).data.data;
export const savePitchLead = async (body) => (await apiClient.post(`${B}/pitch/leads`, body)).data;
export const sendPitchEmail = async (body) => (await apiClient.post(`${B}/pitch/send`, body)).data;
export const updatePitchLead = async (id, body) => (await apiClient.patch(`${B}/pitch/leads/${id}`, body)).data;
export const getPitchLeadHistory = async (id) => (await apiClient.get(`${B}/pitch/leads/${id}/history`)).data.data;
