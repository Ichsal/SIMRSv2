"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import {
  X, UploadCloud, File, CheckCircle2, AlertCircle, AlertTriangle, ChevronRight, Loader2, Download, Folder, Users,
} from "lucide-react";
import { Pegawai, BulkParsedDocument, BulkDocType } from "@/lib/types";
import { pegawaiService } from "@/lib/storage";
import {
  parseBulkFileName, bulkImportStorage, mapBulkSuccessToPegawaiPatch,
  BulkImportStatus
} from "@/lib/bulk-upload";

interface Props {
  onClose: () => void;
  onImported: (count: number) => void;
}

const DOC_TYPE_ICONS: Record<BulkDocType, { icon: string; color: string }> = {
  STR: { icon: "📜", color: "text-blue-500" },
  SIP: { icon: "📋", color: "text-green-500" },
  Ijazah: { icon: "🎓", color: "text-purple-500" },
  SK: { icon: "📄", color: "text-orange-500" },
  Sertifikat: { icon: "🏆", color: "text-emerald-500" },
  Lainnya: { icon: "📎", color: "text-gray-500" },
};

function BulkUploadDocs({ onClose, onImported }: Props) {
  const [step, setStep] = useState<"upload" | "preview" | "applying">("upload");
  const [dragOver, setDragOver] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [parsedItems, setParsedItems] = useState<BulkParsedDocument[]>([]);
  const [pegawaiList, setPegawaiList] = useState<Pegawai[]>([]);
  const [applying, setApplying] = useState(false);
  const [applyProgress, setApplyProgress] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  // Load pegawai untuk matching NIP
  useEffect(() => {
    pegawaiService.getAll().then(setPegawaiList);
  }, []);

  const handleFiles = (newFiles: FileList) => {
    const fileArray = Array.from(newFiles).filter(f => 
      f.type === "" || // Folder items
      /\.(pdf|jpg|jpeg|png|doc|docx|xls|xlsx|ppt|pptx)$/i.test(f.name)
    );
    setFiles(prev => [...prev, ...fileArray]);
    setDragOver(false);
    setStep("upload"); // Reset to upload if needed
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    handleFiles(e.dataTransfer.files);
  };

  const parseFiles = () => {
    const items = files.map(file => parseBulkFileName(file.name, pegawaiList));
    setParsedItems(items);
    bulkImportStorage.saveAll(items); // Simpan untuk storage
    setStep("preview");
  };

  const stats = parsedItems.reduce((acc, item) => {
    acc[item.status]!++;
    return acc;
  }, { success: 0, review: 0, failed: 0 } as Record<BulkImportStatus, number>);

  const handleApply = async () => {
    setApplying(true);
    setApplyProgress(0);
    let successCount = 0;

    try {
      // Group by pegawaiId
      const grouped = parsedItems.filter(i => i.status === "success").reduce((acc, item) => {
        if (!item.pegawaiId) return acc;
        if (!acc[item.pegawaiId]) acc[item.pegawaiId] = [];
        acc[item.pegawaiId].push(item);
        return acc;
      }, {} as Record<string, BulkParsedDocument[]>);

      const updates = Object.entries(grouped);
      for (let i = 0; i < updates.length; i++) {
        const [pegawaiId, items] = updates[i];
        const patch = mapBulkSuccessToPegawaiPatch(items, pegawaiId);
        await pegawaiService.update(pegawaiId, patch);
        successCount += items.length;
        setApplyProgress(Math.round(((i + 1) / updates.length) * 100));
      }
    } catch (error) {
      console.error("Bulk apply failed:", error);
    } finally {
      setApplying(false);
      onImported(successCount);
      onClose();
    }
  };

  const downloadTemplate = () => {
    const headers = ["NIP", "Nama Pegawai", "Jenis Dokumen", "Filename Contoh"];
    const examples = pegawaiList.slice(0, 5).map(p => [
      p.nip,
      p.nama,
      "STR",
      `${p.nip}_STR.pdf`
    ]);
    const csv = [headers, ...examples].map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\\n");
    const blob = new Blob(["\\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "template_bulk_dokumen.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const clearFiles = () => {
    setFiles([]);
    setParsedItems([]);
    bulkImportStorage.clear();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <Folder className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold leading-tight">Bulk Upload Dokumen</h2>
              <p className="text-sm opacity-90">Drag ZIP/folder dokumen → auto parse NIP → update Pegawai</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/20 transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step indicator */}
        <div className="flex items-center px-6 py-3 border-b border-border/50 bg-muted/30">
          <div className="flex items-center gap-4 text-sm">
            <span className={step === "upload" ? "font-bold text-primary" : "text-muted-foreground"}>1. Upload</span>
            <ChevronRight className="w-4 h-4 text-muted-foreground/50" />
            <span className={step === "preview" ? "font-bold text-primary" : "text-muted-foreground"}>2. Preview</span>
            <ChevronRight className="w-4 h-4 text-muted-foreground/50" />
            <span className={step === "applying" ? "font-bold text-primary" : "text-muted-foreground"}>3. Terapkan</span>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex flex-col">

          {/* Step 1: Upload */}
          {step === "upload" && (
            <div className="flex flex-col items-center justify-center p-12 text-center gap-6 flex-1">
              <div className={`border-3 rounded-2xl p-8 transition-all ${
                dragOver 
                  ? 'border-blue-400 bg-blue-50/50 shadow-2xl scale-105' 
                  : 'border-dashed border-border hover:border-blue-300 hover:bg-muted/30'
              }`}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
              >
                <UploadCloud className={`w-16 h-16 mx-auto mb-4 transition-colors ${dragOver ? 'text-blue-500' : 'text-muted-foreground'}`} />
                <input ref={fileRef} type="file" multiple className="hidden" 
                  webkitdirectory="" directory="" onChange={(e) => handleFiles(e.target.files!)} />
                <button type="button" onClick={() => fileRef.current?.click()} 
                  className="flex items-center gap-2 px-6 py-2.5 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/90 transition-all mx-auto">
                  <Folder className="w-4 h-4" /> Pilih Folder / ZIP
                </button>
                <p className="text-sm text-muted-foreground mt-3 px-4">atau seret folder ZIP dokumen ke sini</p>
                <p className="text-xs text-muted-foreground/70 mt-1">Format: NIP_STR.pdf, 197501012005011001_SIP.jpg dst</p>
              </div>

              <div className="text-center">
                <button onClick={downloadTemplate} 
                  className="flex items-center gap-2 px-5 py-2.5 border border-border rounded-xl text-sm font-medium hover:bg-muted/50 transition-all mx-auto">
                  <Download className="w-4 h-4" /> Template Nama File
                </button>
              </div>

              <div className="grid grid-cols-3 gap-4 text-center text-xs">
                <div className="p-2 bg-blue-50 rounded-lg">
                  <Users className="w-6 h-6 mx-auto mb-1 text-blue-500" />
                  <p>Deteksi NIP otomatis</p>
                </div>
                <div className="p-2 bg-green-50 rounded-lg">
                  <CheckCircle2 className="w-6 h-6 mx-auto mb-1 text-green-500" />
                  <p>Match Pegawai</p>
                </div>
                <div className="p-2 bg-emerald-50 rounded-lg">
                  <File className="w-6 h-6 mx-auto mb-1 text-emerald-500" />
                  <p>Update link dokumen</p>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Preview */}
          {step === "preview" && (
            <>
              <div className="p-6 border-b border-border bg-muted/30 flex-shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 text-sm font-medium">
                    <span>Total {files.length} file</span>
                    <span className="flex items-center gap-2 px-3 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {stats.success} cocok
                    </span>
                    <span className="flex items-center gap-2 px-3 py-1 bg-amber-100 text-amber-800 text-xs rounded-full">
                      <AlertTriangle className="w-3.5 h-3.5" /> {stats.review} review
                    </span>
                    <span className="flex items-center gap-2 px-3 py-1 bg-red-100 text-red-800 text-xs rounded-full">
                      <AlertCircle className="w-3.5 h-3.5" /> {stats.failed} gagal
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={clearFiles} 
                      className="px-3 py-1.5 text-xs border border-border rounded-lg hover:bg-muted transition-colors">
                      Ganti File
                    </button>
                    <button onClick={() => setStep("upload")} 
                      className="px-3 py-1.5 text-xs border border-border rounded-lg hover:bg-muted transition-colors">
                      ← Kembali
                    </button>
                  </div>
                </div>
              </div>

              <div className="overflow-auto flex-1 p-4">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted/50 sticky top-0">
                      <th className="px-3 py-3 text-left font-semibold text-muted-foreground w-16">Status</th>
                      <th className="px-3 py-3 text-left font-semibold text-muted-foreground">Filename</th>
                      <th className="px-4 py-3 text-left font-semibold text-muted-foreground w-32">Doc Type</th>
                      <th className="px-4 py-3 text-left font-semibold text-muted-foreground w-40 min-w-[160px]">Pegawai</th>
                      <th className="px-3 py-3 text-left font-semibold text-muted-foreground min-w-[200px]">Alasan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedItems.map((item, idx) => {
                      const iconData = DOC_TYPE_ICONS[item.docType];
                      const statusColor = item.status === 'success' ? 'text-green-600' : 
                                        item.status === 'review' ? 'text-amber-600' : 'text-red-600';
                      const pegawai = pegawaiList.find(p => p.id === item.pegawaiId);
                      
                      return (
                        <tr key={item.id} className="border-b border-border/50 hover:bg-muted/50">
                          <td className="px-3 py-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColor}`}>
                              {item.status === 'success' ? <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" /> : null}
                              {item.status === 'review' ? <AlertTriangle className="w-3.5 h-3.5 inline mr-1" /> : null}
                              {item.status === 'failed' ? <AlertCircle className="w-3.5 h-3.5 inline mr-1" /> : null}
                              {item.status}
                            </span>
                          </td>
                          <td className="px-3 py-3 font-mono text-xs truncate max-w-[200px]">
                            {item.fileName}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-sm ${iconData.color}`}>
                              {iconData.icon} {item.docType}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {item.pegawaiNama ? (
                              <div>
                                <div className="font-medium text-sm">{item.pegawaiNama}</div>
                                <div className="text-xs text-muted-foreground">{item.nipDetected}</div>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">NIP tidak cocok</span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-xs">
                            {item.reason || '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Step 3: Applying */}
          {step === "applying" && (
            <div className="flex flex-col items-center justify-center flex-1 p-12 gap-6">
              <div className="w-20 h-20 rounded-2xl bg-blue-100/50 flex items-center justify-center animate-pulse">
                <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
              </div>
              <div className="text-center">
                <h3 className="text-lg font-bold text-foreground mb-2">Menerapkan Update...</h3>
                <p className="text-muted-foreground mb-4">Sedang update dokumen link di data pegawai</p>
                <div className="w-48 bg-muted rounded-full h-2">
                  <div className="bg-primary h-2 rounded-full transition-all" 
                    style={{ width: `${applyProgress}%` }} />
                </div>
                <p className="text-sm text-muted-foreground mt-2">{applyProgress}%</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        {step === "upload" && (
          <div className="p-6 border-t border-border bg-muted/30 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <p className="text-sm text-muted-foreground mb-1">File terpilih ({files.length})</p>
                <div className="flex flex-wrap gap-1.5 max-h-10 overflow-auto bg-background rounded-lg p-1.5 border">
                  {files.slice(-4).map((f, i) => (
                    <span key={i} className="px-2 py-1 bg-muted text-xs rounded flex items-center gap-1 truncate max-w-[120px]">
                      <File className="w-3 h-3" />
                      {f.name}
                    </span>
                  ))}
                  {files.length > 4 && (
                    <span className="px-2 py-1 text-xs text-muted-foreground">+{files.length - 4} lagi</span>
                  )}
                </div>
              </div>
              <button 
                onClick={parseFiles} 
                disabled={files.length === 0}
                className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 disabled:opacity-50 transition-all flex-shrink-0">
                <ChevronRight className="w-4 h-4" />
                Lihat Preview & Parse
              </button>
            </div>
          </div>
        )}

        {step === "preview" && (
          <div className="p-6 border-t border-border bg-muted/30 flex-shrink-0 flex gap-3">
            <button 
              onClick={() => setStep("upload")}
              className="flex-1 px-6 py-3 border border-border rounded-xl text-sm font-medium hover:bg-muted transition-colors">
              Ganti File
            </button>
            <button 
              onClick={handleApply}
              disabled={applying || stats.success === 0}
              className="flex items-center gap-2 flex-1 px-6 py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 disabled:opacity-50 transition-all justify-center">
              {applying ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Terapkan {stats.success} Dokumen
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default BulkUploadDocs;

