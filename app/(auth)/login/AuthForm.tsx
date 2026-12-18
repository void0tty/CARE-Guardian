"use client";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/layout/BrandMark";
import { Ambient } from "@/components/shell/Ambient";
import { ThemeSwitch } from "@/components/shell/ThemeSwitch";

export function AuthForm({ setup }: { setup: boolean }) {
  const [name, setName] = useState(""); const [username, setU] = useState(""); const [password, setP] = useState(""); const [confirm, setC] = useState("");
  const [show, setShow] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (setup && password !== confirm) { setErr("Passwords do not match"); return; }
    setBusy(true);
    try {
      const r = await fetch(setup ? "/api/setup" : "/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, username, password }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(d.error || "Something went wrong"); setBusy(false); return; }
      location.href = "/";
    } catch { setErr("Cannot reach the server"); setBusy(false); }
  };
  return (
    <>
      <Ambient />
      <div className="auth-theme"><ThemeSwitch /></div>
      <main className="auth">
        <section className="auth-card glass" aria-labelledby="auth-h">
          <div className="auth-brand"><span className="sb-mark"><BrandMark size={20} /></span><strong>C.A.R.E</strong><span>Guardian</span></div>
          <h1 id="auth-h">{setup ? <>Set up your <em>care hub</em></> : <>Welcome <em>back</em></>}</h1>
          <p className="auth-sub">{setup ? "Create the owner account. You can add family members and caregivers afterwards." : "Sign in to see how the patient is doing."}</p>
          <form onSubmit={submit} noValidate>
            {setup && <label className="f"><span>Your name</span><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required autoFocus /></label>}
            <label className="f"><span>Username</span><input value={username} onChange={(e) => setU(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} required autoFocus={!setup} /></label>
            <label className="f"><span>Password</span>
              <div className="f-pw"><input type={show ? "text" : "password"} value={password} onChange={(e) => setP(e.target.value)} autoComplete={setup ? "new-password" : "current-password"} required />
                <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
            {setup && <label className="f"><span>Confirm password</span><input type={show ? "text" : "password"} value={confirm} onChange={(e) => setC(e.target.value)} autoComplete="new-password" required /></label>}
            {err && <p className="f-err" role="alert">{err}</p>}
            <button className="auth-go" disabled={busy || !username || !password}>{busy ? <Loader2 size={18} className="spin" /> : <>{setup ? "Create account" : "Sign in"}<ArrowRight size={18} /></>}</button>
          </form>
          <p className="auth-foot"><ShieldCheck size={14} /> Passwords are hashed on the server. Sessions last 14 days.</p>
        </section>
      </main>
    </>
  );
}
