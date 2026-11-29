"use client";

import React, { useState, useTransition } from "react";
import type { CommitteeMemberRow, CommitteeImportRow } from "@/lib/committee/types";
import {
  FileSpreadsheet,
  Upload,
  UserPlus,
  Trash2,
  Edit3,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  User,
  Download,
  RefreshCw,
  Printer,
} from "lucide-react";
import {
  importCommitteeMembersAction,
  adminSaveCommitteeMemberAction,
  adminDeleteCommitteeMemberAction,
} from "@/app/actions/committee";
import { PhotoCropperModal } from "@/components/portal/PhotoCropperModal";

interface CommitteeManagerProps {
  initialMembers: CommitteeMemberRow[];
}

export function CommitteeManager({ initialMembers }: CommitteeManagerProps) {
  const [members, setMembers] = useState<CommitteeMemberRow[]>(initialMembers);
  const [filterQuery, setFilterQuery] = useState("");
  const [selectedCommittee, setSelectedCommittee] = useState<string>("all");

  // Excel Import state
  const [isImporting, setIsImporting] = useState(false);
  const [importRows, setImportRows] = useState<CommitteeImportRow[]>([]);
  const [importFileName, setImportFileName] = useState("");
  const [importError, setImportError] = useState("");
  const [isPending, startTransition] = useTransition();

  // Manual Add / Edit Modal state
  const [editModalMember, setEditModalMember] = useState<Partial<CommitteeMemberRow> | null>(null);
  const [modalPhotoB64, setModalPhotoB64] = useState<string>("");

  // Photo Update Modal state
  const [photoUpdateTarget, setPhotoUpdateTarget] = useState<CommitteeMemberRow | null>(null);
  const [newPhotoB64, setNewPhotoB64] = useState<string>("");
  const [rawCropTarget, setRawCropTarget] = useState<{ src: string; mode: "modal" | "photo" } | null>(null);

  // Unique committee list for filter
  const committeeNames = Array.from(new Set(members.map((m) => m.committee_name))).filter(Boolean);

  // Handle Excel / CSV File Parsing
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportError("");
    setImportFileName(file.name);
    setImportRows([]);

    try {
      let table: string[][];
      if (/\.csv$/i.test(file.name) || file.type === "text/csv") {
        const text = await file.text();
        table = text
          .split(/\r?\n/)
          .map((line) => line.split(",").map((c) => c.replace(/^["']|["']$/g, "").trim()))
          .filter((r) => r.some((c) => c));
      } else {
        const { readSheet } = await import("read-excel-file/browser");
        const data = await readSheet(file);
        table = data.map((row) => row.map((cell) => (cell == null ? "" : String(cell).trim()))).filter((r) => r.some((c) => c));
      }

      if (table.length < 2) {
        throw new Error("Spreadsheet must contain a header row and at least one data row.");
      }

      const headers = table[0].map((h) => h.toLowerCase().trim());
      const nameIdx = headers.findIndex((h) => /name|full/i.test(h));
      const emailIdx = headers.findIndex((h) => /mail/i.test(h));
      const committeeIdx = headers.findIndex((h) => /committee|group|track|section/i.test(h));
      const positionIdx = headers.findIndex((h) => /position|role|designation|post/i.test(h));
      const affilIdx = headers.findIndex((h) => /affiliation|institution|college|university|org/i.test(h));
      const deptIdx = headers.findIndex((h) => /department|dept|branch|school/i.test(h));

      if (nameIdx < 0 || emailIdx < 0) {
        throw new Error("Could not find required 'Name' and 'Email' columns in spreadsheet headers.");
      }

      const parsed: CommitteeImportRow[] = [];
      for (let i = 1; i < table.length; i++) {
        const row = table[i];
        const name = (row[nameIdx] || "").trim();
        const email = (row[emailIdx] || "").trim().toLowerCase();
        if (!name || !email || !email.includes("@")) continue;

        parsed.push({
          name,
          email,
          committee_name: (committeeIdx >= 0 && row[committeeIdx]) || "Organizing Committee",
          position_held: (positionIdx >= 0 && row[positionIdx]) || "Committee Member",
          affiliation: (affilIdx >= 0 && row[affilIdx]) || "Vellore Institute of Technology",
          department: deptIdx >= 0 ? row[deptIdx] : undefined,
        });
      }

      if (parsed.length === 0) {
        throw new Error("No valid rows found with valid names and emails.");
      }

      setImportRows(parsed);
    } catch (err: unknown) {
      setImportError(err instanceof Error ? err.message : "Failed to parse spreadsheet file.");
    }
  };

  const handleExecuteImport = () => {
    if (importRows.length === 0) return;
    startTransition(async () => {
      const fd = new FormData();
      fd.set("rows_json", JSON.stringify(importRows));
      try {
        await importCommitteeMembersAction(fd);
        setIsImporting(false);
        setImportRows([]);
        setImportFileName("");
        window.location.reload();
      } catch (err: unknown) {
        setImportError(err instanceof Error ? err.message : "Import failed.");
      }
    });
  };

  // Sample Excel Template Generator
  const handleDownloadSampleExcel = () => {
    const csvContent =
      "data:text/csv;charset=utf-8," +
      "Name,Email,Committee,Position,Affiliation,Department\n" +
      "Dr. Sarah Jenkins,sjenkins@university.edu,Technical Program Committee,Technical Program Chair,Vellore Institute of Technology,School of Computing\n" +
      "Dr. Rajesh Kumar,rkumar@institute.ac.in,Organizing Committee,Organizing Chair,Vellore Institute of Technology,School of Electronics\n" +
      "Prof. Maria Gonzalez,mgonzalez@college.org,Publication Committee,Publication Chair,International University,Computer Engineering\n";
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "committee_members_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle Photo File Upload
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>, target: "modal" | "photo") => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please upload a portrait image file (JPEG or PNG).");
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      setRawCropTarget({ src: ev.target?.result as string, mode: target });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSaveModalMember = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (modalPhotoB64) fd.set("photo_b64", modalPhotoB64);

    startTransition(async () => {
      try {
        await adminSaveCommitteeMemberAction(fd);
        setEditModalMember(null);
        setModalPhotoB64("");
        window.location.reload();
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : "Failed to save committee member.");
      }
    });
  };

  const handleSavePhotoUpdate = () => {
    if (!photoUpdateTarget || !newPhotoB64) return;
    startTransition(async () => {
      const fd = new FormData();
      fd.set("id", photoUpdateTarget.id);
      fd.set("name", photoUpdateTarget.name);
      fd.set("email", photoUpdateTarget.email);
      fd.set("committee_name", photoUpdateTarget.committee_name);
      fd.set("position_held", photoUpdateTarget.position_held);
      fd.set("affiliation", photoUpdateTarget.affiliation || "");
      fd.set("department", photoUpdateTarget.department || "");
      fd.set("photo_b64", newPhotoB64);

      try {
        await adminSaveCommitteeMemberAction(fd);
        setPhotoUpdateTarget(null);
        setNewPhotoB64("");
        window.location.reload();
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : "Failed to update photo.");
      }
    });
  };

  const handleDeleteMember = (member: CommitteeMemberRow) => {
    if (!confirm(`Are you sure you want to remove ${member.name} from the committee directory?`)) return;
    startTransition(async () => {
      const fd = new FormData();
      fd.set("id", member.id);
      try {
        await adminDeleteCommitteeMemberAction(fd);
        setMembers((prev) => prev.filter((m) => m.id !== member.id));
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : "Failed to delete member.");
      }
    });
  };

  // Filter members list
  const filteredMembers = members.filter((m) => {
    const q = filterQuery.toLowerCase();
    const matchQuery =
      m.name.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q) ||
      m.position_held.toLowerCase().includes(q) ||
      (m.affiliation || "").toLowerCase().includes(q);

    const matchCommittee =
      selectedCommittee === "all" || m.committee_name === selectedCommittee;

    return matchQuery && matchCommittee;
  });

  return (
    <div className="space-y-6">
      {/* ─── Top Actions Bar ─── */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-brand-primary" />
            Conference Committee Directory &amp; Excel Management
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Bulk upload committee members via Excel (.xlsx) / CSV or manage individual roles. Members who register or log in with their email can view and update their photo directly from their dashboard.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadSampleExcel}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Download Sample CSV
          </button>

          <button
            type="button"
            onClick={() => setIsImporting(!isImporting)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100"
          >
            <Upload className="h-3.5 w-3.5" />
            {isImporting ? "Close Excel Importer" : "Import from Excel (.xlsx / .csv)"}
          </button>

          <button
            type="button"
            onClick={() => {
              setEditModalMember({
                committee_name: "Organizing Committee",
                position_held: "Committee Member",
                affiliation: "Vellore Institute of Technology",
              });
              setModalPhotoB64("");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#002147] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#002147]/90"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Add Member Manually
          </button>
        </div>
      </div>

      {/* ─── Excel / CSV Importer Panel ─── */}
      {isImporting && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-blue-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-blue-950 flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-blue-700" />
                Upload Committee Spreadsheet
              </h3>
              <p className="text-xs text-blue-800/80 mt-0.5">
                Expected columns: <strong>Name, Email, Committee, Position/Role, Affiliation, Department</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsImporting(false)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="cursor-pointer rounded-xl border border-dashed border-blue-300 bg-white px-4 py-3 text-xs font-semibold text-blue-900 hover:bg-blue-50/50">
              <input
                type="file"
                accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={handleFileUpload}
                className="hidden"
              />
              <span>{importFileName ? `Selected: ${importFileName}` : "Choose .xlsx or .csv File to Upload"}</span>
            </label>

            {importRows.length > 0 && (
              <button
                type="button"
                onClick={handleExecuteImport}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#002147] px-5 py-3 text-xs font-bold text-white hover:bg-[#002147]/90 disabled:opacity-50"
              >
                {isPending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Confirm &amp; Import {importRows.length} Members
              </button>
            )}
          </div>

          {importError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {importError}
            </div>
          )}

          {/* Import Preview Table */}
          {importRows.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden max-h-72 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-700">
                    <th className="p-2.5">Name</th>
                    <th className="p-2.5">Email</th>
                    <th className="p-2.5">Committee</th>
                    <th className="p-2.5">Position Held</th>
                    <th className="p-2.5">Affiliation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {importRows.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="p-2.5 font-bold text-slate-900">{r.name}</td>
                      <td className="p-2.5 text-slate-600">{r.email}</td>
                      <td className="p-2.5">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                          {r.committee_name}
                        </span>
                      </td>
                      <td className="p-2.5 font-semibold text-amber-800">{r.position_held}</td>
                      <td className="p-2.5 text-slate-600">{r.affiliation || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ─── Search & Committee Filters ─── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCommittee("all")}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
              selectedCommittee === "all"
                ? "bg-[#002147] text-white"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            All Committees ({members.length})
          </button>
          {committeeNames.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setSelectedCommittee(name)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                selectedCommittee === name
                  ? "bg-[#002147] text-white"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {name} ({members.filter((m) => m.committee_name === name).length})
            </button>
          ))}
        </div>

        <div className="w-72 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Search by name, email, role..."
            className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs focus:border-[#002147] focus:outline-none"
          />
        </div>
      </div>

      {/* ─── Members Directory Table ─── */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-600">
                <th className="py-3 px-4">Photo</th>
                <th className="py-3 px-4">Member Name &amp; Email</th>
                <th className="py-3 px-4">Committee</th>
                <th className="py-3 px-4">Position / Role Held</th>
                <th className="py-3 px-4">Affiliation / Dept</th>
                <th className="py-3 px-4 text-center">Account Linked</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMembers.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4">
                    <div className="h-11 w-9 rounded-lg overflow-hidden border border-slate-300 bg-slate-100 flex items-center justify-center">
                      {m.photo_b64 || m.photo_url ? (
                        <img
                          src={m.photo_b64 || m.photo_url!}
                          alt={m.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User className="h-5 w-5 text-slate-400" />
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-extrabold text-slate-900">{m.name}</div>
                    <div className="text-[11px] text-slate-500">{m.email}</div>
                    <div className="mt-1">
                      <span className="font-mono text-[10px] font-bold text-slate-600 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                        {m.badge_number || "ICE28-OC-PENDING"}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                      {m.committee_name}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-amber-900 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      {m.position_held}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-700">
                    <div>{m.affiliation}</div>
                    {m.department && <div className="text-[11px] text-slate-400">{m.department}</div>}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {m.user_id ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        ✓ Registered
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400 italic">Not signed up yet</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <a
                        href={`/api/admin/id-cards?id=${m.id}&download=pdf`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-300 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-800 hover:bg-blue-100 transition-colors"
                        title="Print Official Organizing Committee ID Card (PDF)"
                      >
                        <Printer className="h-3 w-3" />
                        Print ID
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoUpdateTarget(m);
                          setNewPhotoB64(m.photo_b64 || "");
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                        title="Upload / Change Photo"
                      >
                        Photo
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditModalMember(m);
                          setModalPhotoB64(m.photo_b64 || "");
                        }}
                        className="rounded-lg border border-slate-300 bg-white p-1 text-slate-600 hover:text-slate-900"
                        title="Edit Details"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteMember(m)}
                        className="rounded-lg border border-red-200 bg-red-50 p-1 text-red-600 hover:bg-red-100"
                        title="Delete Member"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredMembers.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No committee members match your search criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── Add / Edit Member Modal ─── */}
      {editModalMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={handleSaveModalMember}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editModalMember.id ? "Edit Committee Member" : "Add Committee Member"}
              </h3>
              <button
                type="button"
                onClick={() => setEditModalMember(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <input type="hidden" name="id" value={editModalMember.id || ""} />

            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  name="name"
                  required
                  defaultValue={editModalMember.name || ""}
                  placeholder="e.g. Dr. Ramesh Kumar"
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-semibold text-slate-900 focus:border-[#002147] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Email Address *</label>
                <input
                  name="email"
                  type="email"
                  required
                  defaultValue={editModalMember.email || ""}
                  placeholder="Official email (matches their portal account)"
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-semibold text-slate-900 focus:border-[#002147] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Committee Name *</label>
                <input
                  name="committee_name"
                  required
                  defaultValue={editModalMember.committee_name || "Organizing Committee"}
                  placeholder="e.g. Technical Program Committee"
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-semibold text-slate-900 focus:border-[#002147] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Position / Role Held *</label>
                <input
                  name="position_held"
                  required
                  defaultValue={editModalMember.position_held || "Committee Member"}
                  placeholder="e.g. Technical Chair / Coordinator"
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-semibold text-slate-900 focus:border-[#002147] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Affiliation</label>
                <input
                  name="affiliation"
                  defaultValue={editModalMember.affiliation || "Vellore Institute of Technology"}
                  placeholder="University or Institute"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-800 focus:border-[#002147] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Department / School</label>
                <input
                  name="department"
                  defaultValue={editModalMember.department || ""}
                  placeholder="e.g. SCOPE / SENSE"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-800 focus:border-[#002147] focus:outline-none"
                />
              </div>
            </div>

            {/* Photo preview and file input */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 flex items-center gap-4">
              <div className="h-16 w-12 rounded-lg overflow-hidden border border-slate-300 bg-white flex items-center justify-center shrink-0">
                {modalPhotoB64 || editModalMember.photo_b64 || editModalMember.photo_url ? (
                  <img
                    src={modalPhotoB64 || editModalMember.photo_b64 || editModalMember.photo_url!}
                    alt="Photo"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-6 w-6 text-slate-400" />
                )}
              </div>
              <div className="flex-1">
                <label className="cursor-pointer inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50">
                  <Upload className="h-3 w-3" />
                  Select Portrait Photo (JPEG/PNG)
                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={(e) => handlePhotoSelect(e, "modal")}
                    className="hidden"
                  />
                </label>
                <p className="text-[10px] text-slate-500 mt-1">
                  Photo will be auto-cropped to 3:4 portrait for badge and committee listings.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setEditModalMember(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#002147] px-4 py-2 text-xs font-bold text-white hover:bg-[#002147]/90 disabled:opacity-50"
              >
                {isPending && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                Save Member Details
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ─── Photo Update Modal ─── */}
      {photoUpdateTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl space-y-4 text-center">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Update Committee Member Photo</h3>
              <button
                type="button"
                onClick={() => setPhotoUpdateTarget(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Upload portrait image for <strong>{photoUpdateTarget.name}</strong> ({photoUpdateTarget.position_held}).
            </p>

            <div className="h-36 w-28 mx-auto rounded-xl overflow-hidden border-2 border-[#002147] shadow bg-slate-100 flex items-center justify-center">
              {newPhotoB64 || photoUpdateTarget.photo_b64 || photoUpdateTarget.photo_url ? (
                <img
                  src={newPhotoB64 || photoUpdateTarget.photo_b64 || photoUpdateTarget.photo_url!}
                  alt={photoUpdateTarget.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-10 w-10 text-slate-400" />
              )}
            </div>

            <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
              <Upload className="h-3.5 w-3.5" />
              Select Photo from Device
              <input
                type="file"
                accept="image/jpeg,image/png"
                onChange={(e) => handlePhotoSelect(e, "photo")}
                className="hidden"
              />
            </label>

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setPhotoUpdateTarget(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePhotoUpdate}
                disabled={isPending || !newPhotoB64}
                className="inline-flex items-center gap-1 rounded-xl bg-[#002147] px-4 py-2 text-xs font-bold text-white hover:bg-[#002147]/90 disabled:opacity-50"
              >
                {isPending && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                Save Photo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Interactive Photo Cropper Modal ─── */}
      {rawCropTarget && (
        <PhotoCropperModal
          imageSrc={rawCropTarget.src}
          title="Crop & Adjust Committee Member Photo"
          onCrop={(cropped) => {
            if (rawCropTarget.mode === "modal") {
              setModalPhotoB64(cropped);
            } else {
              setNewPhotoB64(cropped);
            }
            setRawCropTarget(null);
          }}
          onClose={() => setRawCropTarget(null)}
        />
      )}
    </div>
  );
}
