import React, { useState } from "react";
import axios from "axios";
import {
  Globe,
  Key,
  Copy,
  Check,
  ShieldCheck,
  Eye,
  EyeOff,
  RefreshCw,
  Send,
  CheckCircle2,
  AlertCircle,
  Info,
} from "lucide-react";
import { BACKEND_URL } from "../../../shared/lib/constants.js";

const VALID_STATUSES = [
  "New",
  "Follow Up",
  "Converted",
  "Not Interested",
  "Not Attended",
  "Not Responding",
  "Price Issue",
  "Future Leads",
  "DND",
  "Missed Call",
];

function CopyButton({ text, label = "Copy", copiedLabel = "Copied", className = "", dark = false }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const base = dark
    ? "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
    : "bg-bg-card hover:bg-border-main/40 text-text-secondary hover:text-text-primary border-border-main";

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? copiedLabel : label}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer shrink-0 ${base} ${className}`}
    >
      {copied ? (
        <>
          <Check size={12} className="text-emerald-500" />
          <span className={dark ? "text-emerald-400" : "text-emerald-600"}>{copiedLabel}</span>
        </>
      ) : (
        <>
          <Copy size={12} />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}

function EndpointBar({ method, url, accent = "emerald" }) {
  const methodClass = {
    GET: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
    POST: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  }[method] ||
    (accent === "blue"
      ? "bg-blue-500/15 text-blue-600 dark:text-blue-400"
      : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400");

  return (
    <div className="flex items-center gap-2 p-2 rounded-xl bg-bg-secondary border border-border-main">
      <span className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-black uppercase shrink-0 ${methodClass}`}>
        {method}
      </span>
      <input
        type="text"
        readOnly
        aria-label={`${method} endpoint URL`}
        value={url}
        className="bg-transparent border-none text-text-primary text-xs font-mono flex-1 outline-none min-w-0 select-all"
      />
      <CopyButton text={url} label="Copy URL" copiedLabel="Copied" />
    </div>
  );
}

function ResultBanner({ result, successTitle, errorTitle, successText }) {
  if (!result) return null;
  return (
    <div
      role="status"
      className={`p-3 rounded-xl text-xs font-medium flex items-start gap-2 animate-fadeIn border ${
        result.success
          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
          : "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20"
      }`}
    >
      {result.success ? (
        <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-emerald-500" />
      ) : (
        <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-500" />
      )}
      <div className="min-w-0 break-words">
        <strong>{result.success ? successTitle : errorTitle}</strong>{" "}
        {result.success ? successText : result.error}
      </div>
    </div>
  );
}

