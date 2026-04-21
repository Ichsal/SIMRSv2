"use client";

import { useState, useEffect, useMemo } from "react";
import {
  X, Plus, Pencil, Trash2, TrendingUp, Calendar, CheckCircle2,
  Clock, XCircle, ChevronDown, ExternalLink, AlertTriangle, Search, Filter
} from "lucide-react";
import { KGB, StatusKGB, Pegawai } from "@/lib/types";
import { kgbService, hitungKGBBerikutnya } from "@/lib/kgb-storage";

interface Props {
  pegawaiList: Pegawai[];
  onClose: () => void;
  onToast: (msg: string, type?: "success" | "error") => void;
}

const STATUS_CONFIG: Record<StatusKGB, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  Menunggu: { label: "Menunggu", color: "text-amber-700", bg: "bg-amber-50 border-amber-200", icon: <Clock className="w-3.5 h-3.5" /> },
  Diproses: { label: "Diproses", color: "text-blue-700", bg: "bg-blue-50 border-blue-200", icon: <TrendingUp className="w-3.5 h-3.5" /> },
  Selesai: { label: "Selesai", color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200", icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
  Ditolak: { label: "Ditolak", color: "text-red-700", bg: "bg-red-50 border-red-200", icon: <XCircle className="w-3.5 h-3.5" /> },
};

const GOLONGAN_OPTIONS = [
  "I/a","I/b","I/c","I/d",
  "II/a","II/b","II/c","II/d",
  "III/a","III/b","III/c","III/d",
  "IV/a","IV/b","IV/c","IV/d","IV/e",
];

function formatRupiah(n: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
}

