"use client";

import { useState, useEffect } from "react";
import {
  X, Plus, Pencil, Trash2, Eye, EyeOff, ShieldCheck,
  Users, Check, AlertCircle, KeyRound, ClipboardList,
  LogIn, LogOut, UserPlus, UserCog, UserX, Lock
} from "lucide-react";
import {
  authService, User, UserRole, SessionUser,
  ROLE_LABEL, ROLE_COLOR, PERMISSIONS,
  MenuKey, MENU_LABEL, DEFAULT_MENU_VISIBILITY,
  AuditEntry
} from "@/lib/auth";

interface Props {
  currentUserId: string;
  onClose: () => void;
  /** Jika diisi, langsung buka view ganti password untuk user yang sedang login */
  defaultView?: "list" | "passwordSelf";
  selfUser?: SessionUser;
}

type ViewMode = "list" | "add" | "edit" | "password" | "audit";

const EMPTY_FORM = {
  nama: "",
  username: "",
  password: "",
  confirmPassword: "",
  role: "viewer" as UserRole,
  aktif: true,
  menuVisibility: { ...DEFAULT_MENU_VISIBILITY } as Record<MenuKey, boolean>,
};

export default function ManajemenUser({ currentUserId, onClose, defaultView, selfUser }: Props) {
  const [users, setUsers] = useState<User[]>([]);
  const [view, setView] = useState<ViewMode>(defaultView === "passwordSelf" ? "password" : "list");
  const [selected, setSelected] = useState<User | null>(() => {
    // Jika mode ganti password diri sendiri, set selected dari selfUser
    if (defaultView === "passwordSelf" && selfUser) {
      return {
        id: selfUser.id, nama: selfUser.nama, username: selfUser.username,
        password: "", role: selfUser.role, createdAt: "", aktif: true
      };
    }
    return null;
  });
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  // Change password
  const [pwForm, setPwForm] = useState({ oldPw: "", newPw: "", confirmPw: "" });
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const reload = () => setUsers(authService.getAllUsers());

  useEffect(() => { reload(); }, []);

  const showSuccessMsg = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(""), 3000);
  };

  const resetForm = () => {
    setForm({ ...EMPTY_FORM });
    setError("");
    setShowPw(false);
    setShowConfirm(false);
  };

  const openAdd = () => { resetForm(); setSelected(null); setView("add"); };
  const openEdit = (u: User) => {
    setSelected(u);
    // Gabungkan default dengan pengaturan yang sudah tersimpan
    const merged = { ...DEFAULT_MENU_VISIBILITY, ...(u.menuVisibility ?? {}) } as Record<MenuKey, boolean>;
    setForm({ nama: u.nama, username: u.username, password: "", confirmPassword: "", role: u.role, aktif: u.aktif, menuVisibility: merged });
    setError("");
    setShowPw(false);
    setView("edit");
  };
  const openPassword = (u: User) => {
    setSelected(u);
    setPwForm({ oldPw: "", newPw: "", confirmPw: "" });
    setError("");
    setView("password");
  };

  const handleSave = async () => {
    setError("");
    if (!form.nama.trim()) { setError("Nama wajib diisi"); return; }
    if (!form.username.trim()) { setError("Username wajib diisi"); return; }
    if (view === "add" && !form.password) { setError("Password wajib diisi untuk user baru"); return; }
    if (view === "add" && form.password !== form.confirmPassword) { setError("Konfirmasi password tidak cocok"); return; }
    if (form.password && form.password.length < 6) { setError("Password minimal 6 karakter"); return; }

    try {
      if (view === "add") {
        await authService.createUser({
          nama: form.nama.trim(),
          username: form.username.trim(),
          password: form.password,
          role: form.role,
          aktif: form.aktif,
          menuVisibility: form.role === "admin" ? undefined : form.menuVisibility,
        });
        showSuccessMsg(`User "${form.nama}" berhasil ditambahkan`);
      } else if (view === "edit" && selected) {
        const updates: Partial<User> = {
          nama: form.nama.trim(),
          username: form.username.trim(),
          role: form.role,
          aktif: form.aktif,
          menuVisibility: form.role === "admin" ? undefined : form.menuVisibility,
        };
        if (form.password) updates.password = form.password;
        authService.updateUser(selected.id, updates);
        showSuccessMsg(`User "${form.nama}" berhasil diperbarui`);
      }
      reload();
      setView("list");
      resetForm();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan user");
    }
  };

  const handleDelete = (id: string) => {
    try {
      authService.deleteUser(id);
      setDeleteConfirm(null);
      reload();
      showSuccessMsg("User berhasil dihapus");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal menghapus user");
      setDeleteConfirm(null);
    }
  };

  const handleChangePassword = async () => {
    setError("");
    if (!pwForm.oldPw) { setError("Password lama wajib diisi"); return; }
    if (!pwForm.newPw) { setError("Password baru wajib diisi"); return; }
    if (pwForm.newPw.length < 6) { setError("Password baru minimal 6 karakter"); return; }
    if (pwForm.newPw !== pwForm.confirmPw) { setError("Konfirmasi password tidak cocok"); return; }
    try {
      await authService.changePassword(selected!.id, pwForm.oldPw, pwForm.newPw);
      showSuccessMsg("Password berhasil diubah");
      setView("list");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal mengubah password");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">

        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4 rounded-t-2xl flex-shrink-0"
          style={{ background: "var(--hospital-blue)" }}
        >
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-white" />
            <div>
              <p className="text-white font-bold text-base leading-tight">Manajemen User</p>
              <p className="text-white/60 text-xs">
                {view === "list" && `${users.length} user terdaftar`}
                {view === "add" && "Tambah user baru"}
                {view === "edit" && `Edit: ${selected?.nama}`}
                {view === "password" && `Ganti password: ${selected?.nama}`}
                {view === "audit" && "Riwayat aktivitas sistem"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {view !== "list" && (
              <button
                onClick={() => { setView("list"); setError(""); }}
                className="text-white/70 hover:text-white text-xs px-2 py-1 rounded bg-white/10 hover:bg-white/20 transition-colors"
              >
                Kembali
              </button>
            )}
            <button onClick={onClose} className="text-white/80 hover:text-white transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Success banner */}
        {success && (
          <div className="flex items-center gap-2 px-6 py-2.5 bg-emerald-50 border-b border-emerald-100 text-xs font-medium text-emerald-700 flex-shrink-0">
            <Check className="w-3.5 h-3.5" />
            {success}
          </div>
        )}

        <div className="overflow-y-auto flex-1 p-6">

          {/* ── LIST VIEW ── */}
          {view === "list" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-foreground">Daftar Pengguna</p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setView("audit")}
                    className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-muted-foreground border border-border rounded-lg hover:bg-secondary transition-colors"
                  >
                    <ClipboardList className="w-3.5 h-3.5" />
                    Audit Log
                  </button>
                  <button
                    onClick={openAdd}
                    className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white rounded-lg transition-colors hover:opacity-90"
                    style={{ background: "var(--hospital-blue)" }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah User
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                  {error}
                </div>
              )}

              <div className="space-y-2">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-colors ${
                      u.id === currentUserId
                        ? "border-primary/30 bg-primary/5"
                        : "border-border bg-background hover:bg-secondary/30"
                    }`}
                  >
                    {/* Avatar */}
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-white text-sm font-bold"
                      style={{ background: ROLE_COLOR[u.role] }}
                    >
                      {u.nama.charAt(0).toUpperCase()}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-foreground">{u.nama}</p>
                        {u.id === currentUserId && (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium">Anda</span>
                        )}
                        {!u.aktif && (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-destructive/10 text-destructive font-medium">Nonaktif</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="text-xs text-muted-foreground font-mono">{u.username}</p>
                        <span
                          className="text-xs px-1.5 py-0.5 rounded-full text-white font-medium"
                          style={{ background: ROLE_COLOR[u.role] }}
                        >
                          {ROLE_LABEL[u.role]}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        onClick={() => openPassword(u)}
                        title="Ganti Password"
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                      >
                        <KeyRound className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => openEdit(u)}
                        title="Edit"
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {u.id !== currentUserId && (
                        deleteConfirm === u.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleDelete(u.id)}
                              className="text-xs px-2 py-1 rounded bg-destructive text-white font-medium hover:bg-destructive/90 transition-colors"
                            >
                              Hapus
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(null)}
                              className="text-xs px-2 py-1 rounded bg-secondary text-foreground font-medium hover:bg-secondary/80 transition-colors"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDeleteConfirm(u.id)}
                            title="Hapus"
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Permission table */}
              <div className="mt-6 pt-4 border-t border-border">
                <p className="text-xs font-semibold text-muted-foreground mb-3">Ringkasan Hak Akses</p>
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-secondary/50">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Fitur</th>
                        {(["admin", "manajer", "viewer"] as UserRole[]).map((r) => (
                          <th key={r} className="px-3 py-2 text-center font-semibold" style={{ color: ROLE_COLOR[r] }}>
                            {ROLE_LABEL[r]}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {([
                        ["Tambah Pegawai", "canAdd"],
                        ["Edit Pegawai", "canEdit"],
                        ["Hapus Pegawai", "canDelete"],
                        ["Import Data", "canImport"],
                        ["Upload Dokumen", "canUpload"],
                        ["Kelola Ruangan", "canManageRuangan"],
                        ["Setup Sheets", "canSetupSheets"],
                        ["Kelola User", "canManageUsers"],
                      ] as [string, keyof typeof PERMISSIONS.admin][]).map(([label, key]) => (
                        <tr key={key} className="hover:bg-secondary/20 transition-colors">
                          <td className="px-3 py-2 text-foreground">{label}</td>
                          {(["admin", "manajer", "viewer"] as UserRole[]).map((r) => (
                            <td key={r} className="px-3 py-2 text-center">
                              {PERMISSIONS[r][key]
                                ? <Check className="w-3.5 h-3.5 text-emerald-500 mx-auto" />
                                : <span className="text-muted-foreground/40">—</span>
                              }
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ── ADD / EDIT FORM ── */}
          {(view === "add" || view === "edit") && (
            <div className="space-y-4 max-w-md mx-auto">
              {error && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                  {error}
                </div>
              )}

              {/* Nama */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">Nama Lengkap</label>
                <input
                  type="text"
                  value={form.nama}
                  onChange={(e) => setForm((f) => ({ ...f, nama: e.target.value }))}
                  placeholder="Nama lengkap pengguna"
                  className="w-full px-3 py-2.5 text-sm border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              {/* Username */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">Username</label>
                <input
                  type="text"
                  value={form.username}
                  onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                  placeholder="username (untuk login)"
                  className="w-full px-3 py-2.5 text-sm border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary font-mono"
                />
              </div>

              {/* Password (opsional saat edit) */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">
                  Password {view === "edit" && <span className="font-normal text-muted-foreground">(kosongkan jika tidak ingin mengubah)</span>}
                </label>
                <div className="relative">
                  <input
                    type={showPw ? "text" : "password"}
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    placeholder={view === "add" ? "Minimal 6 karakter" : "Password baru (opsional)"}
                    className="w-full pr-10 px-3 py-2.5 text-sm border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <button type="button" onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" tabIndex={-1}>
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Konfirmasi password */}
              {(view === "add" || form.password) && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground block">Konfirmasi Password</label>
                  <div className="relative">
                    <input
                      type={showConfirm ? "text" : "password"}
                      value={form.confirmPassword}
                      onChange={(e) => setForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                      placeholder="Ulangi password"
                      className="w-full pr-10 px-3 py-2.5 text-sm border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <button type="button" onClick={() => setShowConfirm((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" tabIndex={-1}>
                      {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {/* Role */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">Level Akses</label>
                <div className="grid grid-cols-3 gap-2">
                  {(["admin", "manajer", "viewer"] as UserRole[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, role: r }))}
                      className={`px-3 py-2.5 rounded-lg text-xs font-semibold border-2 transition-all text-center ${
                        form.role === r ? "text-white border-transparent" : "bg-background border-border text-foreground hover:border-primary/40"
                      }`}
                      style={form.role === r ? { background: ROLE_COLOR[r], borderColor: ROLE_COLOR[r] } : {}}
                    >
                      {ROLE_LABEL[r]}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground px-1">
                  {form.role === "admin" && "Akses penuh termasuk kelola user dan konfigurasi"}
                  {form.role === "manajer" && "Dapat tambah, edit, import, dan upload dokumen"}
                  {form.role === "viewer" && "Hanya dapat melihat dan mendownload data"}
                </p>
              </div>

              {/* Kontrol visibilitas menu — hanya untuk non-admin */}
              {form.role !== "admin" && (
                <div className="space-y-2">
                  <div>
                    <p className="text-xs font-semibold text-foreground">Tampilkan Menu</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Pilih menu mana yang terlihat oleh user ini di navbar
                    </p>
                  </div>
                  <div className="rounded-lg border border-border overflow-hidden divide-y divide-border">
                    {(Object.entries(MENU_LABEL) as [MenuKey, string][]).map(([key, label]) => {
                      const enabled = form.menuVisibility?.[key] ?? true;
                      return (
                        <div key={key} className="flex items-center justify-between px-4 py-2.5 bg-background hover:bg-secondary/20 transition-colors">
                          <p className="text-xs font-medium text-foreground">{label}</p>
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({
                              ...f,
                              menuVisibility: { ...f.menuVisibility, [key]: !enabled }
                            }))}
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors flex-shrink-0 ${
                              enabled ? "bg-emerald-500" : "bg-muted"
                            }`}
                            aria-label={`Toggle ${label}`}
                          >
                            <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform shadow-sm ${enabled ? "translate-x-4.5" : "translate-x-0.5"}`} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Status aktif */}
              <div className="flex items-center justify-between px-4 py-3 rounded-lg border border-border bg-secondary/30">
                <div>
                  <p className="text-sm font-medium text-foreground">Status Akun</p>
                  <p className="text-xs text-muted-foreground">{form.aktif ? "Akun aktif, dapat login" : "Akun nonaktif, tidak dapat login"}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, aktif: !f.aktif }))}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    form.aktif ? "bg-emerald-500" : "bg-muted"
                  }`}
                >
                  <span className={`inline-block h-4 w-4 rounded-full bg-white transition-transform shadow ${form.aktif ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => { setView("list"); resetForm(); }}
                  className="flex-1 py-2.5 text-sm font-medium text-foreground bg-secondary rounded-lg hover:bg-secondary/80 transition-colors"
                >
                  Batal
                </button>
                <button
                  onClick={handleSave}
                  className="flex-1 py-2.5 text-sm font-bold text-white rounded-lg transition-colors hover:opacity-90"
                  style={{ background: "var(--hospital-blue)" }}
                >
                  {view === "add" ? "Tambah User" : "Simpan Perubahan"}
                </button>
              </div>
            </div>
          )}

          {/* ── CHANGE PASSWORD ── */}
          {view === "password" && (
            <div className="space-y-4 max-w-md mx-auto">
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-secondary/50 border border-border">
                <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold"
                  style={{ background: ROLE_COLOR[selected?.role || "viewer"] }}>
                  {selected?.nama.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{selected?.nama}</p>
                  <p className="text-xs text-muted-foreground font-mono">{selected?.username}</p>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                  {error}
                </div>
              )}

              {[
                { label: "Password Lama", key: "oldPw", show: showOld, toggle: () => setShowOld((v) => !v) },
                { label: "Password Baru", key: "newPw", show: showNew, toggle: () => setShowNew((v) => !v) },
                { label: "Konfirmasi Password Baru", key: "confirmPw", show: showNew, toggle: () => setShowNew((v) => !v) },
              ].map(({ label, key, show, toggle }) => (
                <div key={key} className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground block">{label}</label>
                  <div className="relative">
                    <input
                      type={show ? "text" : "password"}
                      value={pwForm[key as keyof typeof pwForm]}
                      onChange={(e) => setPwForm((f) => ({ ...f, [key]: e.target.value }))}
                      placeholder={label}
                      className="w-full pr-10 px-3 py-2.5 text-sm border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <button type="button" onClick={toggle}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" tabIndex={-1}>
                      {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              ))}

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => { setView("list"); setError(""); }}
                  className="flex-1 py-2.5 text-sm font-medium text-foreground bg-secondary rounded-lg hover:bg-secondary/80 transition-colors"
                >
                  Batal
                </button>
                <button
                  onClick={handleChangePassword}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-sm font-bold text-white rounded-lg transition-colors hover:opacity-90"
                  style={{ background: "var(--hospital-blue)" }}
                >
                  <ShieldCheck className="w-4 h-4" />
                  Ubah Password
                </button>
              </div>
            </div>
          )}
          {/* ── AUDIT LOG VIEW ── */}
          {view === "audit" && (() => {
            const log = authService.getAuditLog();
            const actionIcon: Record<string, React.ReactNode> = {
              LOGIN:           <LogIn className="w-3.5 h-3.5 text-emerald-500" />,
              LOGOUT:          <LogOut className="w-3.5 h-3.5 text-muted-foreground" />,
              CREATE_USER:     <UserPlus className="w-3.5 h-3.5 text-blue-500" />,
              UPDATE_USER:     <UserCog className="w-3.5 h-3.5 text-amber-500" />,
              DELETE_USER:     <UserX className="w-3.5 h-3.5 text-destructive" />,
              CHANGE_PASSWORD: <Lock className="w-3.5 h-3.5 text-purple-500" />,
            };
            return (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-foreground">Audit Log Aktivitas</p>
                  <button onClick={() => setView("list")}
                    className="text-xs text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-lg border border-border hover:bg-secondary transition-colors">
                    Kembali
                  </button>
                </div>
                {log.length === 0 ? (
                  <div className="text-center py-10 text-sm text-muted-foreground">
                    Belum ada aktivitas tercatat.
                  </div>
                ) : (
                  <div className="rounded-xl border border-border overflow-hidden divide-y divide-border">
                    {log.map((entry: AuditEntry) => (
                      <div key={entry.id} className="flex items-start gap-3 px-4 py-3 bg-card hover:bg-secondary/20 transition-colors">
                        <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center flex-shrink-0 mt-0.5">
                          {actionIcon[entry.action] ?? <ClipboardList className="w-3.5 h-3.5 text-muted-foreground" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-semibold text-foreground">{entry.userName}</span>
                            <span className="text-xs text-muted-foreground">{entry.action.replace(/_/g, " ")}</span>
                            {entry.target && (
                              <span className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded text-muted-foreground">{entry.target}</span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {new Date(entry.timestamp).toLocaleString("id-ID", {
                              day: "2-digit", month: "short", year: "numeric",
                              hour: "2-digit", minute: "2-digit"
                            })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

        </div>
      </div>
    </div>
  );
}
