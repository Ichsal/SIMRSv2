import { KGB } from "./types";

const LS_KEY = "simrs_kgb_data";

function getAll(): KGB[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "[]") as KGB[];
  } catch {
    return [];
  }
}

function saveAll(list: KGB[]): void {
  localStorage.setItem(LS_KEY, JSON.stringify(list));
}

function create(data: Omit<KGB, "id" | "createdAt" | "updatedAt">): KGB {
  const now = new Date().toISOString();
  const record: KGB = { ...data, id: crypto.randomUUID(), createdAt: now, updatedAt: now };
  saveAll([...getAll(), record]);
  return record;
}

function update(id: string, updates: Partial<KGB>): KGB | null {
  const all = getAll();
  const idx = all.findIndex((k) => k.id === id);
  if (idx === -1) return null;
  all[idx] = { ...all[idx], ...updates, updatedAt: new Date().toISOString() };
  saveAll(all);
  return all[idx];
}

function remove(id: string): boolean {
  const all = getAll();
  const next = all.filter((k) => k.id !== id);
  if (next.length === all.length) return false;
  saveAll(next);
  return true;
}

function getByPegawai(pegawaiId: string): KGB[] {
  return getAll().filter((k) => k.pegawaiId === pegawaiId);
}

/** Hitung tanggal KGB berikutnya (+ 2 tahun dari tanggalMulai) */
export function hitungKGBBerikutnya(tanggalMulai: string): string {
  const d = new Date(tanggalMulai);
  d.setFullYear(d.getFullYear() + 2);
  return d.toISOString().split("T")[0];
}

/** Periksa apakah ada KGB yang akan jatuh tempo dalam N hari ke depan */
export function getKGBJatuhTempo(hariKedepan = 60): KGB[] {
  const today = new Date();
  const batas = new Date();
  batas.setDate(batas.getDate() + hariKedepan);
  return getAll().filter((k) => {
    if (k.status === "Selesai" || k.status === "Ditolak") return false;
    const tgl = new Date(k.tanggalMulai);
    return tgl >= today && tgl <= batas;
  });
}

export const kgbService = {
  getAll,
  getByPegawai,
  create,
  update,
  delete: remove,
  getKGBJatuhTempo,
};