function formatDate(iso: string) {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

function hariLagi(iso: string): number {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}

// ── Form tambah/edit KGB ───────────────────────────────────────────────────
interface FormProps {
  initial?: KGB | null;
  pegawaiList: Pegawai[];
  onSave: (data: Omit<KGB, "id" | "createdAt" | "updatedAt">) => void;
  onCancel: () => void;
}

function KGBForm({ initial, pegawaiList, onSave, onCancel }: FormProps) {
  const [pegawaiId, setPegawaiId] = useState(initial?.pegawaiId || "");
  const [golLama, setGolLama] = useState(initial?.golonganLama || "III/a");
  const [golBaru, setGolBaru] = useState(initial?.golonganBaru || "III/b");
  const [masaKerja, setMasaKerja] = useState(initial?.masaKerjaGolongan || "");
  const [gajiPokok, setGajiPokok] = useState(String(initial?.gajiPokok || ""));
  const [gajiPokokBaru, setGajiPokokBaru] = useState(String(initial?.gajiPokokBaru || ""));
  const [tanggalMulai, setTanggalMulai] = useState(initial?.tanggalMulai || "");
  const [status, setStatus] = useState<StatusKGB>(initial?.status || "Menunggu");
  const [keterangan, setKeterangan] = useState(initial?.keterangan || "");
  const [addToCalendar, setAddToCalendar] = useState(false);

  const selectedPegawai = pegawaiList.find((p) => p.id === pegawaiId);

  const handleAddToCalendar = () => {
    if (!selectedPegawai || !tanggalMulai) return;
    const title = encodeURIComponent(`KGB - ${selectedPegawai.nama}`);
    const detail = encodeURIComponent(
      `Kenaikan Gaji Berkala\nNama: ${selectedPegawai.nama}\nNIP: ${selectedPegawai.nip}\nGolongan: ${golLama} → ${golBaru}\nUnit: ${selectedPegawai.unitKerja}`
    );
    const d = new Date(tanggalMulai);
    const dateStr = d.toISOString().replace(/[-:]/g, "").split(".")[0].substring(0, 8);
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dateStr}/${dateStr}&details=${detail}`;
    window.open(url, "_blank");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pegawaiId || !tanggalMulai) return;
    const peg = pegawaiList.find((p) => p.id === pegawaiId)!;
    onSave({
      pegawaiId,
      pegawaiNama: peg.nama,
      nip: peg.nip,
      jabatan: peg.jabatan,
      unitKerja: peg.unitKerja,
      masaKerjaGolongan: masaKerja,
      golonganLama: golLama,
      golonganBaru: golBaru,
      gajiPokok: Number(gajiPokok.replace(/\D/g, "")),
      gajiPokokBaru: Number(gajiPokokBaru.replace(/\D/g, "")),
      tanggalMulai,
      tanggalBerakhir: hitungKGBBerikutnya(tanggalMulai),
      status,
      keterangan,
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
          {pegawaiList.filter(p => p.jenisPegawai === "PNS").map((p) => (
            <option key={p.id} value={p.id}>{p.nama} ({p.nip || "no NIP"})</option>
          ))}
        </select>
        {pegawaiList.filter(p => p.jenisPegawai !== "PNS").length > 0 && (
          <p className="text-xs text-muted-foreground">* Menampilkan pegawai PNS. KGB berlaku untuk PNS sesuai PP No. 7/1977.</p>
        )}
      </div>

      {selectedPegawai && (
        <div className="flex items-center gap-3 px-4 py-3 bg-primary/5 rounded-xl border border-primary/20">
          <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
            style={{ background: "var(--hospital-blue)" }}>
            {selectedPegawai.nama.charAt(0)}
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">{selectedPegawai.nama}</p>
            <p className="text-xs text-muted-foreground">{selectedPegawai.jabatan} &bull; {selectedPegawai.unitKerja}</p>
          </div>
        </div>
      )}

      {/* Golongan */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground block">Golongan Lama</label>
          <select value={golLama} onChange={(e) => setGolLama(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
            {GOLONGAN_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground block">Golongan Baru</label>
          <select value={golBaru} onChange={(e) => setGolBaru(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
            {GOLONGAN_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
      </div>

      {/* Gaji pokok */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground block">Gaji Pokok Lama (Rp)</label>
          <input type="number" value={gajiPokok} onChange={(e) => setGajiPokok(e.target.value)} min="0"
            placeholder="Contoh: 3500000"
            className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground block">Gaji Pokok Baru (Rp)</label>
          <input type="number" value={gajiPokokBaru} onChange={(e) => setGajiPokokBaru(e.target.value)} min="0"
            placeholder="Contoh: 3700000"
            className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
      </div>

      {/* Masa kerja & tanggal */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground block">Masa Kerja Golongan</label>
          <input type="text" value={masaKerja} onChange={(e) => setMasaKerja(e.target.value)}
            placeholder="Contoh: 10 Tahun 0 Bulan"
            className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground block">Tanggal Berlaku <span className="text-destructive">*</span></label>
          <input type="date" value={tanggalMulai} onChange={(e) => setTanggalMulai(e.target.value)} required
            className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
      </div>

      {tanggalMulai && (
        <div className="flex items-center gap-2.5 px-3 py-2.5 bg-blue-50 rounded-lg border border-blue-100">
          <Calendar className="w-4 h-4 text-blue-500 flex-shrink-0" />
          <p className="text-xs text-blue-700">
            KGB berikutnya diperkirakan: <strong>{formatDate(hitungKGBBerikutnya(tanggalMulai))}</strong>
          </p>
        </div>
      )}

      {/* Status */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground block">Status</label>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(STATUS_CONFIG) as StatusKGB[]).map((s) => (
            <button key={s} type="button" onClick={() => setStatus(s)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                status === s ? STATUS_CONFIG[s].bg + " " + STATUS_CONFIG[s].color + " border-current" : "bg-secondary text-muted-foreground border-border hover:bg-secondary/80"
              }`}>
              {STATUS_CONFIG[s].icon}
              {STATUS_CONFIG[s].label}
            </button>
          ))}
        </div>
      </div>

      {/* Keterangan */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground block">Keterangan</label>
        <textarea value={keterangan} onChange={(e) => setKeterangan(e.target.value)} rows={2}
          placeholder="Catatan tambahan..."
          className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none" />
      </div>

      {/* Tambah ke Google Calendar */}
      {tanggalMulai && selectedPegawai && (
        <div className="flex items-center gap-3 px-4 py-3 bg-secondary rounded-xl">
          <input type="checkbox" id="addCal" checked={addToCalendar} onChange={(e) => setAddToCalendar(e.target.checked)}
            className="w-4 h-4 rounded accent-primary" />
          <label htmlFor="addCal" className="text-xs font-medium text-foreground cursor-pointer flex-1">
            Tambahkan ke Google Calendar setelah menyimpan
          </label>
        </div>
      )}

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onCancel}
          className="flex-1 py-2.5 text-sm font-medium text-foreground bg-secondary rounded-xl hover:bg-secondary/80 transition-colors">
          Batal
        </button>
        <button type="submit"
          className="flex-1 py-2.5 text-sm font-semibold text-white rounded-xl hover:opacity-90 transition-opacity"
          style={{ background: "var(--hospital-blue)" }}>
          {initial ? "Simpan Perubahan" : "Tambah KGB"}
        </button>
      </div>

      {addToCalendar && tanggalMulai && selectedPegawai && (
        <button type="button" onClick={handleAddToCalendar}
          className="w-full flex items-center justify-center gap-2 py-2 text-sm font-medium text-blue-700 bg-blue-50 rounded-xl border border-blue-200 hover:bg-blue-100 transition-colors">
          <ExternalLink className="w-4 h-4" />
          Buka Google Calendar untuk menambahkan
        </button>
      )}
    </form>
  );
}

