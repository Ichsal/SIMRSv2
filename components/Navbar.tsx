"use client";

import {
  Hospital, Menu, X, CloudUpload, DoorOpen, FileSpreadsheet,
  Database, Wifi, WifiOff, LogOut, Users, ChevronDown, KeyRound,
  TrendingUp, CalendarClock, HardDriveDownload,
  Folder
} from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { SessionUser, ROLE_LABEL, ROLE_COLOR, PERMISSIONS, authService } from "@/lib/auth";

interface Props {
  session: SessionUser;
  onLogout: () => void;
  onOpenUpload?: () => void;
  onOpenRuangan?: () => void;
  onOpenImport?: () => void;
  onOpenSetup?: () => void;
  onOpenUsers?: () => void;
  onOpenBulkDocs?: () => void;
  onChangePassword?: () => void;
  onOpenKGB?: () => void;
  onOpenAbsensi?: () => void;
  onOpenExport?: () => void;
  isConnected?: boolean;
  kgbJatuhTempo?: number;
  absensiMenunggu?: number;
}

export default function Navbar({
  session,
  onLogout,
  onOpenUpload,
  onOpenRuangan,
  onOpenImport,
  onOpenSetup,
  onOpenUsers,
  onChangePassword,
  onOpenKGB,
  onOpenAbsensi,
  onOpenExport,
  isConnected,
  kgbJatuhTempo = 0,
  absensiMenunggu = 0,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [userDropdown, setUserDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const perms = PERMISSIONS[session.role];

  // Cek visibilitas menu berdasarkan pengaturan per-user
  const canSee = (key: Parameters<typeof authService.isMenuVisible>[1]) =>
    authService.isMenuVisible(session, key);

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setUserDropdown(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);





  function onOpenBulkDocs(event: MouseEvent<HTMLButtonElement, MouseEvent>): void {
    throw new Error("Function not implemented.");
  }

  return (
    <header
      className="sticky top-0 z-50 w-full border-b border-white/10"
      style={{ background: "var(--hospital-navy)" }}
    >
      <div className="max-w-screen-xl mx-auto px-5 flex items-center justify-between h-14">

        {/* Logo & Title */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg border border-white/15"
            style={{ background: "var(--hospital-blue)" }}>
            <Hospital className="w-4.5 h-4.5 text-white" />
          </div>
          <div className="leading-tight">
            <p className="text-white font-semibold text-sm leading-none tracking-tight">SIMRS Pegawai</p>
            <p className="text-white/45 text-xs mt-0.5 hidden sm:block">Manajemen Kepegawaian</p>
          </div>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-0.5">

          {/* KGB */}
          {canSee("kgb") && (
            <button onClick={onOpenKGB}
              className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-white/10 hover:bg-white/15 transition-all">
              <TrendingUp className="w-3.5 h-3.5" />
              KGB
              {kgbJatuhTempo > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 flex items-center justify-center bg-amber-400 text-[10px] font-bold text-white rounded-full">
                  {kgbJatuhTempo}
                </span>
              )}
            </button>
          )}

          {/* Absensi */}
          {canSee("absensi") && (
            <button onClick={onOpenAbsensi}
              className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-white/10 hover:bg-white/15 transition-all">
              <CalendarClock className="w-3.5 h-3.5" />
              Cuti &amp; Izin
              {absensiMenunggu > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 flex items-center justify-center bg-red-400 text-[10px] font-bold text-white rounded-full">
                  {absensiMenunggu}
                </span>
              )}
            </button>
          )}

          {perms.canManageRuangan && canSee("ruangan") && (
            <button onClick={onOpenRuangan}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white/70 hover:text-white hover:bg-white/8 transition-all">
              <DoorOpen className="w-3.5 h-3.5" />
              Ruangan
            </button>
          )}
          {perms.canImport && canSee("import") && (
            <button onClick={onOpenImport}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white/70 hover:text-white hover:bg-white/8 transition-all">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Import
            </button>
          )}
          {perms.canUpload && canSee("upload") && (
            <>
              <button onClick={onOpenUpload}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white/70 hover:text-white hover:bg-white/8 transition-all">
                <CloudUpload className="w-3.5 h-3.5" />
                Upload
              </button>
              {onOpenBulkDocs && (
                <button onClick={onOpenBulkDocs}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white/70 hover:text-white hover:bg-white/8 transition-all">
                  <Folder className="w-3.5 h-3.5" />
                  Bulk Docs
                </button>
              )}
            </>
          )}

          {/* Export / Backup */}
          {perms.canImport && canSee("import") && onOpenExport && (
            <button onClick={onOpenExport}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white/70 hover:text-white hover:bg-white/8 transition-all">
              <HardDriveDownload className="w-3.5 h-3.5" />
              Export
            </button>
          )}

          {/* Sheets pill */}
          {perms.canSetupSheets && canSee("setup_sheets") && (
            <>
              <div className="w-px h-4 bg-white/15 mx-2" />
              <button
                onClick={onOpenSetup}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border"
                style={{
                  background: isConnected ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)",
                  borderColor: isConnected ? "rgba(34,197,94,0.3)" : "rgba(239,68,68,0.3)",
                  color: isConnected ? "rgb(134,239,172)" : "rgb(252,165,165)",
                }}
                title={isConnected ? "Terhubung ke Google Sheets" : "Klik untuk setup"}
              >
                {isConnected
                  ? <Wifi className="w-3.5 h-3.5" />
                  : <WifiOff className="w-3.5 h-3.5" />}
                <Database className="w-3.5 h-3.5" />
                {isConnected ? "Terhubung" : "Setup Sheets"}
              </button>
            </>
          )}

          <div className="w-px h-4 bg-white/15 mx-2" />

          {/* User dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setUserDropdown((v) => !v)}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg transition-all hover:bg-white/8 group"
            >
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0 ring-1 ring-white/10"
                style={{ background: ROLE_COLOR[session.role] }}
              >
                {session.nama.charAt(0).toUpperCase()}
              </div>
              <div className="text-left leading-tight hidden lg:block">
                <p className="text-white text-xs font-semibold leading-none">{session.nama}</p>
                <p className="text-white/45 text-xs mt-0.5">{ROLE_LABEL[session.role]}</p>
              </div>
              <ChevronDown className={`w-3.5 h-3.5 text-white/40 group-hover:text-white/70 transition-all ${userDropdown ? "rotate-180" : ""}`} />
            </button>

            {userDropdown && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-card border border-border rounded-xl shadow-2xl py-1.5 z-50 ring-1 ring-black/5">
                <div className="px-4 py-3 border-b border-border">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                      style={{ background: ROLE_COLOR[session.role] }}>
                      {session.nama.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{session.nama}</p>
                      <p className="text-xs text-muted-foreground font-mono">{session.username}</p>
                    </div>
                  </div>
                  <span
                    className="inline-flex items-center mt-2 text-xs px-2 py-0.5 rounded-md text-white font-medium"
                    style={{ background: ROLE_COLOR[session.role] }}
                  >
                    {ROLE_LABEL[session.role]}
                  </span>
                </div>
                <div className="py-1">
                  {perms.canManageUsers && (
                    <button onClick={() => { setUserDropdown(false); onOpenUsers?.(); }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-foreground hover:bg-secondary transition-colors text-left">
                      <Users className="w-4 h-4 text-muted-foreground" />
                      Kelola Pengguna
                    </button>
                  )}
                  <button onClick={() => { setUserDropdown(false); onChangePassword?.(); }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-foreground hover:bg-secondary transition-colors text-left">
                    <KeyRound className="w-4 h-4 text-muted-foreground" />
                    Ganti Password
                  </button>
                  <div className="border-t border-border mt-1 pt-1">
                    <button onClick={() => { setUserDropdown(false); onLogout(); }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-destructive hover:bg-destructive/8 transition-colors text-left font-medium">
                      <LogOut className="w-4 h-4" />
                      Keluar
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* Mobile Toggle */}
        <button className="md:hidden text-white/70 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
          onClick={() => setMenuOpen((v) => !v)} aria-label="Toggle menu">
          {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-white/10 px-4 pb-4 pt-2 space-y-0.5"
          style={{ background: "var(--hospital-navy)" }}>
          <div className="flex items-center gap-3 px-3 py-3 mb-1">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold"
              style={{ background: ROLE_COLOR[session.role] }}>
              {session.nama.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-white text-sm font-semibold leading-none">{session.nama}</p>
              <p className="text-white/50 text-xs mt-0.5">{ROLE_LABEL[session.role]}</p>
            </div>
          </div>

          {/* KGB - mobile */}
          {canSee("kgb") && (
            <button onClick={() => { setMenuOpen(false); onOpenKGB?.(); }}
              className="relative flex items-center gap-2 w-full text-left px-3 py-2 rounded-lg text-xs text-white/70 hover:text-white hover:bg-white/8 transition-all">
              <TrendingUp className="w-4 h-4" />
              <span>Kenaikan Gaji Berkala (KGB)</span>
              {kgbJatuhTempo > 0 && (
                <span className="ml-auto px-1.5 py-0.5 bg-amber-400 text-white text-[10px] font-bold rounded-full">{kgbJatuhTempo}</span>
              )}
            </button>
          )}

          {/* Absensi - mobile */}
          {canSee("absensi") && (
            <button onClick={() => { setMenuOpen(false); onOpenAbsensi?.(); }}
              className="relative flex items-center gap-2 w-full text-left px-3 py-2 rounded-lg text-xs text-white bg-white/10 hover:bg-white/15 transition-all">
              <CalendarClock className="w-4 h-4" />
              <span>Cuti, Izin &amp; Sakit</span>
              {absensiMenunggu > 0 && (
                <span className="ml-auto px-1.5 py-0.5 bg-red-400 text-white text-[10px] font-bold rounded-full">{absensiMenunggu}</span>
              )}
            </button>
          )}

          {perms.canSetupSheets && canSee("setup_sheets") && (
            <button onClick={() => { setMenuOpen(false); onOpenSetup?.(); }}
              className="flex items-center gap-2 w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-white bg-white/10 hover:bg-white/15 transition-all">
              {isConnected ? <Wifi className="w-4 h-4 text-green-400" /> : <WifiOff className="w-4 h-4 text-red-400" />}
              <Database className="w-4 h-4" />
              {isConnected ? "Google Sheets (Terhubung)" : "Setup Google Sheets"}
            </button>
          )}
          {perms.canManageRuangan && canSee("ruangan") && (
            <button onClick={() => { setMenuOpen(false); onOpenRuangan?.(); }}
              className="flex items-center gap-2 w-full text-left px-3 py-2 rounded-lg text-xs text-white/70 hover:text-white hover:bg-white/8 transition-all">
              <DoorOpen className="w-4 h-4" /><span>Kelola Ruangan</span>
            </button>
          )}
          {perms.canImport && canSee("import") && (
            <button onClick={() => { setMenuOpen(false); onOpenImport?.(); }}
              className="flex items-center gap-2 w-full text-left px-3 py-2 rounded-lg text-xs text-white/70 hover:text-white hover:bg-white/8 transition-all">
              <FileSpreadsheet className="w-4 h-4" /><span>Import Data</span>
            </button>
          )}
          {perms.canUpload && canSee("upload") && (
            <button onClick={() => { setMenuOpen(false); onOpenUpload?.(); }}
              className="flex items-center gap-2 w-full text-left px-3 py-2 rounded-lg text-xs text-white/70 hover:text-white hover:bg-white/8 transition-all">
              <CloudUpload className="w-4 h-4" /><span>Upload Dokumen</span>
            </button>
          )}
          {perms.canImport && canSee("import") && onOpenExport && (
            <button onClick={() => { setMenuOpen(false); onOpenExport(); }}
              className="flex items-center gap-2 w-full text-left px-3 py-2 rounded-lg text-xs text-white/70 hover:text-white hover:bg-white/8 transition-all">
              <HardDriveDownload className="w-4 h-4" /><span>Export & Backup</span>
            </button>
          )}
          {perms.canManageUsers && (
            <button onClick={() => { setMenuOpen(false); onOpenUsers?.(); }}
              className="flex items-center gap-2 w-full text-left px-3 py-2 rounded-lg text-xs text-white/70 hover:text-white hover:bg-white/8 transition-all">
              <Users className="w-4 h-4" /><span>Kelola Pengguna</span>
            </button>
          )}
          <button onClick={() => { setMenuOpen(false); onChangePassword?.(); }}
            className="flex items-center gap-2 w-full text-left px-3 py-2 rounded-lg text-xs text-white/70 hover:text-white hover:bg-white/8 transition-all">
            <KeyRound className="w-4 h-4" /><span>Ganti Password</span>
          </button>
          <div className="pt-1 border-t border-white/10 mt-1">
            <button onClick={() => { setMenuOpen(false); onLogout(); }}
              className="flex items-center gap-2 w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-red-400 hover:bg-red-500/15 transition-all">
              <LogOut className="w-4 h-4" /><span>Keluar</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
