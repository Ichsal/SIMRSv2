// ============================================================
// lib/export.ts — Export CSV & Backup/Restore seluruh data
// ============================================================

import { Pegawai, hitungMasaKerja, hitungUmur } from "./types";

// ─── CSV Export ──────────────────────────────────────────────────────────────

function escapeCSV(val: unknown): string {
  if (val === null || val === undefined) return "";
  const str = String(val);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportPegawaiToCSV(data: Pegawai[], filename = "data_pegawai"): void {
  const headers = [
    "No",
    "Nama Lengkap",
    "NIP",
    "Jenis Pegawai",
    "Golongan",
    "Unit Kerja",
    "Sub Unit",
    "Ruangan",
    "Jabatan",
    "Tanggal Lahir",
    "Umur",
    "Tanggal Masuk",
    "Masa Kerja",
    "No. Telepon",
    "Email",
    "STR",
    "SIP",
    "Expire STR",
    "Expire SIP",
    "Ijazah",
    "SK",
    "Sertifikat",
    "Jumlah Dokumen Tambahan",
  ];

  const rows = data.map((p, i) => [
    i + 1,
    p.nama,
    p.nip || "-",
    p.jenisPegawai,
    p.golongan || "-",
    p.unitKerja,
    p.subUnit || "-",
    p.ruangan || "-",
    p.jabatan,
    p.tanggalLahir || "-",
    hitungUmur(p.tanggalLahir) ?? "-",
    p.tanggalMasuk || "-",
    hitungMasaKerja(p.tanggalMasuk),
    p.noTelepon || "-",
    p.email || "-",
    p.linkSTR ? "Ada" : "Tidak Ada",
    p.linkSIP ? "Ada" : "Tidak Ada",
    "-",  // STR seumur hidup
    p.expireSIP || "-",
    p.linkIjazah ? "Ada" : "Tidak Ada",
    p.linkSK ? "Ada" : "Tidak Ada",
    p.linkSertifikat ? "Ada" : "Tidak Ada",
    p.dokumenTambahan?.length ?? 0,
  ]);

  const csvContent =
    "\uFEFF" + // BOM untuk Excel agar UTF-8 terbaca
    [headers, ...rows].map((row) => row.map(escapeCSV).join(",")).join("\n");

  downloadFile(csvContent, `${filename}_${getDateStamp()}.csv`, "text/csv;charset=utf-8;");
}

// ─── Backup seluruh data localStorage ke JSON ────────────────────────────────

const BACKUP_KEYS = [
  "simrs_pegawai",
  "simrs_ruangan",
  "simrs_kgb_data",
  "simrs_absensi_data",
  "simrs_users",
  "simrs_audit_log",
  "simrs_apps_script_url",
];

export function backupAllData(): void {
  const backup: Record<string, unknown> = {
    _meta: {
      exportedAt: new Date().toISOString(),
      version: "1.0",
      source: "SIMRS Pegawai",
    },
  };

  BACKUP_KEYS.forEach((key) => {
    const raw = localStorage.getItem(key);
    if (raw) {
      try {
        backup[key] = JSON.parse(raw);
      } catch {
        backup[key] = raw;
      }
    }
  });

  const json = JSON.stringify(backup, null, 2);
  downloadFile(json, `simrs_backup_${getDateStamp()}.json`, "application/json");
}

export interface RestoreResult {
  success: boolean;
  keysRestored: string[];
  errors: string[];
}

export function restoreFromBackup(file: File): Promise<RestoreResult> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const result: RestoreResult = { success: false, keysRestored: [], errors: [] };
      try {
        const backup = JSON.parse(e.target?.result as string) as Record<string, unknown>;

        // Validasi minimal
        if (!backup._meta) {
          result.errors.push("File tidak valid: bukan file backup SIMRS");
          resolve(result);
          return;
        }

        BACKUP_KEYS.forEach((key) => {
          if (key in backup) {
            try {
              const val = typeof backup[key] === "string" ? backup[key] : JSON.stringify(backup[key]);
              localStorage.setItem(key, val as string);
              result.keysRestored.push(key);
            } catch {
              result.errors.push(`Gagal restore key: ${key}`);
            }
          }
        });

        result.success = result.keysRestored.length > 0;
        resolve(result);
      } catch {
        result.errors.push("File tidak dapat dibaca atau bukan JSON yang valid");
        resolve(result);
      }
    };
    reader.onerror = () => {
      resolve({ success: false, keysRestored: [], errors: ["Gagal membaca file"] });
    };
    reader.readAsText(file);
  });
}

// ─── Helper ──────────────────────────────────────────────────────────────────

function getDateStamp(): string {
  return new Date().toISOString().slice(0, 10).replace(/-/g, "");
}

function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
