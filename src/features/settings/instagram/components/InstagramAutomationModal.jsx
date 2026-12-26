import React, { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import {
  X,
  Plus,
  Trash2,
  CheckCircle2,
  MessageSquare,
  RefreshCw,
  Layers,
  Share2,
  Pencil,
  MoreHorizontal,
  User,
  Send,
  ArrowRight,
  Link2,
  FileText,
  Code2,
  Users,
  Heart,
  ThumbsUp,
  Forward,
  Play,
  AlertCircle,
} from "lucide-react";
import { BACKEND_URL } from "../../../../shared/lib/constants.js";
import { InstagramBadgeIcon } from "../../../../shared/components/DashboardIllustrations.jsx";

// Helper to get active JWT token supporting all SalesBuster storage keys
const getAuthToken = () =>
  localStorage.getItem("salesbuster_token") ||
  localStorage.getItem("kranthi_token") ||
  localStorage.getItem("token") ||
  "";

const FacebookBadgeIcon = ({ className = "w-7 h-7" }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle cx="18" cy="18" r="18" fill="#1877F2" />
    <path
      d="M23.62 23.06L24.44 17.7H19.3V14.22C19.3 12.75 20.02 11.32 22.33 11.32H24.67V6.76C24.67 6.76 22.54 6.4 20.51 6.4C16.26 6.4 13.48 8.98 13.48 13.64V17.7H8.77V23.06H13.48V35.42C14.42 35.57 15.39 35.65 16.39 35.65C17.39 35.65 18.36 35.57 19.3 35.42V23.06H23.62Z"
      fill="white"
    />
  </svg>
);

const WEBHOOK_FIELD_CONFIG = [
  {
    key: "feed",
    label: "Feed updates",
    description: "Get notified when there's a new post, reel, or comment on your Page.",
    icon: FileText,
  },
  {
    key: "messages",
    label: "Messages",
    description: "Get notified when someone sends you a new message (DM) on Instagram.",
    icon: MessageSquare,
  },
  {
    key: "messaging_postbacks",
    label: "Messaging postbacks",
    description: "Receive postback events from buttons or structured messages in your DMs.",
    icon: Code2,
  },
  {
    key: "conversations",
    label: "Conversations",
    description: "Get updates when a conversation is created, replied to, or has new activity.",
    icon: Users,
  },
];

const formatKeywordSentence = (keywords = []) => {
  const cleaned = (Array.isArray(keywords) ? keywords : [])
    .map((k) => String(k || "").trim())
    .filter(Boolean);
  if (cleaned.length === 0) return "any keyword";
  if (cleaned.length === 1) return `“${cleaned[0]}”`;
  if (cleaned.length === 2) return `“${cleaned[0]}” or “${cleaned[1]}”`;
  const last = cleaned[cleaned.length - 1];
  const rest = cleaned.slice(0, -1).map((k) => `“${k}”`).join(", ");
  return `${rest}, or “${last}”`;
};

const formatSyncTime = (date) => {
  if (!date) return "";
  try {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
};

const EMPTY_FORM = {
  title: "",
  triggerType: "comment_to_dm",
  postScope: "all_posts",
  targetPostId: "",
  keywords: ["pricing", "price", "cost"],
  publicRepliesInput: "Thanks for your interest! We'll send you the details in a DM.",
  dmMessageTemplate: "Hi! Thanks for asking. Here are the pricing details...",
  buttonTitle: "",
  buttonUrl: "",
};

function ConnectedAccountsBar({ pageName, igUsername }) {
  return (
    <div className="border border-[#E6EAF2] dark:border-slate-700 rounded-[12px] px-4 py-3 bg-white dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-4 shrink-0">
      <div className="flex items-start gap-2.5 min-w-[210px]">
        <Link2 className="w-4 h-4 text-[#475569] dark:text-slate-400 mt-0.5 shrink-0" />
        <div>
          <div className="text-[12.5px] font-bold text-[#0F172A] dark:text-slate-100 leading-tight">
            Connected accounts
          </div>
          <p className="text-[11px] text-[#64748B] dark:text-slate-400 leading-snug mt-0.5 max-w-[190px]">
            This rule applies to your connected Facebook Page and Instagram.
          </p>
        </div>
      </div>

      <div className="hidden sm:block h-8 w-px bg-[#E6EAF2] dark:bg-slate-700" />

      <div className="flex items-center gap-2.5 min-w-[170px]">
        <FacebookBadgeIcon className="w-7 h-7 shrink-0" />
        <div className="min-w-0">
          <div className="text-[10.5px] text-[#64748B] dark:text-slate-400 leading-tight">Page</div>
          <div className="text-[12px] font-bold text-[#0F172A] dark:text-slate-100 truncate max-w-[140px]">
            {pageName || "Facebook Page"}
          </div>
        </div>
        <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[#E7F8EE] text-[#15803D] dark:bg-emerald-500/15 dark:text-emerald-300 ml-1 shrink-0">
          Connected
        </span>
      </div>

      <div className="flex items-center gap-2.5 min-w-[180px]">
        <InstagramBadgeIcon className="w-7 h-7 shrink-0" />
        <div className="min-w-0">
          <div className="text-[10.5px] text-[#64748B] dark:text-slate-400 leading-tight">Instagram</div>
          <div className="text-[12px] font-bold text-[#0F172A] dark:text-slate-100 truncate max-w-[140px]">
            {igUsername ? `@${igUsername}` : "Instagram Account"}
          </div>
        </div>
        <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[#E7F8EE] text-[#15803D] dark:bg-emerald-500/15 dark:text-emerald-300 ml-1 shrink-0">
          Connected
        </span>
      </div>
    </div>
  );
}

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
  const [editingRuleId, setEditingRuleId] = useState(null);
  const [savingRule, setSavingRule] = useState(false);
  const [openMenuId, setOpenMenuId] = useState(null);

  const [isResubscribing, setIsResubscribing] = useState(false);
  const [webhookStatus, setWebhookStatus] = useState(null);
  const [lastWebhookSyncAt, setLastWebhookSyncAt] = useState(null);
  const [selectedPageFields, setSelectedPageFields] = useState(
    account?.subscribedFields?.length
      ? account.subscribedFields
      : ["feed", "messages", "messaging_postbacks", "conversations"]
  );

  const [pageData, setPageData] = useState(null);
  const [loadingPageData, setLoadingPageData] = useState(false);
  const [pageDataError, setPageDataError] = useState("");
  const [lastContentUpdatedAt, setLastContentUpdatedAt] = useState(null);

  // Rule Form State
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [keywordDraft, setKeywordDraft] = useState("");
  const [addingKeyword, setAddingKeyword] = useState(false);
  const keywordInputRef = useRef(null);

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
        setLastContentUpdatedAt(new Date());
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
        setLastWebhookSyncAt(new Date());
        setWebhookStatus({
          ok: isIgOk || isPageOk,
          pageOk: isPageOk,
          igOk: isIgOk,
          pageName: res.data.facebookPageName || account?.facebookPageName || "",
          pageId: res.data.facebookPageId || account?.facebookPageId || "",
          subscribedFields: res.data.subscribedFields || selectedPageFields,
          message:
            isPageOk && isIgOk
              ? "Page and Instagram webhooks connected"
              : "Webhook subscription updated. Check individual channel statuses.",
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
      setOpenMenuId(null);
    }
  }, [isOpen, fetchRules, fetchPagePosts]);

  useEffect(() => {
    if (addingKeyword && keywordInputRef.current) {
      keywordInputRef.current.focus();
    }
  }, [addingKeyword]);

  useEffect(() => {
    if (!openMenuId) return;
    const handleOutside = () => setOpenMenuId(null);
    document.addEventListener("click", handleOutside);
    return () => document.removeEventListener("click", handleOutside);
  }, [openMenuId]);

  const openCreateForm = (overrides = {}) => {
    setEditingRuleId(null);
    setFormData({ ...EMPTY_FORM, ...overrides });
    setKeywordDraft("");
    setAddingKeyword(false);
    setIsCreating(true);
    setActiveTab("rules");
  };

  const openEditForm = (rule) => {
    setEditingRuleId(rule._id);
    setFormData({
      title: rule.title || "",
      triggerType: rule.triggerType || "comment_to_dm",
      postScope: rule.postScope || "all_posts",
      targetPostId: rule.targetPostId || "",
      keywords: Array.isArray(rule.keywords) ? rule.keywords : [],
      publicRepliesInput: Array.isArray(rule.publicCommentReplies)
        ? rule.publicCommentReplies.join("\n")
        : "",
      dmMessageTemplate: rule.dmMessageTemplate || "",
      buttonTitle: rule.callToAction?.buttonTitle || "",
      buttonUrl: rule.callToAction?.buttonUrl || "",
    });
    setKeywordDraft("");
    setAddingKeyword(false);
    setOpenMenuId(null);
    setIsCreating(true);
    setActiveTab("rules");
  };

  const commitKeywordDraft = () => {
    const items = keywordDraft
      .split(",")
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
    if (items.length > 0) {
      setFormData((prev) => ({
        ...prev,
        keywords: [...new Set([...prev.keywords, ...items])],
      }));
    }
    setKeywordDraft("");
    setAddingKeyword(false);
  };

  const removeKeyword = (kw) => {
    setFormData((prev) => ({
      ...prev,
      keywords: prev.keywords.filter((item) => item !== kw),
    }));
  };

  const handleSaveRule = async (e) => {
    if (e) e.preventDefault();
    if (!formData.title.trim()) return alert("Rule name is required.");

    let finalKeywords = [...formData.keywords];
    if (keywordDraft.trim()) {
      const extras = keywordDraft
        .split(",")
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean);
      finalKeywords = [...new Set([...finalKeywords, ...extras])];
    }

    const publicReplies = formData.publicRepliesInput
      .split("\n")
      .map((r) => r.trim())
      .filter(Boolean);

    const payload = {
      title: formData.title.trim(),
      triggerType: formData.triggerType,
      postScope: formData.postScope,
      targetPostId: formData.postScope === "specific_post" ? formData.targetPostId.trim() : "",
      keywords: finalKeywords,
      publicCommentReplies: publicReplies,
      dmMessageTemplate: formData.dmMessageTemplate.trim(),
      callToAction:
        formData.buttonTitle.trim() && formData.buttonUrl.trim()
          ? { buttonTitle: formData.buttonTitle.trim(), buttonUrl: formData.buttonUrl.trim() }
          : null,
    };

    setSavingRule(true);
    try {
      const token = getAuthToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = editingRuleId
        ? await axios.put(`${BACKEND_URL}/api/instagram/rules/${editingRuleId}`, payload, { headers })
        : await axios.post(`${BACKEND_URL}/api/instagram/rules`, payload, { headers });

      if (res.data?.success) {
        setIsCreating(false);
        setEditingRuleId(null);
        setKeywordDraft("");
        fetchRules();
      }
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Failed to save rule.");
    } finally {
      setSavingRule(false);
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
    } catch {
      alert("Failed to update rule.");
    }
  };

  const handleDeleteRule = async (id) => {
    setOpenMenuId(null);
    if (!window.confirm("Delete this automation rule?")) return;
    try {
      const token = getAuthToken();
      await axios.delete(`${BACKEND_URL}/api/instagram/rules/${id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      fetchRules();
    } catch {
      alert("Failed to delete rule.");
    }
  };

  if (!isOpen) return null;

  const pageName = account?.facebookPageName || pageData?.page?.name || "";
  const igUsername = account?.username || "";
  const isRuleFormView = activeTab === "rules" && isCreating;

  const contentItems = [
    ...(pageData?.pagePosts || []).map((post) => ({
      type: "facebook_post",
      id: post.id,
      badge: "Facebook Post",
      title: post.message || "Untitled Facebook post",
      image: post.pictureUrl || null,
      isVideo: false,
      likes: post.likesCount || 0,
      comments: post.commentsCount || 0,
      shares: post.sharesCount || 0,
    })),
    ...(pageData?.igMedia || []).map((media) => {
      const isReel =
        String(media.mediaType || "").toUpperCase() === "VIDEO" ||
        String(media.mediaProductType || "").toUpperCase() === "REELS";
      return {
        type: isReel ? "instagram_reel" : "instagram_post",
        id: media.id,
        badge: isReel ? "Instagram Reel" : "Instagram Post",
        title: media.caption || (isReel ? "Instagram Reel" : "Instagram Post"),
        image: media.thumbnailUrl || media.mediaUrl || null,
        isVideo: isReel,
        likes: media.likesCount || 0,
        comments: media.commentsCount || 0,
        shares: null,
      };
    }),
  ];

  const navItems = [
    { id: "rules", label: "Inquiry Rules", icon: MessageSquare },
    { id: "page_content", label: "Page Content", icon: Layers },
    { id: "webhooks", label: "Webhooks", icon: Share2 },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4">
      <div className="bg-white dark:bg-slate-900 border border-[#E6EAF2] dark:border-slate-800 rounded-[20px] max-w-[1150px] w-full shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-[#0F172A] dark:text-slate-100">
        {/* Top Modal Header */}
        <div className="px-6 pt-5 pb-4 border-b border-[#E6EAF2] dark:border-slate-800 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3.5 min-w-0">
            <InstagramBadgeIcon className="w-11 h-11 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-[19px] font-bold text-[#0F172A] dark:text-white tracking-[-0.015em] leading-tight">
                  Facebook Page & Instagram
                </h3>
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full bg-[#E7F8EE] text-[#15803D] dark:bg-emerald-500/15 dark:text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
                  Connected
                </span>
                {igUsername && (
                  <span className="inline-flex items-center text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#313BC9] dark:bg-indigo-500/20 dark:text-indigo-300">
                    @{igUsername}
                  </span>
                )}
                {pageName && (
                  <>
                    <span className="text-[#CBD5E1] dark:text-slate-600 hidden sm:inline">|</span>
                    <span className="text-[12.5px] font-medium text-[#475569] dark:text-slate-300">
                      Page: {pageName}
                    </span>
                  </>
                )}
              </div>
              <p className="text-[12.5px] text-[#64748B] dark:text-slate-400 mt-1 leading-snug max-w-[660px]">
                Customers can comment on your posts or reels, or send you a DM on Instagram. SalesBuster can automatically respond, capture their details, and add them to your CRM.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-[#475569] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 p-1.5 rounded-lg transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Split Body */}
        <div className="flex flex-col sm:flex-row flex-1 min-h-0 overflow-hidden">
          {/* Left Navigation Sidebar */}
          <aside className="sm:w-[196px] shrink-0 border-b sm:border-b-0 sm:border-r border-[#E6EAF2] dark:border-slate-800 bg-[#FAFBFE] dark:bg-slate-900/60 p-3 flex sm:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    if (item.id !== "rules") setIsCreating(false);
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-[13px] whitespace-nowrap transition cursor-pointer ${
                    active
                      ? "bg-[#EEF2FF] text-[#313BC9] dark:bg-indigo-500/20 dark:text-indigo-300 font-semibold"
                      : "text-[#475569] dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </aside>

          {/* Right Content Panel */}
          <div className="flex-1 overflow-y-auto px-6 py-5 bg-white dark:bg-slate-900 flex flex-col gap-5 min-w-0">
            {/* TAB 1: INQUIRY RULES LIST */}
            {activeTab === "rules" && !isCreating && (
              <>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <h4 className="text-[20px] font-bold text-[#0F172A] dark:text-white tracking-[-0.015em] leading-tight">
                      Automate customer enquiries
                    </h4>
                    <p className="text-[12.5px] text-[#64748B] dark:text-slate-400 mt-1">
                      Create rules to automatically reply when someone comments with certain keywords on your posts or reels.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreateForm()}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#303AC9] hover:bg-[#262FA8] text-white text-[13px] font-semibold rounded-[10px] shadow-xs transition cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create rule</span>
                  </button>
                </div>

                {/* Rules List */}
                {loading ? (
                  <div className="border border-[#E6EAF2] dark:border-slate-800 rounded-[12px] p-6 text-center text-[13px] text-[#64748B]">
                    Loading inquiry rules...
                  </div>
                ) : rules.length === 0 ? (
                  <div className="border border-dashed border-[#CBD5E1] dark:border-slate-700 rounded-[12px] py-8 px-4 text-center bg-[#FAFBFE] dark:bg-slate-800/30">
                    <MessageSquare className="w-7 h-7 text-[#64748B] mx-auto mb-2" />
                    <p className="text-[13.5px] font-semibold text-[#0F172A] dark:text-slate-100">
                      No inquiry rules yet
                    </p>
                    <p className="text-[12px] text-[#64748B] dark:text-slate-400 mt-1">
                      Click &ldquo;+ Create rule&rdquo; to automatically reply to comments and send DMs.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {rules.map((rule) => {
                      const displayTitle =
                        rule.triggerType === "comment_to_dm" && !String(rule.title || "").includes("→")
                          ? `${rule.title} → Send DM`
                          : rule.title;
                      const keywordPhrase = formatKeywordSentence(rule.keywords);
                      const subtitle =
                        rule.triggerType === "comment_to_dm"
                          ? `When a customer comments with ${keywordPhrase}, reply in their DM with details.`
                          : `When a customer sends a DM with ${keywordPhrase}, send an instant reply.`;

                      return (
                        <div
                          key={rule._id}
                          className="border border-[#E6EAF2] dark:border-slate-700 rounded-[12px] px-4 py-3.5 bg-white dark:bg-slate-800/40 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <div className="w-10 h-10 rounded-[10px] bg-[#EEF2FF] dark:bg-indigo-500/20 text-[#313BC9] dark:text-indigo-300 flex items-center justify-center shrink-0">
                              <MessageSquare className="w-4.5 h-4.5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-[13.5px] font-bold text-[#0F172A] dark:text-white leading-snug">
                                {displayTitle}
                              </div>
                              <p className="text-[12px] text-[#64748B] dark:text-slate-400 mt-0.5 line-clamp-2 leading-snug">
                                {subtitle}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 ml-auto">
                            <button
                              type="button"
                              onClick={() => handleToggleActive(rule)}
                              title={rule.isActive ? "Click to set as Draft" : "Click to Enable"}
                              className={`inline-flex items-center gap-1.5 text-[11.5px] font-semibold px-2.5 py-1 rounded-full transition cursor-pointer ${
                                rule.isActive
                                  ? "bg-[#E7F8EE] text-[#15803D] dark:bg-emerald-500/15 dark:text-emerald-300"
                                  : "bg-[#F1F5F9] text-[#475569] dark:bg-slate-700 dark:text-slate-300"
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  rule.isActive ? "bg-[#16A34A]" : "bg-[#64748B]"
                                }`}
                              />
                              {rule.isActive ? "Enabled" : "Draft"}
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditForm(rule)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-[#0F172A] dark:text-slate-100 text-[12px] font-semibold transition cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>

                            <div className="relative">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenMenuId(openMenuId === rule._id ? null : rule._id);
                                }}
                                aria-label="Rule actions"
                                className="p-1.5 rounded-[8px] text-[#475569] dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </button>
                              {openMenuId === rule._id && (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className="absolute right-0 mt-1 w-36 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-[10px] shadow-lg py-1 z-20"
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      handleToggleActive(rule);
                                    }}
                                    className="w-full text-left px-3 py-1.5 text-[12px] text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                                  >
                                    {rule.isActive ? "Set as Draft" : "Enable Rule"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditForm(rule)}
                                    className="w-full text-left px-3 py-1.5 text-[12px] text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                                  >
                                    Edit Rule
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteRule(rule._id)}
                                    className="w-full text-left px-3 py-1.5 text-[12px] text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    Delete
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* How it works Card */}
                <div className="bg-[#F5F6FF] dark:bg-indigo-950/30 border border-[#E6E9FB] dark:border-indigo-900/50 rounded-[12px] p-4">
                  <div className="text-[13.5px] font-bold text-[#0F172A] dark:text-white leading-tight">
                    How it works
                  </div>
                  <p className="text-[11.5px] text-[#64748B] dark:text-slate-400 mt-0.5 mb-3">
                    Turn a comment into a meaningful conversation, automatically.
                  </p>

                  <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
                    <div className="flex-1 bg-white dark:bg-slate-800/80 border border-[#E6E9FB] dark:border-slate-700 rounded-[10px] p-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-[#EEF2FF] dark:bg-indigo-500/20 text-[#313BC9] dark:text-indigo-300 flex items-center justify-center shrink-0">
                          <User className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[11.5px] font-bold text-[#0F172A] dark:text-slate-100">
                          1. Customer comments
                        </span>
                      </div>
                      <div className="mt-2 ml-9 inline-block bg-[#F1F5F9] dark:bg-slate-700/60 text-[#334155] dark:text-slate-200 text-[11px] font-medium px-2.5 py-1 rounded-[6px]">
                        &ldquo;pricing&rdquo;
                      </div>
                    </div>

                    <ArrowRight className="w-4 h-4 text-[#313BC9] dark:text-indigo-400 shrink-0 mx-auto rotate-90 md:rotate-0" />

                    <div className="flex-1 bg-white dark:bg-slate-800/80 border border-[#E6E9FB] dark:border-slate-700 rounded-[10px] p-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-[#EEF2FF] dark:bg-indigo-500/20 text-[#313BC9] dark:text-indigo-300 flex items-center justify-center shrink-0">
                          <MessageSquare className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[11.5px] font-bold text-[#0F172A] dark:text-slate-100">
                          2. Public reply is posted
                        </span>
                      </div>
                      <div className="mt-2 ml-9 bg-[#F1F5F9] dark:bg-slate-700/60 text-[#334155] dark:text-slate-200 text-[10.5px] leading-snug px-2.5 py-1 rounded-[6px]">
                        &ldquo;Thanks for your interest! We&apos;ve sent you a DM.&rdquo;
                      </div>
                    </div>

                    <ArrowRight className="w-4 h-4 text-[#313BC9] dark:text-indigo-400 shrink-0 mx-auto rotate-90 md:rotate-0" />

                    <div className="flex-1 bg-white dark:bg-slate-800/80 border border-[#E6E9FB] dark:border-slate-700 rounded-[10px] p-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-[#EEF2FF] dark:bg-indigo-500/20 text-[#313BC9] dark:text-indigo-300 flex items-center justify-center shrink-0">
                          <Send className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[11.5px] font-bold text-[#0F172A] dark:text-slate-100">
                          3. Helpful DM is sent
                        </span>
                      </div>
                      <div className="mt-2 ml-9 bg-[#F1F5F9] dark:bg-slate-700/60 text-[#334155] dark:text-slate-200 text-[10.5px] leading-snug px-2.5 py-1 rounded-[6px]">
                        Hi! Here are our pricing details...
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-auto">
                  <ConnectedAccountsBar pageName={pageName} igUsername={igUsername} />
                </div>
              </>
            )}

            {/* TAB 1B: CREATE / EDIT RULE */}
            {isRuleFormView && (
              <form id="ig-rule-form" onSubmit={handleSaveRule} className="space-y-4">
                <div>
                  <div className="flex items-center gap-1.5 text-[12px] mb-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsCreating(false);
                        setEditingRuleId(null);
                      }}
                      className="text-[#313BC9] dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
                    >
                      Inquiry Rules
                    </button>
                    <span className="text-[#94A3B8]">/</span>
                    <span className="text-[#475569] dark:text-slate-400 font-medium">
                      {editingRuleId ? "Edit rule" : "Create a rule"}
                    </span>
                  </div>
                  <h4 className="text-[20px] font-bold text-[#0F172A] dark:text-white tracking-[-0.015em] leading-tight">
                    {editingRuleId ? "Edit inquiry rule" : "Create an inquiry rule"}
                  </h4>
                  <p className="text-[12.5px] text-[#64748B] dark:text-slate-400 mt-0.5">
                    Automatically reply to customer comments based on keywords and send a DM with details.
                  </p>
                </div>

                <div className="space-y-3.5 pt-1">
                  {/* Rule Name */}
                  <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-1.5 sm:gap-4 items-start">
                    <label className="text-[12.5px] font-semibold text-[#0F172A] dark:text-slate-200 sm:pt-2">
                      Rule name <span className="text-rose-500">*</span>
                    </label>
                    <div>
                      <input
                        type="text"
                        placeholder="Pricing questions from comments"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        className="w-full bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 rounded-[9px] px-3 py-2 text-[13px] text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#303AC9] focus:ring-2 focus:ring-[#303AC9]/15"
                        required
                      />
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1">
                        A short, clear name to identify this rule.
                      </p>
                    </div>
                  </div>

                  {/* Trigger */}
                  <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-1.5 sm:gap-4 items-start">
                    <label className="text-[12.5px] font-semibold text-[#0F172A] dark:text-slate-200 sm:pt-2">
                      Trigger <span className="text-rose-500">*</span>
                    </label>
                    <div>
                      <select
                        value={formData.triggerType}
                        onChange={(e) => setFormData({ ...formData, triggerType: e.target.value })}
                        className="w-full bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 rounded-[9px] px-3 py-2 text-[13px] text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#303AC9] focus:ring-2 focus:ring-[#303AC9]/15"
                      >
                        <option value="comment_to_dm">Comment on post or reel</option>
                        <option value="dm_keyword">Inbound DM keyword</option>
                      </select>
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1">
                        The customer action that will start this automation.
                      </p>
                    </div>
                  </div>

                  {/* Keywords */}
                  <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-1.5 sm:gap-4 items-start">
                    <label className="text-[12.5px] font-semibold text-[#0F172A] dark:text-slate-200 sm:pt-1.5">
                      Keywords <span className="text-rose-500">*</span>
                    </label>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {formData.keywords.map((kw) => (
                          <span
                            key={kw}
                            className="inline-flex items-center gap-1.5 bg-[#EEF2FF] dark:bg-indigo-500/20 text-[#313BC9] dark:text-indigo-300 text-[12px] font-semibold px-2.5 py-1 rounded-[7px]"
                          >
                            <span>{kw}</span>
                            <button
                              type="button"
                              onClick={() => removeKeyword(kw)}
                              className="text-[#313BC9]/70 hover:text-[#313BC9] cursor-pointer"
                              aria-label={`Remove ${kw}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}

                        {addingKeyword ? (
                          <input
                            ref={keywordInputRef}
                            type="text"
                            value={keywordDraft}
                            onChange={(e) => setKeywordDraft(e.target.value)}
                            onBlur={commitKeywordDraft}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === ",") {
                                e.preventDefault();
                                commitKeywordDraft();
                              } else if (e.key === "Escape") {
                                setKeywordDraft("");
                                setAddingKeyword(false);
                              }
                            }}
                            placeholder="Type keyword..."
                            className="w-32 bg-white dark:bg-slate-800 border border-[#303AC9] rounded-[7px] px-2.5 py-1 text-[12px] text-[#0F172A] dark:text-slate-100 focus:outline-none"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => setAddingKeyword(true)}
                            className="inline-flex items-center gap-1 border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-[#0F172A] dark:text-slate-200 text-[12px] font-semibold px-2.5 py-1 rounded-[7px] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add keyword</span>
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1">
                        Reply only when a comment contains one of these keywords.
                      </p>
                    </div>
                  </div>

                  {/* Scope */}
                  {formData.triggerType === "comment_to_dm" && (
                    <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-1.5 sm:gap-4 items-start">
                      <label className="text-[12.5px] font-semibold text-[#0F172A] dark:text-slate-200 sm:pt-2">
                        Scope <span className="text-rose-500">*</span>
                      </label>
                      <div>
                        <select
                          value={formData.postScope}
                          onChange={(e) => setFormData({ ...formData, postScope: e.target.value })}
                          className="w-full bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 rounded-[9px] px-3 py-2 text-[13px] text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#303AC9] focus:ring-2 focus:ring-[#303AC9]/15"
                        >
                          <option value="all_posts">All posts and reels</option>
                          <option value="specific_post">Specific post or reel</option>
                        </select>
                        {formData.postScope === "specific_post" && (
                          <input
                            type="text"
                            placeholder="https://instagram.com/reel/... or Post ID"
                            value={formData.targetPostId}
                            onChange={(e) => setFormData({ ...formData, targetPostId: e.target.value })}
                            className="w-full mt-2 bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 rounded-[9px] px-3 py-2 text-[13px] text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#303AC9] focus:ring-2 focus:ring-[#303AC9]/15"
                          />
                        )}
                        <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1">
                          Choose which content this rule applies to.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Public reply */}
                  {formData.triggerType === "comment_to_dm" && (
                    <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-1.5 sm:gap-4 items-start">
                      <label className="text-[12.5px] font-semibold text-[#0F172A] dark:text-slate-200 sm:pt-2">
                        Public reply <span className="text-rose-500">*</span>
                      </label>
                      <div>
                        <textarea
                          rows={2}
                          value={formData.publicRepliesInput}
                          onChange={(e) => setFormData({ ...formData, publicRepliesInput: e.target.value })}
                          placeholder="Thanks for your interest! We'll send you the details in a DM."
                          className="w-full bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 rounded-[9px] px-3 py-2 text-[13px] text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#303AC9] focus:ring-2 focus:ring-[#303AC9]/15 resize-y"
                        />
                        <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1">
                          This visible comment will be posted on the content. (1 per line to randomize)
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Direct message */}
                  <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-1.5 sm:gap-4 items-start">
                    <label className="text-[12.5px] font-semibold text-[#0F172A] dark:text-slate-200 sm:pt-2">
                      Direct message <span className="text-rose-500">*</span>
                    </label>
                    <div>
                      <textarea
                        rows={2}
                        value={formData.dmMessageTemplate}
                        onChange={(e) => setFormData({ ...formData, dmMessageTemplate: e.target.value })}
                        placeholder="Hi! Thanks for asking. Here are the pricing details..."
                        className="w-full bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 rounded-[9px] px-3 py-2 text-[13px] text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#303AC9] focus:ring-2 focus:ring-[#303AC9]/15 resize-y"
                      />
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1">
                        The DM your customer will receive on Instagram.
                      </p>
                    </div>
                  </div>

                  {/* CTA button */}
                  <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-1.5 sm:gap-4 items-start">
                    <label className="text-[12.5px] font-semibold text-[#0F172A] dark:text-slate-200 sm:pt-2">
                      CTA button <span className="text-[#64748B] font-normal">(optional)</span>
                    </label>
                    <div>
                      <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-2">
                        <input
                          type="text"
                          placeholder="View Pricing"
                          value={formData.buttonTitle}
                          onChange={(e) => setFormData({ ...formData, buttonTitle: e.target.value })}
                          className="w-full bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 rounded-[9px] px-3 py-2 text-[13px] text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#303AC9] focus:ring-2 focus:ring-[#303AC9]/15"
                        />
                        <input
                          type="url"
                          placeholder="https://yourwebsite.com/pricing"
                          value={formData.buttonUrl}
                          onChange={(e) => setFormData({ ...formData, buttonUrl: e.target.value })}
                          className="w-full bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 rounded-[9px] px-3 py-2 text-[13px] text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#303AC9] focus:ring-2 focus:ring-[#303AC9]/15"
                        />
                      </div>
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1">
                        Add a button in the DM to take your customer to a link (e.g., your pricing page).
                      </p>
                    </div>
                  </div>
                </div>
              </form>
            )}

            {/* TAB 2: PAGE CONTENT */}
            {activeTab === "page_content" && (
              <>
                <div>
                  <h4 className="text-[20px] font-bold text-[#0F172A] dark:text-white tracking-[-0.015em] leading-tight">
                    Page content &amp; engagement
                  </h4>
                  <p className="text-[12.5px] text-[#64748B] dark:text-slate-400 mt-1">
                    Review connected posts and reels before creating automation rules.
                  </p>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  <button
                    type="button"
                    onClick={fetchPagePosts}
                    disabled={loadingPageData}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[9px] border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-[#0F172A] dark:text-slate-100 text-[12.5px] font-semibold transition cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingPageData ? "animate-spin" : ""}`} />
                    <span>Refresh content</span>
                  </button>
                  <span className="text-[#CBD5E1] dark:text-slate-600">|</span>
                  <span className="text-[12px] text-[#64748B] dark:text-slate-400">
                    {lastContentUpdatedAt
                      ? `Last updated at ${formatSyncTime(lastContentUpdatedAt)}`
                      : "Last updated just now"}
                  </span>
                </div>

                {pageDataError && (
                  <div className="p-3 rounded-[10px] bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-[12px] text-amber-800 dark:text-amber-300 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{pageDataError}</span>
                  </div>
                )}

                {loadingPageData ? (
                  <div className="border border-[#E6EAF2] dark:border-slate-800 rounded-[12px] p-8 text-center text-[13px] text-[#64748B]">
                    Loading posts and reels...
                  </div>
                ) : contentItems.length === 0 ? (
                  <div className="border border-dashed border-[#CBD5E1] dark:border-slate-700 rounded-[12px] p-8 text-center bg-[#FAFBFE] dark:bg-slate-800/30">
                    <Layers className="w-7 h-7 text-[#64748B] mx-auto mb-2" />
                    <p className="text-[13.5px] font-semibold text-[#0F172A] dark:text-slate-100">
                      No posts or reels found
                    </p>
                    <p className="text-[12px] text-[#64748B] dark:text-slate-400 mt-1">
                      Click &ldquo;Refresh content&rdquo; to sync posts from your connected Page and Instagram account.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {contentItems.map((item) => {
                      const isFb = item.type === "facebook_post";
                      return (
                        <div
                          key={`${item.type}-${item.id}`}
                          className="border border-[#E6EAF2] dark:border-slate-700 rounded-[12px] p-3 bg-white dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                        >
                          <div className="flex items-center gap-3.5 min-w-0 flex-1">
                            <div className="relative w-[124px] h-[86px] rounded-[10px] overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 flex items-center justify-center">
                              {item.image ? (
                                <img
                                  src={item.image}
                                  alt={item.badge}
                                  className="w-full h-full object-cover"
                                />
                              ) : isFb ? (
                                <FacebookBadgeIcon className="w-9 h-9 opacity-80" />
                              ) : (
                                <InstagramBadgeIcon className="w-9 h-9 opacity-80" />
                              )}

                              <div className="absolute top-1.5 left-1.5 shadow-sm rounded-full">
                                {isFb ? (
                                  <FacebookBadgeIcon className="w-6 h-6" />
                                ) : (
                                  <InstagramBadgeIcon className="w-6 h-6 rounded-[6px]" />
                                )}
                              </div>

                              {item.isVideo && (
                                <div className="absolute inset-0 flex items-center justify-center bg-black/15">
                                  <div className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow-sm">
                                    <Play className="w-3.5 h-3.5 text-[#0F172A] fill-[#0F172A] ml-0.5" />
                                  </div>
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <span
                                className={`inline-block text-[10.5px] font-semibold px-2 py-0.5 rounded-full ${
                                  isFb
                                    ? "bg-[#EFF6FF] text-[#2563EB] dark:bg-blue-500/20 dark:text-blue-300"
                                    : "bg-[#FCE7F3] text-[#BE185D] dark:bg-pink-500/20 dark:text-pink-300"
                                }`}
                              >
                                {item.badge}
                              </span>
                              <p className="text-[13.5px] font-bold text-[#0F172A] dark:text-white mt-1 line-clamp-2 leading-snug">
                                {item.title}
                              </p>
                              <div className="flex items-center gap-3.5 mt-1.5 text-[11.5px] text-[#64748B] dark:text-slate-400">
                                <span className="inline-flex items-center gap-1">
                                  {isFb ? (
                                    <ThumbsUp className="w-3.5 h-3.5 text-[#475569]" />
                                  ) : (
                                    <Heart className="w-3.5 h-3.5 text-[#EC4899] fill-[#EC4899]" />
                                  )}
                                  {item.likes} likes
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <MessageSquare className="w-3.5 h-3.5 text-[#475569]" />
                                  {item.comments} comments
                                </span>
                                {item.shares != null && (
                                  <span className="inline-flex items-center gap-1">
                                    <Forward className="w-3.5 h-3.5 text-[#475569]" />
                                    {item.shares} shares
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              openCreateForm({
                                postScope: "specific_post",
                                targetPostId: item.id,
                              })
                            }
                            className="px-4 py-2 bg-[#303AC9] hover:bg-[#262FA8] text-white text-[12px] font-semibold rounded-[9px] shrink-0 transition cursor-pointer"
                          >
                            Use in rule
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="mt-auto">
                  <ConnectedAccountsBar pageName={pageName} igUsername={igUsername} />
                </div>
              </>
            )}

            {/* TAB 3: WEBHOOKS */}
            {activeTab === "webhooks" && (
              <>
                <div>
                  <h4 className="text-[20px] font-bold text-[#0F172A] dark:text-white tracking-[-0.015em] leading-tight">
                    Page &amp; webhook subscriptions
                  </h4>
                  <p className="text-[12.5px] text-[#64748B] dark:text-slate-400 mt-1 leading-snug">
                    Event subscriptions let SalesBuster receive new Page activity so you can automate replies, capture leads, and update your CRM.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {WEBHOOK_FIELD_CONFIG.map(({ key, label, description, icon: Icon }) => {
                    const enabled = selectedPageFields.includes(key);
                    return (
                      <div
                        key={key}
                        className="border border-[#E6EAF2] dark:border-slate-700 rounded-[12px] px-4 py-3 bg-white dark:bg-slate-800/40 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-[9px] bg-[#EEF2FF] dark:bg-indigo-500/20 text-[#313BC9] dark:text-indigo-300 flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[13px] font-bold text-[#0F172A] dark:text-white leading-tight">
                              {label}
                            </div>
                            <p className="text-[11.5px] text-[#64748B] dark:text-slate-400 mt-0.5 leading-snug">
                              {description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={enabled}
                            aria-label={`Toggle ${label}`}
                            onClick={() =>
                              setSelectedPageFields((prev) =>
                                prev.includes(key) ? prev.filter((f) => f !== key) : [...prev, key]
                              )
                            }
                            className={`relative w-10 h-[22px] rounded-full transition-colors cursor-pointer ${
                              enabled ? "bg-[#303AC9]" : "bg-[#CBD5E1] dark:bg-slate-600"
                            }`}
                          >
                            <span
                              className={`absolute top-[3px] left-[3px] w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                                enabled ? "translate-x-[18px]" : "translate-x-0"
                              }`}
                            />
                          </button>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full min-w-[58px] text-center ${
                              enabled
                                ? "bg-[#E7F8EE] text-[#15803D] dark:bg-emerald-500/15 dark:text-emerald-300"
                                : "bg-[#F1F5F9] text-[#64748B] dark:bg-slate-700 dark:text-slate-300"
                            }`}
                          >
                            {enabled ? "Enabled" : "Disabled"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Sync Banner */}
                <div
                  className={`rounded-[12px] px-4 py-3 border flex flex-wrap items-center justify-between gap-3 ${
                    webhookStatus?.ok === false
                      ? "bg-rose-50 border-rose-200 dark:bg-rose-500/10 dark:border-rose-500/30"
                      : "bg-[#E7F8EE] border-[#BBF7D0] dark:bg-emerald-500/10 dark:border-emerald-500/30"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {webhookStatus?.ok === false ? (
                      <AlertCircle className="w-4.5 h-4.5 text-rose-600 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-4.5 h-4.5 text-[#15803D] dark:text-emerald-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div
                        className={`text-[12.5px] font-bold leading-tight ${
                          webhookStatus?.ok === false
                            ? "text-rose-800 dark:text-rose-300"
                            : "text-[#14532D] dark:text-emerald-200"
                        }`}
                      >
                        {webhookStatus?.message || "Page and Instagram webhooks connected"}
                      </div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          webhookStatus?.ok === false
                            ? "text-rose-700/80 dark:text-rose-300/80"
                            : "text-[#166534]/80 dark:text-emerald-300/80"
                        }`}
                      >
                        {lastWebhookSyncAt
                          ? `Synced today at ${formatSyncTime(lastWebhookSyncAt)}`
                          : "Click update subscriptions to apply any changes."}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleResubscribeWebhooks}
                    disabled={isResubscribing}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#303AC9] hover:bg-[#262FA8] text-white text-[12px] font-semibold rounded-[9px] transition cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isResubscribing ? "animate-spin" : ""}`} />
                    <span>{isResubscribing ? "Updating..." : "Update subscriptions"}</span>
                  </button>
                </div>

                <div className="mt-auto">
                  <ConnectedAccountsBar pageName={pageName} igUsername={igUsername} />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#E6EAF2] dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3 shrink-0">
          {isRuleFormView ? (
            <>
              <div />
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreating(false);
                    setEditingRuleId(null);
                  }}
                  className="px-4 py-1.5 rounded-[10px] border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-[#0F172A] dark:text-slate-100 text-[13px] font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="ig-rule-form"
                  disabled={savingRule}
                  className="px-5 py-1.5 rounded-[10px] bg-[#303AC9] hover:bg-[#262FA8] text-white text-[13px] font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  {savingRule ? "Saving..." : "Save rule"}
                </button>
              </div>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#15803D] dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Lead capture is active when a customer shares a phone number in DM.</span>
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-1.5 rounded-[10px] border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-[#0F172A] dark:text-slate-100 text-[13px] font-semibold transition cursor-pointer shrink-0"
              >
                Close
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
