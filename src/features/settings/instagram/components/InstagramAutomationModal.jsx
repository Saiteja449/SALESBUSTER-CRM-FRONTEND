import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import {
  X,
  Plus,
  Trash2,
  CheckCircle2,
  MessageSquare,
  Sparkles,
  Link,
  RefreshCw,
  Power,
  Layers,
} from "lucide-react";
import { BACKEND_URL } from "../../../../shared/lib/constants.js";

// Helper to get active JWT token supporting all SalesBuster storage keys
const getAuthToken = () =>
  localStorage.getItem("salesbuster_token") ||
  localStorage.getItem("kranthi_token") ||
  localStorage.getItem("token") ||
  "";

const Instagram = ({ className = "w-4 h-4" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

export default function InstagramAutomationModal({ isOpen, onClose, account }) {
  const [activeTab, setActiveTab] = useState("rules");
  const [rules, setRules] = useState(() => {
    try {
      const cached = localStorage.getItem("salesbuster_instagram_rules");
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isResubscribing, setIsResubscribing] = useState(false);
  const [webhookStatus, setWebhookStatus] = useState(null);
  const [selectedPageFields, setSelectedPageFields] = useState(
    account?.subscribedFields?.length
      ? account.subscribedFields
      : ["feed", "messages", "messaging_postbacks", "conversations"]
  );
  const [pageData, setPageData] = useState(null);
  const [loadingPageData, setLoadingPageData] = useState(false);
  const [pageDataError, setPageDataError] = useState("");

  // New Rule Form
  const [formData, setFormData] = useState({
    title: "",
    triggerType: "comment_to_dm",
    postScope: "all_posts",
    targetPostId: "",
    keywordsInput: "pricing, support, info",
    publicRepliesInput: "Thanks for reaching out! We have sent you the details in DM.",
    dmMessageTemplate: "Hi! Thanks for your inquiry. Here is the information you requested:",
    buttonTitle: "Learn More",
    buttonUrl: "https://salesbuster.ai",
  });

  const fetchRules = useCallback(async () => {
    setLoading(true);
    try {
      const token = getAuthToken();
      const res = await axios.get(`${BACKEND_URL}/api/instagram/rules`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.data?.success) {
        setRules(res.data.rules || []);
      }
    } catch (e) {
      console.warn("Failed to load Instagram rules", e);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchPagePosts = useCallback(async () => {
    setLoadingPageData(true);
    setPageDataError("");
    try {
      const token = getAuthToken();
      const res = await axios.get(`${BACKEND_URL}/api/instagram/page-posts`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.data?.success) {
        setPageData(res.data);
      } else {
        setPageDataError(res.data?.message || "Failed to load Page content.");
      }
    } catch (err) {
      setPageDataError(err.response?.data?.message || err.message || "Failed to load Page content.");
    } finally {
      setLoadingPageData(false);
    }
  }, []);

  const handleResubscribeWebhooks = async () => {
    setIsResubscribing(true);
    setWebhookStatus(null);
    try {
      const token = getAuthToken();
      const res = await axios.post(
        `${BACKEND_URL}/api/instagram/subscribe-webhooks`,
        { subscribedFields: selectedPageFields },
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      if (res.data?.success) {
        const isIgOk = Boolean(res.data.igResult?.success);
        const isPageOk = Boolean(res.data.pageResult?.success);
        setWebhookStatus({
          ok: isIgOk || isPageOk,
          pageOk: isPageOk,
          igOk: isIgOk,
          pageName: res.data.facebookPageName || account?.facebookPageName || "",
          pageId: res.data.facebookPageId || account?.facebookPageId || "",
          subscribedFields: res.data.subscribedFields || selectedPageFields,
          message:
            isPageOk && isIgOk
              ? "Page & Instagram webhooks subscribed successfully."
              : "Webhook subscription updated. Check individual channel statuses below.",
        });
      } else {
        setWebhookStatus({
          ok: false,
          message: res.data?.message || "Subscription failed.",
        });
      }
    } catch (err) {
      setWebhookStatus({
        ok: false,
        message: err.response?.data?.message || err.message,
      });
    } finally {
      setIsResubscribing(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchRules();
      fetchPagePosts();
    }
  }, [isOpen, fetchRules, fetchPagePosts]);

  const handleCreateRule = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return alert("Rule title is required.");

    const keywords = formData.keywordsInput
      .split(",")
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);

    const publicReplies = formData.publicRepliesInput
      .split("\n")
      .map((r) => r.trim())
      .filter(Boolean);

    try {
      const token = getAuthToken();
      const payload = {
        title: formData.title,
        triggerType: formData.triggerType,
        postScope: formData.postScope,
        targetPostId: formData.targetPostId,
        keywords,
        publicCommentReplies: publicReplies,
        dmMessageTemplate: formData.dmMessageTemplate,
        callToAction: formData.buttonTitle && formData.buttonUrl
          ? { buttonTitle: formData.buttonTitle, buttonUrl: formData.buttonUrl }
          : null,
      };

      const res = await axios.post(`${BACKEND_URL}/api/instagram/rules`, payload, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (res.data?.success) {
        setIsCreating(false);
        fetchRules();
      }
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Failed to create rule.");
    }
  };

  const handleToggleActive = async (rule) => {
    try {
      const token = getAuthToken();
      await axios.put(
        `${BACKEND_URL}/api/instagram/rules/${rule._id}`,
        { isActive: !rule.isActive },
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      fetchRules();
    } catch (err) {
      alert("Failed to update rule.");
    }
  };

  const handleDeleteRule = async (id) => {
    if (!window.confirm("Delete this automation rule?")) return;
    try {
      const token = getAuthToken();
      await axios.delete(`${BACKEND_URL}/api/instagram/rules/${id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      fetchRules();
    } catch (err) {
      alert("Failed to delete rule.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 text-white shadow-2xl animate-in fade-in zoom-in-95 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-tr from-blue-500/20 to-blue-500/20 text-blue-400 rounded-xl border border-blue-500/30">
              <Instagram className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2 flex-wrap">
                Facebook Page & Instagram Settings
                {account?.username && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-normal">
                    @{account.username}
                  </span>
                )}
                {(account?.facebookPageName || pageData?.page?.name) && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-normal">
                    Page: {account?.facebookPageName || pageData?.page?.name}
                    {(account?.facebookPageId || pageData?.page?.id)
                      ? ` (${account?.facebookPageId || pageData?.page?.id})`
                      : ""}
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-400">
                Manage Page webhook subscriptions, view Page posts & engagement, and configure customer inquiry responses.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="flex items-center gap-2 pt-3 border-b border-slate-800 shrink-0">
          {[
            { id: "rules", label: `Inquiry Rules (${rules.length})` },
            { id: "page_content", label: "Page Content & Engagement" },
            { id: "webhooks", label: "Page & Webhooks" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2 text-xs font-semibold border-b-2 transition cursor-pointer ${
                activeTab === tab.id
                  ? "border-blue-500 text-blue-400"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="py-4 space-y-4 overflow-y-auto flex-1">
          {activeTab === "page_content" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-slate-800/60 border border-slate-700 rounded-xl p-3">
                <div>
                  <div className="text-xs font-semibold text-slate-100">
                    Connected Page: {pageData?.page?.name || account?.facebookPageName || "Facebook Page"}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Page ID: {pageData?.page?.id || account?.facebookPageId || "N/A"}
                    {pageData?.page?.followersCount != null && ` • Followers: ${pageData.page.followersCount}`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={fetchPagePosts}
                  disabled={loadingPageData}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingPageData ? "animate-spin" : ""}`} />
                  Refresh Page Content
                </button>
              </div>

              {pageDataError && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
                  {pageDataError}
                </div>
              )}

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Facebook Page Posts & Engagement ({pageData?.pagePosts?.length || 0})
                </h4>
                {loadingPageData ? (
                  <p className="text-xs text-slate-400">Loading Page posts...</p>
                ) : (pageData?.pagePosts?.length || 0) === 0 ? (
                  <p className="text-xs text-slate-500 bg-slate-800/30 p-3 rounded-xl border border-slate-800">
                    No Facebook Page posts found for this Page.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {pageData.pagePosts.map((post) => (
                      <div key={post.id} className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/70 flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-slate-200 line-clamp-2">{post.message}</p>
                          <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-400">
                            <span>Likes: <strong className="text-slate-200">{post.likesCount}</strong></span>
                            <span>Comments: <strong className="text-slate-200">{post.commentsCount}</strong></span>
                            <span>Shares: <strong className="text-slate-200">{post.sharesCount}</strong></span>
                          </div>
                        </div>
                        {post.pictureUrl && (
                          <img src={post.pictureUrl} alt="Page post" className="w-12 h-12 rounded-lg object-cover shrink-0 border border-slate-700" />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Linked Instagram Media ({pageData?.igMedia?.length || 0})
                </h4>
                {(pageData?.igMedia?.length || 0) === 0 ? (
                  <p className="text-xs text-slate-500 bg-slate-800/30 p-3 rounded-xl border border-slate-800">
                    No Instagram media found.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {pageData.igMedia.map((media) => (
                      <div key={media.id} className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/70 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {media.mediaUrl && (
                            <img src={media.mediaUrl} alt="IG media" className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-700" />
                          )}
                          <div className="min-w-0">
                            <p className="text-xs text-slate-200 truncate">{media.caption}</p>
                            <p className="text-[11px] text-slate-400">
                              Likes: {media.likesCount} • Comments: {media.commentsCount} • ID: {media.id}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setFormData((prev) => ({ ...prev, postScope: "specific_post", targetPostId: media.id }));
                            setIsCreating(true);
                            setActiveTab("rules");
                          }}
                          className="px-2.5 py-1 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 rounded-lg text-[11px] shrink-0 cursor-pointer"
                        >
                          Use in Rule
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "webhooks" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700 space-y-3">
                <div>
                  <h4 className="text-sm font-semibold text-slate-100">
                    Page Webhook Subscription Settings
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Connected Page: <strong className="text-slate-200">{account?.facebookPageName || pageData?.page?.name || "Facebook Page"}</strong>{" "}
                    (ID: <code className="text-blue-300">{account?.facebookPageId || pageData?.page?.id || "N/A"}</code>)
                  </p>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-2">
                    Subscribed Page Event Fields
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {["feed", "messages", "messaging_postbacks", "conversations"].map((field) => {
                      const checked = selectedPageFields.includes(field);
                      return (
                        <label
                          key={field}
                          className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-900/70 border border-slate-700/80 text-xs text-slate-200 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setSelectedPageFields((prev) =>
                                e.target.checked ? [...prev, field] : prev.filter((f) => f !== field)
                              );
                            }}
                            className="rounded border-slate-600"
                          />
                          <span>{field}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={handleResubscribeWebhooks}
                    disabled={isResubscribing}
                    className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-medium transition cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isResubscribing ? "animate-spin" : ""}`} />
                    {isResubscribing ? "Subscribing..." : "Subscribe / Update Page Webhooks"}
                  </button>
                </div>

                {webhookStatus && (
                  <div
                    className={`p-3 rounded-xl border text-xs ${
                      webhookStatus.ok
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                        : "bg-red-500/10 border-red-500/30 text-red-300"
                    }`}
                  >
                    <div className="font-semibold">{webhookStatus.message}</div>
                    {webhookStatus.pageId && (
                      <div className="mt-1 text-[11px] opacity-90">
                        Page: {webhookStatus.pageName} ({webhookStatus.pageId}) • Fields:{" "}
                        {(webhookStatus.subscribedFields || []).join(", ")}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "rules" && !isCreating && (
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Active Rules ({rules.length})
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleResubscribeWebhooks}
                  disabled={isResubscribing}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 rounded-xl text-xs font-medium transition cursor-pointer"
                  title="Resubscribe Facebook Page & Instagram Business Account to Meta Webhooks"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isResubscribing ? "animate-spin text-blue-400" : ""}`} />
                  Sync Webhooks
                </button>
                <button
                  onClick={() => setIsCreating(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-medium transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Trigger Rule
                </button>
              </div>
            </div>
          )}

          {activeTab === "rules" && (isCreating ? (
            <form onSubmit={handleCreateRule} className="space-y-4 bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">
              <div className="flex justify-between items-center pb-2 border-b border-slate-700">
                <span className="text-sm font-semibold text-slate-200">Create Automation Rule</span>
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="text-xs text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1">Rule Title</label>
                <input
                  type="text"
                  placeholder="e.g., Reel 'PRICE' Comment-to-DM"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">Trigger Type</label>
                  <select
                    value={formData.triggerType}
                    onChange={(e) => setFormData({ ...formData, triggerType: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                  >
                    <option value="comment_to_dm">Comment on Post/Reel ➔ Send DM</option>
                    <option value="dm_keyword">Inbound DM Keyword ➔ Instant Reply</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">
                    Customer Inquiry Keywords <span className="text-[10px] text-slate-400 font-normal">(comma-separated)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="pricing, support, info"
                    value={formData.keywordsInput}
                    onChange={(e) => setFormData({ ...formData, keywordsInput: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {formData.triggerType === "comment_to_dm" && (
                <div className="grid grid-cols-2 gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-700/60">
                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1">Target Media Scope</label>
                    <select
                      value={formData.postScope}
                      onChange={(e) => setFormData({ ...formData, postScope: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                    >
                      <option value="all_posts">All Posts & Reels</option>
                      <option value="specific_post">Specific Post or Reel Only</option>
                    </select>
                  </div>

                  {formData.postScope === "specific_post" ? (
                    <div>
                      <label className="text-xs font-medium text-slate-300 block mb-1">
                        Reel / Post URL or ID
                      </label>
                      <input
                        type="text"
                        placeholder="https://instagram.com/reel/C... or Post ID"
                        value={formData.targetPostId}
                        onChange={(e) => setFormData({ ...formData, targetPostId: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center text-xs text-slate-400 pt-5">
                      <span>Applies to any comment on your recent Posts and Reels.</span>
                    </div>
                  )}
                </div>
              )}

              {formData.triggerType === "comment_to_dm" && (
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">
                    Public Comment Replies (1 per line, randomized to prevent spam)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.publicRepliesInput}
                    onChange={(e) => setFormData({ ...formData, publicRepliesInput: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1">Private DM Message Template</label>
                <textarea
                  rows={3}
                  value={formData.dmMessageTemplate}
                  onChange={(e) => setFormData({ ...formData, dmMessageTemplate: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">CTA Button Title (Optional)</label>
                  <input
                    type="text"
                    value={formData.buttonTitle}
                    onChange={(e) => setFormData({ ...formData, buttonTitle: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">CTA Button URL</label>
                  <input
                    type="url"
                    value={formData.buttonUrl}
                    onChange={(e) => setFormData({ ...formData, buttonUrl: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-medium transition cursor-pointer"
                >
                  Save Trigger Rule
                </button>
              </div>
            </form>
          ) : rules.length === 0 ? (
            <div className="text-center py-10 bg-slate-800/30 rounded-xl border border-slate-700/30">
              <MessageSquare className="w-8 h-8 text-slate-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-300">No automation rules created yet.</p>
              <p className="text-xs text-slate-500 mt-1">
                Click "New Trigger Rule" above to create your first Reel comment-to-DM or Auto-DM response.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {rules.map((rule) => (
                <div
                  key={rule._id}
                  className={`p-4 rounded-xl border transition ${
                    rule.isActive
                      ? "bg-slate-800/60 border-slate-700"
                      : "bg-slate-900/40 border-slate-800 opacity-60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-200">{rule.title}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            rule.triggerType === "comment_to_dm"
                              ? "bg-blue-500/20 text-blue-300"
                              : "bg-blue-500/20 text-blue-300"
                          }`}
                        >
                          {rule.triggerType === "comment_to_dm" ? "Comment ➔ DM" : "DM Keyword"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <span className="text-xs text-slate-400">Keywords:</span>
                        {rule.keywords.map((kw, i) => (
                          <span
                            key={i}
                            className="text-[11px] bg-slate-700/50 px-2 py-0.5 rounded text-blue-300 border border-blue-500/20"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                      <p className="text-xs text-slate-400 mt-2 line-clamp-1 italic">
                        "{rule.dmMessageTemplate}"
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleToggleActive(rule)}
                        className={`p-1.5 rounded-lg border text-xs transition cursor-pointer ${
                          rule.isActive
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-700/20"
                            : "bg-slate-800 text-slate-500 border-slate-700 hover:text-slate-300"
                        }`}
                        title={rule.isActive ? "Deactivate" : "Activate"}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteRule(rule._id)}
                        className="p-1.5 bg-slate-800 hover:bg-red-500/10 text-slate-400 hover:text-red-400 border border-slate-700 rounded-lg text-xs transition cursor-pointer"
                        title="Delete Rule"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 mt-3 pt-2.5 border-t border-slate-700/50 text-[11px] text-slate-400">
                    <span>
                      Triggered: <strong className="text-slate-200">{rule.timesTriggered || 0}</strong> times
                    </span>
                    <span>
                      Auto Lead Capture: <strong className="text-emerald-400">Active</strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 shrink-0">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            AI Lead Extraction: Active when customers provide phone numbers in DM.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
