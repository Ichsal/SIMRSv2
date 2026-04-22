"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { X } from "lucide-react";
import Navbar from "@/components/Navbar";
import DashboardStats from "@/components/DashboardStats";
import FilterBar from "@/components/FilterBar";
import TabelPegawai from "@/components/TabelPegawai";
import PegawaiForm from "@/components/PegawaiForm";
import DetailPegawai from "@/components/DetailPegawai";
import ConfirmDialog from "@/components/ConfirmDialog";
import UploadDokumen from "@/components/UploadDokumen";
import KelolaRuangan from "@/components/KelolaRuangan";
import ImportPegawai from "@/components/ImportPegawai";
import SetupGoogleSheets from "@/components/SetupGoogleSheets";
import LoginPage from "@/components/LoginPage";
import ManajemenUser from "@/components/ManajemenUser";
import ExportBackup from "@/components/ExportBackup";
import KGBModule from "@/components/KGBModule";
import AbsensiModule from "@/components/AbsensiModule";
import BulkUploadDocs from "@/components/BulkUploadDocs";
import ToastNotification, { useToast } from "@/components/ToastNotification";
import type { BulkParsedDocument } from "@/lib/types";
import { Pegawai, FilterState } from "@/lib/types";
import { pegawaiService, ruanganService } from "@/lib/storage";
import { authService, SessionUser, PERMISSIONS } from "@/lib/auth";
import { kgbService } from "@/lib/kgb-storage";
import { absensiService } from "@/lib/absensi-storage";

const LS_SHEETS_URL = "simrs_apps_script_url";

type Modal =
  | { type: "add" }
  | { type: "edit"; pegawai: Pegawai }
  | { type: "detail"; pegawai: Pegawai }
  | { type: "delete"; pegawai: Pegawai }
  | { type: "upload"; pegawai: Pegawai }
  | { type: "uploadPick" }
  | { type: "bulkDocs" }
  | { type: "ruangan" }
  | { type: "import" }
  | { type: "setup" }
  | { type: "users" }
  | { type: "changePassword" }
  | { type: "kgb" }
  | { type: "absensi" }
  | { type: "export" }
  | null;

const defaultFilters: FilterState = {
  search: "",
  unitKerja: "",
  subUnit: "",
  ruangan: "",
  jenisPegawai: "",
  tanggalDari: "",
  tanggalSampai: "",
};

