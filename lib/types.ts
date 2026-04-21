export type JenisPegawai = "Honorer" | "P3K Paruh Waktu" | "P3K Penuh Waktu" | "PNS";
export type UnitKerja = "Manajemen" | "Pelayanan";

export interface DokumenTambahan {
  id: string;
  label: string;
  url: string;
}

export type BulkDocType =
  | "STR"
  | "SIP"
  | "Ijazah"
  | "SK"
  | "Sertifikat"
  | "Lainnya";

export type BulkImportStatus = "success" | "review" | "failed";

export interface BulkParsedDocument {
  id: string;
  fileName: string;
  pegawaiId?: string;
  pegawaiNama?: string;
  nipDetected?: string;
  docType: BulkDocType;
  status: BulkImportStatus;
  reason?: string;
  createdAt: string;
}

export interface Pegawai {
  id: string;
  nama: string;
  nip: string;
  jenisPegawai: JenisPegawai;
  unitKerja: UnitKerja;
  subUnit: string;
  ruangan: string;
  jabatan: string;
  golongan: string;            // contoh: "III/b" — opsional, terutama PNS
  tanggalMasuk: string;        // ISO date string YYYY-MM-DD
  tanggalLahir: string;        // ISO date string YYYY-MM-DD
  noTelepon: string;
  email: string;
  // Tanggal expire dokumen (STR seumur hidup, tidak perlu expire)
  expireSIP: string;           // ISO date string YYYY-MM-DD
  // Dokumen bawaan (5 standar)
  linkSTR: string;
  linkSIP: string;
  linkIjazah: string;
  linkSK: string;
  linkSertifikat: string;
  // Dokumen tambahan (bebas oleh admin)
  dokumenTambahan: DokumenTambahan[];
  createdAt: string;
  updatedAt: string;
}

export interface FilterState {
  search: string;
  unitKerja: string;
  subUnit: string;
  ruangan: string;
  jenisPegawai: string;
  tanggalDari: string;
  tanggalSampai: string;
}

export const UNIT_KERJA_OPTIONS: UnitKerja[] = ["Manajemen", "Pelayanan"];

export const SUB_UNIT_OPTIONS: Record<UnitKerja, string[]> = {
  Manajemen: ["Kepegawaian", "Umum dan Perlengkapan", "Direktur", "Keuangan"],
  Pelayanan: ["Keperawatan", "Pelayanan Medis"],
};

export const DEFAULT_RUANGAN: string[] = [
  "IGD",
  "Rawat Jalan (Poli)",
  "Rawat Inap - Anggrek",
  "Rawat Inap - Mawar",
  "Rawat Inap - Amarilis",
  "Rawat Inap - Asoka / Sakura",
  "Rawat Inap - Lavender",
  "Rawat Inap - Teratai",
];

export const JENIS_PEGAWAI_OPTIONS: JenisPegawai[] = [
  "Honorer",
  "P3K Paruh Waktu",
  "P3K Penuh Waktu",
  "PNS",
];

export const DOKUMEN_FIELDS: { key: keyof Pegawai; label: string }[] = [
  { key: "linkSTR", label: "STR" },
  { key: "linkSIP", label: "SIP" },
  { key: "linkIjazah", label: "Ijazah" },
  { key: "linkSK", label: "SK" },
  { key: "linkSertifikat", label: "Sertifikat" },
];

// ── Helper Pegawai ─────────────────────────────────────────────────────────

/** Hitung umur dalam tahun dari tanggal lahir */
export function hitungUmur(tanggalLahir: string): number | null {
  if (!tanggalLahir) return null;
  const lahir = new Date(tanggalLahir);
  const today = new Date();
  let age = today.getFullYear() - lahir.getFullYear();
  const m = today.getMonth() - lahir.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < lahir.getDate())) age--;
  return age;
}

