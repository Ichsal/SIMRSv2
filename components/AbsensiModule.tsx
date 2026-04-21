"use client";

import { useState, useEffect, useMemo } from "react";
import {
  X, Plus, Pencil, Trash2, Calendar, CheckCircle2, Clock,
  XCircle, Search, AlertTriangle, ExternalLink, FileText, User, ChevronDown
} from "lucide-react";
import { Absensi, JenisAbsensi, StatusAbsensi, JENIS_ABSENSI_OPTIONS, Pegawai, KUOTA_CUTI_TAHUNAN } from "@/lib/types";
import { absensiService, hitungHariKerja, getSisaCutiTahunan } from "@/lib/absensi-storage";

interface Props {
  pegawaiList: Pegawai[];
  onClose: () => void;
  onToast: (msg: string, type?: "success" | "error") => void;
}

const JENIS_COLOR: Record<JenisAbsensi, { bg: string; text: string; border: string }> = {
  "Cuti Tahunan":        { bg: "bg-blue-50",   text: "text-blue-700",   border: "border-blue-200" },
  "Cuti Sakit":          { bg: "bg-red-50",    text: "text-red-700",    border: "border-red-200" },
  "Cuti Melahirkan":     { bg: "bg-pink-50",   text: "text-pink-700",   border: "border-pink-200" },
  "Cuti Alasan Penting": { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" },
  "Izin":                { bg: "bg-amber-50",  text: "text-amber-700",  border: "border-amber-200" },
  "Sakit":               { bg: "bg-orange-50", text: "text-orange-700", border: "border-orange-200" },
};

const STATUS_CONFIG: Record<StatusAbsensi, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  Menunggu:   { label: "Menunggu",   color: "text-amber-700",  bg: "bg-amber-50 border-amber-200",  icon: <Clock className="w-3.5 h-3.5" /> },
  Disetujui:  { label: "Disetujui", color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200", icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
  Ditolak:    { label: "Ditolak",   color: "text-red-700",    bg: "bg-red-50 border-red-200",      icon: <XCircle className="w-3.5 h-3.5" /> },
};

function formatDate(iso: string) {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

// ── Form ───────────────────────────────────────────────────────────────────
interface FormProps {
  initial?: Absensi | null;
  pegawaiList: Pegawai[];
  onSave: (data: Omit<Absensi, "id" | "createdAt" | "updatedAt">) => void;
  onCancel: () => void;
}

function AbsensiForm({ initial, pegawaiList, onSave, onCancel }: FormProps) {
  const [pegawaiId, setPegawaiId] = useState(initial?.pegawaiId || "");
  const [jenis, setJenis] = useState<JenisAbsensi>(initial?.jenis || "Cuti Tahunan");
  const [tanggalMulai, setTanggalMulai] = useState(initial?.tanggalMulai || "");
  const [tanggalSelesai, setTanggalSelesai] = useState(initial?.tanggalSelesai || "");
  const [alasan, setAlasan] = useState(initial?.alasan || "");
  const [keterangan, setKeterangan] = useState(initial?.keterangan || "");
  const [status, setStatus] = useState<StatusAbsensi>(initial?.status || "Menunggu");
  const [disetujuiOleh, setDisetujuiOleh] = useState(initial?.disetujuiOleh || "");
  const [dokumen, setDokumen] = useState(initial?.dokumenPendukung || "");

  const selectedPegawai = pegawaiList.find((p) => p.id === pegawaiId);
  const jumlahHari = tanggalMulai && tanggalSelesai ? hitungHariKerja(tanggalMulai, tanggalSelesai) : 0;
  const sisaCuti = pegawaiId ? getSisaCutiTahunan(pegawaiId) : KUOTA_CUTI_TAHUNAN;

  const handleAddToCalendar = () => {
    if (!selectedPegawai || !tanggalMulai) return;
    const title = encodeURIComponent(`${jenis} - ${selectedPegawai.nama}`);
    const detail = encodeURIComponent(`${jenis}\nNama: ${selectedPegawai.nama}\nNIP: ${selectedPegawai.nip}\nAlasan: ${alasan}`);
    const startDate = tanggalMulai.replace(/-/g, "");
    const endDate = (tanggalSelesai || tanggalMulai).replace(/-/g, "");
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startDate}/${endDate}&details=${detail}`;
    window.open(url, "_blank");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pegawaiId || !tanggalMulai || !tanggalSelesai) return;
    const peg = pegawaiList.find((p) => p.id === pegawaiId)!;
    onSave({
      pegawaiId,
      pegawaiNama: peg.nama,
      nip: peg.nip,
      unitKerja: peg.unitKerja,
      jenis,
      tanggalMulai,
      tanggalSelesai,
      jumlahHari,
      alasan,
      keterangan,
      status,
      disetujuiOleh: status === "Disetujui" ? disetujuiOleh : undefined,
      dokumenPendukung: dokumen || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Pilih pegawai */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground block">Pegawai <span className="text-destructive">*</span></label>
        <select value={pegawaiId} onChange={(e) => setPegawaiId(e.target.value)} required
          className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
          <option value="">-- Pilih Pegawai --</option>
          {pegawaiList.map((p) => (
            <option key={p.id} value={p.id}>{p.nama} &mdash; {p.jabatan}</option>
          ))}
        </select>
      </div>

      {/* Info pegawai + kuota cuti */}
      {selectedPegawai && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 bg-primary/5 rounded-xl border border-primary/20">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
              style={{ background: "var(--hospital-blue)" }}>
              {selectedPegawai.nama.charAt(0)}
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{selectedPegawai.nama}</p>
              <p className="text-xs text-muted-foreground">{selectedPegawai.jabatan} &bull; {selectedPegawai.unitKerja}</p>
            </div>
          </div>
          {jenis === "Cuti Tahunan" && (
            <div className="text-right flex-shrink-0">
              <p className="text-xs text-muted-foreground">Sisa Cuti Tahunan</p>
              <p className={`text-lg font-bold leading-none ${sisaCuti <= 3 ? "text-red-600" : "text-emerald-600"}`}>{sisaCuti}</p>
              <p className="text-xs text-muted-foreground">dari {KUOTA_CUTI_TAHUNAN} hari</p>
            </div>
          )}
        </div>
      )}

      {/* Jenis absensi */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-foreground block">Jenis <span className="text-destructive">*</span></label>
        <div className="flex flex-wrap gap-2">
          {JENIS_ABSENSI_OPTIONS.map((j) => {
            const c = JENIS_COLOR[j];
            return (
              <button key={j} type="button" onClick={() => setJenis(j)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                  jenis === j ? `${c.bg} ${c.text} ${c.border}` : "bg-secondary text-muted-foreground border-border hover:bg-secondary/80"
                }`}>
                {j}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tanggal */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground block">Tanggal Mulai <span className="text-destructive">*</span></label>
          <input type="date" value={tanggalMulai} onChange={(e) => { setTanggalMulai(e.target.value); if (!tanggalSelesai) setTanggalSelesai(e.target.value); }} required
            className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground block">Tanggal Selesai <span className="text-destructive">*</span></label>
          <input type="date" value={tanggalSelesai} onChange={(e) => setTanggalSelesai(e.target.value)} required min={tanggalMulai}
            className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
      </div>

      {jumlahHari > 0 && (
        <div className="flex items-center gap-2.5 px-3 py-2.5 bg-blue-50 rounded-lg border border-blue-100">
          <Calendar className="w-4 h-4 text-blue-500 flex-shrink-0" />
          <p className="text-xs text-blue-700">
            Durasi: <strong>{jumlahHari} hari kerja</strong>
            {jenis === "Cuti Tahunan" && jumlahHari > sisaCuti && (
              <span className="ml-2 text-red-600 font-semibold">
                (Melebihi sisa kuota {sisaCuti} hari!)
              </span>
            )}
          </p>
        </div>
      )}

      {/* Alasan */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground block">Alasan <span className="text-destructive">*</span></label>
        <textarea value={alasan} onChange={(e) => setAlasan(e.target.value)} required rows={2}
          placeholder="Tuliskan alasan pengajuan..."
          className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none" />
      </div>

      {/* Dokumen pendukung */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground block">Link Dokumen Pendukung (Opsional)</label>
        <input type="url" value={dokumen} onChange={(e) => setDokumen(e.target.value)}
          placeholder="https://drive.google.com/..."
          className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
        <p className="text-xs text-muted-foreground">Surat dokter, surat resmi, dll. (link Google Drive)</p>
      </div>

      {/* Status */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground block">Status</label>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(STATUS_CONFIG) as StatusAbsensi[]).map((s) => {
              const cfg = STATUS_CONFIG[s];
              return (
                <button key={s} type="button" onClick={() => setStatus(s)}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                    status === s ? cfg.bg + " " + cfg.color + " border-current" : "bg-secondary text-muted-foreground border-border hover:bg-secondary/80"
                  }`}>
                  {cfg.icon} {cfg.label}
                </button>
              );
            })}
          </div>
        </div>
        {status === "Disetujui" && (
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground block">Disetujui Oleh</label>
            <input type="text" value={disetujuiOleh} onChange={(e) => setDisetujuiOleh(e.target.value)}
              placeholder="Nama penyetuju"
              className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>
        )}
      </div>

      {/* Keterangan */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground block">Keterangan Tambahan</label>
        <textarea value={keterangan} onChange={(e) => setKeterangan(e.target.value)} rows={2}
          placeholder="Catatan tambahan..."
          className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none" />
      </div>

      {/* Google Calendar */}
      {tanggalMulai && selectedPegawai && (
        <button type="button" onClick={handleAddToCalendar}
          className="w-full flex items-center justify-center gap-2 py-2 text-sm font-medium text-blue-700 bg-blue-50 rounded-xl border border-blue-200 hover:bg-blue-100 transition-colors">
          <ExternalLink className="w-4 h-4" />
          Tambahkan ke Google Calendar
        </button>
      )}

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onCancel}
          className="flex-1 py-2.5 text-sm font-medium text-foreground bg-secondary rounded-xl hover:bg-secondary/80 transition-colors">
          Batal
        </button>
        <button type="submit"
          className="flex-1 py-2.5 text-sm font-semibold text-white rounded-xl hover:opacity-90 transition-opacity"
          style={{ background: "var(--hospital-blue)" }}>
          {initial ? "Simpan Perubahan" : "Ajukan"}
        </button>
      </div>
    </form>
  );
}

// ── Komponen utama ─────────────────────────────────────────────────────────
type ActiveTab = "semua" | JenisAbsensi;

export default function AbsensiModule({ pegawaiList, onClose, onToast }: Props) {
  const [list, setList] = useState<Absensi[]>([]);
  const [view, setView] = useState<"list" | "form">("list");
  const [selected, setSelected] = useState<Absensi | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("semua");
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    setList(absensiService.getAll());
  }, []);

  const filtered = useMemo(() => {
    return list.filter((a) => {
      const matchTab = activeTab === "semua" || a.jenis === activeTab;
      const matchSearch = !search ||
        a.pegawaiNama.toLowerCase().includes(search.toLowerCase()) ||
        a.nip?.toLowerCase().includes(search.toLowerCase());
      return matchTab && matchSearch;
    });
  }, [list, activeTab, search]);

  const stats = useMemo(() => ({
    menunggu: list.filter(a => a.status === "Menunggu").length,
    cutiTahunan: list.filter(a => a.jenis === "Cuti Tahunan" && a.status === "Disetujui").reduce((s, a) => s + a.jumlahHari, 0),
    sakit: list.filter(a => (a.jenis === "Sakit" || a.jenis === "Cuti Sakit") && a.status === "Disetujui").reduce((s, a) => s + a.jumlahHari, 0),
    izin: list.filter(a => a.jenis === "Izin" && a.status === "Disetujui").reduce((s, a) => s + a.jumlahHari, 0),
  }), [list]);

  const handleSave = (data: Omit<Absensi, "id" | "createdAt" | "updatedAt">) => {
    if (selected) {
      absensiService.update(selected.id, data);
      onToast("Data absensi berhasil diperbarui");
    } else {
      absensiService.create(data);
      onToast("Pengajuan berhasil ditambahkan");
    }
    setList(absensiService.getAll());
    setView("list");
    setSelected(null);
  };

  const handleDelete = (id: string) => {
    setDeleting(id);
    setTimeout(() => {
      absensiService.delete(id);
      setList(absensiService.getAll());
      setDeleting(null);
      onToast("Data absensi berhasil dihapus");
    }, 300);
  };

  const handleStatusChange = (id: string, status: StatusAbsensi) => {
    absensiService.update(id, { status });
    setList(absensiService.getAll());
    onToast(`Status diperbarui menjadi "${status}"`);
  };

  const TABS: { key: ActiveTab; label: string }[] = [
    { key: "semua", label: "Semua" },
    { key: "Cuti Tahunan", label: "Cuti Tahunan" },
    { key: "Cuti Sakit", label: "Cuti Sakit" },
    { key: "Cuti Melahirkan", label: "Melahirkan" },
    { key: "Cuti Alasan Penting", label: "Alasan Penting" },
    { key: "Izin", label: "Izin" },
    { key: "Sakit", label: "Sakit" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "var(--hospital-teal)" }}>
              <FileText className="w-4.5 h-4.5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">Izin, Cuti &amp; Sakit</h2>
              <p className="text-xs text-muted-foreground">Manajemen absensi pegawai</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {view === "list" && (
              <button
                onClick={() => { setSelected(null); setView("form"); }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white rounded-lg hover:opacity-90 transition-opacity"
                style={{ background: "var(--hospital-blue)" }}
              >
                <Plus className="w-3.5 h-3.5" /> Tambah
              </button>
            )}
            <button onClick={onClose} className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {view === "form" ? (
            <div className="p-6">
              <div className="flex items-center gap-2 mb-5">
                <button onClick={() => { setView("list"); setSelected(null); }}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors">
                  ← Kembali
                </button>
                <span className="text-xs text-muted-foreground">/</span>
                <span className="text-xs font-medium text-foreground">{selected ? "Edit Absensi" : "Tambah Pengajuan"}</span>
              </div>
              <AbsensiForm
                initial={selected}
                pegawaiList={pegawaiList}
                onSave={handleSave}
                onCancel={() => { setView("list"); setSelected(null); }}
              />
            </div>
          ) : (
            <div className="p-6 space-y-4">
              {/* Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200">
                  <p className="text-2xl font-bold text-amber-700 leading-none">{stats.menunggu}</p>
                  <p className="text-xs text-amber-600 mt-1">Menunggu Persetujuan</p>
                </div>
                <div className="px-4 py-3 rounded-xl bg-blue-50 border border-blue-200">
                  <p className="text-2xl font-bold text-blue-700 leading-none">{stats.cutiTahunan}</p>
                  <p className="text-xs text-blue-600 mt-1">Hari Cuti Tahunan</p>
                </div>
                <div className="px-4 py-3 rounded-xl bg-orange-50 border border-orange-200">
                  <p className="text-2xl font-bold text-orange-700 leading-none">{stats.sakit}</p>
                  <p className="text-xs text-orange-600 mt-1">Hari Sakit</p>
                </div>
                <div className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200">
                  <p className="text-2xl font-bold text-amber-700 leading-none">{stats.izin}</p>
                  <p className="text-xs text-amber-600 mt-1">Hari Izin</p>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex gap-1 flex-wrap">
                {TABS.map((tab) => {
                  const count = tab.key === "semua"
                    ? list.length
                    : list.filter(a => a.jenis === tab.key).length;
                  return (
                    <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                        activeTab === tab.key
                          ? "text-white border-transparent"
                          : "bg-card text-muted-foreground border-border hover:bg-secondary"
                      }`}
                      style={activeTab === tab.key ? { background: "var(--hospital-blue)" } : {}}>
                      {tab.label}
                      <span className={`px-1.5 py-0.5 rounded-full text-xs leading-none font-bold ${
                        activeTab === tab.key ? "bg-white/20 text-white" : "bg-secondary text-muted-foreground"
                      }`}>{count}</span>
                    </button>
                  );
                })}
              </div>

              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input value={search} onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama atau NIP..."
                  className="w-full pl-9 pr-4 py-2 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>

              {/* List */}
              {filtered.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-sm font-medium text-muted-foreground">Belum ada data absensi</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filtered.map((a) => {
                    const jc = JENIS_COLOR[a.jenis];
                    const sc = STATUS_CONFIG[a.status];
                    return (
                      <div key={a.id}
                        className={`flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl border transition-all bg-card hover:bg-secondary/30 ${
                          deleting === a.id ? "opacity-50 scale-95" : ""
                        }`}
                        style={{ borderColor: a.status === "Menunggu" ? "#fbbf24" : "" }}>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold border ${jc.bg} ${jc.text} ${jc.border}`}>
                              {a.jenis}
                            </span>
                            <p className="text-sm font-semibold text-foreground">{a.pegawaiNama}</p>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">{a.nip || "—"} &bull; {a.unitKerja}</p>
                          <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                            <span className="text-xs text-foreground font-medium">
                              {formatDate(a.tanggalMulai)} &rarr; {formatDate(a.tanggalSelesai)}
                            </span>
                            <span className="text-xs text-muted-foreground">{a.jumlahHari} hari kerja</span>
                            {a.alasan && <span className="text-xs text-muted-foreground italic truncate max-w-[180px]">{a.alasan}</span>}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          {a.dokumenPendukung && (
                            <a href={a.dokumenPendukung} target="_blank" rel="noopener noreferrer"
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-blue-600 hover:bg-blue-50 transition-colors">
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <div className="relative group">
                            <button className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border ${sc.bg} ${sc.color}`}>
                              {sc.icon} {sc.label} <ChevronDown className="w-3 h-3" />
                            </button>
                            <div className="absolute right-0 top-full mt-1 w-36 bg-card border border-border rounded-xl shadow-xl py-1 z-10 hidden group-hover:block">
                              {(Object.keys(STATUS_CONFIG) as StatusAbsensi[]).map((s) => (
                                <button key={s} onClick={() => handleStatusChange(a.id, s)}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-secondary transition-colors text-left">
                                  <span className={STATUS_CONFIG[s].color}>{STATUS_CONFIG[s].icon}</span>
                                  {STATUS_CONFIG[s].label}
                                </button>
                              ))}
                            </div>
                          </div>
                          <button onClick={() => { setSelected(a); setView("form"); }}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => handleDelete(a.id)}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
