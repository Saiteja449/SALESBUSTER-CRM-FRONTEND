import React, { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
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
  Globe,
  ThumbsUp,
  ExternalLink,
  Radio,
} from "lucide-react";
import { BACKEND_URL } from "../../utils/constants";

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
  const [modalTab, setModalTab] = useState("rules");
  const [pageEngagement, setPageEngagement] = useState({
    loading: false,
    page: null,
    posts: [],
    subscribedApps: [],
    error: "",
  });

  // New Rule Form
  const [formData, setFormData] = useState({
    title: "",
    triggerType: "comment_to_dm",
    postScope: "all_posts",
    targetPostId: "",
    keywordsInput: "price, details, demo",
    publicRepliesInput: "Sent to your DM! 🚀\nCheck your messages! ✨\nDetails sent! 📥",
    dmMessageTemplate: "Hey there! Thanks for your interest. Here are the details you requested:",
    buttonTitle: "View Details",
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

  const handleResubscribeWebhooks = async () => {
    setIsResubscribing(true);
    try {
      const token = getAuthToken();
      const res = await axios.post(
        `${BACKEND_URL}/api/instagram/subscribe-webhooks`,
        {},
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      if (res.data?.success) {
        const isIgOk = Boolean(res.data.igResult?.success);
        const isPageOk = Boolean(res.data.pageResult?.success);
        const pageErr = res.data.pageResult?.error?.message || "";

        if (isIgOk && isPageOk) {
          alert("✅ Meta Webhooks Synced Successfully!\n\nBoth Instagram and Facebook Page are active and listening for comments and messages.");
        } else if (isIgOk && pageErr.includes("pages_messaging")) {
          alert(
            "✅ Instagram Webhooks Synced Successfully!\n\n" +
              "⚠️ Attention for Auto-DMs:\n" +
              "Your current session is missing 'pages_messaging' permission.\n\n" +
              "👉 Simply click 'Disconnect' and then 'Connect Instagram' to grant messaging permissions so Auto-DMs can be dispatched."
          );
        } else {
          alert(
            "Meta Webhook Subscription Status:\n\n" +
              "• Instagram Account: " + (isIgOk ? "Subscribed ✅" : JSON.stringify(res.data.igResult)) + "\n" +
              "• Facebook Page: " + (isPageOk ? "Subscribed ✅" : JSON.stringify(res.data.pageResult))
          );
        }
      } else {
        alert("Subscription failed: " + (res.data?.message || "Unknown error"));
      }
    } catch (err) {
      alert("Error syncing webhooks: " + (err.response?.data?.message || err.message));
    } finally {
      setIsResubscribing(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchRules();
    }
  }, [isOpen, fetchRules]);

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

  const fetchPageEngagement = useCallback(async () => {
    setPageEngagement((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const token = getAuthToken();
      const res = await axios.get(`${BACKEND_URL}/api/instagram/page-engagement`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.data?.success) {
        setPageEngagement({
          loading: false,
          page: res.data.page || null,
          posts: res.data.posts || [],
          subscribedApps: res.data.subscribedApps || [],
          error: res.data.postsError || "",
        });
      }
    } catch (e) {
      setPageEngagement((prev) => ({
        ...prev,
        loading: false,
        error: e?.response?.data?.message || e?.message || "Failed to load Page engagement",
      }));
    }
  }, []);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 text-white shadow-2xl animate-in fade-in zoom-in-95 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-tr from-pink-500/20 to-purple-500/20 text-pink-400 rounded-xl border border-pink-500/30">
              <Instagram className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2">
                Instagram Auto DM & Lead Rules
                {account?.username && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 font-normal">
                    @{account.username}
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-400">
                Automate Reel comment-to-DM triggers and capture phone leads automatically.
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

        {/* Tab Switcher */}
        <div className="flex items-center gap-2 pt-3 shrink-0">
          <button
            type="button"
            onClick={() => setModalTab("rules")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              modalTab === "rules"
                ? "bg-pink-600 text-white"
                : "bg-slate-800 text-slate-300 hover:text-white"
            }`}
          >
            Automation Rules ({rules.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setModalTab("page");
              fetchPageEngagement();
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              modalTab === "page"
                ? "bg-indigo-600 text-white"
                : "bg-slate-800 text-slate-300 hover:text-white"
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            Page &amp; Webhooks
          </button>
        </div>

        {/* Content */}
        <div className="py-4 space-y-4 overflow-y-auto flex-1">
          {modalTab === "page" && (
            <div className="space-y-4">
              {/* Connected Facebook Page Identity + Webhook Subscription (pages_manage_metadata) */}
              <div className="p-4 rounded-xl bg-slate-800/70 border border-slate-700 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {pageEngagement.page?.pictureUrl ? (
                      <img
                        src={pageEngagement.page.pictureUrl}
                        alt={pageEngagement.page.name}
                        className="w-10 h-10 rounded-full object-cover border border-slate-600"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-indigo-500/20 text-indigo-300 flex items-center justify-center font-bold text-sm">
                        FB
                      </div>
                    )}
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {pageEngagement.page?.name || account?.facebookPageName || "Connected Facebook Page"}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Page ID: {pageEngagement.page?.id || account?.facebookPageId || "-"}
                        {pageEngagement.page?.followersCount != null &&
                          ` • ${pageEngagement.page.followersCount} followers`}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await handleResubscribeWebhooks();
                      fetchPageEngagement();
                    }}
                    disabled={isResubscribing}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <Radio className={`w-3.5 h-3.5 ${isResubscribing ? "animate-pulse" : ""}`} />
                    {isResubscribing ? "Subscribing..." : "Subscribe Page Webhooks"}
                  </button>
                </div>

                {pageEngagement.subscribedApps.length > 0 && (
                  <div className="pt-2 border-t border-slate-700/70 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="text-emerald-400 font-semibold">Subscribed Webhook Fields:</span>
                    {(pageEngagement.subscribedApps[0]?.subscribed_fields || []).map((f) => (
                      <span key={f} className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        {f}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Page Posts & Engagement (pages_read_engagement) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Page Posts &amp; Engagement
                  </span>
                  <button
                    type="button"
                    onClick={fetchPageEngagement}
                    disabled={pageEngagement.loading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${pageEngagement.loading ? "animate-spin" : ""}`} />
                    Load Page Posts
                  </button>
                </div>

                {pageEngagement.error && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
                    {pageEngagement.error}
                  </div>
                )}

                {pageEngagement.loading ? (
                  <div className="py-8 text-center text-xs text-slate-400">Loading Page content &amp; engagement...</div>
                ) : pageEngagement.posts.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-700 rounded-xl">
                    No Page posts loaded yet. Click <strong>Load Page Posts</strong> to retrieve posts and engagement.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {pageEngagement.posts.map((post) => (
                      <div key={post.id} className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/80 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {pageEngagement.page?.pictureUrl && (
                              <img
                                src={pageEngagement.page.pictureUrl}
                                alt={pageEngagement.page.name}
                                className="w-6 h-6 rounded-full object-cover"
                              />
                            )}
                            <span className="text-xs font-semibold text-white">
                              {pageEngagement.page?.name || account?.facebookPageName}
                            </span>
                            {post.createdTime && (
                              <span className="text-[11px] text-slate-400">
                                • {new Date(post.createdTime).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                          {post.permalinkUrl && (
                            <a
                              href={post.permalinkUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1 text-[11px]"
                            >
                              View <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <p className="text-xs text-slate-200 whitespace-pre-line">{post.message}</p>
                        {post.fullPicture && (
                          <img
                            src={post.fullPicture}
                            alt="Page post"
                            className="max-h-40 rounded-lg object-cover border border-slate-700"
                          />
                        )}
                        <div className="flex items-center gap-4 text-[11px] text-slate-400 pt-1">
                          <span className="inline-flex items-center gap-1 text-emerald-400">
                            <ThumbsUp className="w-3 h-3" /> {post.likesCount} Likes
                          </span>
                          <span className="inline-flex items-center gap-1 text-sky-400">
                            <MessageSquare className="w-3 h-3" /> {post.commentsCount} Comments
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {modalTab === "rules" && !isCreating && (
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
                  <RefreshCw className={`w-3.5 h-3.5 ${isResubscribing ? "animate-spin text-pink-400" : ""}`} />
                  Sync Webhooks
                </button>
                <button
                  onClick={() => setIsCreating(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-pink-600 hover:bg-pink-500 text-white rounded-xl text-xs font-medium transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Trigger Rule
                </button>
              </div>
            </div>
          )}

          {modalTab === "rules" && (isCreating ? (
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
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-pink-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">Trigger Type</label>
                  <select
                    value={formData.triggerType}
                    onChange={(e) => setFormData({ ...formData, triggerType: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-pink-500"
                  >
                    <option value="comment_to_dm">Comment on Post/Reel ➔ Send DM</option>
                    <option value="dm_keyword">Inbound DM Keyword ➔ Instant Reply</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">
                    Trigger Keywords <span className="text-[10px] text-slate-400 font-normal">(or * for all comments)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="price, details, demo (or blank for all)"
                    value={formData.keywordsInput}
                    onChange={(e) => setFormData({ ...formData, keywordsInput: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-pink-500"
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
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-pink-500"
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
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-pink-500"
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
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-pink-500"
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1">Private DM Message Template</label>
                <textarea
                  rows={3}
                  value={formData.dmMessageTemplate}
                  onChange={(e) => setFormData({ ...formData, dmMessageTemplate: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-pink-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">CTA Button Title (Optional)</label>
                  <input
                    type="text"
                    value={formData.buttonTitle}
                    onChange={(e) => setFormData({ ...formData, buttonTitle: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-pink-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">CTA Button URL</label>
                  <input
                    type="url"
                    value={formData.buttonUrl}
                    onChange={(e) => setFormData({ ...formData, buttonUrl: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-pink-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="submit"
                  className="px-4 py-2 bg-pink-600 hover:bg-pink-500 text-white rounded-xl text-xs font-medium transition cursor-pointer"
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
                              ? "bg-purple-500/20 text-purple-300"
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
                            className="text-[11px] bg-slate-700/50 px-2 py-0.5 rounded text-pink-300 border border-pink-500/20"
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
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20"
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
    </div>,
    document.body
  );
}
