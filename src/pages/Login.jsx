import { useState } from "react";
import axios from "axios";
import { useNavigate, useLocation, Navigate, Link } from "react-router-dom";
import { API_ENDPOINTS } from "../utils/constants.js";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  X,
  LayoutDashboard,
  Users,
  Briefcase,
  Calendar,
  BarChart3,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import NoOrganizationNotice from "../components/NoOrganizationNotice.jsx";
import crmLogo from "../assets/images/Logo.png";

const REMEMBERED_EMAIL_KEY = "sb_remembered_login_email";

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
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState("");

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

  return (
    <main className="min-h-screen w-full bg-[#eaf6ff] font-sans text-slate-900 lg:grid lg:grid-cols-[1.12fr_1fr]">
      {/* Left Brand & Preview Panel */}
      <section
        className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#eef9ff] via-[#e4f5ff] to-[#d5eeff] px-12 py-10 xl:px-16 xl:py-12"
        aria-label="Welcome to SalesBuster CRM"
      >
        <div className="pointer-events-none absolute -left-20 bottom-12 h-64 w-[92%] -rotate-6 rounded-full bg-gradient-to-r from-[#b5e7ff]/70 to-[#a6edd6]/80 blur-[1px]" />
        <div className="pointer-events-none absolute -right-16 -bottom-16 h-56 w-72 rounded-full bg-[#9ad4ff]/50" />

        <div className="relative z-10">
          <img
            src={crmLogo}
            alt="SalesBuster CRM"
            className="h-11 w-auto object-contain object-left sm:h-12"
          />
          <h1 className="mt-9 text-4xl font-extrabold tracking-tight text-[#10264A] xl:text-[44px] leading-tight">
            Welcome back
          </h1>
          <p className="mt-2 text-lg text-[#344765]">
            Sign in to continue to your workspace
          </p>
        </div>

        <div className="relative z-10 mx-auto my-auto w-full max-w-[560px] pt-8">
          <div className="w-full overflow-hidden rounded-2xl border-[5px] border-white bg-white/95 shadow-2xl shadow-blue-900/10 ring-1 ring-blue-100">
            {/* Mockup Top Bar */}
            <div className="flex h-11 items-center justify-between bg-gradient-to-r from-[#0879d1] via-[#0682bd] to-[#06998f] px-4 text-white">
              <div className="inline-flex items-center rounded-md bg-white/95 px-2 py-0.5 shadow-2xs">
                <img
                  src={crmLogo}
                  alt="SalesBuster CRM"
                  className="h-4 w-auto object-contain"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-14 rounded-full bg-white/40" />
                <span className="h-5 w-5 rounded-full bg-white/30" />
              </div>
            </div>

            {/* Mockup Body */}
            <div className="grid min-h-[265px] grid-cols-[130px_1fr] bg-[#f8fbff]">
              <nav
                className="space-y-1.5 border-r border-blue-100 bg-[#f1f7ff] p-3 text-[11px] text-[#334E68]"
                aria-label="Dashboard preview"
              >
                <div className="flex items-center gap-2 rounded-lg bg-[#d9edff] px-2.5 py-2 font-bold text-[#0879d1]">
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  <span>Dashboard</span>
                </div>
                {[
                  { label: "Contacts", icon: Users },
                  { label: "Deals", icon: Briefcase },
                  { label: "Activities", icon: Calendar },
                  { label: "Reports", icon: BarChart3 },
                ].map(({ label, icon: NavIcon }) => (
                  <div
                    key={label}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 font-medium text-slate-600"
                  >
                    <NavIcon className="h-3.5 w-3.5 text-slate-400" />
                    <span>{label}</span>
                  </div>
                ))}
              </nav>

              <div className="p-4 sm:p-5">
                <h2 className="text-sm font-extrabold text-[#10264A]">Dashboard</h2>
                <div className="mt-3 grid grid-cols-3 gap-2.5">
                  {[
                    { label: "Contacts", value: "1,248" },
                    { label: "Deals", value: "312" },
                    { label: "Win rate", value: "68%" },
                  ].map(({ label, value }) => (
                    <div
                      key={label}
                      className="rounded-xl border border-blue-100/90 bg-white p-2.5 shadow-2xs"
                    >
                      <div className="text-[10px] font-medium text-slate-500">
                        {label}
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-1">
                        <span className="text-sm font-extrabold text-[#10264A]">
                          {value}
                        </span>
                        <span className="inline-flex h-4 w-5 items-center justify-center rounded bg-emerald-50 text-emerald-600">
                          <TrendingUp className="h-2.5 w-2.5" />
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 grid grid-cols-[1.2fr_1fr] gap-2.5">
                  <div className="rounded-xl border border-blue-100/90 bg-white p-3 shadow-2xs">
                    <div className="text-[10px] font-bold text-[#10264A]">
                      Sales pipeline
                    </div>
                    <div className="mt-4 flex h-20 items-end gap-2">
                      {[
                        { h: "38%", cls: "bg-[#93c5fd]" },
                        { h: "56%", cls: "bg-[#60a5fa]" },
                        { h: "78%", cls: "bg-[#38bdf8]" },
                        { h: "100%", cls: "bg-[#34d399]" },
                      ].map((bar) => (
                        <span
                          key={bar.h}
                          className={`flex-1 rounded-t-md ${bar.cls}`}
                          style={{ height: bar.h }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-blue-100/90 bg-white p-3 shadow-2xs">
                    <div className="text-[10px] font-bold text-[#10264A]">
                      Recent contacts
                    </div>
                    {[
                      "bg-sky-200 text-sky-700",
                      "bg-emerald-200 text-emerald-700",
                      "bg-blue-200 text-blue-700",
                    ].map((tone, i) => (
                      <div key={i} className="mt-2.5 flex items-center gap-2">
                        <span
                          className={`h-5 w-5 rounded-full shrink-0 ${tone.split(" ")[0]}`}
                        />
                        <div className="space-y-1 flex-1">
                          <span className="block h-1.5 w-full rounded bg-slate-200" />
                          <span className="block h-1.5 w-2/3 rounded bg-slate-100" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Right Sign-In Card Panel */}
      <section className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#e7f5ff] to-[#d6ecff] px-4 py-8 sm:px-8">
        <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-xl shadow-slate-900/10 sm:p-8">
          <div className="mb-6 flex flex-col items-start">
            <img
              src={crmLogo}
              alt="SalesBuster CRM"
              className="h-9 w-auto object-contain mb-4 lg:hidden"
            />
            <h2 className="text-2xl font-extrabold text-[#10264A] tracking-tight">
              Sign in to SalesBuster CRM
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
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-bold text-[#10264A] mb-1.5"
              >
                Email address
              </label>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" aria-hidden="true" />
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
                  placeholder="you@company.com"
                  disabled={loading}
                  aria-required="true"
                  aria-invalid={!!fieldErrors.email}
                  aria-describedby={
                    fieldErrors.email ? "email-error" : undefined
                  }
                  className={`w-full pl-10 pr-4 py-2.5 bg-white border rounded-xl text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all disabled:bg-slate-50 disabled:cursor-not-allowed ${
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
            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-bold text-[#10264A] mb-1.5"
              >
                Password
              </label>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" aria-hidden="true" />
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
                  placeholder="Enter your password"
                  disabled={loading}
                  aria-required="true"
                  aria-invalid={!!fieldErrors.password}
                  aria-describedby={
                    fieldErrors.password ? "password-error" : undefined
                  }
                  className={`w-full pl-10 pr-11 py-2.5 bg-white border rounded-xl text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all disabled:bg-slate-50 disabled:cursor-not-allowed ${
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
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors focus-visible:ring-2 focus-visible:ring-[#0891B2] focus-visible:outline-none rounded-lg my-1 mr-1 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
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
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#0891B2] focus:ring-[#0891B2]"
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setForgotEmail(email);
                  setForgotError("");
                  setForgotSuccess("");
                  setShowForgotModal(true);
                }}
                className="text-xs font-semibold text-[#0284C7] hover:text-[#0369A1] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-[#0284C7] focus-visible:outline-none rounded"
              >
                Forgot password?
              </button>
            </div>

            {/* Primary Gradient Submit Button */}
            <button
              type="submit"
              disabled={loading}
              aria-busy={loading}
              className="w-full py-3 px-4 bg-gradient-to-r from-[#0284C7] via-[#0891B2] to-[#059669] hover:brightness-105 text-white font-bold text-sm rounded-xl shadow-md shadow-[#0891B2]/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-[#0891B2] focus-visible:ring-offset-2 focus-visible:outline-none"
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
                <span>Sign in</span>
              )}
            </button>
          </form>

          {/* Create account & Encryption footer */}
          <div className="mt-6 space-y-4 text-center">
            <p className="text-xs text-slate-600">
              New to SalesBuster?{" "}
              <Link
                to="/trial-signup"
                className="font-semibold text-[#0284C7] hover:text-[#0369A1] hover:underline"
              >
                Create an account
              </Link>
            </p>

            <div className="flex items-start justify-center gap-2 text-[11px] text-slate-500 leading-relaxed border-t border-slate-100 pt-4 text-left">
              <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              <span>
                Your information is protected with industry-standard encryption and a secure sign-in process.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-password-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between">
              <h3
                id="forgot-password-title"
                className="text-lg font-extrabold text-[#10264A]"
              >
                Reset your password
              </h3>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Enter your work email address and we&apos;ll send you password reset instructions.
            </p>
            {forgotError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {forgotError}
              </div>
            )}
            {forgotSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">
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
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#059669] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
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
