import { useState, useRef, useEffect } from "react";
import axios from "axios";
import { useNavigate, useLocation, Navigate, Link } from "react-router-dom";
import { API_ENDPOINTS } from "../../../shared/lib/constants.js";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  X,
  ArrowRight,
  Check,
} from "lucide-react";
import { useAuth } from "../AuthContext.jsx";
import NoOrganizationNotice from "../components/NoOrganizationNotice.jsx";
import crmLogo from "../../../assets/images/Logo.png";
import "../login-animations.css";

const REMEMBERED_EMAIL_KEY = "sb_remembered_login_email";

const FEATURES = ["Manage Contacts", "Track Deals", "Grow Sales"];

// Staggered entrance for the form: ~100ms between each element.
const stagger = (i) => ({ animationDelay: `${250 + i * 100}ms` });

/* -------------------------------------------------------------------------
   Laptop illustration (inline SVG so every part can be animated separately)
   ------------------------------------------------------------------------- */
function LaptopIllustration() {
  const bars = [
    { x: 318, h: 22, c: "#bfdbfe" },
    { x: 338, h: 34, c: "#93c5fd" },
    { x: 358, h: 28, c: "#7dd3fc" },
    { x: 378, h: 48, c: "#38bdf8" },
    { x: 398, h: 62, c: "#34d399" },
  ];
  const linePath =
    "M226 220 C244 214 254 204 272 202 S300 190 320 182 S352 168 368 164 S398 156 418 152";
  const leaves = [
    { d: "M98 274 C70 262 52 240 54 220 C78 226 94 245 98 274 Z", c: "#10b981", delay: "0s" },
    { d: "M102 274 C130 262 148 242 146 222 C122 228 106 247 102 274 Z", c: "#34d399", delay: "-1.2s" },
    { d: "M100 274 C78 250 74 215 92 190 C106 215 108 245 100 274 Z", c: "#059669", delay: "-2.1s" },
    { d: "M100 274 C118 248 126 212 112 180 C96 205 92 245 100 274 Z", c: "#6ee7b7", delay: "-0.6s" },
    { d: "M100 274 C90 240 96 205 100 168 C108 205 112 240 100 274 Z", c: "#2fbf8f", delay: "-3s" },
  ];

  return (
    <svg
      viewBox="0 0 560 400"
      className="h-auto w-full overflow-visible"
      role="img"
      aria-label="SalesBuster CRM dashboard on a laptop"
    >
      <defs>
        <linearGradient id="sbPlat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#cfe9ff" />
        </linearGradient>
        <linearGradient id="sbBezel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#eef3fa" />
          <stop offset="1" stopColor="#d9e4f2" />
        </linearGradient>
        <linearGradient id="sbHead" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0879d1" />
          <stop offset="1" stopColor="#06998f" />
        </linearGradient>
        <linearGradient id="sbArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#38bdf8" stopOpacity="0.35" />
          <stop offset="1" stopColor="#38bdf8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sbSweepGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="sbScreenClip">
          <rect x="160" y="80" width="280" height="170" rx="6" />
        </clipPath>
      </defs>

      {/* Platform */}
      <ellipse cx="280" cy="336" rx="268" ry="48" fill="url(#sbPlat)" />
      <ellipse cx="280" cy="332" rx="220" ry="34" fill="#fff" opacity="0.6" />

      {/* Plant (pot stays still, leaves sway) */}
      <g transform="translate(-34 0)">
        {leaves.map((l, i) => (
          <path
            key={i}
            d={l.d}
            fill={l.c}
            className="sb-leaf"
            style={{ animationDelay: l.delay, animationDuration: `${4.6 + i * 0.4}s` }}
          />
        ))}
        <path
          d="M70 272 L130 272 L124 322 Q123 328 117 328 L83 328 Q77 328 76 322 Z"
          fill="#f1f5fb"
          stroke="#d3deec"
        />
        <rect x="66" y="266" width="68" height="10" rx="5" fill="#fff" stroke="#d3deec" />
      </g>

      {/* Laptop shadow */}
      <ellipse
        cx="300"
        cy="298"
        rx="172"
        ry="10"
        fill="#0f3b6e"
        opacity="0.3"
        className="sb-shadow"
      />

      {/* Laptop */}
      <g className="sb-laptop-float">
        {/* Lid */}
        <rect x="150" y="70" width="300" height="190" rx="14" fill="url(#sbBezel)" stroke="#cbd8ea" />
        <circle cx="300" cy="75" r="1.5" fill="#9fb3cc" />
        <rect x="160" y="80" width="280" height="170" rx="6" fill="#f8fbff" />

        {/* Screen content */}
        <g clipPath="url(#sbScreenClip)">
          <rect x="160" y="80" width="280" height="20" fill="url(#sbHead)" />
          <rect x="167" y="85" width="50" height="10" rx="3" fill="#fff" opacity="0.95" />
          <text x="172" y="92.5" fontSize="6" fontWeight="700" fill="#0879d1">
            SalesBuster
          </text>
          <rect x="396" y="87" width="26" height="5" rx="2.5" fill="#fff" opacity="0.4" />
          <circle cx="430" cy="90" r="4" fill="#fff" opacity="0.35" />

          {/* Sidebar */}
          <rect x="160" y="100" width="46" height="150" fill="#f1f7ff" />
          <rect x="167" y="110" width="32" height="9" rx="3" fill="#d9edff" />
          {[128, 141, 154, 167].map((y) => (
            <rect key={y} x="167" y={y} width="32" height="6" rx="3" fill="#dbe6f3" />
          ))}

          {/* Stat cards */}
          {[214, 288, 362].map((x) => (
            <g key={x}>
              <rect x={x} y="108" width="66" height="28" rx="5" fill="#fff" stroke="#dbeafe" />
              <rect x={x + 6} y="114" width="26" height="4" rx="2" fill="#cbd5e1" />
              <rect x={x + 6} y="124" width="34" height="7" rx="3" fill="#10264A" opacity="0.85" />
              <rect x={x + 48} y="124" width="12" height="7" rx="2" fill="#d1fae5" />
            </g>
          ))}

          {/* Chart panel */}
          <rect x="214" y="144" width="214" height="98" rx="6" fill="#fff" stroke="#dbeafe" />
          <rect x="222" y="151" width="36" height="4" rx="2" fill="#cbd5e1" />
          <line x1="222" y1="232" x2="424" y2="232" stroke="#e2e8f0" />

          {bars.map((b, i) => (
            <rect
              key={b.x}
              x={b.x}
              y={232 - b.h}
              width="12"
              height={b.h}
              rx="3"
              fill={b.c}
              className="sb-bar"
              style={{ animationDelay: `${1.0 + i * 0.12}s` }}
            />
          ))}

          <path d={`${linePath} L418 232 L226 232 Z`} fill="url(#sbArea)" className="sb-area" />
          <path
            d={linePath}
            pathLength="1"
            fill="none"
            stroke="#0ea5e9"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="sb-line"
          />
          <circle
            cx="418"
            cy="152"
            r="3.5"
            fill="#fff"
            stroke="#0ea5e9"
            strokeWidth="2"
            className="sb-dot"
          />

          {/* Highlight sweep */}
          <rect
            x="160"
            y="80"
            width="60"
            height="170"
            fill="url(#sbSweepGrad)"
            className="sb-sweep"
            transform="skewX(-14)"
          />
        </g>

        {/* Base */}
        <path
          d="M126 262 H474 L492 282 Q494 290 484 290 H116 Q106 290 108 282 Z"
          fill="#d5e1f0"
          stroke="#c3d3e8"
        />
        <rect x="262" y="262" width="76" height="6" rx="3" fill="#bccce2" />
      </g>

      {/* Mug */}
      <g transform="translate(22 0)" className="sb-mug-float">
        <path
          d="M154 330 C176 328 178 360 152 362"
          fill="none"
          stroke="#cfe0f3"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <rect x="92" y="318" width="62" height="54" rx="12" fill="#fff" stroke="#cfe0f3" />
        <ellipse cx="123" cy="318" rx="31" ry="8" fill="#fff" stroke="#cfe0f3" />
        <ellipse cx="123" cy="319" rx="26" ry="6" fill="#6b4430" />
        <rect x="112" y="346" width="5" height="10" rx="1" fill="#3b82f6" />
        <rect x="120" y="340" width="5" height="16" rx="1" fill="#3b82f6" />
        <rect x="128" y="333" width="5" height="23" rx="1" fill="#2563eb" />
      </g>
    </svg>
  );
}