function SectionCard({ icon: Icon, iconClass, badge, title, subtitle, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${iconClass}`}>
            <Icon size={18} />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-text-primary tracking-tight">{title}</h3>
            <p className="text-xs text-text-secondary">{subtitle}</p>
          </div>
        </div>
        {badge && (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
            {badge}
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

function ApiDetails({
  id,
  requestSnippets = [],
  params = [],
  note = null,
  successResponse,
  errorResponse,
  showSecretToggle = false,
  showSecret = false,
  onToggleSecret,
}) {
  const [tab, setTab] = useState("request"); // "request" | "responses"
  const [snippetIdx, setSnippetIdx] = useState(0);

  const safeIdx = snippetIdx < requestSnippets.length ? snippetIdx : 0;
  const activeSnippet = requestSnippets[safeIdx] || { label: "Code", code: "" };
  const combinedResponses = `// Success Response\n${successResponse}\n\n// Error Responses\n${errorResponse}`;

  return (
    <div id={`${id}-api-details`} className="space-y-3">
      {/* Request / Responses Tabs */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div
          role="tablist"
          aria-label="API details tabs"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-bg-secondary border border-border-main"
        >
          {[
            { key: "request", label: "Request" },
            { key: "responses", label: "Responses" },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              onClick={() => setTab(item.key)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                tab === item.key
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {showSecretToggle && tab === "request" && (
          <button
            type="button"
            onClick={onToggleSecret}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border-main bg-bg-secondary text-[11px] font-bold text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
          >
            {showSecret ? <EyeOff size={12} /> : <Eye size={12} />}
            <span>{showSecret ? "Hide secret" : "Show secret"}</span>
          </button>
        )}
      </div>

      {tab === "request" ? (
        <div className="space-y-3">
          {note && (
            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-start gap-2 text-xs text-blue-800 dark:text-blue-200 leading-relaxed">
              <Info size={14} className="shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
              <div>{note}</div>
            </div>
          )}

          {params.length > 0 && (
            <div className="rounded-xl border border-border-main bg-bg-secondary/40 divide-y divide-border-main/60 text-xs">
              {params.map((p) => (
                <div key={p.name} className="flex items-start justify-between gap-3 px-3 py-2">
                  <code className="font-mono font-bold text-slate-800 shrink-0">{p.name}</code>
                  <span className="text-[11px] text-text-secondary text-right">{p.desc}</span>
                </div>
              ))}
            </div>
          )}

          {requestSnippets.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
              <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-800 bg-slate-900/70 flex-wrap">
                <div className="flex items-center gap-1">
                  {requestSnippets.map((s, idx) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => setSnippetIdx(idx)}
                      className={`px-2 py-1 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                        safeIdx === idx
                          ? "bg-slate-700 text-white"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <CopyButton text={activeSnippet.code} label="Copy" copiedLabel="Copied" dark />
              </div>
              <pre className="p-3.5 font-mono text-[11px] leading-relaxed text-slate-200 overflow-x-auto max-h-[300px]">
                {activeSnippet.code}
              </pre>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800 bg-slate-900/70">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Success &amp; Error Responses
            </span>
            <CopyButton text={combinedResponses} label="Copy" copiedLabel="Copied" dark />
          </div>
          <pre className="p-3.5 font-mono text-[11px] leading-relaxed text-slate-200 overflow-x-auto max-h-[360px]">
            {combinedResponses}
          </pre>
        </div>
      )}
    </div>
  );
}

export default function IntegrationsTab({ orgData, onRefreshOrg }) {
  const orgId = orgData?._id || "";
  const webhookKey = orgData?.webhookKey || "";

  // Top-level active integration tab: "website" | "status" | "whatsapp"
  const [activeSection, setActiveSection] = useState("website");

  // Shared secret visibility
  const [showSecret, setShowSecret] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  // WhatsApp Templates section mode: "list" | "send"
  const [waMode, setWaMode] = useState("send");

  // Live Tester: Website Lead Form
  const [websiteTest, setWebsiteTest] = useState({
    name: "",
    mobile: "",
    service: "General Enquiry",
    message: "",
  });
  const [websiteTesting, setWebsiteTesting] = useState(false);
  const [websiteResult, setWebsiteResult] = useState(null);

  // Live Tester: Lead Status Webhook
  const [webhookTest, setWebhookTest] = useState({
    phone: "",
    status: "Converted",
  });
  const [webhookTesting, setWebhookTesting] = useState(false);
  const [webhookResult, setWebhookResult] = useState(null);

  // Live Tester: WhatsApp Templates Webhook
  const [tplList, setTplList] = useState([]);
  const [tplLoading, setTplLoading] = useState(false);
  const [tplLoadError, setTplLoadError] = useState("");
  const [tplLoadedOnce, setTplLoadedOnce] = useState(false);
  const [tplTest, setTplTest] = useState({
    phone: "",
    recipientName: "",
    templateName: "",
    languageCode: "en_US",
    variables: [],
    headerMediaUrl: "",
    headerFileName: "",
  });
  const [tplTesting, setTplTesting] = useState(false);
  const [tplResult, setTplResult] = useState(null);

  const websiteEndpointUrl = `${BACKEND_URL}/api/website/lead?orgId=${orgId}`;
  const webhookEndpointUrl = `${BACKEND_URL}/api/leads/webhook/status`;
  const tplListEndpointUrl = `${BACKEND_URL}/api/whatsapp/webhook/templates`;
  const tplSendEndpointUrl = `${BACKEND_URL}/api/whatsapp/webhook/send-template`;

  const maskedSecret = webhookKey ? "sb_whk_••••••••••••" : "<YOUR_WEBHOOK_SECRET>";
  const displaySecret = showSecret ? webhookKey || "<YOUR_WEBHOOK_SECRET>" : maskedSecret;

  const selectedTemplate =
    tplList.find(
      (t) =>
        t.name === tplTest.templateName &&
        (t.language || "en_US") === (tplTest.languageCode || "en_US")
    ) || null;

  const handleRegenerateKey = async () => {
    if (
      !window.confirm(
        "Are you sure you want to regenerate your Organization Webhook Secret? Any existing external webhooks using the current key will stop working until updated."
      )
    ) {
      return;
    }

    setRegenerating(true);
    try {
      const token =
        localStorage.getItem("salesbuster_token") ||
        localStorage.getItem("kranthi_token");
      const res = await axios.post(
        `${BACKEND_URL}/api/organizations/my-org/regenerate-webhook-key`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.success && onRefreshOrg) {
        await onRefreshOrg();
      }
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Failed to regenerate webhook key. Please try again."
      );
    } finally {
      setRegenerating(false);
    }
  };

  const handleTestWebsiteLead = async (e) => {
    e.preventDefault();
    if (!websiteTest.name || !websiteTest.mobile) {
      alert("Please provide both Full Name and Mobile Number for testing.");
      return;
    }

    setWebsiteTesting(true);
    setWebsiteResult(null);
    try {
      const res = await axios.post(websiteEndpointUrl, {
        name: websiteTest.name,
        mobile: websiteTest.mobile,
        service: websiteTest.service || "General Enquiry",
        message: websiteTest.message,
        organizationId: orgId,
      });
      setWebsiteResult({ success: true, data: res.data });
    } catch (err) {
      setWebsiteResult({
        success: false,
        error:
          err.response?.data?.message ||
          err.response?.data?.errors?.join(", ") ||
          err.message,
      });
    } finally {
      setWebsiteTesting(false);
    }
  };

  const handleTestWebhookStatus = async (e) => {
    e.preventDefault();
    if (!webhookTest.phone) {
      alert("Please enter a customer phone number to test status update.");
      return;
    }

    setWebhookTesting(true);
    setWebhookResult(null);
    try {
      const res = await axios.post(
        webhookEndpointUrl,
        {
          phone: webhookTest.phone,
          status: webhookTest.status,
        },
        {
          headers: {
            "Content-Type": "application/json",
            "x-webhook-secret": webhookKey,
          },
        }
      );
      setWebhookResult({ success: true, data: res.data });
    } catch (err) {
      setWebhookResult({
        success: false,
        error: err.response?.data?.message || err.message,
      });
    } finally {
      setWebhookTesting(false);
    }
  };

  const handleLoadTemplates = async () => {
    if (!webhookKey) {
      setTplLoadError("Organization Webhook Secret is missing. Please refresh the page.");
      return;
    }
    setTplLoading(true);
    setTplLoadError("");
    try {
      const res = await axios.get(tplListEndpointUrl, {
        headers: { "x-webhook-secret": webhookKey },
      });
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setTplList(list);
      setTplLoadedOnce(true);
      if (list.length > 0) {
        const first = list[0];
        setTplTest((prev) => ({
          ...prev,
          templateName: first.name,
          languageCode: first.language || "en_US",
          variables: Array(first.variableCount || 0).fill(""),
          headerMediaUrl: "",
          headerFileName: "",
        }));
      }
    } catch (err) {
      setTplLoadError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load approved templates. Check your WhatsApp connection."
      );
    } finally {
      setTplLoading(false);
    }
  };

  const handleSelectTemplate = (value) => {
    const [name, lang] = String(value || "").split("::");
    const match = tplList.find(
      (t) => t.name === name && (t.language || "en_US") === (lang || "en_US")
    );
    setTplTest((prev) => ({
      ...prev,
      templateName: match?.name || "",
      languageCode: match?.language || "en_US",
      variables: Array(match?.variableCount || 0).fill(""),
      headerMediaUrl: "",
      headerFileName: "",
    }));
  };

  const handleTestSendTemplate = async (e) => {
    e.preventDefault();
    if (!tplTest.phone) {
      alert("Please enter the recipient phone number.");
      return;
    }
    if (!tplTest.templateName) {
      alert("Please select an approved template name.");
      return;
    }

    setTplTesting(true);
    setTplResult(null);
    try {
      const payload = {
        phone: tplTest.phone,
        templateName: tplTest.templateName,
        languageCode: tplTest.languageCode || "en_US",
        variables: tplTest.variables,
        createLeadIfMissing: true,
      };
      if (tplTest.recipientName) payload.recipientName = tplTest.recipientName;
      if (tplTest.headerMediaUrl) payload.headerMediaUrl = tplTest.headerMediaUrl;
      if (tplTest.headerFileName) payload.headerFileName = tplTest.headerFileName;

      const res = await axios.post(tplSendEndpointUrl, payload, {
        headers: {
          "Content-Type": "application/json",
          "x-webhook-secret": webhookKey,
        },
      });
      setTplResult({ success: true, data: res.data });
    } catch (err) {
      setTplResult({
        success: false,
        error:
          err.response?.data?.message ||
          err.message ||
          "Failed to send template message.",
      });
    } finally {
      setTplTesting(false);
    }
  };

  // Snippets for Website Leads
  const websiteHtmlSnippet = `<form action="${websiteEndpointUrl}" method="POST">
  <input type="text" name="name" required placeholder="Full Name" />
  <input type="tel" name="mobile" required placeholder="Mobile Number" />
  <input type="email" name="email" placeholder="Email Address" />
  <input type="text" name="service" value="General Enquiry" />
  <textarea name="message" rows="3" placeholder="Message"></textarea>
  <button type="submit">Submit Enquiry</button>
</form>`;

  const websiteJsSnippet = `const response = await fetch("${websiteEndpointUrl}", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    name: formData.name,
    mobile: formData.mobile,
    email: formData.email,
    service: formData.service || "General Enquiry",
    city: formData.city || "",
    message: formData.message || "",
  }),
});
const result = await response.json();`;

  // Snippets for Lead Status
  const statusCurlSnippet = `curl -X POST "${webhookEndpointUrl}" \\
  -H "Content-Type: application/json" \\
  -H "x-webhook-secret: ${displaySecret}" \\
  -d '{
    "phone": "9876543210",
    "status": "Converted"
  }'`;

  const statusJsSnippet = `const res = await fetch("${webhookEndpointUrl}", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-webhook-secret": "${displaySecret}",
  },
  body: JSON.stringify({
    phone: "9876543210",
    status: "Converted",
  }),
});
const data = await res.json();`;

  // Dynamic WhatsApp Templates config based on selected mode ("list" | "send")
  const waApiConfig =
    waMode === "list"
      ? {
          method: "GET",
          url: tplListEndpointUrl,
          note: "Returns all active APPROVED templates with their required body variable counts and header media types.",
          params: [
            { name: "x-webhook-secret", desc: "Required header • Organization webhook secret" },
          ],
          requestSnippets: [
            {
              label: "cURL",
              code: `curl -X GET "${tplListEndpointUrl}" \\\n  -H "x-webhook-secret: ${displaySecret}"`,
            },
            {
              label: "JavaScript",
              code: `const res = await fetch("${tplListEndpointUrl}", {\n  method: "GET",\n  headers: {\n    "x-webhook-secret": "${displaySecret}",\n  },\n});\nconst data = await res.json();`,
            },
          ],
          successResponse: `// 200 OK\n{\n  "success": true,\n  "message": "Found 1 approved WhatsApp template(s) ready to send.",\n  "count": 1,\n  "data": [\n    {\n      "name": "proposal_pdf",\n      "language": "en_US",\n      "category": "MARKETING",\n      "headerFormat": "DOCUMENT",\n      "requiresHeaderMedia": true,\n      "bodyText": "Hi {{1}}, your proposal for {{2}} is attached.",\n      "footerText": "Reply STOP to opt out.",\n      "variableCount": 2,\n      "variableNames": ["Customer Name", "Plan"],\n      "buttons": []\n    }\n  ]\n}`,
          errorResponse: `// 401 Unauthorized\n{\n  "success": false,\n  "code": "INVALID_WEBHOOK_SECRET",\n  "message": "Invalid webhook secret. Please copy the latest Organization Webhook Secret from CRM Settings → Integrations."\n}\n\n// 500 Internal Server Error\n{\n  "success": false,\n  "code": "TEMPLATES_FETCH_FAILED",\n  "message": "Unable to load approved WhatsApp templates right now. Please try again."\n}`,
        }
      : {
          method: "POST",
          url: tplSendEndpointUrl,
          note: (
            <>
              Works anytime, including outside Meta&apos;s 24-hour customer service window. For PDFs or media, use an approved <strong>DOCUMENT / IMAGE / VIDEO</strong> header template and pass <code className="px-1 py-0.5 rounded bg-blue-500/10 font-mono text-[10px]">headerMediaUrl</code>. Missing phone numbers auto-create a lead with status <strong>Converted</strong>.
            </>
          ),
          params: [
            { name: "phone", desc: "Required • Recipient phone number (or leadId)" },
            { name: "templateName", desc: "Required • Exact name of an APPROVED template" },
            { name: "variables", desc: "Array of body variable values matching {{1}}, {{2}}…" },
            { name: "headerMediaUrl", desc: "Required for DOCUMENT / IMAGE / VIDEO headers (http/https)" },
            { name: "headerFileName", desc: "Optional • Document filename shown in WhatsApp" },
            { name: "createLeadIfMissing", desc: "Optional • Default true (status set to Converted)" },
          ],
          requestSnippets: [
            {
              label: "cURL (Text)",
              code: `curl -X POST "${tplSendEndpointUrl}" \\\n  -H "Content-Type: application/json" \\\n  -H "x-webhook-secret: ${displaySecret}" \\\n  -d '{\n    "phone": "9876543210",\n    "recipientName": "Priya",\n    "templateName": "your_approved_template",\n    "languageCode": "en_US",\n    "variables": ["Priya"]\n  }'`,
            },
            {
              label: "cURL (Document)",
              code: `curl -X POST "${tplSendEndpointUrl}" \\\n  -H "Content-Type: application/json" \\\n  -H "x-webhook-secret: ${displaySecret}" \\\n  -d '{\n    "phone": "9876543210",\n    "recipientName": "Priya",\n    "templateName": "proposal_pdf",\n    "languageCode": "en_US",\n    "headerMediaUrl": "https://example.com/proposal.pdf",\n    "headerFileName": "Proposal.pdf",\n    "variables": ["Priya", "Solar Plan"]\n  }'`,
            },
            {
              label: "JavaScript",
              code: `const res = await fetch("${tplSendEndpointUrl}", {\n  method: "POST",\n  headers: {\n    "Content-Type": "application/json",\n    "x-webhook-secret": "${displaySecret}",\n  },\n  body: JSON.stringify({\n    phone: "9876543210",\n    recipientName: "Priya",\n    templateName: "proposal_pdf",\n    languageCode: "en_US",\n    headerMediaUrl: "https://example.com/proposal.pdf",\n    headerFileName: "Proposal.pdf",\n    variables: ["Priya", "Solar Plan"],\n    createLeadIfMissing: true,\n  }),\n});\nconst data = await res.json();`,
            },
          ],
          successResponse: `// 200 OK\n{\n  "success": true,\n  "message": "WhatsApp template \\"proposal_pdf\\" sent successfully and a new lead was created with status \\"Converted\\".",\n  "data": {\n    "messageId": "wamid.HBgM...",\n    "wamid": "wamid.HBgM...",\n    "leadId": "676f1234abcd5678ef901234",\n    "leadCreated": true,\n    "leadStatus": "Converted",\n    "phone": "919876543210",\n    "templateName": "proposal_pdf",\n    "language": "en_US",\n    "status": "sent"\n  }\n}`,
          errorResponse: `// 400 Bad Request\n{ "success": false, "code": "RECIPIENT_REQUIRED", "message": "Please provide the recipient's 'phone' number..." }\n{ "success": false, "code": "INVALID_PHONE", "message": "Please provide a valid phone number with at least 7 digits..." }\n{ "success": false, "code": "TEMPLATE_NOT_FOUND", "message": "Template was not found..." }\n{ "success": false, "code": "TEMPLATE_NOT_APPROVED", "message": "Only APPROVED templates can be sent." }\n{ "success": false, "code": "HEADER_MEDIA_REQUIRED", "message": "Template has a DOCUMENT header and requires 'headerMediaUrl'..." }\n{ "success": false, "code": "INVALID_HEADER_MEDIA_URL", "message": "Must start with http:// or https://..." }\n{ "success": false, "code": "MISSING_TEMPLATE_VARIABLES", "message": "Requires N body variable(s)..." }\n{ "success": false, "code": "META_SEND_FAILED", "message": "WhatsApp could not deliver...", "metaError": { ... } }\n\n// 401 Unauthorized\n{ "success": false, "code": "WEBHOOK_AUTH_REQUIRED" | "INVALID_WEBHOOK_SECRET", "message": "..." }\n\n// 402 Payment Required\n{ "success": false, "code": "META_PAYMENT_REQUIRED", "message": "Billing or payment method issue...", "metaError": { ... } }\n\n// 404 Not Found (when createLeadIfMissing: false)\n{ "success": false, "code": "LEAD_NOT_FOUND", "message": "No lead found with this phone number..." }\n\n// 500 Internal Server Error\n{ "success": false, "code": "TENANT_DB_UNAVAILABLE" | "TEMPLATE_SEND_ERROR", "message": "..." }`,
        };

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Header & Shared Webhook Secret */}
      <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-white via-white to-blue-50/80 p-5 shadow-sm sm:p-6 space-y-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-pilot-blue text-white">
            <Globe size={11} />
            REST APIs &amp; Webhooks
          </span>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Website &amp; Webhook Integrations
          </h2>
          <p className="max-w-2xl text-sm text-slate-600">
            Capture website leads, update lead status, and send approved WhatsApp templates from external systems.
          </p>
        </div>

        {/* Single shared Webhook Secret control */}
        <div className="max-w-2xl space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="org-webhook-secret" className="text-[11px] font-bold text-text-secondary uppercase tracking-wider">
              Organization Webhook Secret (header: <code className="normal-case font-mono">x-webhook-secret</code>)
            </label>
            <button
              type="button"
              onClick={handleRegenerateKey}
              disabled={regenerating}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-pilot-blue hover:underline cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={11} className={regenerating ? "animate-spin" : ""} />
              <span>Regenerate</span>
            </button>
          </div>
          <div className="flex items-center gap-2 p-2 rounded-xl bg-white border border-border-main hover:border-blue-500/40 transition-colors">
            <Key size={14} className="text-blue-500 shrink-0 ml-1" />
            <input
              id="org-webhook-secret"
              type={showSecret ? "text" : "password"}
              readOnly
              onClick={() => setShowSecret((prev) => !prev)}
              title={showSecret ? "Click to hide secret" : "Click to reveal secret"}
              value={webhookKey || "sb_whk_not_configured"}
              className="bg-transparent border-none text-text-primary text-xs font-mono flex-1 outline-none min-w-0 cursor-pointer select-all"
            />
            <button
              type="button"
              onClick={() => setShowSecret((prev) => !prev)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-bg-secondary border border-border-main text-[11px] font-bold text-text-secondary hover:text-text-primary transition-colors cursor-pointer shrink-0"
              aria-label={showSecret ? "Hide webhook secret" : "Show webhook secret"}
            >
              {showSecret ? <EyeOff size={12} /> : <Eye size={12} />}
              <span>{showSecret ? "Hide" : "Show"}</span>
            </button>
            <CopyButton text={webhookKey} label="Copy key" copiedLabel="Copied" />
          </div>
        </div>
      </div>

      {/* Top-Level Interactive Integration Tabs */}
      <div
        role="tablist"
        aria-label="Integrations"
        className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 rounded-2xl bg-slate-100 border border-slate-200"
      >
        {[
          { key: "website", label: "1. Website Leads", icon: Globe, desc: "Inbound lead form" },
          { key: "status", label: "2. Lead Status", icon: ShieldCheck, desc: "Update stage by phone" },
          { key: "whatsapp", label: "3. WhatsApp Templates", icon: Send, desc: "List & send templates" },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveSection(item.key)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all cursor-pointer border ${
                isActive
                  ? "bg-white border-slate-200 shadow-sm text-slate-900"
                  : "bg-transparent border-transparent text-slate-600 hover:bg-white/60 hover:text-slate-900"
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  isActive ? "bg-pilot-blue text-white" : "bg-white/80 text-slate-500 border border-slate-200"
                }`}
              >
                <Icon size={16} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">{item.label}</div>
                <div className="text-[10px] text-slate-500 truncate">{item.desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 1. Website Leads (Full View) */}
      {activeSection === "website" && (
        <SectionCard
          icon={Globe}
          iconClass="bg-pilot-blue/10 text-pilot-blue border-pilot-blue/20"
          badge="Public Form"
          title="1. Website Leads"
          subtitle="Capture inbound enquiries from landing pages and forms."
        >
          <EndpointBar method="POST" url={websiteEndpointUrl} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-1 items-start">
            <form onSubmit={handleTestWebsiteLead} className="space-y-3">
              <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider">
                Test Endpoint
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="Visitor Name *"
                  value={websiteTest.name}
                  onChange={(e) => setWebsiteTest({ ...websiteTest, name: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-bg-secondary border border-border-main text-text-primary text-xs outline-none focus:border-pilot-blue"
                />
                <input
                  type="tel"
                  required
                  placeholder="Mobile Number *"
                  value={websiteTest.mobile}
                  onChange={(e) => setWebsiteTest({ ...websiteTest, mobile: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-bg-secondary border border-border-main text-text-primary text-xs outline-none focus:border-pilot-blue"
                />
                <input
                  type="text"
                  placeholder="Service (optional)"
                  value={websiteTest.service}
                  onChange={(e) => setWebsiteTest({ ...websiteTest, service: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-bg-secondary border border-border-main text-text-primary text-xs outline-none focus:border-pilot-blue"
                />
                <input
                  type="text"
                  placeholder="Message (optional)"
                  value={websiteTest.message}
                  onChange={(e) => setWebsiteTest({ ...websiteTest, message: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-bg-secondary border border-border-main text-text-primary text-xs outline-none focus:border-pilot-blue"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={websiteTesting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-pilot-blue hover:bg-pilot-blue-hover text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {websiteTesting ? <RefreshCw size={13} className="animate-spin" /> : <Send size={13} />}
                  <span>{websiteTesting ? "Submitting..." : "Test website lead"}</span>
                </button>
              </div>

              <ResultBanner
                result={websiteResult}
                successTitle="Success!"
                errorTitle="Submission error:"
                successText={`Lead created with ID: ${websiteResult?.data?.leadId}.`}
              />
            </form>

            <ApiDetails
              id="website"
              params={[
                { name: "name", desc: "Required • Visitor full name" },
                { name: "mobile", desc: "Required • 10-digit mobile number" },
                { name: "email / city / service / message", desc: "Optional enquiry fields" },
              ]}
              requestSnippets={[
                { label: "HTML", code: websiteHtmlSnippet },
                { label: "JavaScript", code: websiteJsSnippet },
              ]}
              successResponse={`// 201 Created (New Lead)\n{\n  "success": true,\n  "message": "Form submitted successfully. We will contact you soon!",\n  "leadId": "676f1234abcd5678ef901234"\n}\n\n// 200 OK (Existing Lead)\n{\n  "success": true,\n  "message": "Form submitted successfully. We will contact you soon!",\n  "leadId": "676f1234abcd5678ef901234",\n  "isExisting": true\n}`}
              errorResponse={`// 400 Bad Request\n{\n  "success": false,\n  "errors": ["Name is required", "Mobile number is required"]\n}\n\n// 403 Forbidden\n{\n  "success": false,\n  "message": "Organization subscription has expired."\n}`}
            />
          </div>
        </SectionCard>
      )}

      {/* 2. Lead Status (Full View) */}
      {activeSection === "status" && (
        <SectionCard
          icon={ShieldCheck}
          iconClass="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
          badge="Secret Required"
          title="2. Lead Status"
          subtitle="Update a lead's status strictly by customer phone number."
        >
          <EndpointBar method="POST" url={webhookEndpointUrl} accent="blue" />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-1 items-start">
            <form onSubmit={handleTestWebhookStatus} className="space-y-3">
              <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider">
                Test Endpoint
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="tel"
                  required
                  placeholder="Customer Phone (e.g. 9876543210) *"
                  value={webhookTest.phone}
                  onChange={(e) => setWebhookTest({ ...webhookTest, phone: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-bg-secondary border border-border-main text-text-primary text-xs outline-none focus:border-blue-500"
                />
                <select
                  value={webhookTest.status}
                  onChange={(e) => setWebhookTest({ ...webhookTest, status: e.target.value })}
                  aria-label="Target lead status"
                  className="w-full px-3 py-2.5 rounded-xl bg-bg-secondary border border-border-main text-text-primary text-xs outline-none focus:border-blue-500 cursor-pointer"
                >
                  {VALID_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={webhookTesting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {webhookTesting ? <RefreshCw size={13} className="animate-spin" /> : <Check size={13} />}
                  <span>{webhookTesting ? "Updating..." : "Test status update"}</span>
                </button>
              </div>

              <ResultBanner
                result={webhookResult}
                successTitle="Status updated!"
                errorTitle="Webhook error:"
                successText={webhookResult?.data?.message || "Lead status updated successfully."}
              />
            </form>

            <ApiDetails
              id="status"
              showSecretToggle
              showSecret={showSecret}
              onToggleSecret={() => setShowSecret((prev) => !prev)}
              note="Strict guard: only the status field is modified. Other lead fields (name, email, notes, assignee, deal value) cannot be changed by this webhook."
              params={[
                { name: "phone", desc: "Required • Customer phone number" },
                { name: "status", desc: `Allowed: ${VALID_STATUSES.join(", ")}` },
              ]}
              requestSnippets={[
                { label: "cURL", code: statusCurlSnippet },
                { label: "JavaScript", code: statusJsSnippet },
              ]}
              successResponse={`// 200 OK\n{\n  "success": true,\n  "message": "Status successfully updated to \\"Converted\\" for lead Priya.",\n  "data": {\n    "id": "676f1234abcd5678ef901234",\n    "name": "Priya",\n    "phone": "9876543210",\n    "status": "Converted",\n    "previousStatus": "Follow Up",\n    "updatedAt": "2026-12-28T11:30:00.000Z"\n  }\n}`}
              errorResponse={`// 401 Unauthorized\n{\n  "success": false,\n  "message": "Unauthorized: Invalid or missing webhook secret."\n}\n\n// 400 Bad Request\n{\n  "success": false,\n  "message": "Invalid status. Allowed statuses are: ..."\n}\n\n// 404 Not Found\n{\n  "success": false,\n  "message": "Lead not found matching the criteria."\n}`}
            />
          </div>
        </SectionCard>
      )}

      {/* 3. WhatsApp Templates (Full View) */}
      {activeSection === "whatsapp" && (
        <SectionCard
          icon={Send}
          iconClass="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
          badge="24h Window Safe"
          title="3. WhatsApp Templates"
          subtitle="List approved templates or send text, image, video, and document templates."
        >
          {/* Simple action selector */}
          <div
            role="tablist"
            aria-label="WhatsApp template webhook actions"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-bg-secondary border border-border-main"
          >
            {[
              { key: "list", label: "List templates" },
              { key: "send", label: "Send template" },
            ].map((mode) => (
              <button
                key={mode.key}
                type="button"
                role="tab"
                aria-selected={waMode === mode.key}
                onClick={() => setWaMode(mode.key)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  waMode === mode.key
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <EndpointBar method={waApiConfig.method} url={waApiConfig.url} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-1 items-start">
            <div>
              {waMode === "list" ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider">
                      Test Endpoint
                    </h4>
                    <button
                      type="button"
                      onClick={handleLoadTemplates}
                      disabled={tplLoading}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw size={13} className={tplLoading ? "animate-spin" : ""} />
                      <span>{tplLoading ? "Loading..." : tplLoadedOnce ? "Refresh templates" : "List templates"}</span>
                    </button>
                  </div>

                  <p className="text-xs text-text-secondary">
                    {tplLoadedOnce
                      ? `${tplList.length} approved template(s) loaded.`
                      : "Fetch active APPROVED templates for your connected WhatsApp Business Account."}
                  </p>

                  {tplLoadError && (
                    <ResultBanner
                      result={{ success: false, error: tplLoadError }}
                      errorTitle="Load error:"
                    />
                  )}

                  {tplList.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {tplList.map((tpl) => (
                        <div
                          key={`${tpl.name}::${tpl.language}`}
                          className="p-3 rounded-xl border border-border-main bg-bg-secondary/40 text-xs space-y-1"
                        >
                          <div className="font-bold text-text-primary truncate">{tpl.name}</div>
                          <div className="flex items-center gap-1.5 flex-wrap text-[10px] text-text-secondary">
                            <span>{tpl.language}</span>
                            <span>•</span>
                            <span>{tpl.category}</span>
                            {tpl.headerFormat && tpl.headerFormat !== "NONE" && (
                              <>
                                <span>•</span>
                                <span className="font-bold text-blue-600">{tpl.headerFormat}</span>
                              </>
                            )}
                            {tpl.variableCount > 0 && (
                              <>
                                <span>•</span>
                                <span>{tpl.variableCount} var(s)</span>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleTestSendTemplate} className="space-y-3">
                  <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider">
                    Test Endpoint
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="tel"
                      required
                      placeholder="Recipient Phone (e.g. 9876543210) *"
                      value={tplTest.phone}
                      onChange={(e) => setTplTest({ ...tplTest, phone: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-bg-secondary border border-border-main text-text-primary text-xs outline-none focus:border-emerald-500"
                    />
                    <input
                      type="text"
                      placeholder="Recipient Name (optional)"
                      value={tplTest.recipientName}
                      onChange={(e) => setTplTest({ ...tplTest, recipientName: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-bg-secondary border border-border-main text-text-primary text-xs outline-none focus:border-emerald-500"
                    />
                  </div>

                  {tplList.length > 0 ? (
                    <select
                      value={`${tplTest.templateName}::${tplTest.languageCode}`}
                      onChange={(e) => handleSelectTemplate(e.target.value)}
                      aria-label="Select approved template"
                      className="w-full px-3 py-2.5 rounded-xl bg-bg-secondary border border-border-main text-text-primary text-xs outline-none focus:border-emerald-500 cursor-pointer"
                    >
                      {tplList.map((tpl) => (
                        <option key={`${tpl.name}::${tpl.language}`} value={`${tpl.name}::${tpl.language}`}>
                          {tpl.name} ({tpl.language}
                          {tpl.headerFormat && tpl.headerFormat !== "NONE" ? ` • ${tpl.headerFormat}` : ""})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      placeholder="Approved Template Name *"
                      value={tplTest.templateName}
                      onChange={(e) => setTplTest({ ...tplTest, templateName: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-bg-secondary border border-border-main text-text-primary text-xs outline-none focus:border-emerald-500"
                    />
                  )}

                  {selectedTemplate?.bodyText && (
                    <div className="p-3 rounded-xl bg-bg-secondary/60 border border-border-main text-[11px] text-text-secondary whitespace-pre-wrap">
                      {selectedTemplate.bodyText}
                    </div>
                  )}

                  {tplTest.variables.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {tplTest.variables.map((val, idx) => (
                        <input
                          key={idx}
                          type="text"
                          required
                          placeholder={`Variable {{${idx + 1}}}${
                            selectedTemplate?.variableNames?.[idx] ? ` (${selectedTemplate.variableNames[idx]})` : ""
                          } *`}
                          value={val}
                          onChange={(e) => {
                            const next = [...tplTest.variables];
                            next[idx] = e.target.value;
                            setTplTest({ ...tplTest, variables: next });
                          }}
                          className="w-full px-3 py-2.5 rounded-xl bg-bg-secondary border border-border-main text-text-primary text-xs outline-none focus:border-emerald-500"
                        />
                      ))}
                    </div>
                  )}

                  {(!selectedTemplate || selectedTemplate.requiresHeaderMedia) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="url"
                        required={Boolean(selectedTemplate?.requiresHeaderMedia)}
                        placeholder={
                          selectedTemplate?.requiresHeaderMedia
                            ? `Public ${selectedTemplate.headerFormat} URL *`
                            : "Header Media URL (optional)"
                        }
                        value={tplTest.headerMediaUrl}
                        onChange={(e) => setTplTest({ ...tplTest, headerMediaUrl: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl bg-bg-secondary border border-border-main text-text-primary text-xs outline-none focus:border-emerald-500"
                      />
                      <input
                        type="text"
                        placeholder="Document Filename (optional)"
                        value={tplTest.headerFileName}
                        onChange={(e) => setTplTest({ ...tplTest, headerFileName: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl bg-bg-secondary border border-border-main text-text-primary text-xs outline-none focus:border-emerald-500"
                      />
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={tplTesting}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {tplTesting ? <RefreshCw size={13} className="animate-spin" /> : <Send size={13} />}
                      <span>{tplTesting ? "Sending..." : "Send test template"}</span>
                    </button>
                  </div>

                  <ResultBanner
                    result={tplResult}
                    successTitle="Template sent!"
                    errorTitle="Send error:"
                    successText={tplResult?.data?.message || "WhatsApp template message sent successfully."}
                  />
                </form>
              )}
            </div>

            <ApiDetails
              key={waMode}
              id={`whatsapp-${waMode}`}
              showSecretToggle
              showSecret={showSecret}
              onToggleSecret={() => setShowSecret((prev) => !prev)}
              note={waApiConfig.note}
              params={waApiConfig.params}
              requestSnippets={waApiConfig.requestSnippets}
              successResponse={waApiConfig.successResponse}
              errorResponse={waApiConfig.errorResponse}
            />
          </div>
        </SectionCard>
      )}
    </div>
  );
}
