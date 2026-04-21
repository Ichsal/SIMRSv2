"use client";

import { useState, useMemo } from "react";
import { AlertTriangle, ChevronDown, ChevronUp, ExternalLink } from "lucide-react";
import { Pegawai, getStatusExpireDokumen } from "@/lib/types";

interface Props {
  pegawaiList: Pegawai[];
  onOpenDokumen: (pegawai: Pegawai) => void;
  /** Jika true, tampil sebagai banner kompak di dalam halaman data pegawai */
  inline?: boolean;
}

// Unit kerja yang dikecualikan dari peringatan SIP
// Pencocokan kata penuh: "Manajemen", "MANAJEMEN", "manajemen SDM", dll
const UNIT_DIKECUALIKAN = ["manajemen"];

function isDikecualikan(unitKerja: string): boolean {
  if (!unitKerja) return false;
  const lower = unitKerja.toLowerCase().trim();
  return UNIT_DIKECUALIKAN.some((u) => {
    // Cocokkan kata penuh — unit harus dimulai dengan kata tsb atau mengandungnya sebagai kata terpisah
    const regex = new RegExp(`(^|\\s|-)${u}(\\s|-|$)`);
    return regex.test(lower);
  });
}

interface SIPResult {
  pegawai: Pegawai;
  alasan: "tidak_ada" | "expired" | "akan_expire";
}

function getDaruratSIP(list: Pegawai[]): SIPResult[] {
  return list
    .filter((p) => !isDikecualikan(p.unitKerja))
    .flatMap((p): SIPResult[] => {
      // Tidak punya SIP sama sekali
      if (!p.linkSIP || p.linkSIP.trim() === "") {
        return [{ pegawai: p, alasan: "tidak_ada" }];
      }
      // Punya SIP tapi expire / akan expire
      const status = getStatusExpireDokumen(p.expireSIP, 90);
      if (status === "expired") return [{ pegawai: p, alasan: "expired" }];
      if (status === "akan")    return [{ pegawai: p, alasan: "akan_expire" }];
      return [];
    });
}

const ALASAN_LABEL: Record<SIPResult["alasan"], { text: string; badge: string; badgeStyle: string }> = {
  tidak_ada:   { text: "Belum ada SIP",    badge: "Tidak Ada",   badgeStyle: "bg-red-100 text-red-700 border-red-200" },
  expired:     { text: "SIP sudah expired", badge: "Expired",     badgeStyle: "bg-red-100 text-red-700 border-red-200" },
  akan_expire: { text: "SIP segera expire", badge: "< 90 Hari",   badgeStyle: "bg-amber-100 text-amber-700 border-amber-200" },
};

export default function SIPWarning({ pegawaiList, onOpenDokumen, inline = false }: Props) {
  const [expanded, setExpanded] = useState(false);

  const daruratList = useMemo(() => getDaruratSIP(pegawaiList), [pegawaiList]);

  if (daruratList.length === 0) return null;

  return (
    <div className="rounded-xl border border-amber-300 overflow-hidden"
      style={{ background: "oklch(0.99 0.02 85)" }}>
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between gap-3 px-5 py-3 text-left hover:bg-amber-50/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-amber-100 flex-shrink-0">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-amber-900">
              {daruratList.length} Pegawai Perlu Perhatian SIP
            </p>
            <p className="text-xs text-amber-700">
              SIP tidak ada, sudah expired, atau akan expire dalam 90 hari &mdash; klik untuk lihat detail
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="px-2.5 py-1 text-xs font-bold text-amber-700 bg-amber-100 rounded-full border border-amber-200">
            {daruratList.length}
          </span>
          {expanded
            ? <ChevronUp className="w-4 h-4 text-amber-500" />
            : <ChevronDown className="w-4 h-4 text-amber-500" />}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-amber-200 px-5 py-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {daruratList.map(({ pegawai: p, alasan }) => {
              const cfg = ALASAN_LABEL[alasan];
              return (
                <div key={p.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 bg-white rounded-xl border border-amber-200 hover:border-amber-400 transition-colors">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                      style={{ background: "var(--hospital-blue)" }}>
                      {p.nama.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">{p.nama}</p>
                      <p className="text-xs text-muted-foreground">{cfg.text}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${cfg.badgeStyle}`}>
                      {cfg.badge}
                    </span>
                    <button
                      onClick={() => onOpenDokumen(p)}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-amber-700 bg-amber-50 rounded-lg border border-amber-200 hover:bg-amber-100 transition-colors">
                      <ExternalLink className="w-3 h-3" />
                      Update
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-amber-600 mt-3">
            * SIP wajib diperbaharui sesuai regulasi Kementerian Kesehatan. Pastikan semua tenaga medis memiliki SIP yang masih berlaku.
          </p>
        </div>
      )}
    </div>
  );
}
