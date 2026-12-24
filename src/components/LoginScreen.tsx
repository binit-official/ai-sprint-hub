import { useState } from "react";
import { motion } from "framer-motion";
import { Eye, EyeOff, Lock, LogIn, ShieldCheck, User } from "lucide-react";
import { verifyLogin } from "../lib/auth";
import type { PartnerId } from "../types";

interface Props {
  passwordHashes: Record<PartnerId, string>;
  onLogin: (user: PartnerId) => void;
}

export function LoginScreen({ passwordHashes, onLogin }: Props) {
  const [userId, setUserId] = useState("binit");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await verifyLogin(userId, password, passwordHashes);
      if (!res.ok || !res.user) {
        setError(res.error || "Login failed.");
        return;
      }
      onLogin(res.user);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28 }}
        className="hero-glow w-full max-w-md rounded-2xl p-7 space-y-6"
      >
        {/* Brand */}
        <div className="text-center space-y-2.5">
          <div
            className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center font-extrabold text-base text-white shadow-xl"
            style={{ background: "linear-gradient(135deg,#38bdf8,#6366f1,#a855f7)" }}
          >
            BA
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">AI Sprint Hub</h1>
          <p className="text-xs text-[var(--text-muted)]">
            Binit × Arman · 33-Day AI Engineer Sprint<br />
            Sign in with your personal ID to unlock your own checklist &amp; peer checks.
          </p>
        </div>

        {/* Quick ID pills */}
        <div className="grid grid-cols-2 gap-2">
          {(["binit", "arman"] as PartnerId[]).map((pid) => {
            const active = userId.trim().toLowerCase() === pid;
            const isB = pid === "binit";
            return (
              <button
                key={pid}
                type="button"
                onClick={() => { setUserId(pid); setError(""); }}
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition border"
                style={
                  active
                    ? {
                        background: isB ? "var(--binit-soft)" : "var(--arman-soft)",
                        borderColor: isB ? "var(--binit)" : "var(--arman)",
                        color: isB ? "var(--binit)" : "var(--arman)"
                      }
                    : {
                        background: "var(--surface-2)",
                        borderColor: "var(--border)",
                        color: "var(--text-muted)"
                      }
                }
              >
                <span className="w-2 h-2 rounded-full" style={{ background: isB ? "var(--binit)" : "var(--arman)" }} />
                {isB ? "Binit" : "Arman"}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Partner ID</label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-faint)]" />
              <input
                className="input-ui pl-9 text-sm"
                placeholder="binit or arman"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-faint)]" />
              <input
                className="input-ui pl-9 pr-10 text-sm"
                type={showPw ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                autoFocus
                required
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="p-1 absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-faint)] hover:text-[var(--text)] cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="text-xs font-semibold px-3 py-2 rounded-lg" style={{ background: "var(--rose-soft)", color: "var(--rose)", border: "1px solid rgba(251,113,133,0.35)" }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="btn-brand w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
          >
            <LogIn className="w-4 h-4" /> {busy ? "Checking…" : "Enter My Workspace"}
          </button>
        </form>

        <div className="surface-inset p-3 text-[11px] text-[var(--text-muted)] space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-[var(--text)]">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--green)]" /> Account Privacy Rules
          </div>
          <p className="leading-snug">
            You can <b>view</b> everything, <b>edit only your own</b> checklists/notes/proofs, mark <b>your partner&apos;s</b> items as Understood / Not Yet, and post freely on the <b>Shared Slate</b>.
          </p>
          <p className="text-[10.5px] text-[var(--text-faint)] pt-0.5">
            Starter passwords: <code className="font-mono">binit2026</code> / <code className="font-mono">arman2026</code> — change yours anytime inside Sync &amp; Settings.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
