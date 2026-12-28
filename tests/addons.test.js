import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ADDON_KEY_TO_ID,
  ADDON_ID_TO_KEY,
  getOrgAddonExpiry,
  getOrgAddonTimeline,
  getRenewalAddonStart,
  isOrgAddonActive,
} from "../src/features/billing/addons.js";

const now = new Date("2026-12-04T10:00:00.000Z");
const future = "2027-01-01T00:00:00.000Z";
const past = "2026-11-01T00:00:00.000Z";

describe("CRM Frontend shared addon helpers", () => {
  it("separates current access, continuous renewal, and future-only access", () => {
    const org = { addonEntitlements: [
      { addonId: "bi_analyst", startsAt: past, expiresAt: future },
      { addonId: "bi_analyst", startsAt: future, expiresAt: "2027-04-01T00:00:00Z" },
      { addonId: "marketing_roi", startsAt: future, expiresAt: "2027-04-01T00:00:00Z" },
    ] };
    const bi = getOrgAddonTimeline(org, "biAnalyst", now);
    assert.equal(bi.isActive, true);
    assert.equal(bi.renewsWithoutGap, true);
    assert.equal(bi.upcoming[0].startsAt.toISOString(), future);
    const roi = getOrgAddonTimeline(org, "marketingRoi", now);
    assert.equal(roi.isActive, false);
    assert.equal(roi.upcoming.length, 1);
  });

  it("keeps gaps visible and starts expired or trial renewals after payment", () => {
    const org = { subscriptionEndDate: future, addonEntitlements: [
      { addonId: "bi_analyst", startsAt: past, expiresAt: "2026-12-15T00:00:00Z" },
      { addonId: "bi_analyst", startsAt: future, expiresAt: "2027-04-01T00:00:00Z" },
    ] };
    assert.equal(getOrgAddonTimeline(org, "biAnalyst", now).renewsWithoutGap, false);
    assert.equal(getRenewalAddonStart(org, now).toISOString(), future);
    assert.equal(getRenewalAddonStart({ ...org, isTrial: true }, now), null);
    assert.equal(getRenewalAddonStart({ ...org, subscriptionEndDate: past }, now), null);
  });
  it("maps camelCase keys and snake_case IDs symmetrically", () => {
    for (const [key, id] of Object.entries(ADDON_KEY_TO_ID)) {
      assert.equal(ADDON_ID_TO_KEY[id], key);
    }
  });

  it("supports both camelCase keys and snake_case IDs for active entitlements", () => {
    const org = {
      addons: { biAnalyst: false },
      addonEntitlements: [
        { addonId: "bi_analyst", startsAt: past, expiresAt: future },
      ],
    };

    assert.equal(isOrgAddonActive(org, "biAnalyst", now), true);
    assert.equal(isOrgAddonActive(org, "bi_analyst", now), true);
  });

  it("uses latest entitlement and blocks expired entitlements even if legacy flag is true", () => {
    const org = {
      addons: { marketingRoi: true },
      addonEntitlements: [
        { addonId: "marketing_roi", startsAt: past, expiresAt: future },
        { addonId: "marketing_roi", startsAt: past, expiresAt: past },
      ],
    };

    assert.equal(isOrgAddonActive(org, "marketingRoi", now), false);
    assert.equal(isOrgAddonActive(org, "marketing_roi", now), false);
  });

  it("falls back to legacy boolean flags when no entitlement exists", () => {
    const org = {
      hasWhatsAppCampaignsAddon: true,
      hasInstagramAddon: true,
      addons: {
        extraAppConnections: true,
        targetIntelligence: false,
      },
    };

    assert.equal(isOrgAddonActive(org, "whatsappCampaigns", now), true);
    assert.equal(isOrgAddonActive(org, "whatsapp_campaigns", now), true);
    assert.equal(isOrgAddonActive(org, "instagram_automation", now), true);
    assert.equal(isOrgAddonActive(org, "extraAppConnections", now), true);
    assert.equal(isOrgAddonActive(org, "extra_app_connections", now), true);
    assert.equal(isOrgAddonActive(org, "targetIntelligence", now), false);
  });

  it("resolves latest expiry date for regular and call recording add-ons", () => {
    const checkNow = new Date("2026-12-15T00:00:00Z");
    const org = {
      callRecordingAssignmentExpiresAt: "2026-12-10T00:00:00Z",
      addonEntitlements: [
        {
          addonId: "call_recording_analysis",
          startsAt: "2026-09-10T00:00:00Z",
          expiresAt: "2026-12-10T00:00:00Z",
          quantity: 6,
        },
        {
          addonId: "bi_analyst",
          startsAt: "2026-12-01T00:00:00Z",
          expiresAt: "2027-03-01T00:00:00Z",
        },
      ],
    };

    const rec = getOrgAddonExpiry(org, "call_recording_analysis", checkNow);
    assert.equal(rec.isActive, false);
    assert.equal(rec.expiresAt?.toISOString(), "2026-12-10T00:00:00.000Z");

    const bi = getOrgAddonExpiry(org, "biAnalyst", checkNow);
    assert.equal(bi.isActive, true);
    assert.equal(bi.expiresAt?.toISOString(), "2027-03-01T00:00:00.000Z");
  });

  it("treats features listed in includedInBasicAddons as active even without entitlements", () => {
    const org = {
      addons: { whatsappCampaigns: false },
      addonEntitlements: [],
      includedInBasicAddons: ["whatsapp_campaigns"],
    };

    assert.equal(isOrgAddonActive(org, "whatsappCampaigns", now), true);
    assert.equal(isOrgAddonActive(org, "whatsapp_campaigns", now), true);
    assert.equal(isOrgAddonActive(org, "biAnalyst", now), false);
  });
});