export default function Login({ initialForgot = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();

  const from =
    location.state?.from?.pathname &&
    location.state?.from?.pathname !== "/login"
      ? location.state.from.pathname
      : "/dashboard";

  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(REMEMBERED_EMAIL_KEY) || "";
    } catch {
      return "";
    }
  });
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBERED_EMAIL_KEY));
    } catch {
      return false;
    }
  });
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [noOrgNotice, setNoOrgNotice] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [showForgotModal, setShowForgotModal] = useState(initialForgot);
  const [forgotClosing, setForgotClosing] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState("");
  const closeTimer = useRef(null);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  // Smooth exit: play the out animation, then unmount.
  const closeForgotModal = () => {
    if (forgotClosing) return;
    setForgotClosing(true);
    closeTimer.current = setTimeout(() => {
      setShowForgotModal(false);
      setForgotClosing(false);
    }, 200);
  };

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  // Client-side field validation
  const validateFields = () => {
    const errors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = "Please enter your work email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address (e.g. name@company.com).";
    }

    if (!password) {
      errors.password = "Please enter your account password.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loading) return; // Prevent duplicate submissions

    if (!validateFields()) {
      return;
    }

    setError("");
    setNoOrgNotice(false);
    setFieldErrors({});
    setLoading(true);

    try {
      try {
        if (rememberMe) {
          localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim());
        } else {
          localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        }
      } catch {
        // Ignore storage errors
      }
      const res = await login(email.trim(), password);
      if (res && res.success) {
        setSuccessMsg("Signed in successfully! Redirecting...");
        setTimeout(() => {
          navigate(from, { replace: true });
        }, 300);
      } else if (
        res?.noOrganization ||
        res?.code === "GUEST_WEB_ACCESS_DENIED" ||
        res?.code === "NO_ORGANIZATION" ||
        res?.message?.toLowerCase().includes("guest accounts are mobile-only")
      ) {
        setNoOrgNotice(true);
      } else {
        setError(
          res?.message ||
            "Invalid email or password. Please double-check your credentials and try again.",
        );
      }
    } catch (err) {
      setError(
        "An unexpected error occurred while connecting to the server. Please try again or check your network.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    const targetEmail = forgotEmail.trim();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setForgotError("Please enter a valid email address.");
      return;
    }
    setForgotLoading(true);
    setForgotError("");
    setForgotSuccess("");
    try {
      const res = await axios.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, {
        email: targetEmail,
      });
      if (res.data?.success) {
        setForgotSuccess(
          res.data?.message ||
            "If an account exists for that email, reset instructions have been sent."
        );
      } else {
        setForgotError(res.data?.message || "Could not process request.");
      }
    } catch (err) {
      setForgotError(
        err.response?.data?.message ||
          "Could not send reset instructions. Please try again."
      );
    } finally {
      setForgotLoading(false);
    }
  };

  const inputBase =
    "w-full h-12 pl-11 bg-white border rounded-xl text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-[border-color,box-shadow,background-color] duration-200 disabled:bg-slate-50 disabled:cursor-not-allowed";

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-gradient-to-br from-[#eef9ff] via-[#e4f5ff] to-[#d4ecff] font-sans text-slate-900">
      {/* Full-bleed animated background shapes (hidden on mobile) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden lg:block overflow-hidden"
      >
        <div className="sb-drift-a absolute -left-24 bottom-10 h-64 w-[55%] max-w-[820px] -rotate-6 rounded-full bg-gradient-to-r from-[#b5e7ff]/70 to-[#a6edd6]/80 blur-[1px]" />
        <div className="sb-drift-b absolute left-[42%] -bottom-20 h-64 w-80 rounded-full bg-[#9ad4ff]/45" />
      </div>

      <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-[1480px] lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
        {/* Left Brand & Illustration Panel */}
        <section
          className="hidden lg:flex flex-col justify-center px-10 py-10 xl:px-14 xl:py-12"
          aria-label="Welcome to SalesBuster CRM"
        >
          <div className="w-full max-w-[660px] mx-auto">
            <div>
              <img
                src={crmLogo}
                alt="SalesBuster CRM"
                className="sb-logo-in h-11 w-auto object-contain object-left sm:h-12"
              />
              <h1
                className="sb-fade-up mt-7 text-4xl font-extrabold tracking-tight text-[#10264A] xl:text-[44px] leading-tight"
                style={{ animationDelay: "150ms" }}
              >
                Welcome back
              </h1>
              <p
                className="sb-fade-up mt-2 text-lg text-[#344765]"
                style={{ animationDelay: "300ms" }}
              >
                Sign in to continue to your workspace
              </p>
            </div>

            <div className="relative mt-8 w-full max-w-[580px] xl:max-w-[640px]">
              {/* Soft glow behind the laptop */}
              <div
                aria-hidden="true"
                className="sb-glow pointer-events-none absolute left-1/2 top-[48%] h-[78%] w-[78%] rounded-full bg-[radial-gradient(closest-side,rgba(125,211,252,0.65),rgba(125,211,252,0))]"
              />

              <div className="sb-fade-up relative" style={{ animationDelay: "450ms" }}>
                <LaptopIllustration />
              </div>

              {/* Floating feature cards */}
              <div className="absolute right-0 top-[38%] flex flex-col gap-2.5 xl:-right-4">
                {FEATURES.map((label, i) => (
                  <div
                    key={label}
                    className="sb-feature flex items-center gap-2.5 rounded-xl bg-white/95 px-3.5 py-2.5 text-[13px] font-semibold text-[#10264A] shadow-lg shadow-blue-900/10 ring-1 ring-blue-100"
                    style={{ "--sb-d": `${900 + i * 180}ms` }}
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-500 text-white">
                      <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                    </span>
                    {label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Right Sign-In Card Panel */}
        <section className="flex min-h-screen lg:min-h-0 items-center justify-center px-4 py-8 sm:px-8 lg:px-10">
          <div className="sb-card-enter w-full max-w-md xl:max-w-[460px] rounded-2xl border border-slate-100 bg-white p-6 shadow-xl shadow-slate-900/10 sm:p-8 xl:p-9">
          <div className="sb-fade-up mb-6 flex flex-col items-start" style={stagger(0)}>
            <img
              src={crmLogo}
              alt="SalesBuster CRM"
              className="h-9 w-auto object-contain mb-4 lg:hidden"
            />
            <h2 className="text-[26px] leading-tight font-extrabold text-[#10264A] tracking-tight">
              Sign in to
              <br />
              SalesBuster CRM
            </h2>
          </div>

          {/* Friendly No-Organization Popup */}
          {noOrgNotice && (
            <NoOrganizationNotice
              variant="modal"
              onClose={() => setNoOrgNotice(false)}
            />
          )}

          {/* Global Server Error Banner */}
          {error && (
            <div
              role="alert"
              aria-live="polite"
              className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5 animate-fadeIn"
            >
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold text-rose-800">Authentication Failed</p>
                <p className="text-rose-700 leading-relaxed">{error}</p>
              </div>
            </div>
          )}

          {/* Success Banner */}
          {successMsg && (
            <div
              role="status"
              aria-live="polite"
              className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2.5 animate-fadeIn"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span className="font-semibold">{successMsg}</span>
            </div>
          )}

          {/* Login Form */}
          <form
            onSubmit={handleLogin}
            noValidate
            aria-label="Sign in form"
            className="space-y-4"
          >
            {/* Email Field */}
            <div className="sb-fade-up" style={stagger(1)}>
              <label htmlFor="login-email" className="sr-only">
                Email address
              </label>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
                  <Mail className="w-[18px] h-[18px]" aria-hidden="true" />
                </div>
                <input
                  id="login-email"
                  type="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: "" }));
                    }
                    if (error) setError("");
                    if (noOrgNotice) setNoOrgNotice(false);
                  }}
                  autoComplete="email"
                  placeholder="Email address"
                  disabled={loading}
                  aria-required="true"
                  aria-invalid={!!fieldErrors.email}
                  aria-describedby={
                    fieldErrors.email ? "email-error" : undefined
                  }
                  className={`${inputBase} pr-4 ${
                    fieldErrors.email
                      ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
                      : "border-slate-200 focus:border-[#0891B2] focus:ring-[#0891B2]/20"
                  }`}
                />
              </div>

              {fieldErrors.email && (
                <p
                  id="email-error"
                  role="alert"
                  className="mt-1.5 text-xs text-rose-600 flex items-center gap-1.5 animate-fadeIn"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{fieldErrors.email}</span>
                </p>
              )}
            </div>

            {/* Password Field */}
            <div className="sb-fade-up" style={stagger(2)}>
              <label htmlFor="login-password" className="sr-only">
                Password
              </label>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
                  <Lock className="w-[18px] h-[18px]" aria-hidden="true" />
                </div>
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: "" }));
                    }
                    if (error) setError("");
                    if (noOrgNotice) setNoOrgNotice(false);
                  }}
                  autoComplete="current-password"
                  placeholder="Password"
                  disabled={loading}
                  aria-required="true"
                  aria-invalid={!!fieldErrors.password}
                  aria-describedby={
                    fieldErrors.password ? "password-error" : undefined
                  }
                  className={`${inputBase} pr-12 ${
                    fieldErrors.password
                      ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
                      : "border-slate-200 focus:border-[#0891B2] focus:ring-[#0891B2]/20"
                  }`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-controls="login-password"
                  aria-label={
                    showPassword ? "Hide password" : "Show password in plain text"
                  }
                  title={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-500 hover:text-slate-700 transition-colors focus-visible:ring-2 focus-visible:ring-[#0891B2] focus-visible:outline-none rounded-lg my-1 mr-1 cursor-pointer"
                >
                  <span
                    key={showPassword ? "hide" : "show"}
                    className="sb-icon-pop"
                    aria-hidden="true"
                  >
                    {showPassword ? (
                      <EyeOff className="w-[18px] h-[18px]" />
                    ) : (
                      <Eye className="w-[18px] h-[18px]" />
                    )}
                  </span>
                </button>
              </div>

              {fieldErrors.password && (
                <p
                  id="password-error"
                  role="alert"
                  className="mt-1.5 text-xs text-rose-600 flex items-center gap-1.5 animate-fadeIn"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{fieldErrors.password}</span>
                </p>
              )}
            </div>

            {/* Remember me & Forgot password row */}
            <div
              className="sb-fade-up flex items-center justify-between gap-2 pt-0.5"
              style={stagger(3)}
            >
              <label className="sb-check inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="sr-only"
                />
                <span className="sb-box flex h-4 w-4 items-center justify-center rounded border border-slate-300 bg-white">
                  <svg
                    viewBox="0 0 16 16"
                    className="h-3 w-3"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 8.5l3.2 3.2L13 5" />
                  </svg>
                </span>
                <span>Remember me</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setForgotEmail(email);
                  setForgotError("");
                  setForgotSuccess("");
                  setForgotClosing(false);
                  setShowForgotModal(true);
                }}
                className="text-xs font-semibold text-[#0284C7] hover:text-[#0369A1] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-[#0284C7] focus-visible:outline-none rounded"
              >
                Forgot password?
              </button>
            </div>

            {/* Primary Gradient Submit Button */}
            <div className="sb-fade-up" style={stagger(4)}>
              <button
                type="submit"
                disabled={loading}
                aria-busy={loading}
                className="w-full h-12 px-4 bg-gradient-to-r from-[#0284C7] via-[#0891B2] to-[#059669] hover:brightness-105 hover:scale-[1.01] active:scale-[0.99] active:brightness-95 text-white font-bold text-sm rounded-xl shadow-md shadow-[#0891B2]/25 hover:shadow-lg hover:shadow-[#0891B2]/30 transition-[transform,filter,box-shadow,opacity] duration-200 ease-out flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:scale-100 focus-visible:ring-2 focus-visible:ring-[#0891B2] focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                {loading ? (
                  <>
                    <svg
                      className="animate-spin h-4 w-4 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    <span>Verifying credentials...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Create account & Encryption footer */}
          <div className="mt-6 space-y-4 text-center">
            <p
              className="sb-fade-up text-xs text-slate-600"
              style={stagger(5)}
            >
              New to SalesBuster?{" "}
              <Link
                to="/trial-signup"
                className="font-semibold text-[#0284C7] hover:text-[#0369A1] hover:underline"
              >
                Create an account
              </Link>
            </p>

            <div
              className="sb-fade-up flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-left text-[11px] leading-relaxed text-slate-500"
              style={stagger(6)}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white ring-1 ring-slate-200">
                <Lock className="w-4 h-4 text-slate-400" aria-hidden="true" />
              </span>
              <span>
                Your information is protected with industry-standard encryption.
              </span>
            </div>
          </div>
        </div>
      </section>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4 ${
            forgotClosing ? "sb-backdrop-out" : "sb-backdrop-in"
          }`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-password-title"
        >
          <div
            className={`w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-100 space-y-4 ${
              forgotClosing ? "sb-modal-out" : "sb-modal-in"
            }`}
          >
            <div className="flex items-center justify-between">
              <h3
                id="forgot-password-title"
                className="text-lg font-extrabold text-[#10264A]"
              >
                Reset your password
              </h3>
              <button
                type="button"
                onClick={closeForgotModal}
                aria-label="Close"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Enter your work email address and we&apos;ll send you password reset instructions.
            </p>
            {forgotError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs animate-fadeIn">
                {forgotError}
              </div>
            )}
            {forgotSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs animate-fadeIn">
                {forgotSuccess}
              </div>
            )}
            <form onSubmit={handleForgotSubmit} className="space-y-3">
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2] transition-[border-color,box-shadow] duration-200"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closeForgotModal}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#059669] text-white text-xs font-bold hover:brightness-105 transition-[filter,opacity] disabled:opacity-60 cursor-pointer"
                >
                  {forgotLoading ? "Sending..." : "Send reset link"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
