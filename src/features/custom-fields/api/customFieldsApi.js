import axios from "axios";
import { API_BASE_URL } from "../../../shared/lib/constants.js";

const BASE = `${API_BASE_URL}/custom-fields`;

export const customFieldsApi = {
  getFlags: async () => (await axios.get(`${BASE}/flags`)).data,
  updateFlags: async (flags) => (await axios.put(`${BASE}/flags`, flags)).data,
  getFieldTypes: async () => (await axios.get(`${BASE}/field-types`)).data,
  seedObjects: async () => (await axios.post(`${BASE}/objects/seed`)).data,
  listObjects: async () => (await axios.get(`${BASE}/objects`)).data,
  createObject: async (payload) => (await axios.post(`${BASE}/objects`, payload)).data,

  listGroups: async (objectKey = "leads") =>
    (await axios.get(`${BASE}/groups`, { params: { objectKey } })).data,
  createGroup: async (payload) => (await axios.post(`${BASE}/groups`, payload)).data,

  listProperties: async (params = {}) =>
    (await axios.get(`${BASE}/properties`, { params })).data,
  createProperty: async (payload) => (await axios.post(`${BASE}/properties`, payload)).data,
  updateProperty: async (id, payload) =>
    (await axios.put(`${BASE}/properties/${id}`, payload)).data,
  archiveProperty: async (id) =>
    (await axios.post(`${BASE}/properties/${id}/archive`)).data,
  restoreProperty: async (id) =>
    (await axios.post(`${BASE}/properties/${id}/restore`)).data,
  getDependencies: async (id) =>
    (await axios.get(`${BASE}/properties/${id}/dependencies`)).data,

  getRecordValues: async (objectKey, recordId) =>
    (await axios.get(`${BASE}/records/${objectKey}/${recordId}`)).data,
  updateRecordValues: async (objectKey, recordId, custom_fields) =>
    (await axios.patch(`${BASE}/records/${objectKey}/${recordId}`, { custom_fields })).data,

  listConditions: async (objectKey = "leads") =>
    (await axios.get(`${BASE}/conditions`, { params: { objectKey } })).data,
  createCondition: async (payload) => (await axios.post(`${BASE}/conditions`, payload)).data,
  evaluateConditions: async (objectKey, values) =>
    (await axios.post(`${BASE}/conditions/evaluate`, { objectKey, values })).data,

  setPermission: async (payload) => (await axios.put(`${BASE}/permissions`, payload)).data,
  validateFormula: async (expression, sampleContext = {}) =>
    (await axios.post(`${BASE}/formulas/validate`, { expression, sampleContext })).data,

  listTemplates: async () => (await axios.get(`${BASE}/templates`)).data,
  installTemplate: async (templateKey, objectKey = "leads") =>
    (await axios.post(`${BASE}/templates/${templateKey}/install`, { objectKey })).data,

  getHistory: async (params = {}) =>
    (await axios.get(`${BASE}/history`, { params })).data,
  getDataQuality: async () => (await axios.get(`${BASE}/data-quality`)).data,
  listLayouts: async (objectKey = "leads") =>
    (await axios.get(`${BASE}/layouts`, { params: { objectKey } })).data,
  saveLayout: async (payload) => (await axios.post(`${BASE}/layouts`, payload)).data,

  // Wave 2
  duplicateProperty: async (id) =>
    (await axios.post(`${BASE}/properties/${id}/duplicate`)).data,
  updateGroup: async (id, payload) =>
    (await axios.put(`${BASE}/groups/${id}`, payload)).data,
  addPropertyOption: async (fieldId, payload) =>
    (await axios.post(`${BASE}/properties/${fieldId}/options`, payload)).data,
  renamePropertyOption: async (optionId, payload) =>
    (await axios.put(`${BASE}/options/${optionId}`, payload)).data,
  bulkUpdateRecordValues: async (objectKey, recordIds, custom_fields) =>
    (await axios.post(`${BASE}/records/${objectKey}/bulk-update`, { recordIds, custom_fields })).data,
  listSavedViews: async (objectKey = "leads") =>
    (await axios.get(`${BASE}/views`, { params: { objectKey } })).data,
  createSavedView: async (payload) => (await axios.post(`${BASE}/views`, payload)).data,
  deleteSavedView: async (id) => (await axios.delete(`${BASE}/views/${id}`)).data,
  exportObjectCsvBlob: async (objectKey) =>
    (await axios.get(`${BASE}/export/${objectKey}`, { responseType: "blob" })).data,
  previewTemplateVariables: async (template, context) =>
    (await axios.post(`${BASE}/templates/preview-variables`, { template, context })).data,

  // Wave 3
  listCustomObjectRecords: async (objectKey) =>
    (await axios.get(`${BASE}/custom-objects/${objectKey}/records`)).data,
  createCustomObjectRecord: async (objectKey, payload) =>
    (await axios.post(`${BASE}/custom-objects/${objectKey}/records`, payload)).data,
  listAssociations: async (params = {}) =>
    (await axios.get(`${BASE}/associations`, { params })).data,
  createAssociation: async (payload) =>
    (await axios.post(`${BASE}/associations`, payload)).data,
  extractFromTranscript: async (objectKey, transcript) =>
    (await axios.post(`${BASE}/ai/extract-from-transcript`, { objectKey, transcript })).data,
  aggregateReport: async (objectKey, field) =>
    (await axios.get(`${BASE}/reports/${objectKey}/aggregate`, { params: { field } })).data,
};

export default customFieldsApi;
