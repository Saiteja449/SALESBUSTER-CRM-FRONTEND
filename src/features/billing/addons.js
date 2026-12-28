export const ADDON_KEY_TO_ID = {
  whatsappCampaigns: "whatsapp_campaigns",
  biAnalyst: "bi_analyst",
  targetIntelligence: "target_intelligence",
  instagramAutomation: "instagram_automation",
  marketingRoi: "marketing_roi",
  extraAppConnections: "extra_app_connections",
  callRecordingAnalysis: "call_recording_analysis",
  salesCoach: "sales_coach",
};

export const ADDON_ID_TO_KEY = Object.fromEntries(
  Object.entries(ADDON_KEY_TO_ID).map(([key, id]) => [id, key])
);

export const formatAddonDate = (date) => {
  const value = new Date(date);
  return Number.isFinite(value.getTime())
    ? value.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : "";
};

export const getOrgAddonTimeline = (org, keyOrId, now = new Date()) => {
  const addonId = ADDON_KEY_TO_ID[keyOrId] || keyOrId;
  const { expiresAt, isActive } = getOrgAddonExpiry(org, addonId, now);
  const upcoming = (Array.isArray(org?.addonEntitlements) ? org.addonEntitlements : [])
    .filter((item) => item?.addonId === addonId && item.startsAt && item.expiresAt)
    .map((item) => ({ startsAt: new Date(item.startsAt), expiresAt: new Date(item.expiresAt) }))
    .filter((item) => Number.isFinite(item.startsAt.getTime()) &&
      item.startsAt > now && item.expiresAt > item.startsAt)
    .sort((a, b) => a.startsAt - b.startsAt)
    .filter((item, index, all) => index === 0 ||
      +item.startsAt !== +all[index - 1].startsAt || +item.expiresAt !== +all[index - 1].expiresAt);
  return {
    isActive,
    expiresAt,
    upcoming,
    renewsWithoutGap: Boolean(isActive && expiresAt && upcoming[0] && upcoming[0].startsAt <= expiresAt),
  };
};

// Paid plans renew at the current term end. Expired plans and trials start on payment.
export const getRenewalAddonStart = (org, now = new Date()) => {
  const end = org?.subscriptionEndDate && new Date(org.subscriptionEndDate);
  return !org?.isTrial && end && Number.isFinite(end.getTime()) && end > now ? end : null;
};

export const getOrgAddonExpiry = (org, keyOrId, now = new Date()) => {
  if (!org || !keyOrId) return { expiresAt: null, isActive: false };
  const addonId = ADDON_KEY_TO_ID[keyOrId] || keyOrId;
  const entitlements = Array.isArray(org.addonEntitlements)
    ? org.addonEntitlements.filter((item) => item?.addonId === addonId)
    : [];
  if (addonId === "call_recording_analysis") {
    const started = entitlements.filter((item) => !item.startsAt || new Date(item.startsAt) <= now);
    const expiries = started.filter((item) => item.expiresAt)
      .map((item) => new Date(item.expiresAt).getTime()).filter(Number.isFinite);
    const expiry = expiries.length ? Math.max(...expiries) : null;
    return { expiresAt: expiry === null ? null : new Date(expiry), isActive: expiry !== null && expiry > now.getTime() };
  }
  let current = null;
  let latestStart = -Infinity;
  for (const item of entitlements) {
    const start = item.startsAt ? new Date(item.startsAt).getTime() : -Infinity;
    if (Number.isNaN(start) || start > now.getTime()) continue;
    if (start >= latestStart) {
      current = item;
      latestStart = start;
    }
  }
  if (!current?.expiresAt) {
    return { expiresAt: null, isActive: isOrgAddonActive(org, addonId, now) };
  }
  const expiry = new Date(current.expiresAt).getTime();
  if (!Number.isFinite(expiry)) return { expiresAt: null, isActive: false };
  return {
    expiresAt: new Date(expiry),
    isActive: expiry > now.getTime() && isOrgAddonActive(org, addonId, now),
  };
};

// Historical grants remain useful for renewal labels after they expire.
export const hasPreviouslySelectedAddon = (org, keyOrId, now = new Date()) => {
  if (!org || !keyOrId) return false;
  const addonId = ADDON_KEY_TO_ID[keyOrId] || keyOrId;
  const entitlements = Array.isArray(org.addonEntitlements)
    ? org.addonEntitlements.filter((item) => item?.addonId === addonId)
    : [];
  if (entitlements.length) {
    return entitlements.some((item) => {
      if (!item.startsAt) return true;
      const start = new Date(item.startsAt).getTime();
      return Number.isFinite(start) && start <= now.getTime();
    });
  }
  return isOrgAddonActive(org, addonId, now);
};

/**
 * Checks whether an add-on is currently active for an organization,
 * accepting either a camelCase key (e.g. "biAnalyst") or snake_case ID ("bi_analyst").
 * Dated addonEntitlements take precedence over legacy boolean flags.
 */
export const isOrgAddonActive = (org, keyOrId, now = new Date()) => {
  if (!org || !keyOrId) return false;

  const addonId = ADDON_KEY_TO_ID[keyOrId] || keyOrId;
  const addonKey = ADDON_ID_TO_KEY[addonId] || keyOrId;

  if (
    Array.isArray(org.includedInBasicAddons) &&
    (org.includedInBasicAddons.includes(addonId) ||
      org.includedInBasicAddons.includes(addonKey))
  ) {
    return true;
  }

  const entitlements = Array.isArray(org.addonEntitlements)
    ? org.addonEntitlements
    : [];
  const matchingEntitlements = entitlements.filter(
    (item) => item?.addonId === addonId
  );
  if (addonId === "call_recording_analysis") {
    return matchingEntitlements.some((item) =>
      (!item.startsAt || new Date(item.startsAt) <= now) && item.expiresAt && new Date(item.expiresAt) > now
    );
  }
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