/** Hitung masa kerja dari tanggal masuk */
export function hitungMasaKerja(tanggalMasuk: string): string {
  if (!tanggalMasuk) return "-";
  const masuk = new Date(tanggalMasuk);
  const today = new Date();
  let years = today.getFullYear() - masuk.getFullYear();
  let months = today.getMonth() - masuk.getMonth();
  if (months < 0) { years--; months += 12; }
  if (years <= 0 && months <= 0) return "< 1 bulan";
  if (years === 0) return `${months} bulan`;
  return `${years} thn ${months} bln`;
}

/** Cek apakah pegawai akan pensiun dalam N bulan ke depan (usia pensiun PNS = 58/60 th) */
export function getStatusPensiun(pegawai: Pegawai, batasBulan = 24): "akan" | "segera" | null {
  if (!pegawai.tanggalLahir) return null;
  if (pegawai.jenisPegawai !== "PNS") return null;
  const usiaPensiun = 58; // tahun
  const umur = hitungUmur(pegawai.tanggalLahir);
  if (umur === null) return null;
  const selisihTahun = usiaPensiun - umur;
  if (selisihTahun <= 0) return "segera";      // sudah/melewati usia pensiun
  if (selisihTahun * 12 <= batasBulan) return "akan";  // dalam 2 tahun
  return null;
}

/** Cek apakah dokumen (SIP/STR) akan expire dalam N hari */
export function getStatusExpireDokumen(expireDate: string, hariKedepan = 90): "expired" | "akan" | null {
  if (!expireDate) return null;
  const exp = new Date(expireDate);
  const today = new Date();
  const batas = new Date();
  batas.setDate(batas.getDate() + hariKedepan);
  if (exp < today) return "expired";
  if (exp <= batas) return "akan";
  return null;
}

// URL Google Apps Script disimpan di localStorage (key: "simrs_apps_script_url")
// Dikelola lewat menu "Setup Google Sheets" di aplikasi — tidak perlu edit kode

// ── KGB (Kenaikan Gaji Berkala) ───────────────────────────────────────────
export type StatusKGB = "Menunggu" | "Diproses" | "Selesai" | "Ditolak";

export interface KGB {
  id: string;
  pegawaiId: string;
  pegawaiNama: string;
  nip: string;
  jabatan: string;
  unitKerja: string;
  // Masa kerja golongan (setiap 2 tahun untuk PNS)
  masaKerjaGolongan: string; // contoh: "10 Tahun 0 Bulan"
  golonganLama: string;      // contoh: "III/b"
  golonganBaru: string;      // contoh: "III/c"
  gajiPokok: number;         // Gaji pokok sekarang (Rp)
  gajiPokokBaru: number;     // Gaji pokok setelah KGB (Rp)
  tanggalMulai: string;      // Tanggal berlaku KGB (ISO date)
  tanggalBerakhir: string;   // Perkiraan KGB berikutnya
  status: StatusKGB;
  keterangan: string;
  googleCalendarEventId?: string;
  createdAt: string;
  updatedAt: string;
}

// ── Absensi (Cuti / Izin / Sakit) ────────────────────────────────────────
export type JenisAbsensi = "Cuti Tahunan" | "Cuti Sakit" | "Cuti Melahirkan" | "Cuti Alasan Penting" | "Izin" | "Sakit";

export type StatusAbsensi = "Menunggu" | "Disetujui" | "Ditolak";

export interface Absensi {
  id: string;
  pegawaiId: string;
  pegawaiNama: string;
  nip: string;
  unitKerja: string;
  jenis: JenisAbsensi;
  tanggalMulai: string;   // ISO date
  tanggalSelesai: string; // ISO date
  jumlahHari: number;
  alasan: string;
  keterangan: string;
  status: StatusAbsensi;
  disetujuiOleh?: string;
  dokumenPendukung?: string; // link Google Drive
  googleCalendarEventId?: string;
  createdAt: string;
  updatedAt: string;
}

export const JENIS_ABSENSI_OPTIONS: JenisAbsensi[] = [
  "Cuti Tahunan",
  "Cuti Sakit",
  "Cuti Melahirkan",
  "Cuti Alasan Penting",
  "Izin",
  "Sakit",
];

// Kuota cuti tahunan default (hari kerja)
export const KUOTA_CUTI_TAHUNAN = 12;
