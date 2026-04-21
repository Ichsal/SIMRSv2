"use client";

import { useState } from "react";
import { Hospital, Eye, EyeOff, Lock, User, ShieldCheck } from "lucide-react";
import { authService, SessionUser, ROLE_LABEL, ROLE_COLOR } from "@/lib/auth";

interface Props {
  onLogin: (session: SessionUser) => void;
}

export default function LoginPage({ onLogin }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError("Username dan password wajib diisi");
      return;
    }
    setLoading(true);
    setError("");
    const session = await authService.login(username.trim(), password);
    if (!session) {
      setError("Username atau password salah, atau akun tidak aktif");
      setLoading(false);
      return;
    }
    setLoading(false);
    onLogin(session);
  };

  return (
    <div className="min-h-screen flex" style={{ background: "var(--hospital-navy)" }}>

      {/* LEFT PANEL — branding */}
      <div
        className="hidden lg:flex flex-col justify-between w-[420px] flex-shrink-0 p-12 relative overflow-hidden"
        style={{ background: "var(--hospital-blue)" }}
      >
        {/* Geometric decorations */}
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full opacity-10"
          style={{ background: "white", transform: "translate(30%, -30%)" }} />
        <div className="absolute bottom-0 left-0 w-80 h-80 rounded-full opacity-10"
          style={{ background: "white", transform: "translate(-40%, 40%)" }} />

        {/* Logo */}
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-12">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center border border-white/20">
              <Hospital className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-white font-bold text-sm leading-none">SIMRS Pegawai</p>
              <p className="text-white/60 text-xs mt-0.5">Rumah Sakit</p>
            </div>
          </div>

          <h2 className="text-white text-3xl font-bold leading-snug text-balance mb-4">
            Manajemen Kepegawaian Rumah Sakit
          </h2>
          <p className="text-white/70 text-sm leading-relaxed">
            Kelola data seluruh pegawai, dokumen, dan unit kerja dalam satu platform yang aman dan terintegrasi.
          </p>
        </div>

        {/* Feature list */}
        <div className="relative z-10 space-y-3">
          {[
            { icon: "01", label: "Manajemen data pegawai terpusat" },
            { icon: "02", label: "Dokumen digital terintegrasi Google Drive" },
            { icon: "03", label: "Multi-level akses pengguna" },
          ].map((f) => (
            <div key={f.icon} className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 border border-white/10">
                <span className="text-white/80 text-xs font-mono font-bold">{f.icon}</span>
              </div>
              <p className="text-white/80 text-sm">{f.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* RIGHT PANEL — form */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-sm">

          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "var(--hospital-blue)" }}>
              <Hospital className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-foreground font-bold text-sm leading-none">SIMRS Pegawai</p>
              <p className="text-muted-foreground text-xs">Sistem Manajemen Kepegawaian</p>
            </div>
          </div>

          <div className="mb-8">
            <h1 className="text-2xl font-bold text-foreground tracking-tight">Selamat datang</h1>
            <p className="text-muted-foreground text-sm mt-1">Masuk untuk melanjutkan ke dashboard</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground block">Username</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => { setUsername(e.target.value); setError(""); }}
                  placeholder="Masukkan username"
                  autoComplete="username"
                  className="w-full pl-10 pr-4 py-3 text-sm border border-border rounded-xl bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all shadow-sm"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground block">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(""); }}
                  placeholder="Masukkan password"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-12 py-3 text-sm border border-border rounded-xl bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-0.5"
                  tabIndex={-1}
                  aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Error message */}
            {error && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-destructive/8 border border-destructive/20">
                <ShieldCheck className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                <p className="text-sm text-destructive font-medium">{error}</p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 text-sm font-semibold text-white rounded-xl transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-md hover:shadow-lg hover:brightness-110"
              style={{ background: "var(--hospital-blue)" }}
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Memverifikasi...
                </>
              ) : (
                "Masuk ke Sistem"
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-muted-foreground">Level Akses</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Role badges */}
          <div className="grid grid-cols-3 gap-2">
            {(["admin", "manajer", "viewer"] as const).map((role) => (
              <div key={role}
                className="flex flex-col items-center gap-1.5 px-2 py-3 rounded-xl border border-border bg-card/80 text-center"
              >
                <div className="w-2 h-2 rounded-full" style={{ background: ROLE_COLOR[role] }} />
                <p className="text-xs font-semibold text-foreground leading-none">{ROLE_LABEL[role]}</p>
                <p className="text-xs text-muted-foreground leading-snug">
                  {role === "admin" && "Akses penuh"}
                  {role === "manajer" && "Edit & upload"}
                  {role === "viewer" && "Hanya lihat"}
                </p>
              </div>
            ))}
          </div>

          <p className="text-xs text-muted-foreground text-center mt-6">
            Login default&nbsp;&nbsp;
            <span className="font-mono font-semibold text-foreground">admin</span>
            {" / "}
            <span className="font-mono font-semibold text-foreground">admin123</span>
          </p>
        </div>
      </div>
    </div>
  );
}
