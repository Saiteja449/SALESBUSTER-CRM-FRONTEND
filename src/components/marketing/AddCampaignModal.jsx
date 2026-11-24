import React, { useState, useEffect } from "react";
import axios from "axios";
import { X, PenSquare, Plus, AlertCircle, RefreshCw, Check } from "lucide-react";
import { API_ENDPOINTS } from "../../utils/constants.js";

const DEFAULT_CAMPAIGNS_BY_SOURCE = {
  "Google Ads": ["Search Campaign - High Intent", "Local Search Ads", "Display Retargeting"],
  "Meta Ads": ["Lead Gen Reel & Feed Ads", "Instagram Retargeting", "Catalog Sales"],
  "YouTube": ["In-Stream Video Pitch", "Brand Awareness Bumper", "Shorts Ads"],
  "Justdial": ["Premium Verified Listing", "Standard Area Listing"],
  "LinkedIn Ads": ["Sponsored InMail", "B2B Lead Gen Form"],
};

export default function AddCampaignModal({
  isOpen,
  onClose,
  initialData = null,
  onSaved,
  availableCampaigns = [],
}) {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split("T")[0],
    source: "Google Ads",
    customSource: "",
    campaignName: "",
    spend: "",
    leads: "",
    convertedLeads: "",
    revenue: "",
    notes: "",
  });

  const [useCustomCampaign, setUseCustomCampaign] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      const isCustomSource = ![
        "Google Ads",
        "Meta Ads",
        "YouTube",
        "Justdial",
        "LinkedIn Ads",
      ].includes(initialData.source);

      setFormData({
        date: initialData.date || new Date().toISOString().split("T")[0],
        source: isCustomSource ? "Custom" : initialData.source,
        customSource: isCustomSource ? initialData.source : initialData.customSource || "",
        campaignName: initialData.campaignName || "",
        spend: initialData.spend !== undefined ? initialData.spend : "",
        leads: initialData.leads !== undefined ? initialData.leads : "",
        convertedLeads: initialData.convertedLeads !== undefined ? initialData.convertedLeads : "",
        revenue: initialData.revenue !== undefined ? initialData.revenue : "",
        notes: initialData.notes || "",
      });
      setUseCustomCampaign(true);
    } else {
      setFormData({
        date: new Date().toISOString().split("T")[0],
        source: "Google Ads",
        customSource: "",
        campaignName: DEFAULT_CAMPAIGNS_BY_SOURCE["Google Ads"]?.[0] || "",
        spend: "",
        leads: "",
        convertedLeads: "",
        revenue: "",
        notes: "",
      });
      setUseCustomCampaign(false);
    }
    setError("");
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const currentSourceOptions =
    DEFAULT_CAMPAIGNS_BY_SOURCE[formData.source] || availableCampaigns;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.date) {
      setError("Please select a date.");
      return;
    }

    const finalSource =
      formData.source === "Custom"
        ? formData.customSource.trim()
        : formData.source;

    if (!finalSource) {
      setError("Please enter or select an advertising source.");
      return;
    }

    if (!formData.campaignName.trim()) {
      setError("Please enter a campaign name.");
      return;
    }

    const spendNum = Number(formData.spend) || 0;
    const leadsNum = Number(formData.leads) || 0;
    const convertedNum = Number(formData.convertedLeads) || 0;
    const revenueNum = Number(formData.revenue) || 0;

    if (convertedNum > leadsNum) {
      setError("Converted leads cannot exceed total leads generated.");
      return;
    }

    setIsSubmitting(true);
    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("salesbuster_token") ||
        localStorage.getItem("kranthi_token");

      const payload = {
        date: formData.date,
        source: formData.source,
        customSource: formData.source === "Custom" ? formData.customSource.trim() : "",
        campaignName: formData.campaignName.trim(),
        spend: spendNum,
        leads: leadsNum,
        convertedLeads: convertedNum,
        revenue: revenueNum,
        notes: formData.notes.trim(),
      };

      if (initialData?.id) {
        await axios.put(API_ENDPOINTS.MARKETING_ROI.CAMPAIGN_ITEM(initialData.id), payload, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
      } else {
        await axios.post(API_ENDPOINTS.MARKETING_ROI.CAMPAIGN, payload, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
      }

      if (onSaved) onSaved();
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || "Failed to save campaign record."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-bg-card border border-border-main rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden flex flex-col my-8 transform transition-all animate-in zoom-in-95">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-bg-secondary/40 border-b border-border-main flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-sm font-bold">
              {initialData ? <PenSquare className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-sm font-bold text-text-primary">
                {initialData ? "Edit Campaign Data" : "Add Campaign Data"}
              </h3>
              <p className="text-[11px] text-text-secondary">
                Track ad spend, leads generated, and conversions
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-secondary transition cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Date */}
          <div>
            <label className="block text-xs font-semibold text-text-primary mb-1">
              Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              required
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full px-3.5 py-2 bg-bg-secondary/60 hover:bg-bg-secondary focus:bg-bg-card border border-border-main rounded-xl text-xs sm:text-sm text-text-primary outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition"
            />
          </div>

          {/* Advertising Source */}
          <div>
            <label className="block text-xs font-semibold text-text-primary mb-1">
              Advertising Source <span className="text-red-500">*</span>
            </label>
            <select
              required
              value={formData.source}
              onChange={(e) => {
                const src = e.target.value;
                const defaultName = DEFAULT_CAMPAIGNS_BY_SOURCE[src]?.[0] || "";
                setFormData({
                  ...formData,
                  source: src,
                  campaignName: defaultName,
                });
                setUseCustomCampaign(src === "Custom" || !defaultName);
              }}
              className="w-full px-3.5 py-2 bg-bg-secondary/60 hover:bg-bg-secondary focus:bg-bg-card border border-border-main rounded-xl text-xs sm:text-sm text-text-primary outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition"
            >
              <option value="Google Ads">Google Ads</option>
              <option value="Meta Ads">Meta Ads (Instagram & FB)</option>
              <option value="YouTube">YouTube</option>
              <option value="Justdial">Justdial</option>
              <option value="LinkedIn Ads">LinkedIn Ads</option>
              <option value="Custom">Custom Source...</option>
            </select>

            {formData.source === "Custom" && (
              <input
                type="text"
                placeholder="Enter custom advertising source (e.g. Influencer, Print)"
                required
                value={formData.customSource}
                onChange={(e) => setFormData({ ...formData, customSource: e.target.value })}
                className="w-full mt-2 px-3.5 py-2 bg-bg-secondary/60 hover:bg-bg-secondary focus:bg-bg-card border border-border-main rounded-xl text-xs sm:text-sm text-text-primary outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition"
              />
            )}
          </div>

          {/* Campaign Name */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-text-primary">
                Campaign Name <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => setUseCustomCampaign(!useCustomCampaign)}
                className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                {useCustomCampaign ? "Select from presets" : "+ Custom Campaign Name"}
              </button>
            </div>

            {useCustomCampaign || !currentSourceOptions?.length ? (
              <input
                type="text"
                placeholder="Enter new or existing campaign name"
                required
                value={formData.campaignName}
                onChange={(e) => setFormData({ ...formData, campaignName: e.target.value })}
                className="w-full px-3.5 py-2 bg-bg-secondary/60 hover:bg-bg-secondary focus:bg-bg-card border border-border-main rounded-xl text-xs sm:text-sm text-text-primary outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition"
              />
            ) : (
              <select
                value={formData.campaignName}
                onChange={(e) => setFormData({ ...formData, campaignName: e.target.value })}
                className="w-full px-3.5 py-2 bg-bg-secondary/60 hover:bg-bg-secondary focus:bg-bg-card border border-border-main rounded-xl text-xs sm:text-sm text-text-primary outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition"
              >
                {currentSourceOptions.map((cmp) => (
                  <option key={cmp} value={cmp}>
                    {cmp}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Metrics Grid (Amount Spent, Leads, Converted Leads, Revenue) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* Amount Spent */}
            <div>
              <label className="block text-xs font-semibold text-text-primary mb-1">
                Amount Spent (₹) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                required
                value={formData.spend}
                onChange={(e) => setFormData({ ...formData, spend: e.target.value })}
                className="w-full px-3.5 py-2 bg-bg-secondary/60 hover:bg-bg-secondary focus:bg-bg-card border border-border-main rounded-xl text-xs sm:text-sm text-text-primary outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition"
              />
            </div>

            {/* Leads Generated */}
            <div>
              <label className="block text-xs font-semibold text-text-primary mb-1">
                Leads Generated <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                step="1"
                placeholder="0"
                required
                value={formData.leads}
                onChange={(e) => setFormData({ ...formData, leads: e.target.value })}
                className="w-full px-3.5 py-2 bg-bg-secondary/60 hover:bg-bg-secondary focus:bg-bg-card border border-border-main rounded-xl text-xs sm:text-sm text-text-primary outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition"
              />
            </div>

            {/* Converted Leads */}
            <div>
              <label className="block text-xs font-semibold text-text-primary mb-1">
                Converted (Paying Leads) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                step="1"
                placeholder="0"
                required
                value={formData.convertedLeads}
                onChange={(e) => setFormData({ ...formData, convertedLeads: e.target.value })}
                className="w-full px-3.5 py-2 bg-bg-secondary/60 hover:bg-bg-secondary focus:bg-bg-card border border-border-main rounded-xl text-xs sm:text-sm text-text-primary outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition"
              />
            </div>

            {/* Closed Deal Revenue */}
            <div>
              <label className="block text-xs font-semibold text-text-primary mb-1">
                Deal Revenue Generated (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={formData.revenue}
                onChange={(e) => setFormData({ ...formData, revenue: e.target.value })}
                className="w-full px-3.5 py-2 bg-bg-secondary/60 hover:bg-bg-secondary focus:bg-bg-card border border-border-main rounded-xl text-xs sm:text-sm text-text-primary outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-text-primary mb-1">
              Notes (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Budget increased by 20% for festive weekend"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3.5 py-2 bg-bg-secondary/60 hover:bg-bg-secondary focus:bg-bg-card border border-border-main rounded-xl text-xs sm:text-sm text-text-primary outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-border-main flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2 bg-bg-secondary hover:bg-border-main text-text-secondary hover:text-text-primary text-xs font-semibold rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-xs transition cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Record</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
