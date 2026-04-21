"use client";

import { Users, Building2, Stethoscope, FileText, Clock } from "lucide-react";
import { Pegawai, getStatusPensiun } from "@/lib/types";

interface Props {
  data: Pegawai[];
}

export default function DashboardStats({ data }: Props) {
  const totalPegawai = data.length;
  const totalManajemen = data.filter((p) => p.unitKerja === "Manajemen").length;
  const totalPelayanan = data.filter((p) => p.unitKerja === "Pelayanan").length;

  // Dokumen lengkap: minimal 3 dokumen wajib (Ijazah + salah satu dari STR/SIP + SK)
  const totalDokumenLengkap = data.filter((p) => {
    const hasDok = [p.linkSTR, p.linkSIP, p.linkIjazah, p.linkSK, p.linkSertifikat].filter(Boolean).length;
    return hasDok >= 3;
  }).length;

  // Peringatan pensiun (PNS dalam 2 tahun)
  const akanPensiun = data.filter((p) => getStatusPensiun(p) !== null);



  const stats = [
    {
      label: "Total Pegawai",
      value: totalPegawai,
      icon: Users,
      color: "var(--hospital-blue)",
      bg: "oklch(0.94 0.04 240)",
    },
    {
      label: "Unit Manajemen",
      value: totalManajemen,
      icon: Building2,
      color: "oklch(0.5 0.15 195)",
      bg: "oklch(0.94 0.04 195)",
    },
    {
      label: "Unit Pelayanan",
      value: totalPelayanan,
      icon: Stethoscope,
      color: "oklch(0.52 0.15 150)",
      bg: "oklch(0.94 0.04 150)",
    },
    {
      label: "Dokumen Lengkap",
      value: totalDokumenLengkap,
      icon: FileText,
      color: "oklch(0.6 0.16 80)",
      bg: "oklch(0.96 0.04 80)",
    },
  ];

  // Per jenis kepegawaian
  const jenisCounts: Record<string, number> = {};
  data.forEach((p) => {
    jenisCounts[p.jenisPegawai] = (jenisCounts[p.jenisPegawai] || 0) + 1;
  });

  return (
    <section id="dashboard" className="space-y-4">
      <div className="flex items-center gap-2">
        <h2 className="text-lg font-bold text-foreground">Dashboard</h2>
        <span className="text-xs bg-accent/20 text-accent px-2 py-0.5 rounded-full font-medium">
          {new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })}
        </span>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s) => (
          <div key={s.label}
            className="bg-card rounded-xl p-4 border border-border shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
            {/* Subtle top accent line */}
            <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-xl opacity-60"
              style={{ background: s.color }} />
            <div className="flex items-start justify-between mb-3">
              <div className="rounded-lg p-2 flex-shrink-0" style={{ background: s.bg }}>
                <s.icon className="w-4 h-4" style={{ color: s.color }} />
              </div>
            </div>
            <p className="text-2xl font-bold tracking-tight" style={{ color: s.color }}>{s.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5 leading-snug">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Panel Peringatan Pensiun — hanya muncul jika ada */}
      {akanPensiun.length > 0 && (
        <div className="rounded-xl border overflow-hidden" style={{ borderColor: "oklch(0.75 0.15 60)" }}>
          <div className="flex items-center gap-2.5 px-4 py-3" style={{ background: "oklch(0.96 0.05 60)" }}>
            <Clock className="w-4 h-4 flex-shrink-0" style={{ color: "oklch(0.55 0.18 60)" }} />
            <p className="text-sm font-semibold" style={{ color: "oklch(0.45 0.18 60)" }}>
              Mendekati Pensiun ({akanPensiun.length} orang)
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-x sm:divide-y-0 divide-border"
            style={{ borderColor: "oklch(0.9 0.04 60)" }}>
            {akanPensiun.slice(0, 4).map((p) => (
              <div key={p.id} className="flex items-center justify-between px-4 py-2.5 bg-card">
                <div>
                  <p className="text-xs font-medium text-foreground leading-tight">{p.nama}</p>
                  <p className="text-xs text-muted-foreground">{p.jabatan}</p>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0"
                  style={{ background: "oklch(0.96 0.05 60)", color: "oklch(0.45 0.18 60)" }}>
                  {getStatusPensiun(p) === "segera" ? "Segera" : "< 2 Tahun"}
                </span>
              </div>
            ))}
          </div>
          {akanPensiun.length > 4 && (
            <p className="text-xs text-muted-foreground px-4 py-2 border-t border-border">
              +{akanPensiun.length - 4} lainnya...
            </p>
          )}
        </div>
      )}

      {/* Breakdown Jenis Kepegawaian */}
      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h3 className="text-sm font-semibold text-foreground">Rekap Jenis Kepegawaian</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Distribusi status kepegawaian seluruh pegawai</p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-border">
          {["PNS", "P3K Penuh Waktu", "P3K Paruh Waktu", "Honorer"].map((jenis) => {
            const count = jenisCounts[jenis] || 0;
            const pct = totalPegawai > 0 ? Math.round((count / totalPegawai) * 100) : 0;
            const colors: Record<string, string> = {
              PNS: "var(--hospital-blue)",
              "P3K Penuh Waktu": "oklch(0.52 0.16 200)",
              "P3K Paruh Waktu": "oklch(0.55 0.14 155)",
              Honorer: "oklch(0.65 0.15 85)",
            };
            return (
              <div key={jenis} className="p-4">
                <p className="text-xs font-medium text-muted-foreground mb-2">{jenis}</p>
                <p className="text-xl font-bold tracking-tight mb-2" style={{ color: colors[jenis] }}>
                  {count}
                  <span className="text-xs font-normal text-muted-foreground ml-1.5">{pct}%</span>
                </p>
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${pct}%`, background: colors[jenis] }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
