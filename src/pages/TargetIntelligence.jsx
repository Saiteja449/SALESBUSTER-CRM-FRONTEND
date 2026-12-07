import React, { useState, useEffect } from "react";
import {
  Target,
  ShieldCheck,
  CheckCircle2,
  Building2,
  Phone,
  Mail,
  Clock,
  Check,
  Search,
  ArrowUpRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { targetIntelligenceService } from "../services/targetIntelligence.js";
import TargetProfileForm from "../components/target-intelligence/TargetProfileForm.jsx";
import ApolloResultsTable from "../components/target-intelligence/ApolloResultsTable.jsx";
import ProspectDetailPanel from "../components/target-intelligence/ProspectDetailPanel.jsx";

function ProviderQualityCard({ providerStatuses, isSearching }) {
  const entries = providerStatuses && typeof providerStatuses === "object"
    ? Object.entries(providerStatuses)
    : [];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" aria-labelledby="provider-quality-title">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><ShieldCheck size={17} aria-hidden="true" /></span>
        <div className="min-w-0"><h2 id="provider-quality-title" className="text-sm font-bold text-slate-900">Search Providers &amp; Source Quality</h2><p className="mt-1 text-xs leading-relaxed text-slate-600">Provider status from the latest live search.</p></div>
      </div>
      {entries.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {entries.map(([name, value]) => {
            const provider = typeof value === "string" ? { status: value } : value || {};
            const status = String(provider.status || "unknown").toLowerCase();
            const isSuccess = status === "success" || status === "live";
            const isWarning = status === "timeout" || status === "partial";
            return (
              <li key={name} className="flex items-start justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
                <div className="min-w-0"><span className="block truncate text-xs font-semibold capitalize text-slate-800">{name.replace(/([A-Z])/g, " $1").replace(/[_-]/g, " ")}</span>{Number.isFinite(Number(provider.count)) && <span className="mt-0.5 block text-[10px] text-slate-500">{provider.count} results{provider.durationMs != null ? ` · ${provider.durationMs} ms` : ""}</span>}{provider.error && <span className="mt-0.5 block text-[10px] text-rose-700">{provider.error}</span>}</div>
                <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${isSuccess ? "bg-emerald-50 text-emerald-700" : isWarning ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700"}`}>
                  {isSuccess ? <CheckCircle2 size={12} aria-hidden="true" /> : <Clock size={12} aria-hidden="true" />}{provider.status || "Unknown"}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-center text-xs text-slate-600" role="status">
          {isSearching ? "Checking live search providers…" : "Run a search to see provider status and source quality."}
        </div>
      )}
    </section>
  );
}

export default function TargetIntelligence() {
  const { organization, hasTargetIntelligenceAddon } = useAuth();

  // Quota & Usage
  const [quota, setQuota] = useState({
    isConfigured: false,
    searchesUsedThisMonth: 0,
    searchesLimit: null,
    resetDate: null,
  });

  // Search State
  const [isSearching, setIsSearching] = useState(false);
  const [prospects, setProspects] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchSummary, setSearchSummary] = useState(null);
  const [providerStatuses, setProviderStatuses] = useState(null);
  const [searchOutcome, setSearchOutcome] = useState(null);
  const [searchError, setSearchError] = useState(null);
  const [searchHistory, setSearchHistory] = useState([]);

  // Resolution Filter & State
  const [resolutionFilter, setResolutionFilter] = useState("all"); // 'all' | 'unresolved' | 'resolved'
  const [resolvedHistory, setResolvedHistory] = useState([]);
  const [isResolvingKey, setIsResolvingKey] = useState(null);

  // Active Detail Inspection
  const [inspectingProspect, setInspectingProspect] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    loadQuota();
    loadSearches();
    loadResolvedHistory();
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadQuota = async () => {
    const data = await targetIntelligenceService.getUsageQuota();
    if (data) setQuota(data);
  };

  const loadSearches = async () => {
    const data = await targetIntelligenceService.getSearches();
    if (Array.isArray(data)) setSearchHistory(data);
  };

  const loadResolvedHistory = async () => {
    try {
      const data = await targetIntelligenceService.getResolvedProspects();
      if (Array.isArray(data)) setResolvedHistory(data);
    } catch (err) {
      console.warn("Could not load resolved history:", err?.message);
    }
  };

  const handleExecuteSearch = async (filters) => {
    setIsSearching(true);
    setSearchError(null);
    setInspectingProspect(null);
    try {
      const result = await targetIntelligenceService.executeSearch(filters);
      setProspects(result.prospects || []);
      setInspectingProspect(result.prospects?.[0] || null);
      setSearchSummary(result);
      setProviderStatuses(result.providerStatuses || null);
      setSearchOutcome(result.outcome || "success");
      setHasSearched(true);
      loadSearches();
      loadResolvedHistory();
      const cachedCount = (result.prospects || []).filter((p) => p.cached).length;
      if (result.excludedResolvedCount > 0 && cachedCount > 0) {
        showToast(
          `Found ${result.prospects?.length || 0} companies (${cachedCount} from cache, ${result.excludedResolvedCount} resolved excluded)`
        );
      } else if (result.excludedResolvedCount > 0) {
        showToast(
          `Found ${result.prospects?.length || 0} fresh companies (${result.excludedResolvedCount} previously resolved companies excluded)`
        );
      } else if (cachedCount > 0) {
        showToast(
          `Found ${result.prospects?.length || 0} companies (${cachedCount} retrieved instantly from cache)`
        );
      }
    } catch (err) {
      console.error("Search failed:", err);
      setSearchError(err.message || "Search failed to return results");
      setProviderStatuses(err.providerStatuses || null);
      setSearchOutcome(err.outcome || "all_providers_failed");
      setProspects([]);
      setHasSearched(true);
      showToast(err.message || "Search failed to return results");
    } finally {
      setIsSearching(false);
      loadQuota();
    }
  };

  const handleToggleResolve = async (prospect, shouldResolve, notes = "") => {
    if (!prospect) return;
    const key = prospect.prospectKey || prospect.id;
    setIsResolvingKey(key);

    try {
      if (shouldResolve) {
        const res = await targetIntelligenceService.resolveProspect(prospect, notes);
        setProspects((prev) =>
          prev.map((p) =>
            (p.prospectKey || p.id) === key
              ? {
                  ...p,
                  isResolved: true,
                  resolvedAt: res.resolvedAt || new Date().toISOString(),
                  resolvedByName: res.resolvedByName || "You",
                }
              : p
          )
        );

        if (inspectingProspect && (inspectingProspect.prospectKey || inspectingProspect.id) === key) {
          setInspectingProspect((prev) => ({
            ...prev,
            isResolved: true,
            resolvedAt: res.resolvedAt || new Date().toISOString(),
            resolvedByName: res.resolvedByName || "You",
          }));
        }
        showToast(`"${prospect.companyName}" marked as resolved`);
      } else {
        await targetIntelligenceService.unresolveProspect(prospect.prospectKey, prospect.companyName);
        setProspects((prev) =>
          prev.map((p) =>
            (p.prospectKey || p.id) === key
              ? {
                  ...p,
                  isResolved: false,
                  resolvedAt: null,
                  resolvedByName: null,
                }
              : p
          )
        );

        if (inspectingProspect && (inspectingProspect.prospectKey || inspectingProspect.id) === key) {
          setInspectingProspect((prev) => ({
            ...prev,
            isResolved: false,
            resolvedAt: null,
            resolvedByName: null,
          }));
        }
        showToast(`Resolution cleared for "${prospect.companyName}"`);
      }
      loadResolvedHistory();
    } catch (err) {
      console.error("Failed to toggle resolution status:", err);
      showToast("Could not update resolution status");
    } finally {
      setIsResolvingKey(null);
    }
  };

  const handleBulkResolve = async (selectedList) => {
    if (!Array.isArray(selectedList) || selectedList.length === 0) return;
    try {
      await targetIntelligenceService.bulkResolveProspects(selectedList);
      const keys = new Set(selectedList.map((p) => p.prospectKey || p.id));
      setProspects((prev) =>
        prev.map((p) =>
          keys.has(p.prospectKey || p.id)
            ? {
                ...p,
                isResolved: true,
                resolvedAt: new Date().toISOString(),
                resolvedByName: "You",
              }
            : p
        )
      );
      loadResolvedHistory();
      showToast(`Marked ${selectedList.length} companies as resolved`);
    } catch (err) {
      console.error("Bulk resolve failed:", err);
      showToast("Bulk resolution failed");
    }
  };

  const handleExport = async (recordsToExport, format = "xlsx") => {
    setIsExporting(true);
    try {
      await targetIntelligenceService.exportProspects(recordsToExport, format);
      showToast(`Exported ${recordsToExport.length} companies to ${format.toUpperCase()}`);
    } catch (err) {
      console.error("Export failed:", err);
      showToast("Export failed");
    } finally {
      setIsExporting(false);
    }
  };

  const handleEnrichProspect = async (companyId) => {
    try {
      const enriched = await targetIntelligenceService.enrichCompany(companyId);
      if (enriched) {
        setProspects((prev) =>
          prev.map((p) => ((p._id || p.id) === companyId ? { ...p, ...enriched } : p))
        );
        if (inspectingProspect && (inspectingProspect._id || inspectingProspect.id) === companyId) {
          setInspectingProspect((prev) => ({ ...prev, ...enriched }));
        }
        showToast("Enrichment updated successfully");
      }
    } catch (err) {
      showToast("Enrichment failed");
    }
  };

  // Metrics
  const totalDiscovered = prospects.length;
  const contactsFound = prospects.filter(
    (p) => p.contact?.businessPhone || p.contact?.businessEmail || p.phone || p.email
  ).length;
  const verifiedPhones = prospects.filter(
    (p) => p.contact?.businessPhone || p.phone
  ).length;
  const verifiedEmails = prospects.filter(
    (p) => p.contact?.businessEmail || p.email
  ).length;
  const resolvedTotal = prospects.filter((p) => p.isResolved).length;

  return (
    <div className="min-h-full bg-bg-main">
      <div className="p-4 sm:p-5 space-y-3.5 max-w-[1280px] mx-auto animate-fadeIn">
        {toastMessage && (
          <div role="status" aria-live="polite" className="fixed bottom-5 right-5 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-xl">
            <Check className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" /><span>{toastMessage}</span>
          </div>
        )}

        <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 pb-0.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[#E8F0FE] dark:bg-blue-500/15 border border-[#E2E8F0] dark:border-blue-500/20 flex items-center justify-center text-[#2563EB] dark:text-blue-400 shadow-[0_2px_8px_-2px_rgba(37,99,235,0.16)] shrink-0">
              <Target className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[20px] sm:text-[21px] font-bold text-[#111827] dark:text-text-primary tracking-[-0.02em] leading-tight">
                  AI Target Intelligence
                </h1>
                <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${hasTargetIntelligenceAddon ? "border-emerald-200 dark:border-emerald-500/30 bg-[#ECFDF5] dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300" : "border-[#E2E8F0] dark:border-blue-500/20 bg-[#EFF6FF] dark:bg-blue-500/15 text-[#1D4ED8] dark:text-blue-300"}`}>
                  <CheckCircle2 size={12} aria-hidden="true" />
                  {hasTargetIntelligenceAddon ? "Active Add-on" : "Add-on"}
                </span>
              </div>
              <p className="mt-0.5 text-[12px] text-[#64748B] dark:text-text-secondary">
                Discover and enrich high-fit prospects with AI-powered company and contact intelligence · {organization?.name || "Organization"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-[16px] border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card px-4 py-2.5 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center w-full lg:w-auto lg:min-w-[360px]">
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-3 text-[12px]">
                <span className="font-semibold text-[#334155] dark:text-text-secondary">Monthly Searches</span>
                <span className="font-bold text-[#111827] dark:text-text-primary tabular-nums">{quota.searchesUsedThisMonth ?? 0} / {quota.isConfigured && quota.searchesLimit ? quota.searchesLimit : "No limit set"}</span>
              </div>
              {quota.isConfigured && quota.searchesLimit ? (
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-bg-secondary" role="progressbar" aria-label="Monthly search usage" aria-valuemin={0} aria-valuemax={quota.searchesLimit} aria-valuenow={Math.min(quota.searchesUsedThisMonth || 0, quota.searchesLimit)}>
                  <div className="h-full rounded-full bg-emerald-500 transition-[width]" style={{ width: `${Math.min(100, ((quota.searchesUsedThisMonth || 0) / (quota.searchesLimit || 1)) * 100)}%` }} />
                </div>
              ) : (
                <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-text-secondary">Usage count from your organization</p>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] dark:text-text-secondary sm:border-l sm:border-[#E2E8F0] dark:sm:border-border-main sm:pl-3">
              <Clock size={13} aria-hidden="true" />
              <span>{quota.resetDate && Number.isFinite(new Date(quota.resetDate).getTime()) ? `Resets ${new Date(quota.resetDate).toLocaleDateString()}` : "Reset date unavailable"}</span>
            </div>
          </div>
        </header>

      <div className="grid min-w-0 grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_350px] xl:gap-5">
        <main className="min-w-0 space-y-4">
          <TargetProfileForm onSearch={handleExecuteSearch} isLoading={isSearching} searchHistory={searchHistory} />

          {hasSearched && prospects.length > 0 && (
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5" aria-label="Prospect search summary">
              {[
                { label: "Discovered", value: totalDiscovered, icon: Building2, color: "text-[#2563EB] dark:text-blue-400", tint: "bg-[#EFF6FF] dark:bg-blue-500/15" },
                { label: "Contacts found", value: contactsFound, icon: ShieldCheck, color: "text-[#2563EB] dark:text-blue-400", tint: "bg-[#EFF6FF] dark:bg-blue-500/15" },
                { label: "Phones found", value: verifiedPhones, icon: Phone, color: "text-[#0F9D78] dark:text-emerald-400", tint: "bg-[#ECFDF5] dark:bg-emerald-500/15" },
                { label: "Emails found", value: verifiedEmails, icon: Mail, color: "text-[#2563EB] dark:text-blue-400", tint: "bg-[#EFF6FF] dark:bg-blue-500/15" },
                { label: "Resolved", value: resolvedTotal, icon: CheckCircle2, color: "text-[#0F9D78] dark:text-emerald-400", tint: "bg-[#ECFDF5] dark:bg-emerald-500/15" },
              ].map((metric) => {
                const MetricIcon = metric.icon;
                return <div key={metric.label} className="flex min-w-0 items-center gap-2.5 rounded-[16px] border border-[#E2E8F0] dark:border-border-main bg-white dark:bg-bg-card p-3 shadow-[0_2px_12px_-2px_rgba(30,64,175,0.05)]"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${metric.tint} ${metric.color}`}><MetricIcon size={16} aria-hidden="true" /></span><div className="min-w-0"><p className="truncate text-[11px] font-medium text-[#64748B] dark:text-text-secondary">{metric.label}</p><p className="text-[16px] font-bold leading-5 text-[#111827] dark:text-text-primary tabular-nums">{metric.value}</p></div></div>;
              })}
            </section>
          )}

          <div className="flex flex-wrap items-end justify-between gap-2 px-1">
            <div><h2 className="text-[15px] font-bold text-[#111827] dark:text-text-primary">Prospect Results</h2><p className="mt-0.5 text-[12px] text-[#64748B] dark:text-text-secondary">Companies discovered from your search criteria.</p></div>
            {hasSearched && <span className="rounded-full bg-[#EFF6FF] dark:bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-300">{totalDiscovered} result{totalDiscovered === 1 ? "" : "s"}</span>}
          </div>

          <ApolloResultsTable
            prospects={prospects}
            resolvedHistory={resolvedHistory}
            hasSearched={hasSearched}
            isLoading={isSearching}
            searchSummary={searchSummary}
            providerStatuses={providerStatuses}
            outcome={searchOutcome}
            searchError={searchError}
            onInspectProspect={(p) => setInspectingProspect(p)}
            onToggleResolve={handleToggleResolve}
            isResolvingKey={isResolvingKey}
            onBulkResolve={handleBulkResolve}
            onExport={handleExport}
            isExporting={isExporting}
            resolutionFilter={resolutionFilter}
            onResolutionFilterChange={(f) => setResolutionFilter(f)}
            activeProspectKey={inspectingProspect?.prospectKey || inspectingProspect?.id || null}
          />
        </main>

        <aside className="min-w-0 space-y-4 xl:sticky xl:top-20" aria-label="Provider quality and selected prospect">
          <ProviderQualityCard providerStatuses={providerStatuses} isSearching={isSearching} />
          {inspectingProspect ? (
            <ProspectDetailPanel
              docked
              prospect={inspectingProspect}
              onClose={() => setInspectingProspect(null)}
              onToggleResolve={handleToggleResolve}
              isResolving={isResolvingKey === (inspectingProspect.prospectKey || inspectingProspect.id)}
              onEnrich={handleEnrichProspect}
            />
          ) : (
            <section className="flex min-h-60 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center shadow-sm">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500"><Building2 size={20} aria-hidden="true" /></span>
              <h2 className="mt-3 text-sm font-semibold text-slate-900">Prospect details</h2>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-600">Select a company from your results to review its profile, contacts, sources, and resolution status.</p>
              {isSearching && <span className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-blue-700"><Search size={14} className="animate-pulse" aria-hidden="true" />Searching prospects…</span>}
              {searchSummary?.durationMs != null && <span className="mt-3 inline-flex items-center gap-1 text-[10px] text-slate-500"><ArrowUpRight size={12} aria-hidden="true" />Latest search: {(searchSummary.durationMs / 1000).toFixed(1)}s</span>}
            </section>
          )}
        </aside>
      </div>
      </div>
    </div>
  );
}
