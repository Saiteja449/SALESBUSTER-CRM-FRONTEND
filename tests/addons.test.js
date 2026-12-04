import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ADDON_KEY_TO_ID,
  ADDON_ID_TO_KEY,
  isOrgAddonActive,
} from "../src/utils/addons.js";

const now = new Date("2026-12-04T10:00:00.000Z");
const future = "2027-01-01T00:00:00.000Z";
const past = "2026-11-01T00:00:00.000Z";

describe("CRM Frontend shared addon helpers", () => {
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
});
