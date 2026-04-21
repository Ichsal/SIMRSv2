import { Pegawai } from "./types";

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

const BULK_RESULT_KEY = "simrs_bulk_import_results";

const DOC_TYPE_PATTERNS: { type: BulkDocType; regex: RegExp[] }[] = [
  { type: "STR", regex: [/\bstr\b/i] },
  { type: "SIP", regex: [/\bsip\b/i] },
  { type: "Ijazah", regex: [/\bijazah\b/i] },
  { type: "SK", regex: [/\bsk\b/i, /\bsurat[\s_-]*keputusan\b/i] },
  { type: "Sertifikat", regex: [/\bsertifikat\b/i, /\bcertificate\b/i] },
];

function detectDocType(fileName: string): BulkDocType {
  for (const item of DOC_TYPE_PATTERNS) {
    if (item.regex.some((r) => r.test(fileName))) return item.type;
  }
  return "Lainnya";
}

function detectNip(fileName: string): string | undefined {
  const cleaned = fileName.replace(/\.[^.]+$/, "").replace(/[^\w]/g, ' ');
  // NIP 16-18 digit, atau dengan letters seperti 19750101 2005 01 1 001
  const patterns = [
    /\b\d{18}\b/g,
    /\b\d{16,17}\b/g,
    /(\d{8})\s+(\d{4})\s+(\d{2})\s+(\d{1,3})\b/g, // YYYYMMDD YYYY XX XXX
    /\bNIP[:\s]*(\d{16,18})\b/gi
  ];
  for (const pat of patterns) {
    const m = cleaned.match(pat);
    if (m) return m[1] || m[0];
  }
  return undefined;
}

export function parseBulkFileName(fileName: string, pegawaiList: Pegawai[]): BulkParsedDocument {
  const now = new Date().toISOString();
  const nip = detectNip(fileName);
  const docType = detectDocType(fileName);

  if (!nip) {
    return {
      id: crypto.randomUUID(),
      fileName,
      docType,
      status: "review",
      reason: "NIP tidak ditemukan pada nama file",
      createdAt: now,
    };
  }

  const pegawai = pegawaiList.find((p) => p.nip === nip);
  if (!pegawai) {
    return {
      id: crypto.randomUUID(),
      fileName,
      nipDetected: nip,
      docType,
      status: "review",
      reason: "NIP ditemukan tetapi tidak cocok dengan data pegawai",
      createdAt: now,
    };
  }

  return {
    id: crypto.randomUUID(),
    fileName,
    pegawaiId: pegawai.id,
    pegawaiNama: pegawai.nama,
    nipDetected: nip,
    docType,
    status: "success",
    createdAt: now,
  };
}

const DOC_TYPE_TO_PEGAWAI_FIELD: Partial<Record<BulkDocType, keyof Pegawai>> = {
  STR: "linkSTR",
  SIP: "linkSIP",
  Ijazah: "linkIjazah",
  SK: "linkSK",
  Sertifikat: "linkSertifikat",
};

export function mapBulkSuccessToPegawaiPatch(
  items: BulkParsedDocument[],
  currentPegawaiId: string
): Partial<Pegawai> {
  const patch: Partial<Pegawai> = {};
  for (const item of items) {
    if (item.status !== "success") continue;
    if (item.pegawaiId !== currentPegawaiId) continue;
    const key = DOC_TYPE_TO_PEGAWAI_FIELD[item.docType];
    if (!key) continue;
  // Real filename placeholder - user can upload manually or batch
  (patch as Record<string, string>)[key] = `📎 ${item.fileName}`;
  }
  return patch;
}

export const bulkImportStorage = {
  getAll(): BulkParsedDocument[] {
    try {
      const raw = localStorage.getItem(BULK_RESULT_KEY);
      return raw ? (JSON.parse(raw) as BulkParsedDocument[]) : [];
    } catch {
      return [];
    }
  },

  saveAll(items: BulkParsedDocument[]): void {
    localStorage.setItem(BULK_RESULT_KEY, JSON.stringify(items));
  },

  append(items: BulkParsedDocument[]): void {
    const current = this.getAll();
    this.saveAll([...items, ...current]);
  },

  clear(): void {
    localStorage.removeItem(BULK_RESULT_KEY);
  },
};
