import { useEffect } from "react";
import { Check, Circle, LoaderCircle, MessageCircle, RefreshCw, ShieldCheck, Smartphone, X } from "lucide-react";

const CHANNELS = {
  whatsapp: {
    title: "WhatsApp Business",
    accent: "emerald",
    icon: MessageCircle,
    steps: ["Meta authorization", "Linking your account", "Business app sync", "Ready to use"],
  },
  instagram: {
    title: "Instagram Professional Account",
    accent: "purple",
    icon: null,
    steps: ["Meta sign-in", "Verifying account", "Select account", "Ready to use"],
  },
};

const accentStyles = {
  emerald: {
    icon: "bg-emerald-50 text-emerald-600 border-emerald-100",
    current: "bg-emerald-600 text-white ring-4 ring-emerald-100",
    done: "bg-emerald-600 text-white",
    text: "text-emerald-700",
    button: "bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-300",
  },
  purple: {
    icon: "bg-gradient-to-br from-blue-50 to-blue-50 text-blue-600 border-blue-100",
    current: "bg-blue-600 text-white ring-4 ring-blue-100",
    done: "bg-blue-600 text-white",
    text: "text-blue-700",
    button: "bg-gradient-to-r from-blue-600 to-blue-600 hover:from-blue-700 hover:to-blue-700 focus-visible:ring-blue-300",
  },
};

function accountDetails(channel, account) {
  if (!account) return null;
  const fields = channel === "whatsapp"
    ? [["Business number", account.displayPhone || account.phoneNumber || account.phone], ["Business account ID", account.wabaId || account.businessAccountId]]
    : [["Instagram account", account.username ? `@${account.username}` : account.name], ["Account ID", account.instagramId || account.id], ["Facebook Page", account.pageName]];
  return fields.filter(([, value]) => value).map(([label, value]) => ({ label, value }));
}