// ── Komponen utama ─────────────────────────────────────────────────────────
export default function KGBModule({ pegawaiList, onClose, onToast }: Props) {
  const [list, setList] = useState<KGB[]>([]);
  const [view, setView] = useState<"list" | "form" | "detail">("list");
  const [selected, setSelected] = useState<KGB | null>(null);
  const [filterStatus, setFilterStatus] = useState<StatusKGB | "">("");
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    setList(kgbService.getAll());
  }, []);

  const filtered = useMemo(() => {
    return list.filter((k) => {
      const matchStatus = !filterStatus || k.status === filterStatus;
      const matchSearch = !search ||
        k.pegawaiNama.toLowerCase().includes(search.toLowerCase()) ||
        k.nip.toLowerCase().includes(search.toLowerCase());
      return matchStatus && matchSearch;
    });
  }, [list, filterStatus, search]);

  const jatuhTempo = useMemo(() => list.filter((k) => {
    if (k.status === "Selesai" || k.status === "Ditolak") return false;
    const hari = hariLagi(k.tanggalMulai);
    return hari >= 0 && hari <= 60;
  }), [list]);

  const handleSave = (data: Omit<KGB, "id" | "createdAt" | "updatedAt">) => {
    if (selected) {
      kgbService.update(selected.id, data);
      onToast("Data KGB berhasil diperbarui");
    } else {
      kgbService.create(data);
      onToast("Data KGB berhasil ditambahkan");
    }
    setList(kgbService.getAll());
    setView("list");
    setSelected(null);
  };

  const handleDelete = (id: string) => {
    setDeleting(id);
    setTimeout(() => {
      kgbService.delete(id);
      setList(kgbService.getAll());
      setDeleting(null);
      onToast("Data KGB berhasil dihapus");
    }, 300);
  };

  const handleStatusChange = (id: string, status: StatusKGB) => {
    kgbService.update(id, { status });
    setList(kgbService.getAll());
    onToast(`Status KGB diperbarui menjadi "${status}"`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "var(--hospital-blue)" }}>
              <TrendingUp className="w-4.5 h-4.5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">Kenaikan Gaji Berkala (KGB)</h2>
              <p className="text-xs text-muted-foreground">Berdasarkan PP No. 7 Tahun 1977 & Permen PANRB No. 7/2023</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {view === "list" && (
              <button onClick={() => { setSelected(null); setView("form"); }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white rounded-lg hover:opacity-90 transition-opacity"
                style={{ background: "var(--hospital-blue)" }}>
                <Plus className="w-3.5 h-3.5" /> Tambah KGB
              </button>
            )}
            <button onClick={onClose} className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Alert jatuh tempo */}
        {view === "list" && jatuhTempo.length > 0 && (
          <div className="mx-6 mt-4 flex items-start gap-3 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-amber-800">
                {jatuhTempo.length} KGB akan jatuh tempo dalam 60 hari ke depan
              </p>
              <p className="text-xs text-amber-600 mt-0.5">
                {jatuhTempo.map(k => `${k.pegawaiNama} (${hariLagi(k.tanggalMulai)} hari lagi)`).join(" · ")}
              </p>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {view === "form" ? (
            <div className="p-6">
              <div className="flex items-center gap-2 mb-5">
                <button onClick={() => { setView("list"); setSelected(null); }}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors">
                  ← Kembali
                </button>
                <span className="text-xs text-muted-foreground">/</span>
                <span className="text-xs font-medium text-foreground">{selected ? "Edit KGB" : "Tambah KGB Baru"}</span>
              </div>
              <KGBForm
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
                {(["Menunggu", "Diproses", "Selesai", "Ditolak"] as StatusKGB[]).map((s) => {
                  const count = list.filter(k => k.status === s).length;
                  const cfg = STATUS_CONFIG[s];
                  return (
                    <button key={s} onClick={() => setFilterStatus(filterStatus === s ? "" : s)}
                      className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-left transition-all ${
                        filterStatus === s ? cfg.bg + " " + cfg.color + " border-current shadow-sm" : "bg-card border-border hover:bg-secondary"
                      }`}>
                      <span className={filterStatus === s ? cfg.color : "text-muted-foreground"}>{cfg.icon}</span>
                      <div>
                        <p className={`text-lg font-bold leading-none ${filterStatus === s ? cfg.color : "text-foreground"}`}>{count}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{cfg.label}</p>
                      </div>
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

              {/* Tabel */}
              {filtered.length === 0 ? (
                <div className="text-center py-12">
                  <TrendingUp className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-sm font-medium text-muted-foreground">Belum ada data KGB</p>
                  <p className="text-xs text-muted-foreground mt-1">Klik "Tambah KGB" untuk menambahkan data</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filtered.map((k) => {
                    const cfg = STATUS_CONFIG[k.status];
                    const hari = hariLagi(k.tanggalMulai);
                    const isJatuhTempo = hari >= 0 && hari <= 60 && k.status !== "Selesai" && k.status !== "Ditolak";
                    return (
                      <div key={k.id}
                        className={`flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl border transition-all ${
                          isJatuhTempo ? "border-amber-300 bg-amber-50/50" : "border-border bg-card hover:bg-secondary/40"
                        } ${deleting === k.id ? "opacity-50 scale-95" : ""}`}>
                        {/* Info pegawai */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-semibold text-foreground truncate">{k.pegawaiNama}</p>
                            {isJatuhTempo && (
                              <span className="flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-200">
                                <AlertTriangle className="w-3 h-3" /> {hari} hari lagi
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">{k.nip || "—"} &bull; {k.unitKerja}</p>
                          <div className="flex items-center gap-3 mt-2 flex-wrap">
                            <span className="text-xs font-medium text-foreground bg-secondary px-2 py-1 rounded-lg">
                              {k.golonganLama} <span className="text-muted-foreground">→</span> {k.golonganBaru}
                            </span>
                            {k.gajiPokokBaru > 0 && (
                              <span className="text-xs text-emerald-700 font-medium">
                                {formatRupiah(k.gajiPokokBaru)}
                              </span>
                            )}
                            <span className="text-xs text-muted-foreground">
                              Berlaku: {formatDate(k.tanggalMulai)}
                            </span>
                          </div>
                        </div>

                        {/* Status + Actions */}
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <div className="relative group">
                            <button className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border ${cfg.bg} ${cfg.color}`}>
                              {cfg.icon} {cfg.label} <ChevronDown className="w-3 h-3" />
                            </button>
                            <div className="absolute right-0 top-full mt-1 w-36 bg-card border border-border rounded-xl shadow-xl py-1 z-10 hidden group-hover:block">
                              {(Object.keys(STATUS_CONFIG) as StatusKGB[]).map((s) => (
                                <button key={s} onClick={() => handleStatusChange(k.id, s)}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-secondary transition-colors text-left">
                                  <span className={STATUS_CONFIG[s].color}>{STATUS_CONFIG[s].icon}</span>
                                  {STATUS_CONFIG[s].label}
                                </button>
                              ))}
                            </div>
                          </div>
                          <button onClick={() => { setSelected(k); setView("form"); }}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => handleDelete(k.id)}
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
