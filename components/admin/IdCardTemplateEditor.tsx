"use client";

import React, { useState, useRef, useEffect, useTransition } from "react";
import {
  type IdCardLayout,
  type IdCardLayoutField,
  type IdCardTemplateRow,
  type DelegateBadgeData,
  DEFAULT_ID_CARD_LAYOUT,
} from "@/lib/id-card-template/types";
import { renderBarcodeSvg } from "@/lib/barcode";
import {
  Camera,
  Printer,
  ScanLine,
  Search,
  Upload,
  Trash2,
  RefreshCw,
  Layers,
  CheckCircle2,
  User,
  Download,
  AlertCircle,
  X,
  Edit3,
} from "lucide-react";
import {
  saveIdCardCanvasTemplateAction,
  deleteIdCardCanvasTemplateAction,
} from "@/app/actions/id-card-template";
import { adminUpdateDelegatePhotoAction } from "@/app/actions/registrations";
import { PhotoCropperModal } from "@/components/portal/PhotoCropperModal";

interface DelegateDirectoryItem {
  id: string;
  userId: string;
  name: string;
  email: string;
  category: string;
  affiliation: string;
  department?: string | null;
  badgeNumber: string;
  photoUrl?: string | null;
  photoB64?: string | null;
  identityProofNumber?: string | null;
  institutionIdNumber?: string | null;
  registeredEvents: { id: "icetite" | "bolt" | "technext"; name: string; tag: string }[];
}

interface IdCardTemplateEditorProps {
  initialTemplate: IdCardTemplateRow | null;
  initialDelegates: DelegateDirectoryItem[];
}

