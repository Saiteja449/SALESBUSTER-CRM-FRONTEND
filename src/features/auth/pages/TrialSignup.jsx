import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../../../shared/lib/constants.js";

export default function TrialSignup() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ phone: "", name: "", companyName: "", email: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const { data } = await axios.post(`${API_BASE_URL}/auth/trial-signup`, {
        ...form,
        phone: form.phone.replace(/\D/g, "").slice(-10),
      });
      if (!data?.success) throw new Error(data?.message || "Could not create your trial workspace.");
      setEmailSent(Boolean(data.emailSent));
      setCreated(true);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Could not create your trial workspace.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 sm:py-16">
      <section className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-6 shadow-xl sm:p-9">
        <a href="https://salesbuster.ai/#/pricing" className="text-sm font-bold text-blue-700">SalesBuster</a>
        <div className="mt-5 rounded-2xl bg-emerald-50 p-4 text-emerald-950">
          <p className="text-xs font-black uppercase tracking-wider">Free for 3 days · No card required</p>
          <h1 className="mt-1 text-2xl font-black">Start your CRM trial</h1>
          <p className="mt-2 text-sm">Try the core CRM with up to 2 seats and 50 leads. Paid add-ons are available after you choose a quarterly or yearly plan.</p>
        </div>

        {created ? (
          <div className="mt-6 rounded-2xl bg-emerald-50 p-5 text-center">
            <h2 className="text-lg font-black text-emerald-950">Your trial workspace is ready</h2>
            <p className="mt-2 text-sm text-emerald-900">{emailSent ? `We sent your login details to ${form.email.trim().toLowerCase()}.` : "We could not send your login email. Please contact info@salesbuster.ai for help."}</p>
            {emailSent && <button type="button" onClick={() => navigate("/login")} className="mt-4 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white">Go to sign in</button>}
          </div>
        ) : <form className="mt-6 space-y-4" onSubmit={submit}>
          <div><label className="mb-1 block text-xs font-bold text-slate-700">Mobile number</label><input required type="tel" inputMode="numeric" autoComplete="tel" value={form.phone} onChange={set("phone")} placeholder="10-digit mobile number" className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm" /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="mb-1 block text-xs font-bold text-slate-700">Your name</label><input required value={form.name} onChange={set("name")} className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm" /></div>
            <div><label className="mb-1 block text-xs font-bold text-slate-700">Business name</label><input required value={form.companyName} onChange={set("companyName")} className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm" /></div>
          </div>
          <div><label className="mb-1 block text-xs font-bold text-slate-700">Work email</label><input required type="email" autoComplete="email" value={form.email} onChange={set("email")} className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm" /></div>
          {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
          <button disabled={submitting} className="w-full rounded-xl bg-blue-700 px-5 py-3.5 text-sm font-black text-white disabled:opacity-50">{submitting ? "Creating your workspace…" : "Start free 3-day trial"}</button>
        </form>}
        <p className="mt-5 text-center text-xs text-slate-500">Already have an account? <button type="button" onClick={() => navigate("/login")} className="font-bold text-blue-700">Sign in</button></p>
      </section>
    </main>
  );
}