export default function ConnectionFlowModal({
  channel,
  isOpen,
  phase = "progress",
  currentStep = 1,
  account,
  error,
  isOnBizApp = false,
  onClose,
  onRetry,
  onViewSync,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape" && (phase !== "progress" || (channel === "instagram" && phase === "authorization"))) onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [channel, isOpen, onClose, phase]);

  if (!isOpen) return null;
  const config = CHANNELS[channel] || CHANNELS.whatsapp;
  const styles = accentStyles[config.accent];
  const details = accountDetails(channel, account);
  const success = phase === "success";
  const failed = phase === "error";
  const syncPending = channel === "whatsapp" && success && isOnBizApp && account?.status !== "connected" && !account?.historyProgress?.isComplete;
  const activeStep = success ? (syncPending ? 2 : 3) : phase === "authorization" ? 0 : Math.max(0, Math.min(currentStep, config.steps.length - 1));

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/45 p-3 backdrop-blur-sm sm:p-6" role="presentation">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="connection-flow-title"
        aria-describedby="connection-flow-description"
        className="max-h-[min(92vh,760px)] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl"
      >
        <header className="relative px-5 pb-5 pt-6 text-center sm:px-8 sm:pt-8">
          {(phase !== "progress" || (channel === "instagram" && phase === "authorization")) && (
            <button type="button" onClick={onClose} aria-label="Close connection dialog" className="absolute right-4 top-4 rounded-lg p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
              <X className="h-4 w-4" />
            </button>
          )}
          <div className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border ${styles.icon}`}>
            {success ? <Check className="h-6 w-6" /> : failed ? <ShieldCheck className="h-6 w-6" /> : channel === "whatsapp" ? <Smartphone className="h-6 w-6" /> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true"><rect width="20" height="20" x="2" y="2" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".5" fill="currentColor"/></svg>}
          </div>
          <h2 id="connection-flow-title" className="text-lg font-bold sm:text-xl">
            {failed ? `Couldn’t connect ${channel === "whatsapp" ? "WhatsApp" : "Instagram"}` : success ? `${channel === "whatsapp" ? "WhatsApp" : "Instagram"} connected` : phase === "authorization" ? "Connect Instagram with Meta" : `Connecting ${config.title}`}
          </h2>
          <p id="connection-flow-description" className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            {failed ? "Your account has not been connected. Review the message below and try again." : success ? "SalesBuster confirmed the connection with the service." : phase === "authorization" ? "Sign in and approve the requested permissions in the Meta window." : channel === "whatsapp" ? "Meta authorization is complete. We’re securely linking your business account." : "Meta authorization is complete. We’re verifying your account and permissions."}
          </p>
        </header>

        <div className="px-5 pb-5 sm:px-8 sm:pb-7">
          <ol aria-label="Connection progress" className="relative mb-6 grid grid-cols-4 gap-0">
            <span aria-hidden="true" className="absolute left-[12.5%] right-[12.5%] top-3 h-0.5 bg-slate-200" />
            {activeStep > 0 && <span aria-hidden="true" className={`absolute left-[12.5%] top-3 h-0.5 ${channel === "whatsapp" ? "bg-emerald-600" : "bg-blue-600"}`} style={{ width: `${(activeStep / (config.steps.length - 1)) * 75}%` }} />}
            {config.steps.map((label, index) => {
              const done = (success && !syncPending) || (syncPending && index < 2) || index < activeStep;
              const current = (!success || syncPending) && index === activeStep && !failed;
              return (
                <li key={label} className="relative flex min-w-0 flex-col items-center text-center">
                  <span className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full ${done ? styles.done : current ? styles.current : "border border-slate-300 bg-white text-slate-400"}`}>
                    {done ? <Check className="h-3.5 w-3.5" /> : current ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Circle className="h-2.5 w-2.5" />}
                  </span>
                  <span className={`mt-2 max-w-[90px] text-[10px] leading-tight sm:text-xs ${current ? `font-semibold ${styles.text}` : done ? "text-slate-700" : "text-slate-500"}`}>{label}</span>
                </li>
              );
            })}
          </ol>

          {success ? (
            <div className="space-y-4" aria-live="polite">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <p className="font-semibold">Connection confirmed</p>
                {details?.length ? <dl className="mt-3 grid gap-2 sm:grid-cols-2">{details.map(({ label, value }) => <div key={label}><dt className="text-xs text-emerald-700">{label}</dt><dd className="break-all font-medium">{value}</dd></div>)}</dl> : <p className="mt-1 text-emerald-800">The service confirmed the account connection.</p>}
              </div>
              {isOnBizApp && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">WhatsApp Business app message sync may continue in the background. Its status is shown separately.</p>}
              {channel === "instagram" && <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900"><p className="font-semibold">Available in SalesBuster</p><p className="mt-1 text-xs leading-relaxed">Configure supported comment-to-DM rules and automatic replies from the connected account’s automation controls.</p></div>}
              <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
                {isOnBizApp && <button type="button" onClick={onViewSync} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">View sync status</button>}
                <button type="button" onClick={onClose} autoFocus className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 ${styles.button}`}>Done</button>
              </div>
            </div>
          ) : failed ? (
            <div className="space-y-4" aria-live="assertive">
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                <p className="font-semibold">Connection failed</p>
                <p className="mt-1 break-words">{error || "The account could not be connected. Please try again."}</p>
              </div>
              <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
                <button type="button" onClick={onClose} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300">Close</button>
                <button type="button" onClick={onRetry} className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 ${styles.button}`}><RefreshCw className="h-4 w-4" />Try again</button>
              </div>
            </div>
          ) : (
            <div className="space-y-3" aria-live="polite">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-800">{phase === "authorization" ? "Waiting for Meta authorization" : channel === "whatsapp" ? "Linking your WhatsApp Business account" : "Checking account and requested permissions"}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{phase === "authorization" ? "You can cancel this step while the Meta sign-in window is open." : channel === "whatsapp" ? "Keep this window open while SalesBuster verifies the account. If you use the WhatsApp Business app, its sync status will appear after linking." : "We’re checking the Instagram professional account and the permissions granted during Meta sign-in."}</p>
              </div>
              <div className="flex items-center justify-between gap-3"><p className="text-xs text-slate-500">{phase === "authorization" ? "Meta login opens in a separate window." : "This can take a moment. Please keep this window open."}</p>{phase === "authorization" && <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300">Cancel</button>}</div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
