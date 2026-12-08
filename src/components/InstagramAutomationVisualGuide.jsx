import React, { useEffect, useState } from "react";
import {
  MessageCircle,
  Sparkles,
  UserCheck,
  CalendarCheck2,
  Play,
  Pause,
  CheckCircle2,
  Flame,
  ShieldCheck,
  ArrowRight,
  Phone,
} from "lucide-react";

const STEPS = [
  {
    id: 0,
    badge: "1. The Problem",
    title: "Comments & DMs Pile Up",
    caption:
      "Your Instagram gets comments and DMs all day. Half of those customers never hear back.",
  },
  {
    id: 1,
    badge: "2. Keyword Trigger",
    title: 'Set Keyword "start" • Meta Tech Partner',
    caption:
      'Set a keyword like "start". When someone comments or DMs it, SalesBuster replies in your Meta chat box.',
  },
  {
    id: 2,
    badge: "3. AI Qualification",
    title: "Collects Phone & Assigns by Urgency",
    caption:
      "Once they reply, AI collects their contact number, saves the enquiry in your CRM, and assigns it by buying urgency.",
  },
  {
    id: 3,
    badge: "4. Auto Follow-Up",
    title: "Every Enquiry Captured Automatically",
    caption:
      "Follow-ups are scheduled automatically, so no lead goes cold. Let SalesBuster capture every single enquiry.",
  },
];

export default function InstagramAutomationVisualGuide({ onConnectInstagram }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setStep((s) => (s + 1) % STEPS.length);
    }, 3600);
    return () => clearInterval(timer);
  }, [playing]);

  const current = STEPS[step];

  return (
    <div className="w-full max-w-4xl mx-auto rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100 bg-slate-50/70">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-pink-50 text-pink-600 border border-pink-200">
            <Sparkles className="w-3.5 h-3.5" />
            Instagram Automation Walkthrough
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5" />
            Meta Tech Partner
          </span>
        </div>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {playing ? "Pause" : "Auto-Play"}
        </button>
      </div>

      {/* Step Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 px-5 pt-4">
        {STEPS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              setStep(s.id);
              setPlaying(false);
            }}
            className={`text-left px-3 py-2 rounded-xl border text-xs transition cursor-pointer ${
              step === s.id
                ? "border-indigo-500 bg-indigo-50/70 text-indigo-900 font-bold"
                : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
            }`}
          >
            <div className="truncate">{s.badge}</div>
          </button>
        ))}
      </div>

      {/* Visual Stage (Light-mode CRM style) */}
      <div className="p-5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 min-h-[250px] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">{current.title}</h3>
            <span className="text-xs font-semibold text-slate-400">
              Step {step + 1} of {STEPS.length}
            </span>
          </div>

          {step === 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { user: "@rahul_k", text: "Comment: Price please?", ago: "2m ago" },
                { user: "@priya.m", text: "DM: Need demo today", ago: "6m ago" },
                { user: "@arjun_dev", text: "Comment: Details?", ago: "14m ago" },
              ].map((item, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{item.user}</span>
                    <span className="text-rose-500 font-semibold">{item.ago}</span>
                  </div>
                  <p className="text-xs text-slate-600">{item.text}</p>
                  <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600">
                    Unread • At Risk
                  </span>
                </div>
              ))}
            </div>
          )}

          {step === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
              <div className="p-3.5 rounded-xl bg-white border border-pink-200 space-y-1.5">
                <div className="text-[11px] font-bold text-pink-600 uppercase">Customer Comment</div>
                <div className="text-sm font-bold text-slate-900">"start"</div>
                <div className="text-[11px] text-slate-500">Matched keyword rule</div>
              </div>
              <div className="hidden md:flex justify-center">
                <ArrowRight className="w-6 h-6 text-indigo-500" />
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-indigo-200 space-y-1.5">
                <div className="text-[11px] font-bold text-indigo-600 uppercase flex items-center gap-1">
                  <MessageCircle className="w-3.5 h-3.5" /> Meta Chat Box Auto-Reply
                </div>
                <p className="text-xs text-slate-700">
                  "Hi! Thanks for reaching out. Share your phone number &amp; we'll connect you right away!"
                </p>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-500 uppercase">AI Phone Capture</div>
                <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-emerald-600" /> +91 98765 43210
                </div>
                <div className="text-[11px] text-emerald-700 font-semibold">Saved to SalesBuster CRM</div>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-amber-200 space-y-1.5">
                <div className="text-[11px] font-bold text-amber-600 uppercase">AI Urgency Score</div>
                <div className="text-sm font-bold text-amber-700 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-500" /> High Buying Urgency
                </div>
                <div className="text-[11px] text-slate-500">Detected: "need demo today"</div>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-indigo-200 space-y-1.5">
                <div className="text-[11px] font-bold text-indigo-600 uppercase">Auto-Assigned</div>
                <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-indigo-600" /> Rahul Verma
                </div>
                <div className="text-[11px] text-slate-500">Senior Sales Executive</div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-white border border-emerald-200 space-y-1.5">
                <div className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                  <CalendarCheck2 className="w-4 h-4" /> Auto-Scheduled Follow-Up
                </div>
                <div className="text-sm font-bold text-slate-900">Today • 4:00 PM • High Priority Call</div>
                <div className="text-xs text-slate-500">No lead ever goes cold</div>
              </div>
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> 100% Enquiries Captured
                  </div>
                  <div className="text-xs text-emerald-700 mt-1">
                    Comments &amp; DMs converted into CRM leads automatically.
                  </div>
                </div>
                {onConnectInstagram && (
                  <button
                    type="button"
                    onClick={onConnectInstagram}
                    className="px-3.5 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    Connect Instagram
                  </button>
                )}
              </div>
            </div>
          )}

          <p className="text-xs text-slate-600 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200">
            {current.caption}
          </p>
        </div>
      </div>
    </div>
  );
}
