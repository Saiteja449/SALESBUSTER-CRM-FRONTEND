export const ADDON_KEY_TO_ID = {
  whatsappCampaigns: "whatsapp_campaigns",
  biAnalyst: "bi_analyst",
  targetIntelligence: "target_intelligence",
  instagramAutomation: "instagram_automation",
  marketingRoi: "marketing_roi",
  extraAppConnections: "extra_app_connections",
  callRecordingAnalysis: "call_recording_analysis",
};

export const ADDON_ID_TO_KEY = Object.fromEntries(
  Object.entries(ADDON_KEY_TO_ID).map(([key, id]) => [id, key])
);

/**
 * Checks whether an add-on is currently active for an organization,
 * accepting either a camelCase key (e.g. "biAnalyst") or snake_case ID ("bi_analyst").
 * Dated addonEntitlements take precedence over legacy boolean flags.
 */
export const isOrgAddonActive = (org, keyOrId, now = new Date()) => {
  if (!org || !keyOrId) return false;

  const addonId = ADDON_KEY_TO_ID[keyOrId] || keyOrId;
  const addonKey = ADDON_ID_TO_KEY[addonId] || keyOrId;

  const entitlements = Array.isArray(org.addonEntitlements)
    ? org.addonEntitlements
    : [];
  const matchingEntitlements = entitlements.filter(
    (item) => item?.addonId === addonId
  );
  let entitlement = null;
  let latestStart = -Infinity;
  for (const item of matchingEntitlements) {
    const startsAt = item.startsAt ? new Date(item.startsAt).getTime() : -Infinity;
    if (Number.isNaN(startsAt) || startsAt > now.getTime()) continue;
    if (startsAt >= latestStart) {
      entitlement = item;
      latestStart = startsAt;
    }
  }

  if (matchingEntitlements.length) {
    return Boolean(entitlement?.expiresAt && new Date(entitlement.expiresAt) > now);
  }

  return Boolean(
    org?.addons?.[addonKey] ||
      org?.addons?.[addonId] ||
      (addonKey === "whatsappCampaigns" && org?.hasWhatsAppCampaignsAddon) ||
      (addonKey === "instagramAutomation" && org?.hasInstagramAddon)
  );
};
