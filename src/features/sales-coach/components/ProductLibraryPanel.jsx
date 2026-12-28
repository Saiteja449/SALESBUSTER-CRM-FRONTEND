import { useState, useEffect, useCallback } from "react";
import {
  FileText,
  Image as ImageIcon,
  Video,
  Upload,
  Trash2,
  Eye,
  Download,
  ExternalLink,
  Search,
  Loader2,
  X,
  Plus,
  Sparkles,
  Link2,
} from "lucide-react";
import { salesCoachApi } from "../api/salesCoachApi.js";

const TYPE_META = {
  document: {
    label: "Document",
    icon: FileText,
    badge: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300",
  },
  image: {
    label: "Image",
    icon: ImageIcon,
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  video: {
    label: "Video",
    icon: Video,
    badge: "bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300",
  },
};

const formatFileSize = (bytes) => {
  const n = Number(bytes) || 0;
  if (n <= 0) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
};

const toEmbedVideoUrl = (url = "") => {
  const raw = String(url || "").trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = parsed.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (parsed.pathname.startsWith("/embed/")) return raw;
    }
    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1);
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    if (host.includes("loom.com") && parsed.pathname.includes("/share/")) {
      return raw.replace("/share/", "/embed/");
    }
    if (host.includes("vimeo.com")) {
      const id = parsed.pathname.split("/").filter(Boolean).pop();
      if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
    }
    return null;
  } catch {
    return null;
  }
};

