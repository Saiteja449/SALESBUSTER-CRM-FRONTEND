import React, { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Building2,
  CheckCircle2,
  Loader2,
  Save,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../../auth/AuthContext.jsx";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";

const TONE_OPTIONS = [
  { value: "professional", label: "Professional & Consultative" },
  { value: "friendly", label: "Warm & Friendly" },
  { value: "concise", label: "Direct & Concise" },
  { value: "luxury", label: "Sophisticated & Premium" },
];

export default function OrganizationProfile() {
  const navigate = useNavigate();
  const {
    currentUser,
    organization: cachedOrg,
    setOrganization,
    fetchOrganization,
    isManager: authIsManager,
  } = useAuth();

  const isAuthorized =
    authIsManager ||
    currentUser?.role === "Sales Manager" ||
    currentUser?.role === "Super Admin" ||
    currentUser?.isOrgOwner;

  if (!isAuthorized) {
    return <Navigate to="/dashboard" replace />;
  }

  const [orgData, setOrgData] = useState(cachedOrg || null);
  const [loading, setLoading] = useState(!cachedOrg);
  const [saving, setSaving] = useState(false);
  const [saveToast, setSaveToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [form, setForm] = useState({
    companyName:
      cachedOrg?.aiSettings?.companyName ||
      cachedOrg?.name ||
      currentUser?.organizationName ||
      "",
    businessDescription: cachedOrg?.aiSettings?.businessDescription || "",
    tone: cachedOrg?.aiSettings?.tone || "professional",
  });

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        setLoading(true);
        const token =
          localStorage.getItem("salesbuster_token") ||
          localStorage.getItem("kranthi_token");
        const headers = token ? { Authorization: `Bearer ${token}` } : {};

        const [orgRes, aiRes] = await Promise.allSettled([
          axios.get(API_ENDPOINTS.ORGANIZATIONS.MY_ORG, { headers }),
          axios.get(API_ENDPOINTS.ORGANIZATIONS.AI_SETTINGS, { headers }),
        ]);

        if (!active) return;

        let latestOrg = cachedOrg;
        if (
          orgRes.status === "fulfilled" &&
          orgRes.value.data?.success &&
          orgRes.value.data?.data
        ) {
          latestOrg = orgRes.value.data.data;
          setOrgData(latestOrg);
          if (setOrganization) setOrganization(latestOrg);
        }

        const aiData =
          aiRes.status === "fulfilled" && aiRes.value.data?.success
            ? aiRes.value.data.data
            : latestOrg?.aiSettings;

        setForm((prev) => ({
          companyName:
            aiData?.companyName?.trim() ||
            latestOrg?.name ||
            prev.companyName ||
            "",
          businessDescription:
            aiData?.businessDescription || prev.businessDescription || "",
          tone: aiData?.tone || prev.tone || "professional",
        }));
      } catch {
        // Keep cached org fallback
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");
    setSaveToast("");

    try {
      const token =
        localStorage.getItem("salesbuster_token") ||
        localStorage.getItem("kranthi_token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const existingAi = orgData?.aiSettings || cachedOrg?.aiSettings || {};
      const payload = {
        ...existingAi,
        companyName: form.companyName.trim(),
        businessDescription: form.businessDescription.trim(),
        tone: form.tone,
      };

      const res = await axios.put(
        API_ENDPOINTS.ORGANIZATIONS.AI_SETTINGS,
        payload,
        { headers },
      );

      if (res.data?.success) {
        if (fetchOrganization) fetchOrganization();
        setSaveToast("Organization profile details saved.");
        window.setTimeout(() => setSaveToast(""), 4500);
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          "Could not save organization profile details.",
      );
    } finally {
      setSaving(false);
    }
  };

  const org = orgData || cachedOrg || {};
  const planLabel = org.isTrial
    ? "Free Trial"
    : org.subscriptionPlan
      ? `${org.subscriptionPlan} Plan`
      : "Active Plan";

  return (
    <div className="mx-auto w-full  px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Organization Identity Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-xl font-black text-white shadow-sm">
              {(form.companyName || org.name || "O").charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                  {form.companyName || org.name || "Organization Profile"}
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {(org.status || "ACTIVE").toUpperCase()}
                </span>
                <span className="rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-bold capitalize text-blue-700 dark:text-blue-300">
                  {planLabel}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Manage your organization identity, business overview, and brand
                voice.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate("/settings")}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Settings className="h-4 w-4" />
            <span>Open Settings</span>
          </button>
        </div>
      </div>

      {/* Feedback Banners */}
      {saveToast && (
        <div
          role="status"
          className="flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {saveToast}
          </span>
          <button
            type="button"
            onClick={() => setSaveToast("")}
            className="rounded-lg p-1 hover:bg-emerald-500/20"
            aria-label="Dismiss message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-300"
        >
          {errorMsg}
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Editable Organization Details */}
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:col-span-8"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
            <Building2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Organization Details
            </h2>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
            </div>
          ) : (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Organization / Brand Name
                </label>
                <input
                  type="text"
                  required
                  value={form.companyName}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      companyName: e.target.value,
                    }))
                  }
                  placeholder="Enter your company name"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Business Overview
                </label>
                <textarea
                  rows={5}
                  value={form.businessDescription}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      businessDescription: e.target.value,
                    }))
                  }
                  placeholder="Describe what your organization does, target customers, and key value propositions..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Brand &amp; AI Conversational Tone
                </label>
                <select
                  value={form.tone}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, tone: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  {TONE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{saving ? "Saving..." : "Save Profile"}</span>
                </button>
              </div>
            </>
          )}
        </form>

        {/* Read-only Workspace Summary */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Workspace Summary
            </h3>
            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
                <dt className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-blue-500" />
                  Account Owner
                </dt>
                <dd className="truncate font-semibold text-slate-900 dark:text-slate-100">
                  {currentUser?.name || "—"}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
                <dt className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <Sparkles className="h-3.5 w-3.5 text-blue-500" />
                  Subscription
                </dt>
                <dd className="font-semibold capitalize text-slate-900 dark:text-slate-100">
                  {planLabel}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <Users className="h-3.5 w-3.5 text-blue-500" />
                  Allocated Seats
                </dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100">
                  {org.maxUsers ?? org.seatLimit ?? "—"}
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
