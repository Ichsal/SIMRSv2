import { Absensi, KUOTA_CUTI_TAHUNAN } from "./types";

const LS_KEY = "simrs_absensi_data";

function getAll(): Absensi[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "[]") as Absensi[];
  } catch {
    return [];
  }
}

function saveAll(list: Absensi[]): void {
  localStorage.setItem(LS_KEY, JSON.stringify(list));
}

function create(data: Omit<Absensi, "id" | "createdAt" | "updatedAt">): Absensi {
  const now = new Date().toISOString();
  const record: Absensi = { ...data, id: crypto.randomUUID(), createdAt: now, updatedAt: now };
  saveAll([...getAll(), record]);
  return record;
}

function update(id: string, updates: Partial<Absensi>): Absensi | null {
  const all = getAll();
  const idx = all.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  all[idx] = { ...all[idx], ...updates, updatedAt: new Date().toISOString() };
  saveAll(all);
  return all[idx];
}

function remove(id: string): boolean {
  const all = getAll();
  const next = all.filter((a) => a.id !== id);
  if (next.length === all.length) return false;
  saveAll(next);
  return true;
}

function getByPegawai(pegawaiId: string): Absensi[] {
  return getAll().filter((a) => a.pegawaiId === pegawaiId);
}

/** Hitung sisa kuota cuti tahunan pegawai untuk tahun berjalan */
export function getSisaCutiTahunan(pegawaiId: string, tahun?: number): number {
  const thn = tahun ?? new Date().getFullYear();
  const terpakai = getAll()
    .filter(
      (a) =>
        a.pegawaiId === pegawaiId &&
        a.jenis === "Cuti Tahunan" &&
        a.status === "Disetujui" &&
        new Date(a.tanggalMulai).getFullYear() === thn
    )
    .reduce((sum, a) => sum + a.jumlahHari, 0);
  return Math.max(0, KUOTA_CUTI_TAHUNAN - terpakai);
}

/** Hitung jumlah hari kerja antara dua tanggal (Mon-Fri, tanpa libur nasional) */
export function hitungHariKerja(mulai: string, selesai: string): number {
  const start = new Date(mulai);
  const end = new Date(selesai);
  let count = 0;
  const cur = new Date(start);
  while (cur <= end) {
    const day = cur.getDay();
    if (day !== 0 && day !== 6) count++;
    cur.setDate(cur.getDate() + 1);
  }
  return count;
}

/** Statistik absensi per pegawai tahun berjalan */
export function getStatistikAbsensi(pegawaiId: string) {
  const thn = new Date().getFullYear();
  const list = getAll().filter(
    (a) => a.pegawaiId === pegawaiId && new Date(a.tanggalMulai).getFullYear() === thn
  );
  return {
    cutiTahunanTerpakai: list
      .filter((a) => a.jenis === "Cuti Tahunan" && a.status === "Disetujui")
      .reduce((s, a) => s + a.jumlahHari, 0),
    sisaCutiTahunan: getSisaCutiTahunan(pegawaiId, thn),
    totalSakit: list
      .filter((a) => (a.jenis === "Cuti Sakit" || a.jenis === "Sakit") && a.status === "Disetujui")
      .reduce((s, a) => s + a.jumlahHari, 0),
    totalIzin: list
      .filter((a) => a.jenis === "Izin" && a.status === "Disetujui")
      .reduce((s, a) => s + a.jumlahHari, 0),
    menungguPersetujuan: list.filter((a) => a.status === "Menunggu").length,
  };
}

export const absensiService = {
  getAll,
  getByPegawai,
  create,
  update,
  delete: remove,
  getSisaCutiTahunan,
  getStatistikAbsensi,
};
