"use client";

import { useState, useRef } from "react";
import {
  X, Download, Upload, Database, FileSpreadsheet,
  CheckCircle, AlertCircle, RefreshCw,
} from "lucide-react";
import { Pegawai } from "@/lib/types";
import { exportPegawaiToCSV, backupAllData, restoreFromBackup } from "@/lib/export";

interface Props {
  data: Pegawai[];
  onClose: () => void;
  onRestored: () => void;
}

export default function ExportBackup({ data, onClose, onRestored }: Props) {
  const [restoreStatus, setRestoreStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [restoreMsg, setRestoreMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const handleExportCSV = () => {
    exportPegawaiToCSV(data);
  };

  const handleBackup = () => {
    backupAllData();
  };

  const handleRestoreClick = () => {
    fileRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreStatus("loading");
    setRestoreMsg("");
    const result = await restoreFromBackup(file);
    if (result.success) {
      setRestoreStatus("success");
      setRestoreMsg(`Berhasil restore ${result.keysRestored.length} kategori data. Halaman akan dimuat ulang...`);
      setTimeout(() => {
        onRestored();
        onClose();
      }, 2000);
    } else {
      setRestoreStatus("error");
      setRestoreMsg(result.errors.join(". "));
    }
    // Reset input agar bisa pilih file yang sama lagi
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-md flex flex-col">

        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4 rounded-t-2xl flex-shrink-0"
          style={{ background: "var(--hospital-blue)" }}
        >
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-white" />
            <div>
              <p className="text-white font-bold text-base leading-tight">Export & Backup</p>
              <p className="text-white/60 text-xs">Unduh data atau backup seluruh sistem</p>
            </div>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">

          {/* Export CSV */}
          <div className="rounded-xl border border-border overflow-hidden">
            <div className="px-4 py-3 border-b border-border bg-secondary/30">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <p className="text-sm font-semibold text-foreground">Export Data Pegawai</p>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Download semua data pegawai dalam format CSV yang dapat dibuka di Excel / Google Sheets.
              </p>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="text-xs text-muted-foreground">
                {data.length} pegawai &bull; Semua kolom termasuk nama, NIP, jabatan, dokumen, masa kerja
              </div>
              <button
                onClick={handleExportCSV}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg transition-all hover:opacity-90 flex-shrink-0"
                style={{ background: "oklch(0.52 0.15 150)" }}
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          {/* Backup JSON */}
          <div className="rounded-xl border border-border overflow-hidden">
            <div className="px-4 py-3 border-b border-border bg-secondary/30">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4" style={{ color: "var(--hospital-blue)" }} />
                <p className="text-sm font-semibold text-foreground">Backup Seluruh Data</p>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Backup semua data ke file JSON: pegawai, KGB, absensi, ruangan, user, audit log.
              </p>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="text-xs text-muted-foreground">
                Format .json &bull; Dapat di-restore kembali ke sistem
              </div>
              <button
                onClick={handleBackup}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg transition-all hover:opacity-90 flex-shrink-0"
                style={{ background: "var(--hospital-blue)" }}
              >
                <Download className="w-3.5 h-3.5" />
                Backup
              </button>
            </div>
          </div>

          {/* Restore */}
          <div className="rounded-xl border overflow-hidden"
            style={{ borderColor: "oklch(0.72 0.17 30)" }}>
            <div className="px-4 py-3 border-b" style={{ borderColor: "oklch(0.86 0.06 30)", background: "oklch(0.97 0.02 30)" }}>
              <div className="flex items-center gap-2">
                <Upload className="w-4 h-4" style={{ color: "oklch(0.5 0.2 30)" }} />
                <p className="text-sm font-semibold text-foreground">Restore dari Backup</p>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Unggah file backup (.json) untuk mengembalikan data. Semua data saat ini akan ditimpa.
              </p>
            </div>
            <div className="px-4 py-3 space-y-3">
              {restoreStatus === "idle" && (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">
                    Pilih file .json hasil backup sebelumnya
                  </p>
                  <button
                    onClick={handleRestoreClick}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border transition-all hover:bg-muted flex-shrink-0"
                    style={{ borderColor: "oklch(0.72 0.17 30)", color: "oklch(0.45 0.2 30)" }}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Pilih File
                  </button>
                </div>
              )}

              {restoreStatus === "loading" && (
                <div className="flex items-center gap-2 py-1">
                  <RefreshCw className="w-4 h-4 animate-spin text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">Memproses file backup...</p>
                </div>
              )}

              {restoreStatus === "success" && (
                <div className="flex items-start gap-2 p-3 rounded-lg"
                  style={{ background: "oklch(0.96 0.04 150)" }}>
                  <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: "oklch(0.52 0.15 150)" }} />
                  <p className="text-xs font-medium" style={{ color: "oklch(0.35 0.15 150)" }}>{restoreMsg}</p>
                </div>
              )}

              {restoreStatus === "error" && (
                <div className="flex items-start gap-2">
                  <div className="flex items-start gap-2 p-3 rounded-lg flex-1"
                    style={{ background: "oklch(0.96 0.04 30)" }}>
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: "oklch(0.5 0.2 30)" }} />
                    <p className="text-xs font-medium" style={{ color: "oklch(0.4 0.2 30)" }}>{restoreMsg}</p>
                  </div>
                  <button
                    onClick={() => { setRestoreStatus("idle"); setRestoreMsg(""); }}
                    className="text-xs text-muted-foreground hover:text-foreground px-2 py-1"
                  >
                    Coba Lagi
                  </button>
                </div>
              )}
            </div>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        <div className="px-5 pb-5">
          <button
            onClick={onClose}
            className="w-full py-2.5 text-sm font-medium text-foreground bg-secondary rounded-xl hover:bg-secondary/80 transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