export function MaterialPreviewModal({ material, onClose }) {
  const [blobUrl, setBlobUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!material) return;
    let active = true;
    let createdUrl = "";

    const loadFile = async () => {
      if (!material.hasFile) return;
      setLoading(true);
      setError("");
      try {
        const url = await salesCoachApi.fetchMaterialBlobUrl(material._id);
        createdUrl = url;
        if (active) setBlobUrl(url);
      } catch (err) {
        if (active) setError(err?.response?.data?.message || "Failed to load file preview.");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadFile();
    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [material]);

  if (!material) return null;

  const meta = TYPE_META[material.type] || TYPE_META.document;
  const embedUrl = material.videoUrl ? toEmbedVideoUrl(material.videoUrl) : null;
  const isPdf =
    material.mimeType === "application/pdf" ||
    String(material.originalName || "").toLowerCase().endsWith(".pdf");

  const handleDownload = async () => {
    if (!material.hasFile) return;
    try {
      const url = await salesCoachApi.fetchMaterialBlobUrl(material._id, { download: true });
      const a = document.createElement("a");
      a.href = url;
      a.download = material.originalName || material.title || "material";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (err) {
      setError("Failed to download file.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="min-w-0 pr-4">
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}>
                {meta.label}
              </span>
              {material.serviceName && (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {material.serviceName}
                </span>
              )}
            </div>
            <h3 className="mt-1 truncate text-base font-bold text-slate-900 dark:text-white">
              {material.title}
            </h3>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {material.hasFile && (
              <button
                type="button"
                onClick={handleDownload}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
            )}
            {material.videoUrl && (
              <a
                href={material.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Link
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
            </div>
          ) : material.type === "image" && blobUrl ? (
            <div className="flex justify-center rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
              <img
                src={blobUrl}
                alt={material.title}
                className="max-h-[60vh] w-auto rounded-lg object-contain"
              />
            </div>
          ) : material.type === "video" && blobUrl ? (
            <video
              controls
              src={blobUrl}
              className="max-h-[60vh] w-full rounded-xl border border-slate-200 bg-black dark:border-slate-800"
            />
          ) : material.type === "video" && embedUrl ? (
            <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
              <iframe
                src={embedUrl}
                title={material.title}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : material.type === "video" && material.videoUrl ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center dark:border-slate-800 dark:bg-slate-900">
              <Video className="mx-auto h-10 w-10 text-violet-500" />
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                This video is hosted externally. Click below to open and watch it.
              </p>
              <a
                href={material.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Watch Video
              </a>
            </div>
          ) : isPdf && blobUrl ? (
            <iframe
              src={blobUrl}
              title={material.title}
              className="h-[62vh] w-full rounded-xl border border-slate-200 dark:border-slate-800"
            />
          ) : material.hasFile ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center dark:border-slate-800 dark:bg-slate-900">
              <FileText className="mx-auto h-10 w-10 text-blue-500" />
              <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                {material.originalName || material.title}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Inline preview is not available for this file format. Download to read it.
              </p>
              <button
                type="button"
                onClick={handleDownload}
                className="mt-3 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Download File
              </button>
            </div>
          ) : null}

          {material.description && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Description
              </h4>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">
                {material.description}
              </p>
            </div>
          )}

          {material.aiNotes && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/50 dark:bg-blue-950/30">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300">
                <Sparkles className="h-3.5 w-3.5" />
                Key Product Notes (Shared with AI Coach)
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">
                {material.aiNotes}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProductLibraryPanel({ canManage = false, services = [], onPreview = null }) {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [search, setSearch] = useState("");
  const [localPreview, setLocalPreview] = useState(null);

  // Upload form state
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [mode, setMode] = useState("file"); // "file" | "url"
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [aiNotes, setAiNotes] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const loadMaterials = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = {};
      if (typeFilter) params.type = typeFilter;
      if (serviceFilter) params.serviceName = serviceFilter;
      if (search.trim()) params.search = search.trim();
      const data = await salesCoachApi.listMaterials(params);
      setMaterials(data);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load product library.");
    } finally {
      setLoading(false);
    }
  }, [typeFilter, serviceFilter, search]);

  useEffect(() => {
    loadMaterials();
  }, [loadMaterials]);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setServiceName("");
    setAiNotes("");
    setVideoUrl("");
    setFile(null);
    setMode("file");
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (mode === "file" && !file) {
      return setError("Please select a file to upload.");
    }
    if (mode === "url" && !videoUrl.trim()) {
      return setError("Please enter a valid video URL.");
    }

    setUploading(true);
    setError("");
    try {
      const formData = new FormData();
      if (title.trim()) formData.append("title", title.trim());
      if (description.trim()) formData.append("description", description.trim());
      if (serviceName) formData.append("serviceName", serviceName);
      if (aiNotes.trim()) formData.append("aiNotes", aiNotes.trim());
      if (mode === "url") {
        formData.append("type", "video");
        formData.append("videoUrl", videoUrl.trim());
      } else if (file) {
        formData.append("file", file);
      }

      await salesCoachApi.uploadMaterial(formData);
      resetForm();
      setShowUploadForm(false);
      await loadMaterials();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Failed to upload material.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this training material? This will also remove its AI context.")) {
      return;
    }
    setDeletingId(id);
    setError("");
    try {
      await salesCoachApi.deleteMaterial(id);
      setMaterials((prev) => prev.filter((m) => m._id !== id));
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to delete material.");
    } finally {
      setDeletingId("");
    }
  };

  const openPreview = (item) => {
    if (onPreview) {
      onPreview(item);
    } else {
      setLocalPreview(item);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Product Learning Library
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {canManage
              ? "Share product documents, images, videos, and links with your reps and ground the AI Sales Coach (kept separate from the main CRM Knowledge Base)."
              : "Review product brochures, images, and training videos shared by your manager before practicing calls."}
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setShowUploadForm((prev) => !prev)}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 cursor-pointer"
          >
            {showUploadForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showUploadForm ? "Close Form" : "Add Material"}
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Upload Form (Managers only) */}
      {canManage && showUploadForm && (
        <form
          onSubmit={handleUpload}
          className="rounded-2xl border border-blue-200 bg-white p-5 shadow-xs dark:border-blue-900/60 dark:bg-slate-900 space-y-4"
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMode("file")}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                mode === "file"
                  ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                  : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400"
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              Upload File (PDF / DOCX / TXT / Image / MP4)
            </button>
            <button
              type="button"
              onClick={() => setMode("url")}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                mode === "url"
                  ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                  : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400"
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              Add Video Link (YouTube / Loom / Vimeo / Drive)
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Enterprise Pricing Deck 2026"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Product / Service Tag
              </label>
              <select
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value="">All Services / General</option>
                {(services || []).map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {mode === "file" ? (
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Select File * (max 50 MB)
              </label>
              <input
                type="file"
                accept=".pdf,.docx,.txt,.md,.csv,.json,.png,.jpg,.jpeg,.webp,.gif,.mp4,.webm,.mov,.m4v"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-blue-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
              />
            </div>
          ) : (
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Video URL *
              </label>
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=... or https://www.loom.com/share/..."
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Description (Shown to reps)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary of what reps should learn from this material..."
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Key Takeaways / AI Notes (Optional — especially helpful for images & videos)
            </label>
            <textarea
              rows={2}
              value={aiNotes}
              onChange={(e) => setAiNotes(e.target.value)}
              placeholder="Important pricing points, features, or objections covered in this image/video..."
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowUploadForm(false);
              }}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              {uploading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save Material
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product materials..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
        >
          <option value="">All Types</option>
          <option value="document">Documents</option>
          <option value="image">Images</option>
          <option value="video">Videos</option>
        </select>
        <select
          value={serviceFilter}
          onChange={(e) => setServiceFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
        >
          <option value="">All Services</option>
          {(services || []).map((s) => (
            <option key={s.name} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex h-40 items-center justify-center rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
        </div>
      ) : materials.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <FileText className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
            No product learning materials yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {canManage
              ? "Click 'Add Material' to upload PDFs, DOCX files, images, MP4 videos, or video links."
              : "Your sales manager has not shared any product materials yet."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {materials.map((item) => {
            const meta = TYPE_META[item.type] || TYPE_META.document;
            const Icon = meta.icon;
            return (
              <div
                key={item._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-800"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}>
                        <Icon className="h-3 w-3" />
                        {meta.label}
                      </span>
                      {item.chunkCount > 0 && (
                        <span
                          title={`${item.chunkCount} text chunks available to AI Coach (MongoDB)`}
                          className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        >
                          <Sparkles className="h-2.5 w-2.5" />
                          AI Ready
                        </span>
                      )}
                    </div>
                    {canManage && (
                      <button
                        type="button"
                        disabled={deletingId === item._id}
                        onClick={() => handleDelete(item._id)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 cursor-pointer"
                        title="Delete material"
                      >
                        {deletingId === item._id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>

                  <h3 className="mt-3 line-clamp-1 text-sm font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  {item.serviceName && (
                    <p className="mt-0.5 text-[11px] font-medium text-blue-600 dark:text-blue-400">
                      {item.serviceName}
                    </p>
                  )}
                  {item.description && (
                    <p className="mt-1.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                      {item.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  <span className="truncate text-[11px] text-slate-400">
                    {item.hasFile
                      ? formatFileSize(item.fileSize) || item.originalName
                      : item.videoUrl
                        ? "External Video"
                        : "Notes"}
                  </span>
                  <button
                    type="button"
                    onClick={() => openPreview(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-700 dark:bg-blue-600 dark:hover:bg-blue-700 cursor-pointer"
                  >
                    <Eye className="h-3 w-3" />
                    View
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!onPreview && localPreview && (
        <MaterialPreviewModal material={localPreview} onClose={() => setLocalPreview(null)} />
      )}
    </div>
  );
}