export function IdCardTemplateEditor({
  initialTemplate,
  initialDelegates,
}: IdCardTemplateEditorProps) {
  const [activeTab, setActiveTab] = useState<"scanner" | "designer">("scanner");

  // ─────────────────────────────────────────────────────────────
  // SCANNER & PRINT STATION STATE
  // ─────────────────────────────────────────────────────────────
  const [barcodeInput, setBarcodeInput] = useState("");
  const [activeDelegate, setActiveDelegate] = useState<DelegateBadgeData | null>(
    initialDelegates[0] ? { ...initialDelegates[0], country: "India" } : null
  );
  const [searchFilter, setSearchFilter] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // Photo editing modal state
  const [photoEditDelegate, setPhotoEditDelegate] = useState<DelegateBadgeData | null>(null);
  const [newPhotoB64, setNewPhotoB64] = useState<string>("");
  const [rawCropSrc, setRawCropSrc] = useState<string | null>(null);
  const [isPhotoUpdating, startPhotoTransition] = useTransition();

  // Batch print date range & scope state
  const [fromDateTime, setFromDateTime] = useState<string>("");
  const [toDateTime, setToDateTime] = useState<string>(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  });
  const [batchScope, setBatchScope] = useState<"all" | "delegates" | "committee">("all");
  const [batchStatus, setBatchStatus] = useState<"all" | "confirmed" | "paid">("all");
  const [batchCount, setBatchCount] = useState<number | null>(null);
  const [batchDelegateCount, setBatchDelegateCount] = useState<number>(0);
  const [batchCommitteeCount, setBatchCommitteeCount] = useState<number>(0);
  const [batchLoading, setBatchLoading] = useState<boolean>(false);

  useEffect(() => {
    let ignore = false;
    setBatchLoading(true);
    const params = new URLSearchParams({
      count_only: "true",
      scope: batchScope,
      status: batchStatus,
    });
    if (fromDateTime) params.set("from", fromDateTime);
    if (toDateTime) params.set("to", toDateTime);

    fetch(`/api/admin/id-cards/bulk?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (!ignore && data.ok) {
          setBatchCount(data.count ?? 0);
          setBatchDelegateCount(data.delegateCount ?? 0);
          setBatchCommitteeCount(data.committeeCount ?? 0);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!ignore) setBatchLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [fromDateTime, toDateTime, batchScope, batchStatus]);

  // ─────────────────────────────────────────────────────────────
  // TEMPLATE DESIGNER STATE
  // ─────────────────────────────────────────────────────────────
  const [layout, setLayout] = useState<IdCardLayout>(() => {
    if (initialTemplate?.layout) {
      try {
        return JSON.parse(initialTemplate.layout) as IdCardLayout;
      } catch {
        return DEFAULT_ID_CARD_LAYOUT;
      }
    }
    return DEFAULT_ID_CARD_LAYOUT;
  });

  const [bgBase64, setBgBase64] = useState<string>(initialTemplate?.file_b64 || "");
  const [bgMime, setBgMime] = useState<string>(initialTemplate?.mime || "image/png");
  const [canvasWidth, setCanvasWidth] = useState<number>(initialTemplate?.width || 360);
  const [canvasHeight, setCanvasHeight] = useState<number>(initialTemplate?.height || 540);
  const [selectedFieldId, setSelectedFieldId] = useState<string>("f_name");
  const [previewEventsCount, setPreviewEventsCount] = useState<1 | 2 | 3>(3);
  const [isSavingTemplate, startSaveTransition] = useTransition();
  const [templateSaveMsg, setTemplateSaveMsg] = useState("");

  // Auto focus scanner input when on scanner tab
  useEffect(() => {
    if (activeTab === "scanner" && barcodeInputRef.current) {
      barcodeInputRef.current.focus();
    }
  }, [activeTab]);

  // Handle Delegate Lookup by Barcode / Badge Number / Email
  const performLookup = async (query: string) => {
    const q = query.trim();
    if (!q) return;
    setLookupLoading(true);
    setLookupError("");

    try {
      const res = await fetch(`/api/admin/id-cards?query=${encodeURIComponent(q)}`);
      if (!res.ok) {
        throw new Error("Delegate not found with that barcode or badge number.");
      }
      const data = await res.json();
      if (data.delegate) {
        setActiveDelegate(data.delegate);
        setBarcodeInput("");
      } else {
        setLookupError("No delegate record matching barcode.");
      }
    } catch (err: unknown) {
      setLookupError(err instanceof Error ? err.message : "Failed to lookup delegate.");
    } finally {
      setLookupLoading(false);
      if (barcodeInputRef.current) barcodeInputRef.current.focus();
    }
  };

  const handleScannerKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      performLookup(barcodeInput);
    }
  };

  // Camera Barcode Scanning stream
  useEffect(() => {
    let stream: MediaStream | null = null;
    let detectorTimer: NodeJS.Timeout | null = null;

    if (isCameraActive) {
      navigator.mediaDevices
        ?.getUserMedia({ video: { facingMode: "environment" } })
        .then((s) => {
          stream = s;
          if (videoRef.current) {
            videoRef.current.srcObject = s;
            videoRef.current.play();
          }

          // Check if BarcodeDetector is supported
          if ("BarcodeDetector" in window) {
            const BarcodeDetectorClass = (window as unknown as { BarcodeDetector: new (opts: { formats: string[] }) => { detect: (el: HTMLVideoElement) => Promise<{ rawValue: string }[]> } }).BarcodeDetector;
            const barcodeDetector = new BarcodeDetectorClass({
              formats: ["code_128", "qr_code", "ean_13"],
            });
            detectorTimer = setInterval(async () => {
              if (videoRef.current && videoRef.current.readyState === 4) {
                try {
                  const barcodes = await barcodeDetector.detect(videoRef.current);
                  if (barcodes.length > 0) {
                    const rawVal = barcodes[0].rawValue;
                    performLookup(rawVal);
                    setIsCameraActive(false);
                  }
                } catch {
                  // Scanning frame
                }
              }
            }, 300);
          }
        })
        .catch((err) => {
          console.error("Camera access failed:", err);
          setIsCameraActive(false);
          alert("Camera access denied or unavailable.");
        });
    }

    return () => {
      if (detectorTimer) clearInterval(detectorTimer);
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isCameraActive]);

  // Direct Print badge trigger
  const handlePrintBadge = (delegateId: string) => {
    const url = `/api/admin/id-cards?id=${encodeURIComponent(delegateId)}&download=pdf`;
    const printWindow = window.open(url, "_blank");
    if (printWindow) {
      printWindow.focus();
    }
  };

  // Handle Photo File Upload in Modal
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file (JPEG or PNG).");
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      setRawCropSrc(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSavePhoto = () => {
    if (!photoEditDelegate || !newPhotoB64) return;
    startPhotoTransition(async () => {
      const fd = new FormData();
      fd.set("registration_id", photoEditDelegate.id);
      fd.set("photo_b64", newPhotoB64);
      try {
        await adminUpdateDelegatePhotoAction(fd);
        // Update local activeDelegate
        if (activeDelegate && activeDelegate.id === photoEditDelegate.id) {
          setActiveDelegate({
            ...activeDelegate,
            photoB64: newPhotoB64,
          });
        }
        setPhotoEditDelegate(null);
        setNewPhotoB64("");
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : "Failed to update delegate photo.");
      }
    });
  };

  // ─────────────────────────────────────────────────────────────
  // TEMPLATE DESIGNER HELPERS
  // ─────────────────────────────────────────────────────────────
  const updateSelectedField = (updater: (prev: IdCardLayoutField) => IdCardLayoutField) => {
    setLayout((prev) => ({
      ...prev,
      fields: prev.fields.map((f) => (f.id === selectedFieldId ? updater(f) : f)),
    }));
  };

  const selectedField = layout.fields.find((f) => f.id === selectedFieldId) || layout.fields[0];

  // Background uploader
  const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      const b64 = result.split(",")[1];
      setBgBase64(b64);
      setBgMime(file.type);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveTemplate = () => {
    startSaveTransition(async () => {
      setTemplateSaveMsg("");
      const fd = new FormData();
      fd.set("file_b64", bgBase64);
      fd.set("mime", bgMime);
      fd.set("width", String(canvasWidth));
      fd.set("height", String(canvasHeight));
      fd.set("layout", JSON.stringify(layout));

      try {
        await saveIdCardCanvasTemplateAction(fd);
        setTemplateSaveMsg("Template saved successfully.");
        setTimeout(() => setTemplateSaveMsg(""), 3500);
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : "Failed to save template.");
      }
    });
  };

  const handleResetTemplate = () => {
    if (!confirm("Revert ID Card template to standard conference layout?")) return;
    startSaveTransition(async () => {
      try {
        await deleteIdCardCanvasTemplateAction();
        setLayout(DEFAULT_ID_CARD_LAYOUT);
        setBgBase64("");
        setCanvasWidth(360);
        setCanvasHeight(540);
        setTemplateSaveMsg("Standard layout restored.");
        setTimeout(() => setTemplateSaveMsg(""), 3500);
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : "Failed to reset template.");
      }
    });
  };

  // Filter delegates list with fast multi-index searching (name, email, badge, ID proof, Roll/Emp ID)
  const filteredDelegates = initialDelegates.filter((d) => {
    const s = searchFilter.toLowerCase();
    return (
      d.name.toLowerCase().includes(s) ||
      d.email.toLowerCase().includes(s) ||
      d.badgeNumber.toLowerCase().includes(s) ||
      d.category.toLowerCase().includes(s) ||
      (d.identityProofNumber && d.identityProofNumber.toLowerCase().includes(s)) ||
      (d.institutionIdNumber && d.institutionIdNumber.toLowerCase().includes(s))
    );
  });

  return (
    <div className="space-y-6">
      {/* ─── Navigation Tabs ─── */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("scanner")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
              activeTab === "scanner"
                ? "bg-[#002147] text-white shadow-md shadow-blue-950/20"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <ScanLine className="h-4 w-4" />
            Barcode Scanner &amp; Print Station
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("designer")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
              activeTab === "designer"
                ? "bg-[#002147] text-white shadow-md shadow-blue-950/20"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Layers className="h-4 w-4" />
            ID Card Template Designer
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            3-Event Badging Active
          </span>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* TAB 1: BARCODE SCANNER & BADGE PRINT STATION              */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {activeTab === "scanner" && (
        <div className="space-y-6">
          {/* Top Scanner Gun & Camera Input Bar */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <ScanLine className="h-5 w-5 text-brand-primary" />
                  Delegate Barcode Scanning Station
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Scan badge barcode with handheld scanner gun, USB wedge, or camera. Press Enter to pull delegate records instantly.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsCameraActive(!isCameraActive)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                    isCameraActive
                      ? "border-red-300 bg-red-50 text-red-700"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Camera className="h-4 w-4" />
                  {isCameraActive ? "Close Camera Scanner" : "Open Camera Scanner"}
                </button>
              </div>
            </div>

            {/* Live Camera Scanner Box */}
            {isCameraActive && (
              <div className="rounded-xl border border-slate-200 bg-slate-900 p-4 flex flex-col items-center">
                <div className="relative w-full max-w-sm aspect-video bg-black rounded-lg overflow-hidden border-2 border-dashed border-amber-400">
                  <video ref={videoRef} className="w-full h-full object-cover" autoPlay muted playsInline />
                  <div className="absolute inset-0 border-2 border-amber-400/50 m-6 rounded pointer-events-none flex items-center justify-center">
                    <span className="text-[10px] font-mono font-bold text-amber-300 bg-black/60 px-2 py-0.5 rounded">
                      Align Barcode Inside Frame
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  Point camera at the delegate badge barcode. It will auto-detect and display delegate badge info.
                </p>
              </div>
            )}

            {/* Barcode input with autofocus */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <ScanLine className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  ref={barcodeInputRef}
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  onKeyDown={handleScannerKeyDown}
                  placeholder="Scan delegate barcode or type Badge ID / Aadhaar / Passport / Reg No / Email..."
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/50 pl-11 pr-4 py-3 text-sm font-mono font-bold text-slate-900 focus:border-[#002147] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <button
                type="button"
                onClick={() => performLookup(barcodeInput)}
                disabled={lookupLoading || !barcodeInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#002147] px-5 py-3 text-sm font-bold text-white hover:bg-[#002147]/90 disabled:opacity-50"
              >
                {lookupLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                Lookup
              </button>
            </div>

            {lookupError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {lookupError}
              </div>
            )}
          </div>

          {/* Active Delegate Scanned Result & Print Action */}
          {activeDelegate && (
            <div className="grid gap-6 lg:grid-cols-12 items-start">
              {/* Left Column: Delegate Details & Multi-event Badges */}
              <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                      Scanned Delegate Record
                    </span>
                    <h2 className="text-xl font-extrabold text-[#002147]">{activeDelegate.name}</h2>
                    <p className="text-xs text-slate-500">{activeDelegate.email}</p>
                  </div>

                  <div className="text-right">
                    <span className="inline-block font-mono text-xs font-extrabold text-[#002147] bg-slate-100 border border-slate-300 px-3 py-1 rounded-lg">
                      {activeDelegate.badgeNumber}
                    </span>
                    <div className="text-[10px] text-slate-500 mt-1">Badge ID</div>
                  </div>
                </div>

                {/* Event Participation Count (Out of 3) */}
                <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-900">
                      Multi-Event Registration Check
                    </span>
                    <span className="text-xs font-extrabold text-blue-700 bg-white border border-blue-200 px-2.5 py-0.5 rounded-full">
                      {activeDelegate.registeredEvents?.length || 1} of 3 Registered
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {/* Event 1: ic-ETITE'28 */}
                    {(() => {
                      const isReg = activeDelegate.registeredEvents?.some((e) => e.id === "icetite");
                      return (
                        <div
                          className={`rounded-lg border p-2.5 text-center transition-all ${
                            isReg
                              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                              : "border-slate-200 bg-slate-50 text-slate-400"
                          }`}
                        >
                          <div className="text-[10px] font-extrabold uppercase tracking-wide">
                            ic-ETITE &apos;28
                          </div>
                          <div className="text-[9px] font-medium mt-0.5">
                            {isReg ? "✓ Conference Registered" : "Not Registered"}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Event 2: BOLT 3.0 */}
                    {(() => {
                      const isReg = activeDelegate.registeredEvents?.some((e) => e.id === "bolt");
                      return (
                        <div
                          className={`rounded-lg border p-2.5 text-center transition-all ${
                            isReg
                              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                              : "border-slate-200 bg-slate-50 text-slate-400"
                          }`}
                        >
                          <div className="text-[10px] font-extrabold uppercase tracking-wide">
                            BOLT 3.0
                          </div>
                          <div className="text-[9px] font-medium mt-0.5">
                            {isReg ? "✓ Hackathon Registered" : "Not Registered"}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Event 3: TechNext '28 */}
                    {(() => {
                      const isReg = activeDelegate.registeredEvents?.some((e) => e.id === "technext");
                      return (
                        <div
                          className={`rounded-lg border p-2.5 text-center transition-all ${
                            isReg
                              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                              : "border-slate-200 bg-slate-50 text-slate-400"
                          }`}
                        >
                          <div className="text-[10px] font-extrabold uppercase tracking-wide">
                            TechNext &apos;28
                          </div>
                          <div className="text-[9px] font-medium mt-0.5">
                            {isReg ? "✓ Expo Registered" : "Not Registered"}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Delegate Details Grid */}
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 font-medium">Category / Role:</span>
                    <p className="font-bold text-slate-800 mt-0.5">{activeDelegate.category}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-medium">Affiliation:</span>
                    <p className="font-bold text-slate-800 mt-0.5">{activeDelegate.affiliation}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-medium">Department / School:</span>
                    <p className="font-bold text-slate-800 mt-0.5">{activeDelegate.department || "—"}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-medium">Country:</span>
                    <p className="font-bold text-slate-800 mt-0.5">{activeDelegate.country || "India"}</p>
                  </div>
                </div>

                {/* Print & Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handlePrintBadge(activeDelegate.id)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#002147] px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-950/20 hover:bg-[#002147]/90 transition-all"
                  >
                    <Printer className="h-4 w-4" />
                    Print ID Card / Badge
                  </button>

                  <a
                    href={`/api/admin/id-cards?id=${encodeURIComponent(activeDelegate.id)}&download=pdf`}
                    download={`badge-${activeDelegate.badgeNumber}.pdf`}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-all"
                  >
                    <Download className="h-4 w-4" />
                    Download PDF
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      setPhotoEditDelegate(activeDelegate);
                      setNewPhotoB64(activeDelegate.photoB64 || "");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800 hover:bg-amber-100 transition-all"
                  >
                    <Edit3 className="h-4 w-4" />
                    Edit / Update Photo
                  </button>
                </div>
              </div>

              {/* Right Column: High-Res Physical Badge Live Preview */}
              <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col items-center">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">
                  Print Preview (Thermal / PVC Badge)
                </span>

                {/* Simulated Badge Card */}
                <div className="w-[280px] h-[420px] rounded-2xl border border-slate-300 bg-white shadow-xl overflow-hidden flex flex-col relative text-center">
                  {/* Badge Header */}
                  <div className="bg-[#002147] text-white pt-4 pb-3 px-3">
                    <div className="text-[12px] font-black tracking-widest uppercase">ic-ETITE &apos;28</div>
                    <div className="text-[8px] font-bold text-amber-400 tracking-wider">
                      VIT VELLORE • INTERNATIONAL CONFERENCE
                    </div>
                  </div>
                  <div className="h-1 bg-amber-400 w-full" />

                  {/* Badge Body */}
                  <div className="p-4 flex-1 flex flex-col items-center justify-between bg-gradient-to-b from-white via-slate-50/50 to-white">
                    {/* Attendee Photo */}
                    <div className="h-28 w-24 rounded-xl overflow-hidden border-2 border-[#002147] shadow-sm bg-slate-100 flex items-center justify-center">
                      {activeDelegate.photoB64 || activeDelegate.photoUrl ? (
                        <img
                          src={activeDelegate.photoB64 || activeDelegate.photoUrl!}
                          alt={activeDelegate.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center text-slate-400">
                          <User className="h-10 w-10" />
                          <span className="text-[8px] font-bold mt-1">NO PHOTO</span>
                        </div>
                      )}
                    </div>

                    {/* Name & Role */}
                    <div className="space-y-0.5">
                      <div className="text-sm font-extrabold text-[#002147] line-clamp-1">
                        {activeDelegate.name}
                      </div>
                      <div className="text-[10px] font-bold text-amber-700 uppercase tracking-wide">
                        {activeDelegate.category}
                      </div>
                      <div className="text-[9px] text-slate-600 line-clamp-1">
                        {activeDelegate.affiliation}
                      </div>
                    </div>

                    {/* Multi-event registered badges */}
                    <div className="flex flex-wrap items-center justify-center gap-1">
                      {activeDelegate.registeredEvents && activeDelegate.registeredEvents.length > 0 ? (
                        activeDelegate.registeredEvents.map((ev) => (
                          <span
                            key={ev.id}
                            className="inline-flex items-center rounded-full border border-sky-300 bg-sky-50 px-2 py-0.5 text-[8px] font-extrabold text-sky-800"
                          >
                            {ev.name}
                          </span>
                        ))
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-sky-300 bg-sky-50 px-2 py-0.5 text-[8px] font-extrabold text-sky-800">
                          ic-ETITE&apos;28
                        </span>
                      )}
                    </div>

                    {/* Barcode & Number Footer */}
                    <div className="w-full pt-2 border-t border-slate-200">
                      <div
                        className="h-6 w-44 mx-auto flex items-center justify-center"
                        dangerouslySetInnerHTML={{
                          __html: renderBarcodeSvg(activeDelegate.badgeNumber, {
                            height: 24,
                            width: 176,
                            showText: false,
                          }),
                        }}
                      />
                      <div className="text-[9px] font-mono font-bold text-slate-800 tracking-wider mt-1">
                        {activeDelegate.badgeNumber}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─── Consolidated Batch Print Badges (From - To Date & Time Range) ─── */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Printer className="h-5 w-5 text-brand-primary" />
                  Consolidated Batch ID Badge Generation (From – To Date &amp; Time Range)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Filter by date/time range, badge scope (Delegates, Organizing Committee, or All), and status to generate a single consolidated multi-page PDF.
                </p>
              </div>

              {batchCount != null && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                    {batchLoading ? "Counting…" : `${batchCount} Badges Found`}
                  </span>
                  {!batchLoading && batchCount > 0 && (
                    <span className="text-[11px] font-semibold text-slate-500">
                      ({batchDelegateCount} Delegates · {batchCommitteeCount} Committee)
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-12 items-end">
              <div className="sm:col-span-3">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  From Date &amp; Time (Optional)
                </label>
                <input
                  type="datetime-local"
                  value={fromDateTime}
                  onChange={(e) => setFromDateTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-[#002147] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  To Date &amp; Time Cutoff *
                </label>
                <input
                  type="datetime-local"
                  value={toDateTime}
                  onChange={(e) => setToDateTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-[#002147] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Scope
                </label>
                <select
                  value={batchScope}
                  onChange={(e) => setBatchScope(e.target.value as "all" | "delegates" | "committee")}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-[#002147] focus:outline-none"
                >
                  <option value="all">All (Delegates + Committee)</option>
                  <option value="delegates">Delegates Only</option>
                  <option value="committee">Organizing Committee Only</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Status Filter
                </label>
                <select
                  value={batchStatus}
                  onChange={(e) => setBatchStatus(e.target.value as "all" | "confirmed" | "paid")}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-[#002147] focus:outline-none"
                >
                  <option value="all">All Active</option>
                  <option value="confirmed">Confirmed Only</option>
                  <option value="paid">Paid &amp; Waived Only</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <a
                  href={`/api/admin/id-cards/bulk?${new URLSearchParams({
                    ...(fromDateTime ? { from: fromDateTime } : {}),
                    ...(toDateTime ? { to: toDateTime } : {}),
                    scope: batchScope,
                    status: batchStatus,
                  }).toString()}`}
                  download={`badges-batch-${batchScope}.pdf`}
                  className={`w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#002147] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#002147]/90 transition-all ${
                    batchCount === 0 || batchLoading ? "opacity-50 pointer-events-none" : ""
                  }`}
                >
                  <Download className="h-4 w-4" />
                  Download Batch PDF
                </a>
              </div>
            </div>
          </div>

          {/* Directory of Delegates with Quick-Print & Photo Update */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Registered Delegates Badge List</h3>
                <p className="text-xs text-slate-500">
                  Select any delegate to load badge, update photo, or print credential directly.
                </p>
              </div>

              <div className="w-72">
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Filter by name, email, badge..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#002147] focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-600">
                    <th className="py-2.5 px-3">Photo</th>
                    <th className="py-2.5 px-3">Delegate Name &amp; Email</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Registered Events</th>
                    <th className="py-2.5 px-3">Badge Number</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDelegates.map((d) => (
                    <tr
                      key={d.id}
                      className={`hover:bg-slate-50 transition-colors ${
                        activeDelegate?.id === d.id ? "bg-blue-50/40" : ""
                      }`}
                    >
                      <td className="py-2.5 px-3">
                        <div className="h-9 w-7 rounded overflow-hidden border border-slate-300 bg-slate-100 flex items-center justify-center">
                          {d.photoB64 || d.photoUrl ? (
                            <img
                              src={d.photoB64 || d.photoUrl!}
                              alt={d.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <User className="h-4 w-4 text-slate-400" />
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">{d.name}</div>
                        <div className="text-[11px] text-slate-500">{d.email}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{d.category}</td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-wrap gap-1">
                          {d.registeredEvents.map((ev) => (
                            <span
                              key={ev.id}
                              className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-200"
                            >
                              {ev.name}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-800">
                        {d.badgeNumber}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveDelegate({ ...d, country: "India" });
                              handlePrintBadge(d.id);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                          >
                            <Printer className="h-3 w-3" />
                            Print
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPhotoEditDelegate({ ...d, country: "India" });
                              setNewPhotoB64(d.photoB64 || "");
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                          >
                            <Edit3 className="h-3 w-3" />
                            Photo
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredDelegates.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        No delegate records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* TAB 2: ID CARD TEMPLATE DESIGNER                           */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {activeTab === "designer" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Layers className="h-5 w-5 text-brand-primary" />
                ID Card Canvas &amp; Drag-and-Drop Template Designer
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload your custom badge graphic background and reposition fields (Photo, Name, Events, Barcode).
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetTemplate}
                disabled={isSavingTemplate}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reset Default
              </button>
              <button
                type="button"
                onClick={handleSaveTemplate}
                disabled={isSavingTemplate}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#002147] px-5 py-2 text-xs font-bold text-white hover:bg-[#002147]/90 shadow-sm"
              >
                {isSavingTemplate ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                Save ID Card Template
              </button>
            </div>
          </div>

          {templateSaveMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {templateSaveMsg}
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-12 items-start">
            {/* Left Controls: Background Uploader & Field Properties */}
            <div className="lg:col-span-5 space-y-5">
              {/* Template Background Uploader */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Upload className="h-4 w-4 text-brand-primary" />
                  Custom Badge Background Image
                </span>
                <p className="text-[11px] text-slate-500">
                  Upload a 400x600 px (or 360x540 px) portrait PNG or JPG image for the printed badge.
                </p>

                <div className="flex items-center gap-2">
                  <label className="flex-1 cursor-pointer rounded-xl border-2 border-dashed border-slate-300 hover:border-slate-400 p-3 text-center text-xs font-semibold text-slate-600 bg-slate-50/50 hover:bg-slate-50">
                    <input
                      type="file"
                      accept="image/png,image/jpeg"
                      onChange={handleBgUpload}
                      className="hidden"
                    />
                    <span>{bgBase64 ? "Change Background Graphic" : "Upload Badge Background (PNG/JPG)"}</span>
                  </label>
                  {bgBase64 && (
                    <button
                      type="button"
                      onClick={() => setBgBase64("")}
                      className="rounded-xl border border-red-200 p-3 text-red-600 hover:bg-red-50"
                      title="Remove background"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Field Selector & Coordinate Inspector */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="text-xs font-bold text-slate-800">Field Positioning &amp; Styling</span>
                  <select
                    value={selectedFieldId}
                    onChange={(e) => setSelectedFieldId(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold text-[#002147] bg-white"
                  >
                    {layout.fields.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedField && (
                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          X Position (px)
                        </label>
                        <input
                          type="number"
                          value={selectedField.x}
                          onChange={(e) =>
                            updateSelectedField((f) => ({ ...f, x: Number(e.target.value) }))
                          }
                          className="w-full rounded-lg border border-slate-300 p-2 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Y Position (px)
                        </label>
                        <input
                          type="number"
                          value={selectedField.y}
                          onChange={(e) =>
                            updateSelectedField((f) => ({ ...f, y: Number(e.target.value) }))
                          }
                          className="w-full rounded-lg border border-slate-300 p-2 font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Width (px)
                        </label>
                        <input
                          type="number"
                          value={selectedField.width}
                          onChange={(e) =>
                            updateSelectedField((f) => ({ ...f, width: Number(e.target.value) }))
                          }
                          className="w-full rounded-lg border border-slate-300 p-2 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Height (px)
                        </label>
                        <input
                          type="number"
                          value={selectedField.height}
                          onChange={(e) =>
                            updateSelectedField((f) => ({ ...f, height: Number(e.target.value) }))
                          }
                          className="w-full rounded-lg border border-slate-300 p-2 font-mono"
                        />
                      </div>
                    </div>

                    {selectedField.id !== "photo" && selectedField.id !== "barcode" && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Font Size (pt)
                          </label>
                          <input
                            type="number"
                            value={selectedField.fontSize || 12}
                            onChange={(e) =>
                              updateSelectedField((f) => ({
                                ...f,
                                fontSize: Number(e.target.value),
                              }))
                            }
                            className="w-full rounded-lg border border-slate-300 p-2 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Text Color (Hex)
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={selectedField.color || "#002147"}
                              onChange={(e) =>
                                updateSelectedField((f) => ({ ...f, color: e.target.value }))
                              }
                              className="h-8 w-8 rounded border border-slate-300 cursor-pointer"
                            />
                            <input
                              type="text"
                              value={selectedField.color || "#002147"}
                              onChange={(e) =>
                                updateSelectedField((f) => ({ ...f, color: e.target.value }))
                              }
                              className="w-full rounded-lg border border-slate-300 p-2 font-mono"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedField.visible !== false}
                          onChange={(e) =>
                            updateSelectedField((f) => ({ ...f, visible: e.target.checked }))
                          }
                          className="rounded text-[#002147]"
                        />
                        <span className="font-semibold text-slate-700">Display this field on badge</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Preview Events Multi-badge Switcher */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
                <span className="text-xs font-bold text-slate-800">
                  Preview Multi-Event Registrations
                </span>
                <p className="text-[11px] text-slate-500">
                  Test how the badge looks when a user is registered for 1, 2, or all 3 events:
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewEventsCount(1)}
                    className={`rounded-lg border py-1.5 text-xs font-bold ${
                      previewEventsCount === 1
                        ? "border-[#002147] bg-[#002147] text-white"
                        : "border-slate-300 bg-white text-slate-700"
                    }`}
                  >
                    1 Event
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewEventsCount(2)}
                    className={`rounded-lg border py-1.5 text-xs font-bold ${
                      previewEventsCount === 2
                        ? "border-[#002147] bg-[#002147] text-white"
                        : "border-slate-300 bg-white text-slate-700"
                    }`}
                  >
                    2 Events
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewEventsCount(3)}
                    className={`rounded-lg border py-1.5 text-xs font-bold ${
                      previewEventsCount === 3
                        ? "border-[#002147] bg-[#002147] text-white"
                        : "border-slate-300 bg-white text-slate-700"
                    }`}
                  >
                    All 3 Events
                  </button>
                </div>
              </div>
            </div>

            {/* Right Canvas: Drag-and-Drop Visual Preview */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col items-center">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">
                Interactive Badge Designer Canvas
              </span>

              {/* Canvas container with scaled dimensions */}
              <div
                className="relative rounded-2xl border-2 border-slate-400 bg-white shadow-2xl overflow-hidden select-none"
                style={{
                  width: `${canvasWidth}px`,
                  height: `${canvasHeight}px`,
                  backgroundImage: bgBase64 ? `url(data:${bgMime};base64,${bgBase64})` : undefined,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              >
                {/* Default background graphics if no custom uploaded */}
                {!bgBase64 && (
                  <div className="absolute inset-0 pointer-events-none">
                    <div className="h-14 bg-[#002147] text-white flex items-center justify-center">
                      <span className="text-xs font-black tracking-widest uppercase">ic-ETITE &apos;28</span>
                    </div>
                    <div className="h-1 bg-amber-400 w-full" />
                  </div>
                )}

                {/* Render Each Positionable Layout Field */}
                {layout.fields.map((f) => {
                  if (f.visible === false) return null;
                  const isSelected = f.id === selectedFieldId;

                  return (
                    <div
                      key={f.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFieldId(f.id);
                      }}
                      className={`absolute cursor-move transition-shadow ${
                        isSelected
                          ? "ring-2 ring-blue-500 ring-offset-1 bg-blue-50/20"
                          : "hover:ring-1 hover:ring-slate-300"
                      }`}
                      style={{
                        left: `${f.x}px`,
                        top: `${f.y}px`,
                        width: `${f.width}px`,
                        height: `${f.height}px`,
                        color: f.color || "#002147",
                        textAlign: f.align || "center",
                        fontSize: f.fontSize ? `${f.fontSize}px` : undefined,
                        fontWeight: f.font?.includes("Bold") ? "bold" : "normal",
                      }}
                    >
                      {/* Photo Field */}
                      {f.key === "photo" && (
                        <div className="w-full h-full rounded-xl overflow-hidden border-2 border-[#002147] bg-slate-100 flex items-center justify-center">
                          <User className="h-12 w-12 text-slate-400" />
                        </div>
                      )}

                      {/* Name Field */}
                      {f.key === "name" && (
                        <div className="truncate font-extrabold">Dr. Jane Doe</div>
                      )}

                      {/* Category Field */}
                      {f.key === "category" && (
                        <div className="truncate font-bold uppercase text-amber-700">
                          Faculty / Author
                        </div>
                      )}

                      {/* Affiliation Field */}
                      {f.key === "affiliation" && (
                        <div className="truncate text-slate-700">
                          Vellore Institute of Technology
                        </div>
                      )}

                      {/* Department Field */}
                      {f.key === "department" && (
                        <div className="truncate text-slate-600">School of Computing Science</div>
                      )}

                      {/* Badge Number Field */}
                      {f.key === "badge_number" && (
                        <div className="font-mono font-bold tracking-wider">ICE28-78492</div>
                      )}

                      {/* Events Multi-badge Field */}
                      {f.key === "events" && (
                        <div className="flex flex-wrap items-center justify-center gap-1">
                          <span className="px-2 py-0.5 rounded-full text-[8px] font-extrabold bg-sky-100 text-sky-900 border border-sky-300">
                            ic-ETITE &apos;28
                          </span>
                          {previewEventsCount >= 2 && (
                            <span className="px-2 py-0.5 rounded-full text-[8px] font-extrabold bg-sky-100 text-sky-900 border border-sky-300">
                              BOLT 3.0
                            </span>
                          )}
                          {previewEventsCount >= 3 && (
                            <span className="px-2 py-0.5 rounded-full text-[8px] font-extrabold bg-sky-100 text-sky-900 border border-sky-300">
                              TechNext &apos;28
                            </span>
                          )}
                        </div>
                      )}

                      {/* Barcode Field */}
                      {f.key === "barcode" && (
                        <div className="w-full h-full flex items-center justify-center bg-white/80 p-1">
                          <div
                            dangerouslySetInnerHTML={{
                              __html: renderBarcodeSvg("ICE28-78492", {
                                height: (f.height || 40) - 8,
                                width: (f.width || 200) - 16,
                                showText: false,
                              }),
                            }}
                          />
                        </div>
                      )}

                      {/* Custom Text Field */}
                      {f.key === "custom" && (
                        <div className="truncate font-bold">{f.customText || "Custom Badge Text"}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* PHOTO EDIT / REPLACEMENT MODAL                                */}
      {/* ───────────────────────────────────────────────────────────── */}
      {photoEditDelegate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Update Delegate ID Photo
              </h3>
              <button
                type="button"
                onClick={() => setPhotoEditDelegate(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Update the portrait image for <strong>{photoEditDelegate.name}</strong> ({photoEditDelegate.badgeNumber}). Image will be auto-centered and cropped to 3:4 portrait for the ID card.
            </p>

            {/* Photo preview in modal */}
            <div className="flex flex-col items-center">
              <div className="h-44 w-32 rounded-xl overflow-hidden border-2 border-[#002147] shadow bg-slate-100 flex items-center justify-center">
                {newPhotoB64 || photoEditDelegate.photoB64 || photoEditDelegate.photoUrl ? (
                  <img
                    src={newPhotoB64 || photoEditDelegate.photoB64 || photoEditDelegate.photoUrl!}
                    alt="Delegate photo"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-12 w-12 text-slate-400" />
                )}
              </div>

              <label className="mt-4 inline-flex items-center gap-1.5 cursor-pointer rounded-xl bg-slate-100 hover:bg-slate-200 px-4 py-2 text-xs font-bold text-slate-700">
                <Upload className="h-3.5 w-3.5" />
                Select Replacement Photo
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setPhotoEditDelegate(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePhoto}
                disabled={isPhotoUpdating || !newPhotoB64}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#002147] px-4 py-2 text-xs font-bold text-white hover:bg-[#002147]/90 disabled:opacity-50"
              >
                {isPhotoUpdating && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                Save Updated Photo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Interactive Photo Cropper Modal ─── */}
      {rawCropSrc && (
        <PhotoCropperModal
          imageSrc={rawCropSrc}
          title="Crop & Adjust Delegate Badge Photo"
          onCrop={(cropped) => {
            setNewPhotoB64(cropped);
            setRawCropSrc(null);
          }}
          onClose={() => setRawCropSrc(null)}
        />
      )}
    </div>
  );
}