export default function HomePage() {
  const [session, setSession] = useState<SessionUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [data, setData] = useState<Pegawai[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<Modal>(null);
  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const [deleting, setDeleting] = useState(false);
  const [ruanganList, setRuanganList] = useState<string[]>([]);
  const [sheetsUrl, setSheetsUrl] = useState("");
  const [uploadSearch, setUploadSearch] = useState("");
  const { toasts, push: pushToast, dismiss: dismissToast } = useToast();

  // ── Auth init + check on mount ───────────────────────────────────────────
  useEffect(() => {
    authService.init().then(() => {
      const saved = authService.getSession();
      setSession(saved);
      setAuthChecked(true);
    });
  }, []);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    pushToast(msg, type);
  };

  const loadData = useCallback(async () => {
    try {
      const d = await pegawaiService.getAll();
      setData(d);
    } catch {
      showToast("Gagal memuat data pegawai", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!session) return;
    loadData();
    setRuanganList(ruanganService.getAll());
    const envUrl = process.env.NEXT_PUBLIC_APPS_SCRIPT_URL || "";
    const saved = envUrl || localStorage.getItem(LS_SHEETS_URL) || "";
    setSheetsUrl(saved);
  }, [loadData, session]);

  const handleLogin = (s: SessionUser) => {
    setSession(s);
    setLoading(true);
  };

  const handleLogout = () => {
    authService.logout(session ?? undefined);
    setSession(null);
    setData([]);
    setModal(null);
    setFilters(defaultFilters);
  };

  // ── CRUD Pegawai ──────────────────────────────────────────────────────────
  const handleSave = async (formData: Omit<Pegawai, "id" | "createdAt" | "updatedAt">) => {
    try {
      if (modal?.type === "edit") {
        await pegawaiService.update(modal.pegawai.id, formData);
        showToast("Data pegawai berhasil diperbarui");
      } else {
        await pegawaiService.create(formData);
        showToast("Pegawai baru berhasil ditambahkan");
      }
      setModal(null);
      loadData();
    } catch {
      showToast("Gagal menyimpan data", "error");
    }
  };

  const handleDelete = async () => {
    if (modal?.type !== "delete") return;
    setDeleting(true);
    try {
      await pegawaiService.delete(modal.pegawai.id);
      showToast("Data pegawai berhasil dihapus");
      setModal(null);
      loadData();
    } catch {
      showToast("Gagal menghapus data", "error");
    } finally {
      setDeleting(false);
    }
  };

  const handleUploadSaved = async (updatedLinks: Partial<Pegawai>) => {
    if (modal?.type !== "upload") return;
    try {
      await pegawaiService.update(modal.pegawai.id, updatedLinks);
      showToast("Dokumen pegawai berhasil diperbarui");
      loadData();
    } catch {
      showToast("Gagal menyimpan dokumen", "error");
    }
  };

  const handleRuanganChanged = (newList: string[]) => {
    setRuanganList(newList);
    if (filters.ruangan && !newList.includes(filters.ruangan)) {
      setFilters((prev) => ({ ...prev, ruangan: "" }));
    }
  };

  // Badge counts — ticker untuk force re-compute setelah tambah/ubah KGB/Absensi
  const [badgeTick, setBadgeTick] = useState(0);
  const kgbJatuhTempo = useMemo(() => kgbService.getKGBJatuhTempo(60).length, [badgeTick]);
  const absensiMenunggu = useMemo(() => absensiService.getAll().filter(a => a.status === "Menunggu").length, [badgeTick]);

  // ── Loading state (auth belum dicek) ──────────────────────────────────────
  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  // ── Halaman Login ──────────────────────────────────────────────────────────
  if (!session) {
    return <LoginPage onLogin={handleLogin} />;
  }

  const perms = PERMISSIONS[session.role];

  // ── Aplikasi Utama ─────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-background">
      <Navbar
        session={session}
        onLogout={handleLogout}
        onOpenUpload={perms.canUpload ? () => setModal({ type: "uploadPick" }) : undefined}
        onOpenRuangan={perms.canManageRuangan ? () => setModal({ type: "ruangan" }) : undefined}
        onOpenImport={perms.canImport ? () => setModal({ type: "import" }) : undefined}
        onOpenSetup={perms.canSetupSheets ? () => setModal({ type: "setup" }) : undefined}
        onOpenUsers={perms.canManageUsers ? () => setModal({ type: "users" }) : undefined}
        onChangePassword={() => setModal({ type: "changePassword" })}
        onOpenKGB={() => setModal({ type: "kgb" })}
        onOpenAbsensi={() => setModal({ type: "absensi" })}
        onOpenExport={perms.canImport ? () => setModal({ type: "export" }) : undefined}
        onOpenBulkDocs={perms.canUpload ? () => setModal({ type: "bulkDocs" }) : undefined}
        isConnected={!!sheetsUrl}
        kgbJatuhTempo={kgbJatuhTempo}
        absensiMenunggu={absensiMenunggu}
      />

      <main className="max-w-screen-xl mx-auto px-4 py-6 space-y-6">

        {!loading && <DashboardStats data={data} />}

        <FilterBar filters={filters} ruanganList={ruanganList} onChange={setFilters} />

        {loading ? (
          <div className="bg-card rounded-xl border border-border p-12 flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
            <p className="text-sm text-muted-foreground">Memuat data pegawai...</p>
          </div>
        ) : (
          <TabelPegawai
            data={data}
            filters={filters}
            onAdd={perms.canAdd ? () => setModal({ type: "add" }) : undefined}
            onView={(p) => setModal({ type: "detail", pegawai: p })}
            onEdit={perms.canEdit ? (p) => setModal({ type: "edit", pegawai: p }) : undefined}
            onDelete={perms.canDelete ? (p) => setModal({ type: "delete", pegawai: p }) : undefined}
            onOpenDokumen={perms.canUpload ? (p) => setModal({ type: "upload", pegawai: p }) : undefined}
          />
        )}

        {/* Banner mode demo */}
        {!sheetsUrl && perms.canSetupSheets && (
          <div
            className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl px-5 py-4 border"
            style={{ background: "oklch(0.97 0.03 240)", borderColor: "oklch(0.75 0.1 240)" }}
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: "var(--hospital-blue)" }}>
                <span className="text-white text-xs font-bold">i</span>
              </div>
              <div>
                <p className="text-sm font-semibold" style={{ color: "var(--hospital-blue)" }}>
                  Aplikasi berjalan dalam mode demo
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Data tersimpan di browser saja. Hubungkan ke Google Sheets untuk data permanen.
                </p>
              </div>
            </div>
            <button
              onClick={() => setModal({ type: "setup" })}
              className="flex-shrink-0 px-4 py-2 text-sm font-semibold text-white rounded-lg hover:opacity-90 transition-colors whitespace-nowrap"
              style={{ background: "var(--hospital-blue)" }}
            >
              Setup Google Sheets
            </button>
          </div>
        )}

        <footer className="text-center py-4 border-t border-border">
          <p className="text-xs text-muted-foreground">
            SIMRS Pegawai &mdash; Sistem Informasi Manajemen Kepegawaian Rumah Sakit
          </p>
        </footer>
      </main>

      {/* ── Modals ── */}

      {(modal?.type === "add" || modal?.type === "edit") && (
        <PegawaiForm
          pegawai={modal.type === "edit" ? modal.pegawai : null}
          ruanganList={ruanganList}
          onSave={handleSave}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === "detail" && perms.canEdit && (
        <DetailPegawai
          pegawai={modal.pegawai}
          onClose={() => setModal(null)}
          onEdit={() => setModal({ type: "edit", pegawai: modal.pegawai })}
          onDelete={() => setModal({ type: "delete", pegawai: modal.pegawai })}
          onUpload={() => setModal({ type: "upload", pegawai: modal.pegawai })}
        />
      )}

      {modal?.type === "delete" && (
        <ConfirmDialog
          title="Hapus Data Pegawai"
          message={`Apakah Anda yakin ingin menghapus data "${modal.pegawai.nama}"? Tindakan ini tidak dapat dibatalkan.`}
          onConfirm={handleDelete}
          onCancel={() => setModal(null)}
          confirmLabel="Ya, Hapus"
          loading={deleting}
        />
      )}

      {modal?.type === "upload" && (
        <UploadDokumen
          pegawai={modal.pegawai}
          onClose={() => setModal(null)}
          onSaved={handleUploadSaved}
        />
      )}

      {modal?.type === "uploadPick" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-card rounded-2xl shadow-2xl w-full max-w-md max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 rounded-t-2xl flex-shrink-0" style={{ background: "var(--hospital-blue)" }}>
              <p className="text-white font-bold text-base">Pilih Pegawai</p>
              <button onClick={() => { setModal(null); setUploadSearch(""); }} className="text-white/80 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <p className="px-5 pt-4 pb-2 text-sm text-muted-foreground">Pilih pegawai untuk diupload dokumennya:</p>
            
            {/* Search input */}
            <div className="px-5 pb-3">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Cari nama atau NIP..."
                  value={uploadSearch}
                  onChange={(e) => setUploadSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-border rounded-xl bg-background focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                />
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <circle cx="11" cy="11" r="8"></circle>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35"></path>
                </svg>
              </div>
            </div>
            
            <div className="overflow-y-auto flex-1 px-5 pb-4 space-y-1.5">
              {(() => {
                const q = uploadSearch.toLowerCase();
                const filteredData = data.filter((p) =>
                  p.nama.toLowerCase().includes(q) || p.nip.toLowerCase().includes(q)
                );
                return (
                  <>
                    {filteredData.length === 0 ? (
                      <div className="text-center py-12 text-sm text-muted-foreground">
                        <p>Tidak ada pegawai ditemukan</p>
                        {q ? <p className="text-xs mt-1">Coba kata kunci lain</p> : <p className="text-xs mt-1">Belum ada data pegawai</p>}
                      </div>
                    ) : (
                      filteredData.map((p) => (
                        <button key={p.id} onClick={() => setModal({ type: "upload", pegawai: p })}
                          className="w-full flex items-start gap-3 px-4 py-3 rounded-xl border border-border hover:border-primary hover:bg-primary/5 text-left transition-colors">
                          <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-white text-xs font-bold" style={{ background: "var(--hospital-blue)" }}>
                            {p.nama.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-foreground leading-tight">{p.nama}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{p.jabatan} &bull; {p.subUnit || p.unitKerja}</p>
                          </div>
                        </button>
                      ))
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {modal?.type === "ruangan" && (
        <KelolaRuangan ruanganList={ruanganList} onClose={() => setModal(null)} onChanged={handleRuanganChanged} />
      )}

      {modal?.type === "setup" && (
        <SetupGoogleSheets
          currentUrl={sheetsUrl}
          onClose={() => setModal(null)}
          onUrlSaved={(url) => {
            setSheetsUrl(url);
            showToast("URL Google Sheets berhasil disimpan");
          }}
        />
      )}

      {modal?.type === "import" && (
        <ImportPegawai
          ruanganList={ruanganList}
          onClose={() => setModal(null)}
          onImported={(count) => { showToast(`${count} pegawai berhasil diimpor`); loadData(); }}
          onBulkCreate={async (rows) => { await pegawaiService.bulkCreate(rows); }}
        />
      )}

      {modal?.type === "users" && (
        <ManajemenUser
          currentUserId={session.id}
          onClose={() => {
            // Refresh session agar perubahan menuVisibility langsung terasa
            const refreshed = authService.refreshSession(session.id);
            if (refreshed) setSession(refreshed);
            setModal(null);
          }}
        />
      )}

      {modal?.type === "kgb" && (
        <KGBModule
          pegawaiList={data}
          onClose={() => { setModal(null); setBadgeTick((t) => t + 1); }}
          onToast={(msg, type) => { showToast(msg, type); setBadgeTick((t) => t + 1); }}
        />
      )}

      {modal?.type === "absensi" && (
        <AbsensiModule
          pegawaiList={data}
          onClose={() => { setModal(null); setBadgeTick((t) => t + 1); }}
          onToast={(msg, type) => { showToast(msg, type); setBadgeTick((t) => t + 1); }}
        />
      )}

      {modal?.type === "export" && (
        <ExportBackup
          data={data}
          onClose={() => setModal(null)}
          onRestored={() => { loadData(); setModal(null); }}
        />
      )}

      {modal?.type === "bulkDocs" && (
        <BulkUploadDocs
          onClose={() => setModal(null)}
          onImported={(count) => { 
            showToast(`${count} dokumen berhasil diupdate`); 
            loadData(); 
          }}
        />
      )}

      {/* Ganti password diri sendiri */}
      {modal?.type === "changePassword" && (
        <ManajemenUser
          currentUserId={session.id}
          onClose={() => setModal(null)}
          // Buka langsung ke view ganti password user yang sedang login
          defaultView="passwordSelf"
          selfUser={session}
        />
      )}

      {/* Toast System */}
      <ToastNotification toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
